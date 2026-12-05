# NutraBem

Nova geração do NutraBem (origem: UNIFESP): diário alimentar com **Índice de Qualidade da Dieta
Revisado (IQD-R)**, cálculo determinístico e auditável, UX sem culpa e privacidade por padrão.

> ⚠️ Fase 1: a base de alimentos é **ilustrativa**. Não use para avaliação nutricional real até a
> importação da TACO/TBCA (fase 2).

## Rodando

```bash
corepack enable          # pnpm 10
pnpm install
pnpm dev                 # http://localhost:3000
pnpm verify              # formatação, lint, tipos, testes e build (o mesmo que o CI)
```

Requer Node 22+. Copie `.env.example` para `apps/web/.env.local` quando a fase 2 for ativada.

## Estrutura

- `packages/core` — motor de cálculo puro (porções, IQD-R, IMC, energia) e testes.
- `packages/db` — esquema Prisma/PostgreSQL.
- `apps/web` — aplicação Next.js.

Documentação: [arquitetura](docs/ARQUITETURA.md) · [IQD-R e fontes](docs/IQD.md) ·
[roadmap](docs/ROADMAP.md).
