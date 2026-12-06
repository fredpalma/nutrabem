# Plano incremental

## Fase 1 — Fundação ✓

- Monorepo, TS estrito, ESLint (jsx-a11y estrito), Prettier, Vitest, CI.
- Motor IQD-R determinístico com rastro auditável; IMC; energia (Mifflin-St Jeor).
- Modelo de dados Prisma (LGPD by design).
- Webapp local-first: diário por refeição, busca com recentes/frequentes, Combos editáveis,
  desfazer, repetir refeição de ontem, painel IQD com transparência, perfil/metas, exportar/apagar.

## Fase 2 — Dados reais, contas e relatórios ✓

- Importador TACO/TBCA versionado (checksum, citação) + curadoria de alocação de grupos e Gord_AA.
- Receitas por ingredientes (rendimento/cocção).
- Fase 2b: conta opcional (Better Auth), PostgreSQL via Prisma em Docker, estado cifrado com
  AES-256-GCM, sincronização offline com revisão e escolha explícita em conflito.
- Recuperação de senha por e-mail (SMTP opcional) e rotação da chave de criptografia.
- IQD por período (média de dias), histórico de peso/IMC/hidratação com filtros.
- Relatórios CSV/JSON/imprimível; exportação e exclusão de conta no servidor.

## Fase 3 — NutraBem Pro, pesquisa e refinamentos

- ✓ Estudos/coortes com TCLE versionado, códigos de participante e exportação pseudonimizada.
- ✓ Vínculo profissional–paciente e prescrição de combos e metas (aceita pelo paciente).
- ✓ Assistente de IA opcional (texto livre → itens para revisão; nunca calcula). Veja
  [ASSISTENTE.md](ASSISTENTE.md).
- ✓ Auditoria WCAG 2.2 AA automática com axe/Playwright no CI (desktop e celular).
- ✓ PWA: instalável e funciona sem internet (páginas e arquivos estáticos em cache; API nunca).
- ✓ Interface em português, inglês e espanhol ([IDIOMAS.md](IDIOMAS.md)).
- ✓ axe também nas telas Pro com login e teste de estrutura para leitor de tela no CI
  ([ACESSIBILIDADE.md](ACESSIBILIDADE.md)).
- Pendente: rodada manual com NVDA/TalkBack seguindo o roteiro, idealmente com pessoas
  que usam leitor de tela; nomes de alimentos em outros idiomas (exige tabela traduzida).
