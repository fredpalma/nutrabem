#!/usr/bin/env python3
"""
Converte a planilha oficial do IBGE "Tabela de Medidas Referidas para os Alimentos Consumidos no
Brasil" (POF 2008-2009, arquivo tabelamedidas_bd.xls, dentro de tabelamedidas_bd.zip) em CSV.

Uso: python3 -I pof_medidas_xls_para_csv.py <tabelamedidas_bd.xls> <saida-medidas.csv> <saida-fontes.csv>

- Mantém todas as colunas originais (códigos e descrições do IBGE), sem alterar valores.
- Remove apenas linhas de conversão de unidade (GRAMA, QUILO, MILILITRO, LITRO), que não são
  medidas caseiras, e a linha de rodapé "Fonte: ...".
- Corrige o erro de digitação "CROZIDO(A)" → "COZIDO(A)" na descrição da preparação (o código é
  preservado).
Requer: xlrd (leitura de .xls).
"""
import csv
import sys

import xlrd

UNIDADES = {"GRAMA", "QUILO", "MILILITRO", "LITRO"}
COLS = [
    "pof_codigo", "pof_descricao", "preparacao_codigo", "preparacao_descricao", "medida_codigo",
    "medida_descricao", "medida_padrao_codigo", "medida_padrao_descricao", "gramas",
    "fonte_codigo", "descricao_na_fonte",
]


def cell(v):
    if isinstance(v, float) and v.is_integer():
        return str(int(v))
    if isinstance(v, float):
        return repr(v)
    return " ".join(str(v).split())


def main(xls, out_medidas, out_fontes):
    wb = xlrd.open_workbook(xls)
    sh = wb.sheet_by_index(0)
    rows, removidas = [], 0
    for r in range(sh.nrows):
        v = sh.row_values(r)
        if not isinstance(v[0], float):
            continue  # cabeçalho, linhas vazias e rodapé
        rec = dict(zip(COLS, (cell(x) for x in v)))
        if rec["medida_descricao"] in UNIDADES:
            removidas += 1
            continue
        rec["preparacao_descricao"] = rec["preparacao_descricao"].replace("CROZIDO", "COZIDO")
        rows.append(rec)
    with open(out_medidas, "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=COLS, delimiter=";")
        w.writeheader()
        w.writerows(rows)

    fs = wb.sheet_by_index(1)
    fontes = []
    for r in range(fs.nrows):
        v = fs.row_values(r)
        if isinstance(v[0], float):
            fontes.append({"fonte_codigo": cell(v[0]), "referencia": cell(v[2] or v[1])})
    with open(out_fontes, "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=["fonte_codigo", "referencia"], delimiter=";")
        w.writeheader()
        w.writerows(fontes)
    print(f"{len(rows)} medidas caseiras ({removidas} conversões de unidade removidas); {len(fontes)} fontes.")


if __name__ == "__main__":
    main(*sys.argv[1:4])
