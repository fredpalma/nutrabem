import { localeOfResetUrl, resetPasswordEmail } from "./mailer";

describe("e-mail de redefinição", () => {
  it("contém o link, a validade e não fala de dados de saúde", () => {
    const m = resetPasswordEmail("https://app.exemplo/api/auth/reset-password/abc", 60);
    expect(m.subject).toContain("redefinição de senha");
    expect(m.text).toContain("https://app.exemplo/api/auth/reset-password/abc");
    expect(m.text).toContain("60 minutos");
    expect(m.text).not.toMatch(/IQD|peso|diário/i);
  });
});

describe("idioma do e-mail de redefinição", () => {
  it("segue o idioma da página de retorno", () => {
    const base = "https://app.exemplo/api/auth/reset-password/abc?callbackURL=";
    expect(localeOfResetUrl(`${base}%2Fen%2Fredefinir-senha`)).toBe("en");
    expect(localeOfResetUrl(`${base}%2Fes%2Fredefinir-senha`)).toBe("es");
    expect(localeOfResetUrl(`${base}%2Fredefinir-senha`)).toBe("pt-BR");
    expect(localeOfResetUrl("não é url")).toBe("pt-BR");
    const en = resetPasswordEmail("https://x/y", 60, "en");
    expect(en.subject).toBe("NutraBem: password reset");
    expect(en.text).toContain("60 minutes");
    expect(resetPasswordEmail("https://x/y", 60, "es").text).toContain("60 minutos");
  });
});
