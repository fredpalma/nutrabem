#!/usr/bin/env python3
"""
Vincula alimentos da TACO aos alimentos/preparações da POF 2008-2009 (Tabela de Medidas Referidas)
por regras textuais explícitas, e gera as medidas caseiras de cada alimento TACO.

Uso:
  python3 -I vincular_pof_taco.py <taco-4ed.csv> <pof-2008-2009-medidas.csv> \
      <vinculo-pof-taco.csv> <medidas-taco-pof.csv>

Regras (auditáveis, sem aprendizado de máquina):
  1. Normaliza nomes (minúsculas, sem acento) e separa o "estado" da TACO (cru, cozido, frito,
     assado, grelhado, refogado...) que corresponde à "preparação" da POF.
  2. O primeiro termo da TACO (núcleo: "arroz", "feijao", "porco"...) precisa aparecer na
     descrição da POF (com sinônimos: porco→suino/suina, boi→bovina, frango→galinha...).
  3. Pontuação = 1 − 0,4 por termo da TACO ausente na POF (0,1 se acessório: gordura, pele...)
     − 0,1 por termo sobrando na POF + 0,2 se a preparação coincide (ou a POF não distingue).
     Penalidades: 0,5 por forma de processamento divergente (extrato, suco, doce, pó, conserva...),
     0,3 se a preparação diverge, 0,3 se a POF é light/diet/orgânico e a TACO não.
  4. "auto": sem penalidade, pontuação ≥ 0,9 e todos os termos essenciais casam (ou a POF lista
     variedades com "ETC", ex.: "FEIJAO (PRETO, MULATINHO, ROXO, ROSINHA, ETC)");
     itens "NAO ESPECIFICADO" da POF ficam sempre em "revisar".
     "revisar": pontuação ≥ 0,7; abaixo disso, sem vínculo (sem medidas da POF).

Só vínculos "auto" e "manual" geram medidas para o app; "revisar" aguarda nutricionista (mudar
para "manual" ou "rejeitado"). Linhas com status "manual" ou "rejeitado" já existentes no arquivo de vínculo são preservadas
(curadoria humana prevalece sobre as regras). Toda medida gerada cita a POF 2008-2009.
"""
import csv
import os
import sys
import unicodedata
from collections import OrderedDict

STOP = {"de", "da", "do", "das", "dos", "e", "com", "sem", "em", "a", "o", "ao", "para", "tipo", "nao", "especificado", "especificada", "qualquer", "sabor", "no", "na", "varejo"}
ESTADOS = {
    "cru": "CRU", "crua": "CRU", "cozido": "COZIDO", "cozida": "COZIDO", "frito": "FRITO", "frita": "FRITO",
    "assado": "ASSADO", "assada": "ASSADO", "grelhado": "GRELHADO", "grelhada": "GRELHADO",
    "refogado": "REFOGADO", "refogada": "REFOGADO", "ensopado": "ENSOPADO", "ensopada": "ENSOPADO",
    "empanado": "EMPANADO", "empanada": "EMPANADO", "milanesa": "EMPANADO",
}
SINONIMOS = {
    "porco": {"suino", "suina", "porco", "lombo", "pernil", "bisteca", "toucinho"},
    "carne": {"carne", "bovina", "bovino", "boi", "file", "alcatra", "patinho", "musculo", "acem", "picanha", "contrafile", "costela", "fraldinha", "maminha", "cupim", "lagarto", "coxao"},
    "frango": {"frango", "galinha"},
    "pescado": {"peixe", "pescada", "merluza", "sardinha", "atum", "corvina", "tilapia", "bacalhau"},
    "feijao": {"feijao"},
}
LEVES = {"light", "diet", "organico", "organica", "zero"}


def norm(s):
    s = "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn")
    for ch in ",()/-.*%":
        s = s.replace(ch, " ")
    return s.split()


def prep_da_pof(desc):
    d = desc.upper()
    for k in ["CRU", "COZIDO", "FRITO", "ASSADO", "GRELHADO", "REFOGADO", "ENSOPADO", "EMPANADO"]:
        if d.startswith(k):
            return k
    return "NA" if d.startswith("NAO SE APLICA") else "OUTRO"


