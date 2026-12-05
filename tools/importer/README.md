# Importador de tabelas de composição

Os arquivos em `examples/` são **sintéticos**. A curadoria (`allocations`, `sofaas_kcal`,
densidade, medidas) é responsabilidade técnica: TACO/TBCA não trazem grupos do IQD nem Gord_AA.

Formato de `allocations`: `GRUPO:fração:justificativa|GRUPO:fração:justificativa`
(grupos em `packages/core/src/nutrition/types.ts`). `measures`: `rótulo=gramas|rótulo=gramas`.

Células: `Tr` (traço) = 0; `NA`, vazio, `*`, `-` = não analisado (relatado como problema).

## Fontes já tratadas

- `taco/`: TACO 4ª ed. (composição + curadoria do IQD-R), versionada (licença permite com citação).
- `pof/`: medidas caseiras da POF 2008-2009 (IBGE), vinculadas à TACO por regras auditáveis.
- `tbca/`: importador da TBCA 7.3 pronto, **sem dados** (termos proíbem reprodução).

Cada fonte guarda referência completa, versão e SHA-256 do arquivo de origem; o app exibe essas
informações em Relatórios (`apps/web/src/data/fontes.ts`).
