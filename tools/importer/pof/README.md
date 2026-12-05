# Medidas caseiras da POF 2008-2009 (IBGE) no NutraBem

**Fonte:** IBGE. _Pesquisa de orçamentos familiares 2008-2009: tabela de medidas referidas para os
alimentos consumidos no Brasil_. Rio de Janeiro: IBGE, 2011. 540 p. ISBN 978-85-240-4196-9.
Coordenação de Trabalho e Rendimento.

| Item                           | Valor                                                                                                                                                         |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Arquivo original               | `tabelamedidas_bd.zip` → `tabelamedidas_bd.xls` (aba "Tab_Medidas Caseiras")                                                                                  |
| Origem                         | https://ftp.ibge.gov.br/Orcamentos_Familiares/Pesquisa_de_Orcamentos_Familiares_2008_2009/Tabela_de_Medidas_Referidas_para_os_Alimentos_Consumidos_no_Brasil/ |
| Última modificação no servidor | 17/08/2016                                                                                                                                                    |
| SHA-256 do zip                 | `3d0ff06acf0b55c22a621f57e6fb218d4505af204ed2be1571bfbe02fbab17c9` (439.331 bytes)                                                                            |
| Acesso                         | 05/12/2026                                                                                                                                                    |
| Uso                            | Dado público do IBGE, com citação da fonte.                                                                                                                   |

As medidas compiladas pelo IBGE vêm de 15 referências (Pinheiro et al., 2004; Guia Alimentar 2006;
Philippi, 2008; Fisberg & Villar, 2002; rótulos etc.), listadas em `pof-2008-2009-fontes.csv`; a
coluna `fonte_codigo` de cada medida aponta para a referência original.

## Pipeline reprodutível

```bash
# 1. Planilha oficial → CSV (remove só as conversões de unidade: grama, quilo, mililitro, litro)
python3 -I pof_medidas_xls_para_csv.py tabelamedidas_bd.xls pof-2008-2009-medidas.csv pof-2008-2009-fontes.csv
# 2. Vínculo POF ↔ TACO por regras + medidas por alimento TACO
python3 -I vincular_pof_taco.py ../taco/taco-4ed.csv pof-2008-2009-medidas.csv vinculo-pof-taco.csv medidas-taco-pof.csv
# 3. Reimportar a TACO com as medidas (na pasta tools/importer)
pnpm exec tsx src/cli.ts --composicao taco/taco-4ed.csv --mapeamento taco/mapeamento-taco.json \
  --curadoria taco/curadoria-taco.csv --tabela TACO --versao 4a-edicao-2011 \
  --medidas pof/medidas-taco-pof.csv --fonte-medidas "POF 2008-2009" --prefixo-medidas pof \
  --saida ../../apps/web/src/data/taco-4ed.json
```

## Resultado

- 7.772 medidas caseiras de 1.120 alimentos (1.970 combinações alimento × preparação).
- A POF usa códigos e descrições próprios, sem correspondência oficial com a TACO. O vínculo é feito
  por regras textuais explícitas (`vincular_pof_taco.py`), com pontuação e status por linha em
  `vinculo-pof-taco.csv`:
  - `auto` (184): todos os termos essenciais casam e a preparação coincide. **Só estes entram no app.**
  - `revisar` (188): vínculo provável, mas incerto (ex.: corte de carne → "FILÉ NÃO ESPECIFICADO").
    Uma nutricionista pode mudar o status para `manual` (entra no app) ou `rejeitado`; essas linhas
    são preservadas quando o script roda de novo.
  - 216 alimentos da TACO ficaram sem vínculo e continuam só com gramas.
- No app, cada medida mostra a origem ("· POF 2008-2009") e tem id estável (`pof-colher-de-sopa`).
- Cuidados: a medida "não se aplica" da POF descreve o alimento como consumido; por isso alimentos
  crus que normalmente são cozidos (arroz, feijão, carnes) não herdam essas medidas.
