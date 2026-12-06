# Idiomas (i18n)

O NutraBem tem interface em **português do Brasil (padrão)**, **inglês** e **espanhol**.

## Como funciona

| Idioma             | Endereço    | Exemplo      |
| ------------------ | ----------- | ------------ |
| Português (Brasil) | sem prefixo | `/diario`    |
| Inglês             | `/en`       | `/en/diario` |
| Espanhol           | `/es`       | `/es/diario` |

- Na primeira visita a um endereço sem prefixo, o app usa o idioma do navegador
  (`Accept-Language`). Quem escolhe um idioma no rodapé fica com ele (cookie
  `NUTRABEM_LOCALE`, sem dado pessoal, válido por 1 ano).
- Cada idioma tem a página gerada no build, com `<html lang>` correto para leitores de tela.
- Os caminhos continuam em português (`/en/diario`) para não quebrar links nem o modo offline.
- O modo offline (PWA) guarda as páginas dos três idiomas.

## Onde ficam os textos

- `apps/web/src/i18n/messages/pt-BR.ts` é a referência. `en.ts` e `es.ts` seguem o mesmo
  formato, e o TypeScript recusa o build se faltar qualquer texto.
- Textos com número ou nome usam funções (ex.: `daysWith(3, 7)`), para plural e ordem
  corretos em cada idioma.
- Números e datas usam o formato do idioma (`1.234,5` em pt-BR e es, `1,234.5` em inglês).
- Erros da API: o servidor responde em pt-BR com um `code` estável
  (`src/i18n/api-errors.ts`) e o navegador mostra o texto do idioma da página.
- O e-mail de redefinição de senha sai no idioma da página onde a pessoa pediu o link.

## O que continua em português, de propósito

- **Nomes de alimentos e medidas caseiras** (TACO e POF) e a justificativa de cada
  agrupamento: são dados das tabelas brasileiras. A busca usa os nomes em português; o
  assistente de IA (opcional) converte "rice" ou "frijoles" para o termo da tabela.
- **Colunas dos CSV** (diário, IQD e exportação de pesquisa): são identificadores estáveis
  para análise, iguais em qualquer idioma.
- **Referências bibliográficas** e o termo de consentimento escrito por cada pesquisador.
- Mensagens de operação (scripts, logs, variáveis de ambiente) e a documentação técnica.

## Como incluir outro idioma

1. Acrescente o código em `LOCALES` (`src/i18n/config.ts`) e o nome em `LOCALE_NAMES`.
2. Crie `src/i18n/messages/<código>.ts` com `export const xx: Messages = { ... }` e registre
   em `src/i18n/index.ts`.
3. Inclua o e-mail em `RESET_EMAIL` (`src/server/mailer.ts`) e o idioma em
   `negotiateLocale`.
4. `pnpm verify` e `pnpm e2e` (o axe e o teste de estrutura rodam em todos os idiomas).
