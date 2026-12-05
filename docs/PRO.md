# NutraBem Pro: acompanhamento profissional e pesquisa

## Papéis

| Papel          | Pode                                                                   |
| -------------- | ---------------------------------------------------------------------- |
| `USUARIO`      | usar o app, compartilhar com profissional, participar de estudos       |
| `PROFISSIONAL` | gerar códigos de vínculo, ver pacientes vinculados, enviar prescrições |
| `PESQUISADOR`  | criar estudos (com TCLE) e exportar dados pseudonimizados              |
| `ADMIN`        | tudo acima                                                             |

O papel só é alterado pelo administrador, nunca pelo cliente:

```bash
docker compose --profile manutencao run --rm definir-papel pessoa@exemplo.org PROFISSIONAL
```

## Acompanhamento profissional

1. O profissional gera um código em **Pro** (uso único, 7 dias).
2. O paciente informa o código em **Meus dados → Compartilhar com nutricionista**. Isso cria o
   vínculo e registra o consentimento `COMPARTILHAR_PROFISSIONAL`.
3. O profissional vê perfil (peso, altura, IMC, meta) e totais diários (energia, proteína, fibra,
   sódio e IQD-R) calculados pelo motor determinístico.
4. O profissional envia **prescrições** (meta de energia e/ou combos com alimentos da TACO). Elas
   são cifradas com AES-256-GCM, como o estado do paciente, e **só entram no diário quando o
   paciente aceita**. Recusar não muda nada.
5. O paciente pode **parar de compartilhar** a qualquer momento; o acesso termina na hora.

Cada visualização e prescrição gera registro em `AuditLog` (com HMAC do usuário, sem PII).

## Pesquisa (estudos e coortes)

1. O pesquisador cria o estudo com título, protocolo CEP/CAAE, versão e **texto integral do
   TCLE**, e recebe um código de convite.
2. O participante informa o código em **Meus dados → Participar de pesquisa**, lê o termo e
   marca o aceite. O consentimento `PESQUISA` fica ligado ao estudo e à versão do termo; se o
   termo mudar, a pessoa precisa aceitar a nova versão.
3. A exportação (CSV `;`, vírgula decimal) traz:
   - `participantes`: código do participante, data de entrada, sexo, faixa etária (10 anos) e
     classe de IMC. **Sem** e-mail, nome, id interno, peso ou altura;
   - `dias`: um registro por dia desde a entrada, com status, nº de itens, energia e nutrientes,
     IQD-R total e por componente, versão do motor e dos parâmetros.
4. Quem **sai do estudo** tem o consentimento revogado e deixa de aparecer nas exportações.

Base legal e ética: LGPD art. 7º, IV e art. 11, II, c (pesquisa, com pseudonimização sempre que
possível, art. 13) e Resoluções CNS 466/2012 e 510/2016 (TCLE, direito de retirada). A
aprovação do protocolo pelo CEP é responsabilidade do pesquisador.
