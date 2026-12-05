#!/usr/bin/env python3
"""
Gera um RASCUNHO de curadoria (grupos do IQD-R e Gord_AA) para os alimentos da TACO por regras
explícitas e auditáveis. Cada linha traz a regra aplicada e `status`:
  - "regra": classificação direta pela categoria/nome (baixo risco);
  - "revisar": preparação mista, produto industrializado ou Gord_AA estimado — exige revisão
    por nutricionista antes de uso em pesquisa.

Uso: python3 -I curadoria_regras.py <taco.csv> <curadoria-taco.csv>

Referências das regras: Previdelli et al., 2011 (IQD-R): cereais totais incluem raízes e
tubérculos; leite inclui bebidas à base de soja; óleos incluem oleaginosas e gordura de peixe;
Gord_AA = energia de gordura sólida, álcool e açúcar de adição.
"""
import csv
import sys
import unicodedata


def norm(s):
    return "".join(c for c in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(c) != "Mn")


def f(v):
    try:
        return float(v.replace(",", "."))
    except (ValueError, AttributeError):
        return 0.0


VDO = [  # verde-escuros e alaranjados
    "abobora", "cenoura", "couve, manteiga", "espinafre", "brocolis", "agriao", "rucula", "almeirao",
    "mostarda", "taioba", "serralha", "chicoria", "catalonha", "salsa", "cebolinha", "coentro",
    "alfavaca", "manjericao", "caruru", "acelga", "batata, doce", "quibebe",
]
RAIZES = ["batata", "mandioca", "inhame", "cara,", "fecula", "polvilho", "farinha, de", "nhoque", "pupunha", "pinhao"]
SOLID_FAT = ["manteiga", "margarina", "creme de leite", "chantilly", "banha", "toucinho", "bacon"]
SWEET = ["doce", "calda", "goiabada", "marmelada", "geleia", "cristalizad", "xarope", "concentrado"]


def row(code, allocations, sofaas=None, status="regra"):
    return {"code": code, "allocations": allocations, "sofaas_kcal": sofaas, "status": status}


def alloc(*parts):
    return "|".join(f"{g}:{round(s, 4)}:{why}" for g, s, why in parts if s > 0)


def mark_review(o):
    if o["status"] == "revisar" and o["allocations"]:
        o["allocations"] = "|".join(p + " (classificação em revisão)" for p in o["allocations"].split("|"))
    return o


def carb_share(kcal, carb):
    return min(1.0, max(0.0, (carb * 4) / kcal)) if kcal > 0 else 0.0


