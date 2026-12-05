/**
 * Erro de domínio com código estável, para que a UI traduza mensagens
 * sem depender de texto livre (e sem vazar dados de saúde em logs).
 */
export type DomainErrorCode =
  | "INVALID_QUANTITY"
  | "INVALID_ALLOCATION"
  | "UNKNOWN_MEASURE"
  | "MISSING_DENSITY"
  | "INVALID_ANTHROPOMETRY"
  | "INVALID_PARAMETERS";

export class DomainError extends Error {
  readonly code: DomainErrorCode;

  constructor(code: DomainErrorCode, message: string) {
    super(message);
    this.name = "DomainError";
    this.code = code;
  }
}
