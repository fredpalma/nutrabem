# Acessibilidade

Meta: **WCAG 2.2 nível AA** em todas as telas, nos três idiomas.

## O que é verificado automaticamente (CI)

| Verificação                        | Onde                         | Cobre                                                                                                                                                      |
| ---------------------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `eslint-plugin-jsx-a11y` (estrito) | `pnpm lint`                  | rótulos, papéis ARIA, foco, eventos de teclado                                                                                                             |
| axe-core (WCAG 2.0/2.1/2.2 A e AA) | `e2e/acessibilidade.spec.ts` | 13 telas × 3 idiomas, desktop e celular, diário e IQD com itens                                                                                            |
| axe nas telas com login            | `e2e/pro.spec.ts`            | Pro (pacientes, paciente, estudos), Meus dados com conta e compartilhamento, prescrição pendente, aviso sem papel                                          |
| Estrutura para leitor de tela      | `e2e/leitor-de-tela.spec.ts` | `lang` correto, um `main`, marcos, um `h1` sem pular níveis, todo controle com nome acessível, anúncios em região viva, árvore de acessibilidade do diário |
| Teclado                            | `e2e/acessibilidade.spec.ts` | primeiro Tab leva ao link "Pular para o conteúdo"                                                                                                          |

Para rodar localmente: `pnpm build && pnpm e2e`. Com um PostgreSQL migrado em
`E2E_DATABASE_URL`, os testes com login também rodam.

## Teste manual com leitor de tela (roteiro)

O teste automático não substitui ouvir o app. Faça este roteiro a cada versão grande,
de preferência com uma pessoa que usa leitor de tela no dia a dia.

**Ambientes:** NVDA (Windows) + Firefox ou Chrome; TalkBack (Android) + Chrome;
VoiceOver (iOS) + Safari. Teste pelo menos pt-BR e um dos outros idiomas.

| #   | Tarefa                                                         | O que deve acontecer                                                                                                                            |
| --- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Abrir `/diario` e apertar Tab                                  | Primeiro item lido: "Pular para o conteúdo". Enter leva ao título "Diário alimentar".                                                           |
| 2   | Navegar por títulos (NVDA: H; TalkBack: navegação por títulos) | Um título principal e um por refeição; nada fora de ordem.                                                                                      |
| 3   | Adicionar "feijão" no almoço só com teclado/gestos             | O campo é lido como "Adicionar alimento em Almoço"; ao escolher, o leitor anuncia "Feijão, carioca, cozido adicionado." e oferece "Desfazer".   |
| 4   | Alterar a quantidade                                           | Campos lidos como "Quantidade de …" e "Unidade de …".                                                                                           |
| 5   | Abrir "Qualidade da dieta"                                     | O total e cada componente são lidos com a pontuação ("… pontuação, 3,2 de 5"). A tabela de agrupamento é lida com cabeçalhos de linha e coluna. |
| 6   | Histórico: gráfico                                             | O gráfico é lido pelo título; com foco, as setas anunciam dia e valor; "Ver como tabela" abre a alternativa.                                    |
| 7   | Trocar o idioma pelo rodapé                                    | O leitor muda a voz/pronúncia para o novo idioma (atributo `lang`).                                                                             |
| 8   | Criar conta e errar a senha                                    | A mensagem de erro é anunciada sem precisar procurar.                                                                                           |
| 9   | Conflito de sincronização (dois navegadores)                   | O aviso é anunciado como diálogo de alerta, com as duas opções claras.                                                                          |
| 10  | Pro: abrir paciente e enviar prescrição                        | Tabela de totais navegável; confirmação "Prescrição enviada" anunciada.                                                                         |
| 11  | Zoom de 200% e celular na horizontal                           | Nada cortado; tabelas largas rolam e recebem foco.                                                                                              |

Anote problemas com: leitor e versão, navegador, idioma, passo, o que foi lido e o que se
esperava. Problemas de leitura bloqueante (tarefa impossível) entram antes de qualquer
funcionalidade nova.

## Decisões

- Toda mensagem de status usa região viva (`role="status"` ou `aria-live="polite"`); erros
  usam `role="alert"`.
- Cor nunca é o único sinal (sincronização tem texto e ícone; gráficos têm tabela).
- Tabelas largas ficam em região rolável com foco e nome (`ScrollRegion`).