def termos_taco(nome):
    ts = [t for t in norm(nome) if t not in STOP]
    estado = next((ESTADOS[t] for t in ts if t in ESTADOS), None)
    return [t for t in ts if t not in ESTADOS], estado


PROCESSADOS = {"extrato", "pure", "doce", "pasta", "suco", "polpa", "conserva", "enlatado", "enlatada",
               "po", "farinha", "molho", "geleia", "congelada", "congelado", "desidratada", "desidratado",
               "seco", "seca", "defumado", "defumada", "salgado", "salgada", "vitamina", "sopa", "creme",
               "biscoito", "bolo", "pao", "torta", "sorvete", "iogurte", "cristalizada", "calda", "oleo",
               "integral", "desnatado", "semidesnatado", "moido", "moida", "mingau", "refresco",
               "refrigerante", "bebida", "achocolatado", "broto", "condensado", "fermentado"}
# Categorias da TACO cujo alimento "cru" quase nunca é consumido assim: a medida "não se aplica"
# da POF refere-se ao alimento pronto e não serve para o cru.
COZINHAR_ANTES = ("Cereais", "Leguminosas", "Carnes", "Pescados", "Ovos")
SUAVES = {"gordura", "pele", "osso", "inteiro", "inteira", "polpa", "tipo", "1", "2", "comum"}


def termos_pof(desc):
    """Separa termos principais dos alternativos entre parênteses: "FEIJAO (PRETO, ROXO, ETC)"
    é um item genérico que vale para qualquer variedade de feijão."""
    principal, _, resto = desc.partition("(")
    alternativos = set(norm(resto)) - STOP
    lista = "etc" in alternativos
    nao_especificado = bool({"especificado", "especificada"} & set(norm(desc)))
    return norm(principal), alternativos, (lista, nao_especificado)


def pontuar(taco_ts, estado, pof, pof_prep, categoria=""):
    """Devolve (pontuação, exato). `exato` = todos os termos casam e não há penalidade."""
    pof_ts, alternativos, (lista, nao_especificado) = pof
    generico = lista or nao_especificado
    if not taco_ts:
        return 0.0, False
    nucleo = taco_ts[0]
    alvos = SINONIMOS.get(nucleo, {nucleo})
    pof_set = set(pof_ts) | alternativos
    if not alvos & set(pof_ts):
        return 0.0, False
    faltam = [t for t in taco_ts[1:] if t not in pof_set]
    sobra = [t for t in set(pof_ts) if t not in taco_ts and t not in alvos and t not in STOP]
    # Item genérico da POF (lista de variedades/"etc"): variedade ausente pesa pouco.
    peso_falta = 0.2 if generico else 0.4
    casados = len([t for t in taco_ts[1:] if t in pof_set])
    score = (1.0 - sum(0.1 if t in SUAVES else peso_falta for t in faltam) - 0.1 * len(sobra)
             + 0.05 * casados)  # desempate: prefere o item da POF que casa mais termos
    penal = 0
    proc_taco, proc_pof = PROCESSADOS & set(taco_ts), PROCESSADOS & set(pof_ts)
    if proc_taco != proc_pof:
        penal += 0.5 * len(proc_taco ^ proc_pof)
    if estado == "CRU" and pof_prep == "NA" and categoria.startswith(COZINHAR_ANTES):
        penal += 0.5
    elif pof_prep == "NA" or (estado and pof_prep == estado) or (estado is None and pof_prep == "CRU"):
        score += 0.2
    elif estado and pof_prep != estado:
        penal += 0.3
    elif estado is None:
        penal += 0.2  # TACO sem estado (produto pronto) x POF com preparação específica
    if LEVES & pof_set and not LEVES & set(taco_ts):
        penal += 0.3
    score -= penal
    exato = penal == 0 and not nao_especificado and (lista or not [t for t in faltam if t not in SUAVES])
    return round(score, 3), exato


def ler(path):
    with open(path, encoding="utf-8") as fh:
        return list(csv.DictReader(fh, delimiter=";"))


