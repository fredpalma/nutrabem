/**
 * Erros das rotas /api. O servidor responde com o texto em pt-BR (compatível com clientes
 * antigos) e um `code` estável; o navegador mostra o texto do idioma da página.
 */
export const API_ERRORS = {
  syncDisabled: "Sincronização desativada neste servidor.",
  signInRequired: "Entre na sua conta.",
  badOrigin: "Origem não permitida.",
  forbidden: "Acesso restrito.",
  invalidData: "Dados inválidos.",
  invalidStudy:
    "Dados inválidos. Confira o título (3 ou mais caracteres), a versão e o termo (50 ou mais caracteres).",
  prescriptionNotFound: "Prescrição não encontrada.",
  studyNotFound: "Estudo não encontrado.",
  exportFile: "Use ?arquivo=participantes ou ?arquivo=dias.",
  codeRequired: "Informe o código.",
  linkNotFoundOrRevoked: "Vínculo não encontrado ou revogado.",
  linkNotFound: "Vínculo não encontrado.",
  inviteInvalidOrClosed: "Código inválido ou estudo encerrado.",
  studyCodeInvalid: "Código de estudo inválido ou estudo encerrado.",
  termUpdated: "O termo foi atualizado. Leia a nova versão antes de aceitar.",
  careCodeInvalid: "Código inválido ou expirado.",
  careOwnAccount: "Use o código em outra conta (a do paciente).",
  unknownFood: "Alimento desconhecido na prescrição.",
  prescriptionEmpty: "Informe uma meta energética ou ao menos um combo.",
  assistantDisabled: "Assistente desativado neste servidor.",
  assistantConsent: "Ative o assistente e aceite o termo antes de usar.",
  assistantRateLimited: "Muitos pedidos seguidos. Aguarde um minuto.",
  assistantLength: "Escreva de 3 a 1.000 caracteres.",
  assistantRefused: "O assistente não pôde processar este texto. Registre manualmente.",
  assistantUnavailable: "Assistente indisponível agora. Registre manualmente.",
  tooLarge: "Dados maiores que o limite permitido.",
  invalidJson: "JSON inválido.",
  invalidRevision: "baseRevision inválida.",
  invalidState: "Estrutura de dados inválida.",
} as const;

export type ApiErrorCode = keyof typeof API_ERRORS;

const BY_TEXT = new Map<string, ApiErrorCode>(
  (Object.entries(API_ERRORS) as [ApiErrorCode, string][]).map(([code, text]) => [text, code]),
);

/** Código estável de uma mensagem de erro do servidor (ou null se for desconhecida). */
export function apiErrorCode(text: unknown): ApiErrorCode | null {
  return typeof text === "string" ? (BY_TEXT.get(text) ?? null) : null;
}
