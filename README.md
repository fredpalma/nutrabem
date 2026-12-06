# NutraBem

Nova geração do NutraBem (origem: UNIFESP): diário alimentar com **Índice de Qualidade da Dieta
Revisado (IQD-R)**, cálculo determinístico e auditável, UX sem culpa e privacidade por padrão.

> ⚠️ Base de alimentos: TACO 4ª ed. (NEPA/UNICAMP, 2011) com classificação de grupos do IQD-R
> feita por regras; 151 itens aguardam revisão de nutricionista (ver `tools/importer/taco`).

## Rodando

```bash
corepack enable          # pnpm 10
pnpm install
pnpm dev                 # http://localhost:3000
pnpm verify              # formatação, lint, tipos, testes e build (o mesmo que o CI)
pnpm e2e                 # depois do build: axe (WCAG AA), leitor de tela, idiomas e offline
```

Requer Node 22+. Sem banco configurado o app roda no modo local (dados só no navegador).
O app é instalável (PWA), abre sem internet depois do primeiro acesso e está em português,
inglês e espanhol.

### Com conta e banco (Docker)

```bash
cp .env.docker.example .env   # preencha os segredos
docker compose up -d --build  # PostgreSQL + migrações + app em http://127.0.0.1:3000
```

Detalhes de produção (HTTPS, backup, chave de criptografia): [IMPLANTACAO.md](docs/IMPLANTACAO.md).

## Estrutura

- `packages/core` — motor de cálculo puro (porções, IQD-R, IMC, energia) e testes.
- `packages/db` — esquema Prisma/PostgreSQL, migrações e cliente.
- `apps/web` — aplicação Next.js.

Documentação: [arquitetura](docs/ARQUITETURA.md) · [IQD-R e fontes](docs/IQD.md) ·
[roadmap](docs/ROADMAP.md) · [implantação](docs/IMPLANTACAO.md) · [Pro e pesquisa](docs/PRO.md) ·
[assistente de IA](docs/ASSISTENTE.md) · [idiomas](docs/IDIOMAS.md) ·
[acessibilidade](docs/ACESSIBILIDADE.md).
