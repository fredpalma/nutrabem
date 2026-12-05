# Importador de tabelas de composição

Os arquivos em `examples/` são **sintéticos**. A curadoria (`allocations`, `sofaas_kcal`,
densidade, medidas) é responsabilidade técnica: TACO/TBCA não trazem grupos do IQD nem Gord_AA.

Formato de `allocations`: `GRUPO:fração:justificativa|GRUPO:fração:justificativa`
(grupos em `packages/core/src/nutrition/types.ts`). `measures`: `rótulo=gramas|rótulo=gramas`.

Células: `Tr` (traço) = 0; `NA`, vazio, `*`, `-` = não analisado (relatado como problema).
