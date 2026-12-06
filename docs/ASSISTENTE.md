# Assistente de IA (opcional)

O assistente transforma uma frase como "no almoço, 150 g de arroz e uma concha de feijão" em
uma **lista para revisar**. Ele nunca calcula: porções, nutrientes e IQD continuam sendo
calculados só pelo motor determinístico (`packages/core`).

## O que a IA faz e o que não faz

| Faz                                                                                           | Não faz                                                          |
| --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Separa os alimentos citados, a quantidade e a unidade **que a pessoa escreveu**, e a refeição | Estimar gramas, porções, calorias ou nutrientes                  |
|                                                                                               | Escolher o alimento da TACO (a busca é feita no app, por regras) |
|                                                                                               | Salvar nada sem a pessoa revisar e confirmar                     |

Só quantidades em g ou ml viram gramas automaticamente. "Uma concha" fica sem gramas até a
pessoa informar.

## Privacidade (LGPD)

- Desligado por padrão. Para ligar no servidor: `FEATURE_AI_ASSISTANT=true` e
  `ANTHROPIC_API_KEY` no `.env` (nunca no Git).
- Cada pessoa precisa aceitar um termo específico (consentimento `ASSISTENTE_IA`, versão
  `2026-12-05`) e pode desativar a qualquer momento.
- Só o texto digitado é enviado à Anthropic (transferência internacional, art. 33 da LGPD,
  informada no termo). Perfil, histórico, identidade e e-mail não são enviados.
- O texto não é gravado nem registrado em log.
- Limite de 10 pedidos por minuto por pessoa; textos de 3 a 1.000 caracteres.

## Modelo

Padrão `claude-opus-5-5` (troque com `ASSISTANT_MODEL`), com saída estruturada validada por
Zod, esforço baixo e fallback do lado do servidor da Anthropic (`fallbacks: "default"`) para
continuar respondendo se o modelo principal estiver sobrecarregado. Se o modelo recusar ou
falhar, o app pede para registrar manualmente.

Antes de ligar em produção, confira o contrato e a política de retenção de dados da conta
Anthropic usada.