def classify(r):
    code, name, cat = r["numero"], r["descricao"], r["categoria"]
    n = norm(name)
    kcal, carb, sat = f(r["energia_kcal"]), f(r["carboidrato_g"]), f(r["saturados_g"])
    cs = carb_share(kcal, carb)
    all_kcal = round(kcal, 1)

    if cat == "Produtos açucarados" or any(k in n for k in ["acucar", "melado", "rapadura", "mel, de abelha", "glicose"]):
        return row(code, "", all_kcal, "regra" if "acucar" in n or "mel" in n else "revisar")
    if cat.startswith("Bebidas"):
        if "refrigerante" in n or "isotonica" in n:
            return row(code, "", all_kcal)
        if any(k in n for k in ["aguardente", "cerveja", "vinho"]):
            return row(code, "", all_kcal, "revisar")  # energia ≈ álcool (+ carboidrato)
        if "caldo de" in n:
            return row(code, "", all_kcal, "revisar")
        return row(code, "")  # café, chás, água de coco
    if any(n.startswith(k) for k in SOLID_FAT):
        return row(code, "", all_kcal)
    if cat == "Gorduras e óleos":
        status = "revisar" if "dende" in n or "babacu" in n else "regra"  # óleos ricos em saturada
        return row(code, alloc(("OLEO_OLEAGINOSA", 1, "Óleo vegetal: componente Óleos do IQD-R.")), 0, status)
    if cat == "Nozes e sementes" or "amendoim" in n and "pacoca" not in n and "moleque" not in n:
        if "farinha, de mesocarpo" in n:
            return row(code, alloc(("CEREAL_RAIZ_TUBERCULO", 1, "Farinha amilácea de babaçu.")), 0, "revisar")
        if "pinhao" in n or "pupunha" in n:
            return row(code, alloc(("CEREAL_RAIZ_TUBERCULO", 1, "Semente/fruto amiláceo: grupo dos cereais, raízes e tubérculos.")), 0, "revisar")
        return row(code, alloc(("OLEO_OLEAGINOSA", 1, "Oleaginosa: o IQD-R conta oleaginosas no componente Óleos.")), 0)
    if cat == "Leguminosas e derivados":
        if "extrato soluvel" in n:
            return row(code, alloc(("LEITE_DERIVADOS", 1, "Bebida à base de soja: o IQD-R a inclui em Leite e derivados.")), 0)
        if "pacoca" in n or "moleque" in n:
            return row(code, alloc(("OLEO_OLEAGINOSA", 1 - cs, "Fração de amendoim (energia não glicídica).")), round(kcal * cs, 1), "revisar")
        if "ervilha" in n and "vagem" in n:
            return row(code, alloc(("HORTALICA_OUTRA", 1, "Ervilha em vagem consumida como hortaliça.")), 0, "revisar")
        return row(code, alloc(("LEGUMINOSA", 1, "Leguminosa: completa Carnes e o excedente conta como vegetal (IQD-R).")), 0)
    if cat in ("Carnes e derivados", "Pescados e frutos do mar", "Ovos e derivados"):
        processed = any(k in n for k in ["linguica", "salsicha", "mortadela", "salame", "presunto", "hamburguer", "apresuntado", "empanad", "nugget", "croquete", "quibe", "kibe", "frito", "a milanesa"])
        if cs > 0.1:
            return row(code, alloc(("CARNE_OVO", 1 - cs, "Fração proteica/lipídica: carnes e ovos."), ("CEREAL_RAIZ_TUBERCULO", cs, "Fração de carboidrato (empanado/farinha).")), None, "revisar")
        return row(code, alloc(("CARNE_OVO", 1, "Carne, pescado ou ovo.")), None, "revisar" if processed else "regra")
    if cat == "Leite e derivados":
        if any(k in n for k in ["sabor", "bebida lactea", "achocolatado", "condensado", "petit suisse"]):
            return row(code, alloc(("LEITE_DERIVADOS", 1 - cs, "Fração láctea."),), round(kcal * cs, 1), "revisar")
        if "requeijao" in n:
            return row(code, alloc(("LEITE_DERIVADOS", 1, "Derivado de leite.")), None, "revisar")
        return row(code, alloc(("LEITE_DERIVADOS", 1, "Leite ou derivado.")), 0)
    if cat == "Frutas e derivados":
        if any(k in n for k in SWEET) or "envasado" in n:
            return row(code, "", all_kcal, "revisar")
        if "suco" in n or "polpa" in n:
            return row(code, alloc(("SUCO_FRUTA_NATURAL", 1, "Suco ou polpa: conta em Frutas totais, não em Frutas integrais.")), 0)
        return row(code, alloc(("FRUTA_INTEIRA", 1, "Fruta in natura: Frutas totais e Frutas integrais.")), 0)
    if cat.startswith("Verduras"):
        if "biscoito" in n or "pao, de queijo" in n or "chips" in n or "frita" in n or "farofa" in n:
            return row(code, alloc(("CEREAL_RAIZ_TUBERCULO", cs, "Fração amilácea (raiz/tubérculo).")), None, "revisar")
        if any(k in n for k in RAIZES):
            return row(code, alloc(("CEREAL_RAIZ_TUBERCULO", 1, "Raiz ou tubérculo: o IQD-R os inclui em Cereais totais.")), 0)
        if any(k in n for k in VDO):
            return row(code, alloc(("HORTALICA_VERDE_ESCURA_ALARANJADA", 1, "Hortaliça verde-escura ou alaranjada.")), 0)
        if "feijao, broto" in n:
            return row(code, alloc(("HORTALICA_OUTRA", 1, "Broto consumido como hortaliça.")), 0)
        return row(code, alloc(("HORTALICA_OUTRA", 1, "Outras hortaliças.")), 0, "revisar" if "molho" in n or "extrato" in n else "regra")
    if cat == "Cereais e derivados":
        whole = any(k in n for k in ["integral", "aveia", "centeio"])
        group = "CEREAL_INTEGRAL" if whole else "CEREAL_RAIZ_TUBERCULO"
        why = "Cereal integral." if whole else "Cereal refinado ou derivado."
        mixed = any(k in n for k in ["biscoito", "bolo", "pastel", "pipoca", "canjica, com leite", "curau", "farinha, lactea", "cereal matinal, milho, acucar", "mingau", "instantaneo"])
        if mixed:
            return row(code, alloc((group, cs, f"{why} Só a fração de carboidrato.")), None, "revisar")
        return row(code, alloc((group, 1, why)), 0)
    if cat == "Miscelâneas":
        if "azeitona" in n:
            return row(code, alloc(("OLEO_OLEAGINOSA", 1, "Azeitona: fonte de gordura insaturada.")), 0, "revisar")
        if "gelatina" in n:
            return row(code, "", all_kcal, "revisar")
        return row(code, "", 0)
    if cat == "Outros alimentos industrializados":
        if "maionese" in n:
            return row(code, alloc(("OLEO_OLEAGINOSA", 1, "Maionese à base de óleo vegetal.")), 0, "revisar")
        if "leite, de coco" in n:
            return row(code, "", all_kcal, "revisar")
        return row(code, "", None, "revisar")
    if cat == "Alimentos preparados":
        main = (
            "LEGUMINOSA" if any(k in n for k in ["feij", "acaraje", "baiao"]) else
            "CARNE_OVO" if any(k in n for k in ["carne", "frango", "camarao", "bife", "barreado", "dobradinha", "sarapatel", "vaca", "salpicao", "vatapa"]) else
            "HORTALICA_OUTRA" if any(k in n for k in ["salada", "cuxa", "charuto", "tucupi", "manicoba"]) else
            "HORTALICA_VERDE_ESCURA_ALARANJADA" if "quibebe" in n else
            "CEREAL_RAIZ_TUBERCULO"
        )
        return row(code, alloc((main, 1, "Preparação mista: grupo do ingrediente principal (rascunho).")), None, "revisar")
    return row(code, "", None, "revisar")


def main(src, dst):
    with open(src, encoding="utf-8") as fh:
        rows = list(csv.DictReader(fh, delimiter=";"))
    out = [mark_review(classify(r)) for r in rows]
    with open(dst, "w", encoding="utf-8", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=["code", "allocations", "sofaas_kcal", "density_g_ml", "measures", "status"], delimiter=";")
        w.writeheader()
        for o in out:
            w.writerow({**o, "sofaas_kcal": "" if o["sofaas_kcal"] is None else str(o["sofaas_kcal"]).replace(".", ","), "density_g_ml": "", "measures": ""})
    revisar = sum(1 for o in out if o["status"] == "revisar")
    print(f"{len(out)} linhas de curadoria; {revisar} marcadas para revisão")


if __name__ == "__main__":
    main(*sys.argv[1:3])
