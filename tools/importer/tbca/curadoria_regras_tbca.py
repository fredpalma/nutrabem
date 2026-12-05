#!/usr/bin/env python3
"""
Rascunho de curadoria (grupos do IQD-R e Gord_AA) para alimentos da TBCA, por regras explícitas.

Uso: python3 -I curadoria_regras_tbca.py <tbca.csv> <curadoria-tbca.csv>

Diferença em relação à TACO: a TBCA informa "açúcar de adição", "gordura de adição" e "álcool"
por 100 g, o que permite estimar o Gord_AA (gordura sólida + álcool + açúcar de adição,
Previdelli et al., 2011) sem chute:
  Gord_AA (kcal) = 4 × açúcar de adição + 7 × álcool + 9 × gordura de adição (somente quando o
  nome indica gordura sólida: manteiga, margarina, banha, toucinho, bacon, creme de leite).
Gordura de adição de origem não identificada → status "revisar".

Grupos pela 3ª letra do código TBCA (BRC0001C → C): A cereais, B vegetais, C frutas, D gorduras/óleos,
E pescados, F carnes, G leite, H bebidas, J ovos, K açúcares, T leguminosas, U nozes/sementes.
Preparações (tipo "Preparação"), refeições completas (S), fast food (M), industrializados (R) e
miscelâneas (L) → status "revisar" (alocação mista exige nutricionista).
"""
import csv
import sys
import unicodedata

SOLIDA = ["manteiga", "margarina", "banha", "toucinho", "bacon", "creme de leite", "gordura vegetal hidrogenada"]
VDO = ["abobora", "cenoura", "couve", "espinafre", "brocolis", "agriao", "rucula", "almeirao", "mostarda",
       "taioba", "chicoria", "salsa", "cebolinha", "coentro", "caruru", "acelga", "batata doce", "batata, doce"]
RAIZES = ["batata", "mandioca", "aipim", "macaxeira", "inhame", "cara", "mandioquinha", "farinha de mandioca", "tapioca"]


def norm(s):
    return "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn")


def f(v):
    try:
        return float(str(v).replace(",", "."))
    except ValueError:
        return 0.0  # "tr" (traço) ou vazio


def alloc(grupo, motivo):
    return f"{grupo}:1:{motivo}"


def classificar(r):
    n, letra = norm(r["descricao"]), (r["codigo"][2:3] or "?")  # BRC0001C → "C"
    tipo = norm(r.get("tipo", ""))
    acucar, alcool, gord = f(r["acucar_adicao_g"]), f(r["alcool_g"]), f(r["gordura_adicao_g"])
    solida = any(k in n for k in SOLIDA)
    sofaas = 4 * acucar + 7 * alcool + (9 * gord if solida else 0)
    revisar = "preparacao" in tipo or letra in "SMRLN" or (gord > 0 and not solida and letra != "D")

    if letra == "C":
        g = alloc("SUCO_FRUTA_NATURAL", "Suco de fruta.") if "suco" in n else alloc("FRUTA_INTEIRA", "Fruta.")
    elif letra == "B":
        if any(k in n for k in RAIZES):
            g = alloc("CEREAL_RAIZ_TUBERCULO", "Raiz ou tubérculo.")
        elif any(k in n for k in VDO):
            g = alloc("HORTALICA_VERDE_ESCURA_ALARANJADA", "Hortaliça verde-escura ou alaranjada.")
        else:
            g = alloc("HORTALICA_OUTRA", "Outra hortaliça.")
    elif letra == "A":
        g = alloc("CEREAL_INTEGRAL" if "integral" in n else "CEREAL_RAIZ_TUBERCULO", "Cereal ou derivado.")
    elif letra == "T":
        g = alloc("LEGUMINOSA", "Leguminosa.")
    elif letra in "EFJ":
        g = alloc("CARNE_OVO", "Carne, pescado ou ovo.")
    elif letra == "G":
        g = "" if solida else alloc("LEITE_DERIVADOS", "Leite ou derivado.")
    elif letra == "U":
        g = alloc("OLEO_OLEAGINOSA", "Oleaginosa (componente Óleos do IQD-R).")
    elif letra == "D":
        g = "" if solida else alloc("OLEO_OLEAGINOSA", "Óleo vegetal.")
    else:  # açúcares (K), bebidas (H) e demais: sem grupo; energia relevante vai para Gord_AA
        g = ""
    if revisar and g:
        g += " (classificação em revisão)"
    return {"code": r["codigo"], "allocations": g, "sofaas_kcal": f"{sofaas:.1f}", "density_g_ml": "",
            "measures": r.get("medidas", ""), "status": "revisar" if revisar else "regra"}


def main(entrada, saida):
    with open(entrada, encoding="utf-8") as fh:
        regs = [classificar(r) for r in csv.DictReader(fh, delimiter=";")]
    with open(saida, "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=list(regs[0].keys()) if regs else ["code"], delimiter=";")
        w.writeheader()
        w.writerows(regs)
    print(f"{len(regs)} linhas de curadoria; {sum(r['status'] == 'revisar' for r in regs)} para revisar.")


if __name__ == "__main__":
    main(*sys.argv[1:3])
