# TACO 4ª edição no NutraBem

Fonte: NEPA/UNICAMP. **Tabela Brasileira de Composição de Alimentos (TACO)**, 4ª ed. revisada e
ampliada. Campinas: NEPA/UNICAMP, 2011. Licença declarada na obra: "É permitida a reprodução
parcial ou total desta obra, desde que citada a fonte."

## Pipeline reprodutível

```bash
# 1. Texto do PDF oficial → CSV validado (+ relatório de extração)
python3 -I taco_pdf_texto_para_csv.py taco_4_edicao_ampliada_e_revisada.pdf.txt taco-4ed.csv relatorio-extracao.txt
# 2. Rascunho de curadoria por regras (grupos do IQD-R e Gord_AA)
python3 -I curadoria_regras.py taco-4ed.csv curadoria-taco.csv
# 3. Importação para o formato do @nutrabem/core
pnpm --filter @nutrabem/importer exec tsx src/cli.ts --composicao taco/taco-4ed.csv \
  --mapeamento taco/mapeamento-taco.json --curadoria taco/curadoria-taco.csv \
  --tabela TACO --versao 4a-edicao-2011 --saida ../../apps/web/src/data/taco-4ed.json
```

## Extração (588 de 597 alimentos)

O PDF divide cada linha em duas páginas. O script reconstrói as linhas pelo número do alimento e
valida o alinhamento (kJ ≈ 4,184 × kcal; gordura saturada ≤ lipídeos). Ficaram de fora, por falta de
energia na própria TACO ("*" = análises em reavaliação) ou desalinhamento: leite de vaca integral e
desnatado UHT, iogurte sabor abacaxi, coco verde, sal grosso e dietético, cerveja pilsen e duas
margarinas (264, 265). Óleos, fermento químico e tempero à base de sal não têm sódio determinável na
extração. Detalhes em `relatorio-extracao.txt`.

## Curadoria (`curadoria-taco.csv`)

A TACO não classifica alimentos nos grupos do IQD-R nem informa Gord_AA. `curadoria_regras.py` gera
um rascunho por regras explícitas (categoria TACO + palavras-chave), com justificativa por linha:

- `status=regra` (437): classificação direta (ex.: fruta in natura, leguminosa, óleo vegetal).
- `status=revisar` (151): preparações mistas, industrializados, doces de fruta e Gord_AA estimado.
  Aparecem no app como "(classificação em revisão)".

Gord_AA: 100% da energia para açúcares/doces, refrigerantes, bebidas alcoólicas e gorduras sólidas
(manteiga, margarina, creme de leite, toucinho); fração de carboidrato para lácteos adoçados e doces
de amendoim. Para os demais, 0 até revisão. **Antes de uso em pesquisa, a curadoria deve ser revisada
por nutricionista.**
