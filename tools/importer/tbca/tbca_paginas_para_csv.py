#!/usr/bin/env python3
"""
Converte páginas de alimento da TBCA (layout "Composição de Alimentos (Em Medidas Caseiras)",
versão 7.x) salvas em HTML em um CSV no formato do importador do NutraBem.

Uso: python3 -I tbca_paginas_para_csv.py <pasta-com-html> <saida.csv>

ATENÇÃO (termos de uso da TBCA): "Não é permitida a reprodução total ou parcial do material" e o
uso comercial exige contato com os coordenadores. Por isso os dados da TBCA NÃO são versionados:
coloque os arquivos em tools/importer/tbca/dados/ (ignorado pelo Git) somente com autorização.
Este script não acessa a internet.

Saída (;): codigo;descricao;grupo;tipo;energia_kcal;proteina_g;carboidrato_total_g;lipidios_g;
saturados_g;fibra_g;sodio_mg;alcool_g;acucar_adicao_g;gordura_adicao_g;sal_adicao_g;medidas
`medidas` = "Rótulo=gramas|..." a partir dos cabeçalhos "Colher sopa cheia (45 g)".
"""
import csv
import html.parser
import os
import re
import sys

COMPONENTES = {
    ("energia", "kcal"): "energia_kcal",
    ("proteína", "g"): "proteina_g",
    ("carboidrato total", "g"): "carboidrato_total_g",
    ("lipídios", "g"): "lipidios_g",
    ("ácidos graxos saturados", "g"): "saturados_g",
    ("fibra alimentar", "g"): "fibra_g",
    ("sódio", "mg"): "sodio_mg",
    ("álcool", "g"): "alcool_g",
    ("açúcar de adição", "g"): "acucar_adicao_g",
    ("gordura de adição", "g"): "gordura_adicao_g",
    ("sal de adição", "g"): "sal_adicao_g",
}
CAMPOS = ["codigo", "descricao", "grupo", "tipo", *COMPONENTES.values(), "medidas"]
MEDIDA = re.compile(r"^(?P<rotulo>.+?)\s*\((?P<qtd>[\d.,]+)\s*(?P<un>g|mL)\)\s*$")


class Pagina(html.parser.HTMLParser):
    def __init__(self):
        super().__init__()
        self.linhas, self._linha, self._celula, self.texto = [], None, None, []

    def handle_starttag(self, tag, attrs):
        if tag == "tr":
            self._linha = []
        elif tag in ("td", "th") and self._linha is not None:
            self._celula = []

    def handle_endtag(self, tag):
        if tag in ("td", "th") and self._celula is not None:
            self._linha.append(" ".join("".join(self._celula).split()))
            self._celula = None
        elif tag == "tr" and self._linha is not None:
            if self._linha:
                self.linhas.append(self._linha)
            self._linha = None

    def handle_data(self, data):
        if self._celula is not None:
            self._celula.append(data)
        self.texto.append(data)


def campo(texto, rotulo):
    m = re.search(rf"{rotulo}:\s*(.+)", texto)
    return m.group(1).strip() if m else ""


def converter(caminho):
    p = Pagina()
    with open(caminho, encoding="utf-8", errors="replace") as fh:
        p.feed(fh.read())
    texto = "\n".join(t.strip() for t in p.texto if t.strip())
    cab = next((l for l in p.linhas if l and l[0].lower() == "componente"), None)
    if not cab:
        raise ValueError("tabela de componentes não encontrada")
    reg = {
        "codigo": campo(texto, "Código"),
        "descricao": campo(texto, "Descrição"),
        "grupo": campo(texto, "Grupo"),
        "tipo": campo(texto, "Tipo de Alimento"),
    }
    for l in p.linhas:
        if len(l) >= 3:
            chave = (l[0].strip().lower(), l[1].strip())
            if chave in COMPONENTES:
                reg[COMPONENTES[chave]] = l[2]
    medidas = []
    for h in cab[3:]:
        m = MEDIDA.match(h)
        if m and m.group("un") == "g":  # medidas em mL exigem densidade: ficam para a curadoria
            medidas.append(f"{m.group('rotulo').strip()}={m.group('qtd')}")
    reg["medidas"] = "|".join(medidas)
    faltam = [c for c in ("codigo", "descricao", "energia_kcal") if not reg.get(c)]
    if faltam:
        raise ValueError(f"campos ausentes: {', '.join(faltam)}")
    return reg


def main(pasta, saida):
    regs, erros = [], []
    for nome in sorted(os.listdir(pasta)):
        if nome.lower().endswith((".html", ".htm")):
            try:
                regs.append(converter(os.path.join(pasta, nome)))
            except ValueError as e:
                erros.append(f"{nome}: {e}")
    with open(saida, "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=CAMPOS, delimiter=";", extrasaction="ignore")
        w.writeheader()
        w.writerows(regs)
    print(f"{len(regs)} alimentos convertidos; {len(erros)} com erro.")
    for e in erros:
        print("  " + e)


if __name__ == "__main__":
    main(*sys.argv[1:3])
