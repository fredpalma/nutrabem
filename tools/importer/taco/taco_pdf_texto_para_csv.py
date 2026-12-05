#!/usr/bin/env python3
"""
Converte o texto extraído do PDF da TACO 4ª edição (NEPA/UNICAMP, 2011) em CSV.

Uso: python3 -I taco_pdf_texto_para_csv.py <taco.pdf.txt> <saida.csv> <relatorio.txt>

O layout do PDF espalha cada linha da Tabela 1 em duas páginas (A: centesimal/minerais;
B: minerais/vitaminas) e a Tabela 2 (ácidos graxos) em outras duas. O script reconstrói as
linhas por número sequencial do alimento e valida cada uma:
  - kJ ≈ 4,184 × kcal (garante o alinhamento das colunas da página A);
  - gordura saturada ≤ lipídeos totais.
Linhas que falham ficam fora do CSV e vão para o relatório. Nenhum valor é inventado.
"""
import csv
import re
import sys

NUM = re.compile(r"^(\d+(,\d+)?|NA|Tr|\*)$")
CATEGORIES = [
    "Cereais e derivados",
    "Verduras, hortaliças e derivados",
    "Frutas e derivados",
    "Gorduras e óleos",
    "Pescados e frutos do mar",
    "Carnes e derivados",
    "Leite e derivados",
    "Bebidas (alcoólicas e não alcoólicas)",
    "Ovos e derivados",
    "Produtos açucarados",
    "Miscelâneas",
    "Outros alimentos industrializados",
    "Alimentos preparados",
    "Leguminosas e derivados",
    "Nozes e sementes",
]
MAX_ID = 597


def pages(lines, header):
    """Agrupa linhas em páginas iniciadas pelo cabeçalho dado; remove números de página."""
    out, cur = [], None
    for ln in lines:
        if ln.startswith(header):
            if cur is not None:
                out.append(cur)
            cur = []
        elif cur is not None and not re.match(r"^\s*\d+\s*$", ln):
            cur.append(ln)
    if cur is not None:
        out.append(cur)
    return out


def body(page):
    """Linhas de dados: tudo após a linha de unidades (que começa com 'Alimento')."""
    for i, ln in enumerate(page[:8]):
        if ln.strip().startswith("Alimento"):
            return page[i + 1 :]
    return page


def section(lines, start_marker, end_marker):
    s = next(i for i, l in enumerate(lines) if l.startswith(start_marker))
    e = next(i for i, l in enumerate(lines) if i > s and l.startswith(end_marker))
    return lines[s:e]


def split_tokens(text):
    """Separa tokens colados pelo PDF ('Tr21' → 'Tr', '21') e remove notas de rodapé ('18b' → '18')."""
    out = []
    for t in text.split():
        m = re.match(r"^(Tr|NA|\*)(\d+)$", t)
        if m:
            out.extend([m.group(1), m.group(2)])
            continue
        m = re.match(r"^(\d+(?:,\d+)?)[a-z†]+$", t)
        out.append(m.group(1) if m else t)
    return out


def is_num(t):
    return bool(NUM.match(t))


def parse_named_rows(page_lines, n_values, categories_out):
    """Páginas com descrição: id, nome (até o 1º token numérico), n valores."""
    rows = {}
    category = None
    tokens = []
    for ln in page_lines:
        stripped = ln.strip()
        for c in CATEGORIES:
            if stripped.startswith(c.split(" (")[0]) and len(stripped) <= len(c) + 2:
                category = c
                break
        else:
            if re.match(r"^\d+ \D", stripped) or tokens:
                tokens.extend((t, category) for t in split_tokens(stripped))
    i = 0
    while i < len(tokens):
        tok, cat = tokens[i]
        if tok.isdigit() and 1 <= int(tok) <= MAX_ID and i + 1 < len(tokens) and not is_num(tokens[i + 1][0]):
            j = i + 1
            name = []
            while j < len(tokens) and not is_num(tokens[j][0]):
                name.append(tokens[j][0])
                j += 1
            values = []
            while j < len(tokens) and len(values) < n_values and is_num(tokens[j][0]):
                # Para se o token for o próximo id seguido de texto (linha curta).
                if (
                    tokens[j][0].isdigit()
                    and j + 1 < len(tokens)
                    and not is_num(tokens[j + 1][0])
                    and int(tokens[j][0]) == int(tok) + 1
                ):
                    break
                values.append(tokens[j][0])
                j += 1
            rows[int(tok)] = (" ".join(name), values)
            if cat and categories_out is not None:
                categories_out[int(tok)] = cat
            i = j
        else:
            i += 1
    return rows


