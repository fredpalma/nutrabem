# Arquitetura do NutraBem

## Visão geral

```
packages/core   Domínio puro (TypeScript estrito, zero dependências)
                ├─ nutrition/     tipos, g/ml/medida → g, nutrientes, porções
                ├─ iqd/           parâmetros versionados + motor IQD-R
                └─ anthropometry/ IMC (OMS/Lipschitz) e energia (Mifflin-St Jeor)
packages/db     Modelo de dados Prisma/PostgreSQL, migrações e cliente do servidor
apps/web        Next.js (App Router) + React + Tailwind
                ├─ application/    casos de uso puros (estado → estado), portas
                ├─ infrastructure/ adaptadores (localStorage, transporte HTTP de sincronização)
                ├─ server/         só servidor: config, criptografia, autenticação, estado
                ├─ app/api/        rotas HTTP (auth, estado, exportar, status, saúde)
                ├─ components/     UI acessível
                └─ app/            rotas
```

Dependências apontam só para dentro: `web → core` e `web/server → db`. O `core` não conhece React, banco ou rede.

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

## Fase 2b: conta e sincronização (Docker + PostgreSQL)

- **Conta opcional.** Sem conta, o app continua 100% local. Sem `DATABASE_URL`, `AUTH_SECRET` e
  `FIELD_ENCRYPTION_KEY`, o servidor nem expõe login (modo local).
- **Autenticação:** [Better Auth](https://better-auth.com) (o Auth.js passou a ser mantido pelo
  mesmo time e o next-auth v5 nunca saiu do beta). E-mail e senha (mínimo de 10 caracteres, hash
  scrypt), sessão em banco com cookie httpOnly, limites de tentativas por IP em memória. Não
  pedimos nome; IP e user-agent nunca são gravados na sessão.
- **Dados de saúde cifrados na aplicação.** O estado do app (diário, combos, receitas, pesos,
  perfil) é validado com zod, serializado e cifrado com AES-256-GCM (`FIELD_ENCRYPTION_KEY`), com
  AAD amarrado ao id do usuário. O banco guarda só `iv`, `authTag` e `ciphertext` em
  `UserStateDocument`. As tabelas normalizadas (DiaryDay, Combo...) ficam para a fase 3
  (pesquisa, com pseudonimização e consentimento específico).
- **Offline primeiro.** O navegador continua sendo a fonte imediata (localStorage). Alterações são
  enviadas 1,2 s depois, com `baseRevision` (concorrência otimista). Sem conexão, o app avisa e
  reenvia quando a rede volta.
- **Conflito sem perda silenciosa.** Se outro dispositivo gravou antes, o servidor responde 409 e
  a pessoa escolhe, vendo um resumo das duas versões, qual manter (`application/sync.ts`).
- **Sair limpa o navegador** (dispositivos podem ser compartilhados); os dados seguem na conta.
- **LGPD:** consentimento `USO_DO_APP` com versão do termo no cadastro; exportação completa
  (`/api/conta/exportar`); exclusão de conta com senha, em cascata; `AuditLog` com
  `actorHash` (HMAC) em vez do id, para sobreviver à exclusão sem identificar a pessoa.
- **Implantação:** veja [IMPLANTACAO.md](./IMPLANTACAO.md).
