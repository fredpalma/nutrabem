import { resetPasswordEmail } from "./mailer";

describe("e-mail de redefinição", () => {
  it("contém o link, a validade e não fala de dados de saúde", () => {
    const m = resetPasswordEmail("https://app.exemplo/api/auth/reset-password/abc", 60);
    expect(m.subject).toContain("redefinição de senha");
    expect(m.text).toContain("https://app.exemplo/api/auth/reset-password/abc");
    expect(m.text).toContain("60 minutos");
    expect(m.text).not.toMatch(/IQD|peso|diário/i);
  });
});