def parse_numeric_rows(page_lines, min_values):
    """
    Páginas sem descrição: cada linha começa com o número de um alimento (âncora) e pode
    conter vários alimentos em sequência. A âncora por linha evita que um erro se propague.
    Separa tokens colados como '1,125' (niacina 1,12 + id 5).
    """
    rows = {}
    for ln in page_lines:
        s = ln.strip()
        if not re.match(r"^\d+ [\d,NATr*]", s):
            continue
        toks = split_tokens(s)
        cur = int(toks[0])
        vals = []
        for t in toks[1:]:
            nxt = cur + 1
            # Linhas com células em branco (ex.: óleos, sal) têm menos valores, mas contêm NA/*.
            short_ok = len(vals) > 0 and any(v in ("NA", "*") for v in vals)
            if t == str(nxt) and (len(vals) >= min_values or short_ok):
                rows[cur] = vals
                cur, vals = nxt, []
                continue
            m = re.match(r"^(\d+,\d{2})(\d+)$", t)
            if m and m.group(2) == str(nxt) and len(vals) >= min_values:
                vals.append(m.group(1))
                rows[cur] = vals
                cur, vals = nxt, []
                continue
            vals.append(t)
        rows[cur] = vals
    return rows


def num(v):
    if v in ("NA", "*", None):
        return ""
    if v == "Tr":
        return "Tr"
    return v


def main(src, dst, report):
    lines = open(src, encoding="utf-8").read().split("\n")
    t1 = section(lines, "Tabela 1. Composição", "Tabela 2: Composição")
    t2 = section(lines, "Tabela 2. Composição", "Tabela 3: Composição")

    t1_pages = pages(t1, "Tabela 1. Composição")
    t2_pages = pages(t2, "Tabela 2. Composição")
    a_pages = [p for p in t1_pages if any("Umidade" in l for l in p[:4])]
    b_pages = [p for p in t1_pages if any("Manganês" in l for l in p[:4])]
    f_pages = [p for p in t2_pages if any("Descrição" in l for l in p[:4])]

    categories = {}
    a_rows = parse_named_rows([l for p in a_pages for l in body(p)], 11, categories)
    b_rows = parse_numeric_rows([l for p in b_pages for l in body(p)], 7)
    f_rows = parse_named_rows([l for p in f_pages for l in body(p)], 1, None)

    problems = []
    out = []
    for fid in range(1, MAX_ID + 1):
        a = a_rows.get(fid)
        if not a:
            problems.append(f"{fid}: linha da página A (centesimal) não encontrada")
            continue
        name, v = a
        partial = len(v) != 11
        if partial and len(v) < 5:
            problems.append(f"{fid} {name}: {len(v)} valores na página A (esperado 11): {v}")
            continue
        if partial:
            # Células em branco deslocam as colunas finais; só as 5 primeiras são confiáveis.
            problems.append(f"{fid} {name}: linha parcial ({len(v)} valores); carboidrato/fibra omitidos")
            umid, kcal, kj, prot, lip = v[:5]
            carb = fib = "NA"
        else:
            umid, kcal, kj, prot, lip, col, carb, fib, cinz, ca, mg = v
        try:
            k, j = float(kcal.replace(",", ".")), float(kj.replace(",", "."))
            if abs(j - 4.184 * k) > 3:
                problems.append(f"{fid} {name}: kJ/kcal = {j / k:.3f} (colunas desalinhadas?)")
                continue
        except ValueError:
            problems.append(f"{fid} {name}: energia não numérica ({kcal}, {kj})")
            continue
        b = b_rows.get(fid)
        # Sódio é a 4ª coluna da página B; só é confiável se a linha estiver completa.
        sodium = b[3] if b and len(b) >= 7 else None
        if sodium is None:
            problems.append(f"{fid} {name}: sódio não determinável (página B incompleta: {b})")
        f = f_rows.get(fid)
        sat = f[1][0] if f and f[1] else None
        if sat and sat not in ("NA", "Tr", "*") and lip not in ("NA", "Tr", "*"):
            if float(sat.replace(",", ".")) > float(lip.replace(",", ".")) + 0.05:
                problems.append(f"{fid} {name}: saturada ({sat}) > lipídeos ({lip}); saturada descartada")
                sat = None
        out.append(
            {
                "numero": fid,
                "descricao": name,
                "categoria": categories.get(fid, ""),
                "energia_kcal": kcal,
                "proteina_g": num(prot),
                "lipideos_g": num(lip),
                "carboidrato_g": num(carb),
                "fibra_g": num(fib),
                "sodio_mg": num(sodium),
                "saturados_g": num(sat),
            }
        )

    with open(dst, "w", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(out[0].keys()), delimiter=";")
        w.writeheader()
        w.writerows(out)
    with open(report, "w", encoding="utf-8") as fh:
        fh.write(f"Linhas no CSV: {len(out)} de {MAX_ID}\nProblemas: {len(problems)}\n")
        fh.write("\n".join(problems) + "\n")
    print(f"{len(out)} alimentos; {len(problems)} problemas")


if __name__ == "__main__":
    main(*sys.argv[1:4])
