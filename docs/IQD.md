# IQD-R no NutraBem

Referência: Previdelli ÁN, Andrade SC, Pires MM, Ferreira SRG, Fisberg RM, Marchioni DML.
**Índice de Qualidade da Dieta Revisado para população brasileira.** Rev Saúde Pública
2011;45(4):794-8. doi:[10.1590/S0034-89102011005000035](https://doi.org/10.1590/S0034-89102011005000035)

Parâmetros em código: `packages/core/src/iqd/parameters.ts` (`IQD_R_2011`, versão `2011.1`).

| Componente                                         | Máx. | 0 ponto            | Pontuação máxima         | Intermediário |
| -------------------------------------------------- | ---: | ------------------ | ------------------------ | ------------- |
| Frutas totais¹                                     |    5 | 0                  | ≥ 1,0 porção/1.000 kcal  | proporcional  |
| Frutas integrais²                                  |    5 | 0                  | ≥ 0,5 porção/1.000 kcal  | proporcional  |
| Vegetais totais³                                   |    5 | 0                  | ≥ 1,0 porção/1.000 kcal  | proporcional  |
| Vegetais verde-escuros, alaranjados e leguminosas³ |    5 | 0                  | ≥ 0,5 porção/1.000 kcal  | proporcional  |
| Cereais totais⁴                                    |    5 | 0                  | ≥ 2,0 porções/1.000 kcal | proporcional  |
| Cereais integrais                                  |    5 | 0                  | ≥ 1,0 porção/1.000 kcal  | proporcional  |
| Leite e derivados⁵                                 |   10 | 0                  | ≥ 1,5 porção/1.000 kcal  | proporcional  |
| Carnes, ovos e leguminosas                         |   10 | 0                  | ≥ 1,0 porção/1.000 kcal  | proporcional  |
| Óleos⁶                                             |   10 | 0                  | ≥ 0,5 porção/1.000 kcal  | proporcional  |
| Gordura saturada                                   |   10 | ≥ 15% VET          | ≤ 7% VET                 | 10% VET = 8   |
| Sódio                                              |   10 | ≥ 2,0 g/1.000 kcal | ≤ 0,7 g/1.000 kcal⁷      | 1,0 g = 8     |
| Gord_AA⁸                                           |   20 | ≥ 35% VET          | ≤ 10% VET                | linear        |

¹ inclui sucos naturais · ² exclui sucos · ³ inclui excedente de leguminosas · ⁴ cereais, raízes e
tubérculos · ⁵ inclui bebidas de soja · ⁶ gorduras mono e poli-insaturadas, oleaginosas e óleo de
peixe · ⁸ energia de gordura sólida, álcool e açúcar de adição.

## Incertezas documentadas (parâmetros configuráveis)

1. **⁷ Sódio:** a tabela do artigo traz ≤ 0,7 g/1.000 kcal e o texto de métodos menciona 0,75 g.
   Adotamos 0,7 (tabela). Basta alterar `best.value` em `SODIO` e criar nova versão.
2. **Excedente de leguminosas → vegetais:** o artigo determina a realocação, mas não o fator de
   conversão kcal → porção de vegetal. Adotamos a kcal da porção de leguminosa (55 kcal):
   `legumeRule.legumeExcessKcalPerVegetablePortion`.
3. **kcal por porção:** 1 porção de carnes = 190 kcal é explícito no artigo. Os demais valores
   (cereais 150, frutas 70, hortaliças 15, leguminosas 55, leite 120, óleos 73) seguem a pirâmide
   de Philippi / Guia Alimentar 2006 e **devem ser conferidos na fonte primária** antes de uso em
   pesquisa (marcados no código com nota).
4. **Gord_AA:** TACO/TBCA não trazem este campo diretamente; a fase 2 define o procedimento de
   curadoria (açúcar de adição + gordura sólida + álcool) por alimento.
5. **Interpolação:** entre os pontos de corte, linear (como no HEI-2005, base do IQD-R).

## IQD por período

`computeIqdForPeriod` retorna dois resumos, ambos determinísticos:

- **Consumo agregado (razão das médias):** soma porções e nutrientes de todos os dias com registro e
  divide pela energia total. É o padrão exibido, por aproximar melhor o consumo habitual.
- **Média dos escores diários:** útil para acompanhar variação dia a dia.

Dias sem registro não entram em nenhum dos dois, mas são contados (`daysInPeriod`) para
transparência. Estimar consumo habitual com correção da variabilidade intrapessoal (ex.: método NCI)
está fora do escopo do app e pode ser feito sobre os dados exportados.
