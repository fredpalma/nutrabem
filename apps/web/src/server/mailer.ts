import nodemailer from "nodemailer";
import { DEFAULT_LOCALE, splitLocale } from "@/i18n/config";
import type { Locale } from "@/i18n/config";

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

/** Idioma do e-mail: o do link de retorno (callbackURL=/en/redefinir-senha → inglês). */
export function localeOfResetUrl(url: string): Locale {
  try {
    const callback = new URL(url).searchParams.get("callbackURL") ?? "";
    const path = callback.startsWith("/") ? callback : new URL(callback).pathname;
    return splitLocale(path).locale;
  } catch {
    return DEFAULT_LOCALE;
  }
}

const RESET_EMAIL: Record<
  Locale,
  (url: string, minutes: number) => { subject: string; text: string }
> = {
  "pt-BR": (url, minutes) => ({
    subject: "NutraBem: redefinição de senha",
    text: [
      "Olá!",
      "",
      "Recebemos um pedido para redefinir a senha da sua conta no NutraBem.",
      `Para criar uma nova senha, abra o link abaixo (válido por ${minutes} minutos):`,
      "",
      url,
      "",
      "Se você não fez este pedido, ignore este e-mail: sua senha continua a mesma.",
      "Seus registros não são afetados pela troca de senha.",
      "",
      "Equipe NutraBem",
    ].join("\n"),
  }),
  en: (url, minutes) => ({
    subject: "NutraBem: password reset",
    text: [
      "Hello,",
      "",
      "We received a request to reset the password of your NutraBem account.",
      `To create a new password, open the link below (valid for ${minutes} minutes):`,
      "",
      url,
      "",
      "If you did not make this request, ignore this email: your password stays the same.",
      "Your records are not affected by a password change.",
      "",
      "The NutraBem team",
    ].join("\n"),
  }),
  es: (url, minutes) => ({
    subject: "NutraBem: restablecimiento de contraseña",
    text: [
      "¡Hola!",
      "",
      "Recibimos una solicitud para restablecer la contraseña de tu cuenta en NutraBem.",
      `Para crear una nueva contraseña, abre el siguiente enlace (válido por ${minutes} minutos):`,
      "",
      url,
      "",
      "Si no hiciste esta solicitud, ignora este correo: tu contraseña sigue siendo la misma.",
      "Tus registros no se ven afectados por el cambio de contraseña.",
      "",
      "Equipo NutraBem",
    ].join("\n"),
  }),
};

/** Texto do e-mail de redefinição de senha (sem dados pessoais além do link). */
export function resetPasswordEmail(url: string, validMinutes: number, locale: Locale = "pt-BR") {
  return RESET_EMAIL[locale](url, validMinutes);
}
