# Plano incremental

## Fase 1 — Fundação (este PR)

- Monorepo, TS estrito, ESLint (jsx-a11y estrito), Prettier, Vitest, CI.
- Motor IQD-R determinístico com rastro auditável; IMC; energia (Mifflin-St Jeor).
- Modelo de dados Prisma (LGPD by design).
- Webapp local-first: diário por refeição, busca com recentes/frequentes, Combos editáveis,
  desfazer, repetir refeição de ontem, painel IQD com transparência, perfil/metas, exportar/apagar.

## Fase 2 — Dados reais, contas e relatórios

- Importador TACO/TBCA versionado (checksum, citação) + curadoria de alocação de grupos e Gord_AA.
- Receitas por ingredientes (rendimento/cocção).
- Autenticação (Auth.js), PostgreSQL via Prisma, criptografia de campos sensíveis, sincronização
  offline (fila local → servidor).
- IQD por período (média de dias), histórico de peso/IMC/hidratação com filtros.
- Relatórios CSV/JSON/imprimível; exportação e exclusão de conta no servidor.

## Fase 3 — NutraBem Pro, pesquisa e refinamentos

- Estudos/coortes com consentimento específico, códigos de participante, exportação pseudonimizada.
- Prescrição de combos e metas pelo profissional.
- Assistente de IA opcional (texto livre → itens para revisão; nunca calcula).
- Auditoria WCAG AA com axe/Playwright, PWA offline, i18n.
