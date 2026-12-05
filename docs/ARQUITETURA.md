# Arquitetura do NutraBem

## Visão geral

```
packages/core   Domínio puro (TypeScript estrito, zero dependências)
                ├─ nutrition/     tipos, g/ml/medida → g, nutrientes, porções
                ├─ iqd/           parâmetros versionados + motor IQD-R
                └─ anthropometry/ IMC (OMS/Lipschitz) e energia (Mifflin-St Jeor)
packages/db     Modelo de dados Prisma/PostgreSQL (ativado na fase 2)
apps/web        Next.js (App Router) + React + Tailwind
                ├─ application/    casos de uso puros (estado → estado), portas
                ├─ infrastructure/ adaptadores (fase 1: localStorage)
                ├─ components/     UI acessível
                └─ app/            rotas
```

Dependências apontam só para dentro: `web → core`. O `core` não conhece React, banco ou rede.

## Princípios

1. **Cálculo determinístico.** Porções, normalização por 1.000 kcal, IQD, IMC e energia são
   funções puras em `@nutrabem/core`, cobertas por testes (limiar de 95% no CI). Nenhum cálculo é
   delegado a LLM.
2. **Auditabilidade.** Todo `IqdResult` traz `engineVersion`, `parametersId` e
   `parametersVersion`, além do rastro por item (`ItemTrace`): gramas, kcal, grupo, porções e
   justificativa. O banco grava snapshots (`IqdSnapshot`) com essas versões.
3. **Parâmetros como dados.** Pontos de corte ficam em `IQD_R_2011`, cada um com fonte e nota de
   incerteza. Outra versão (ex.: IQD-R adaptado ao Guia 2014) é um novo objeto de parâmetros, sem
   alterar o motor.
4. **Privacidade (LGPD).** Fase 1 não tem servidor: os dados ficam no navegador. O modelo de
   dados separa identidade de dados de saúde, usa `pseudonymId` para pesquisa, consentimento por
   finalidade e `AuditLog` sem PII. Logs nunca recebem conteúdo do diário (`no-console` como erro).
5. **UX sem culpa.** Linguagem de "espaço para crescer", sem vermelho punitivo, desfazer em toda
   remoção e Combos editáveis antes de inserir.

## Fluxo de cálculo do IQD-R

1. `resolveGrams`: quantidade (g, ml × densidade, medida caseira) → gramas.
2. `nutrientsForGrams`: composição por 100 g × gramas/100.
3. Cada alimento declara `allocations` (fração da energia por grupo + justificativa).
4. kcal do grupo ÷ kcal da porção do grupo → porções.
5. Regra das leguminosas: completam carnes até o alvo; o excedente conta como vegetal.
6. Densidade = porções ÷ (kcal totais / 1.000); pontuação proporcional (adequação) ou linear por
   trechos (moderação).

Detalhes e fontes: [IQD.md](./IQD.md).
