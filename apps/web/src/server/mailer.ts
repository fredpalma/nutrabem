import nodemailer from "nodemailer";

/**
 * Envio de e-mail transacional. Mensagens nunca carregam dados de saúde, e falhas são
 * reportadas sem o endereço do destinatário (nada de PII em log).
 */
export interface Mailer {
  send(message: { to: string; subject: string; text: string }): Promise<void>;
}

export interface MailConfig {
  readonly smtpUrl: string;
  readonly from: string;
}

export function createSmtpMailer(cfg: MailConfig): Mailer {
  const transport = nodemailer.createTransport(cfg.smtpUrl);
  return {
    async send({ to, subject, text }) {
      await transport.sendMail({ from: cfg.from, to, subject, text });
    },
  };
}

/** Texto do e-mail de redefinição de senha (sem dados pessoais além do link). */
export function resetPasswordEmail(url: string, validMinutes: number) {
  return {
    subject: "NutraBem: redefinição de senha",
    text: [
      "Olá!",
      "",
      "Recebemos um pedido para redefinir a senha da sua conta no NutraBem.",
      `Para criar uma nova senha, abra o link abaixo (válido por ${validMinutes} minutos):`,
      "",
      url,
      "",
      "Se você não fez este pedido, ignore este e-mail: sua senha continua a mesma.",
      "Seus registros não são afetados pela troca de senha.",
      "",
      "Equipe NutraBem",
    ].join("\n"),
  };
}
