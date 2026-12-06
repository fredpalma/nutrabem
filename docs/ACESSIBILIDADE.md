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

## Rodada de 2026-12-06: Orca 46 + Chromium 158 (Linux)

Feita com um leitor de tela de verdade (Orca, com voz via speech-dispatcher), teclado
real (xdotool) e o registro do que o Orca falou. Idiomas: pt-BR e en.

| #   | Resultado      | O que se ouviu / o que mudou                                                                                                                                                                                                                                                            |
| --- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | ok             | "Pular para o conteúdo link"; Enter leva a "Diário alimentar".                                                                                                                                                                                                                          |
| 2   | ok             | Um h1 e um h2 por bloco (Água hoje e as seis refeições), em ordem.                                                                                                                                                                                                                      |
| 3   | corrigido      | Antes: a lista de sugestões aparecia em silêncio, e ao escolher o foco caía no `<body>` (o botão some). Agora fala "8 alimentos encontrados." quando a pessoa para de digitar (ou "Nenhum alimento encontrado…"), o foco volta ao campo e anuncia "Feijão, carioca, cozido adicionado." |
| 4   | ok             | "Quantidade de Feijão, carioca, cru 100 spin button", "Unidade de … combo box".                                                                                                                                                                                                         |
| 5   | ok             | "Total: 60,0 de 100 pontos", componentes com pontuação; tabela de agrupamento lida com cabeçalhos de linha e coluna. Os subtítulos em caixa alta (CSS) eram expostos em MAIÚSCULAS; agora ficam em caixa normal.                                                                        |
| 6   | corrigido      | Antes (`role="img"`): as setas ficavam com o leitor, e o dia só era falado trocando de modo à mão, e duas vezes. Agora o gráfico é um controle deslizante pelos dias: "IQD-R por dia … slider 06/12: sem registro"; setas, Home e End falam "05/12: 55,0 pontos".                       |
| 7   | ok             | O documento e cada link do seletor expõem o idioma certo (`language:en`, `pt-BR`, `es`). O Orca só troca de voz com a troca automática de idioma ligada; o NVDA faz isso por padrão.                                                                                                    |
| 8   | ok             | "Incorrect email or password." anunciado sem procurar.                                                                                                                                                                                                                                  |
| 9   | corrigido      | Antes: o aviso de conflito (alertdialog) surgia sem foco e o Orca não dizia nada. Agora recebe o foco ao aparecer (e o devolve depois da escolha) e é lido com título, descrição e o resumo das duas versões.                                                                           |
| 10  | ok, com ajuste | Tabela de totais navegável; "Prescrição enviada. O paciente vai revisar e decidir." anunciado. O link "Ver registros e prescrever" agora inclui o nome do paciente para quem navega por links.                                                                                          |
| 11  | ok             | Sem rolagem horizontal da página a 200% e no celular na horizontal. A 320 px (400%), a tabela de Relatórios estourava a página; agora fica numa região rolável com foco.                                                                                                                |

Observações que não são do app: o Chromium expõe campo numérico vazio como "0"; o Orca
fala o emoji do combo (📋) pelo nome.

**O que ainda precisa de pessoas:** NVDA no Windows e VoiceOver no iPhone, TalkBack no
Android (gestos), e sobretudo alguém que usa leitor de tela no dia a dia. A rodada com Orca
mostra o que é falado, mas não se a experiência é boa para quem depende dela.

Para repetir no Linux: `apt install orca at-spi2-core speech-dispatcher espeak-ng pulseaudio
xvfb openbox xdotool`, PulseAudio com `module-null-sink` (sem placa de som o
speech-dispatcher trava), Orca com `--debug-file` e o Chromium com
`--force-renderer-accessibility`; o que foi falado aparece nas linhas `SPEECH OUTPUT` do log.

## Decisões

- Controles próprios usam papéis interativos (o gráfico é `slider`), para o leitor de tela
  entregar as teclas a eles.
- Diálogos de alerta recebem o foco ao aparecer e o devolvem ao fechar.
- Toda mensagem de status usa região viva (`role="status"` ou `aria-live="polite"`); erros
  usam `role="alert"`.
- Cor nunca é o único sinal (sincronização tem texto e ícone; gráficos têm tabela).
- Tabelas largas ficam em região rolável com foco e nome (`ScrollRegion`).
