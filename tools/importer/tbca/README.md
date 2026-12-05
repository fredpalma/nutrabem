# TBCA (USP/FoRC) no NutraBem — importador pronto, sem dados

**Fonte:** Tabela Brasileira de Composição de Alimentos (TBCA). Universidade de São Paulo (USP).
Food Research Center (FoRC). Versão 7.3. São Paulo, 2025. Disponível em: http://www.fcf.usp.br/tbca.

## Por que os dados não estão no repositório

Termos de uso publicados em https://www.tbca.net.br/ (consultados em 05/12/2026):

- a divulgação de dados é estimulada **sem fins comerciais**, citando a fonte;
- para fins comerciais é preciso **contatar os coordenadores** (tbca.contato@usp.br);
- **não é permitida a reprodução total ou parcial** do material, nem sua alteração;
- não há download em lote; as páginas de alimento usam endereços cifrados.

Decisão (Fred, 05/12/2026): deixar a TBCA para depois. Nenhum dado da TBCA é versionado e o app
não carrega a TBCA. Para usar no futuro, obter autorização formal dos coordenadores e, com ela,
colocar os arquivos em `tbca/dados/` (ignorado pelo Git).

## O que já está pronto

- `tbca_paginas_para_csv.py`: lê páginas de alimento da TBCA 7.x salvas em HTML (tabela
  "Componente / Unidades / Valor por 100g / medidas caseiras") e gera um CSV com nutrientes,
  **açúcar de adição, gordura de adição, sal de adição, álcool** e medidas caseiras em gramas.
- `curadoria_regras_tbca.py`: rascunho de curadoria. Diferente da TACO, a TBCA permite calcular o
  Gord_AA a partir de açúcar de adição (×4), álcool (×7) e gordura sólida de adição (×9).
- `mapeamento-tbca.json`: colunas → `@nutrabem/core`.
- `exemplo/pagina-sintetica.html`: página **sintética** (valores inventados) para testar o fluxo.

```bash
python3 -I tbca_paginas_para_csv.py exemplo /tmp/tbca.csv
python3 -I curadoria_regras_tbca.py /tmp/tbca.csv /tmp/curadoria-tbca.csv
pnpm exec tsx src/cli.ts --composicao /tmp/tbca.csv --mapeamento tbca/mapeamento-tbca.json \
  --curadoria /tmp/curadoria-tbca.csv --tabela TBCA --versao 7.3 --saida /tmp/tbca.json
```