ACENTOS = {"cafe": "café", "cha": "chá", "xicara": "xícara", "porcao": "porção", "medio": "médio",
           "pedaco": "pedaço", "file": "filé", "requeijao": "requeijão", "taca": "taça",
           "cafezinho": "cafezinho", "agua": "água", "pao": "pão", "limao": "limão", "faca": "faca",
           "concha": "concha", "colher": "colher", "unidade": "unidade"}


def rotulo(desc):
    """Rótulo legível: minúsculas, com acentos restaurados nas palavras comuns da POF."""
    palavras = [ACENTOS.get(p, p) for p in desc.strip().lower().split(" ")]
    d = " ".join(palavras)
    return d[:1].upper() + d[1:]


def main(taco_csv, pof_csv, vinculo_csv, medidas_csv):
    taco = ler(taco_csv)
    pof = ler(pof_csv)
    pares = OrderedDict()
    for r in pof:
        k = (r["pof_codigo"], r["preparacao_codigo"])
        pares.setdefault(k, {"desc": r["pof_descricao"], "prep": r["preparacao_descricao"], "medidas": []})
        pares[k]["medidas"].append(r)
    pof_idx = {k: (termos_pof(v["desc"]), prep_da_pof(v["prep"])) for k, v in pares.items()}

    humanos = {}
    if os.path.exists(vinculo_csv):
        for r in ler(vinculo_csv):
            if r.get("status") in ("manual", "rejeitado"):
                humanos[r["taco_codigo"]] = r

    vinculos = []
    for t in taco:
        code = t["numero"]
        if code in humanos:
            vinculos.append(humanos[code])
            continue
        ts, estado = termos_taco(t["descricao"])
        melhor, melhor_k, exato = 0.0, None, False
        for k, (pts, pprep) in pof_idx.items():
            s, ex = pontuar(ts, estado, pts, pprep, t.get("categoria", ""))
            if s > melhor:
                melhor, melhor_k, exato = s, k, ex
        if melhor_k is None or melhor < 0.7:
            continue
        p = pares[melhor_k]
        vinculos.append({
            "taco_codigo": code, "taco_descricao": t["descricao"],
            "pof_codigo": melhor_k[0], "pof_descricao": p["desc"],
            "preparacao_codigo": melhor_k[1], "preparacao_descricao": p["prep"],
            "pontuacao": f"{melhor:.2f}", "status": "auto" if exato and melhor >= 0.9 else "revisar",
        })

    campos = ["taco_codigo", "taco_descricao", "pof_codigo", "pof_descricao", "preparacao_codigo",
              "preparacao_descricao", "pontuacao", "status"]
    with open(vinculo_csv, "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=campos, delimiter=";", extrasaction="ignore")
        w.writeheader()
        w.writerows(vinculos)

    saida = []
    for v in vinculos:
        if v["status"] not in ("auto", "manual"):
            continue  # "revisar" e "rejeitado" não entram no app até revisão humana
        p = pares.get((v["pof_codigo"], v["preparacao_codigo"]))
        if not p:
            continue
        vistos, partes = set(), []
        for m in p["medidas"]:
            lab = rotulo(m["medida_descricao"])
            if lab in vistos or "|" in lab or "=" in lab:
                continue
            vistos.add(lab)
            g = float(m["gramas"])
            if g > 0:
                partes.append(f"{lab}={g:g}")
        if partes:
            saida.append({"code": v["taco_codigo"], "measures": "|".join(partes),
                          "origem": f"POF 2008-2009 {v['pof_codigo']}/{v['preparacao_codigo']} ({v['status']})"})
    with open(medidas_csv, "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=["code", "measures", "origem"], delimiter=";")
        w.writeheader()
        w.writerows(saida)
    st = {}
    for v in vinculos:
        st[v["status"]] = st.get(v["status"], 0) + 1
    print(f"TACO: {len(taco)} alimentos; vinculados: {len(vinculos)} {st}; com medidas: {len(saida)}.")


if __name__ == "__main__":
    main(*sys.argv[1:5])
