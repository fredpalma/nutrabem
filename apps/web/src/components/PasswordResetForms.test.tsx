import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AppStoreProvider } from "@/application/store";
import type { SyncTransport } from "@/infrastructure/sync-transport";
import { RequestResetForm, ResetPasswordForm } from "./PasswordResetForms";

let search = "token=abc";
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(search),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

function transport(overrides: Partial<SyncTransport> = {}): SyncTransport {
  return {
    status: async () => ({ syncEnabled: true, passwordResetEnabled: true, user: null }),
    pull: async () => ({ revision: 0, state: null }),
    push: async () => ({ kind: "ok", revision: 1 }),
    signIn: async () => null,
    signUp: async () => null,
    signOut: async () => {},
    deleteAccount: async () => null,
    exportAccount: async () => "{}",
    requestPasswordReset: vi.fn(async () => null),
    resetPassword: vi.fn(async () => null),
    ...overrides,
  };
}

describe("recuperação de senha", () => {
  it("mostra resposta neutra após pedir o link", async () => {
    const t = transport();
    const user = userEvent.setup();
    render(
      <AppStoreProvider transport={t}>
        <RequestResetForm />
      </AppStoreProvider>,
    );
    await user.type(await screen.findByLabelText("E-mail da conta"), "a@b.org");
    await user.click(screen.getByRole("button", { name: "Enviar link" }));
    expect(t.requestPasswordReset).toHaveBeenCalledWith("a@b.org", "/redefinir-senha");
    expect(await screen.findByRole("status")).toHaveTextContent("Se houver uma conta");
  });

  it("avisa quando o servidor não tem SMTP", async () => {
    render(
      <AppStoreProvider
        transport={transport({
          status: async () => ({ syncEnabled: true, passwordResetEnabled: false, user: null }),
        })}
      >
        <RequestResetForm />
      </AppStoreProvider>,
    );
    expect(await screen.findByText(/não está ativa neste servidor/)).toBeInTheDocument();
  });

  it("valida a nova senha e envia com o token", async () => {
    search = "token=abc";
    const t = transport();
    const user = userEvent.setup();
    render(
      <AppStoreProvider transport={t}>
        <ResetPasswordForm />
      </AppStoreProvider>,
    );
    await user.type(screen.getByLabelText(/Nova senha/), "curta");
    await user.click(screen.getByRole("button", { name: "Salvar nova senha" }));
    expect(screen.getByRole("alert")).toHaveTextContent("ao menos 10");
    await user.clear(screen.getByLabelText(/Nova senha/));
    await user.type(screen.getByLabelText(/Nova senha/), "senha-nova-123");
    await user.type(screen.getByLabelText("Repita a nova senha"), "senha-nova-124");
    await user.click(screen.getByRole("button", { name: "Salvar nova senha" }));
    expect(screen.getByRole("alert")).toHaveTextContent("não são iguais");
    await user.clear(screen.getByLabelText("Repita a nova senha"));
    await user.type(screen.getByLabelText("Repita a nova senha"), "senha-nova-123");
    await user.click(screen.getByRole("button", { name: "Salvar nova senha" }));
    expect(t.resetPassword).toHaveBeenCalledWith("abc", "senha-nova-123");
    expect(await screen.findByRole("status")).toHaveTextContent("Senha alterada");
  });

  it("link expirado leva a pedir outro", () => {
    search = "error=INVALID_TOKEN";
    render(
      <AppStoreProvider transport={transport()}>
        <ResetPasswordForm />
      </AppStoreProvider>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("expirou");
  });
});
