import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Suggestion } from "@/application/assistant";
import { AppStoreProvider } from "@/application/store";
import type { SyncTransport } from "@/infrastructure/sync-transport";
import { AssistantPanel } from "./AssistantPanel";

function transport(): SyncTransport {
  return {
    status: async () => ({ syncEnabled: true, user: { id: "u1", email: "a@b.org" } }),
    pull: async () => ({ revision: 0, state: null }),
    push: async () => ({ kind: "ok", revision: 1 }),
    signIn: async () => null,
    signUp: async () => null,
    signOut: async () => {},
    deleteAccount: async () => null,
    exportAccount: async () => "{}",
    requestPasswordReset: async () => null,
    resetPassword: async () => null,
  };
}

const suggestions: Suggestion[] = [
  {
    descricao: "arroz",
    quantidadeTexto: "150 g",
    refeicao: "ALMOCO",
    candidatos: [{ id: "TACO:3", name: "Arroz, tipo 1, cozido" }],
    gramas: 150,
  },
  {
    descricao: "feijão",
    quantidadeTexto: "1 concha",
    refeicao: "ALMOCO",
    candidatos: [{ id: "TACO:561", name: "Feijão, carioca, cozido" }],
    gramas: null,
  },
];

function fakeFetch(consented: boolean) {
  const calls: { path: string; body: unknown }[] = [];
  const fn = vi.fn(async (path: string, init?: RequestInit) => {
    const body = init?.body ? (JSON.parse(String(init.body)) as unknown) : undefined;
    calls.push({ path, body });
    const reply = (data: unknown) => new Response(JSON.stringify(data), { status: 200 });
    if (path === "/api/assistente" && (init?.method ?? "GET") === "GET") {
      return reply({ enabled: true, consented });
    }
    if (path === "/api/assistente/consentimento") return reply({ consented: true });
    if (path === "/api/assistente") return reply({ suggestions });
    return new Response("{}", { status: 404 });
  });
  vi.stubGlobal("fetch", fn);
  return calls;
}

afterEach(() => vi.unstubAllGlobals());

describe("AssistantPanel", () => {
  it("pede consentimento antes de enviar texto", async () => {
    const calls = fakeFetch(false);
    const user = userEvent.setup();
    render(
      <AppStoreProvider transport={transport()}>
        <AssistantPanel date="2026-12-05" />
      </AppStoreProvider>,
    );
    await user.click(await screen.findByText(/Descrever a refeição em texto/));
    expect(screen.queryByLabelText("O que você comeu?")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Concordo, ativar o assistente/ }));
    expect(await screen.findByLabelText("O que você comeu?")).toBeInTheDocument();
    expect(calls.some((c) => c.path === "/api/assistente/consentimento")).toBe(true);
    expect(calls.some((c) => c.path === "/api/assistente" && c.body !== undefined)).toBe(false);
  });

  it("só adiciona itens revisados com gramas informadas pela pessoa", async () => {
    fakeFetch(true);
    const user = userEvent.setup();
    render(
      <AppStoreProvider transport={transport()}>
        <AssistantPanel date="2026-12-05" />
      </AppStoreProvider>,
    );
    await user.click(await screen.findByText(/Descrever a refeição em texto/));
    await user.type(
      await screen.findByLabelText("O que você comeu?"),
      "150 g de arroz e uma concha de feijão",
    );
    await user.click(screen.getByRole("button", { name: "Interpretar" }));

    const revisao = await screen.findByRole("group", { name: /Revise antes de salvar/ });
    expect(within(revisao).getByLabelText(/^Gramas de arroz/)).toHaveValue(150);
    // Feijão veio sem gramas: a IA não estima, então ainda não entra.
    expect(within(revisao).getByLabelText(/^Gramas de feijão/)).toHaveValue(null);
    expect(
      within(revisao).getByRole("button", { name: "Adicionar 1 item(ns) ao diário" }),
    ).toBeEnabled();

    await user.type(within(revisao).getByLabelText(/^Gramas de feijão/), "80");
    await user.click(
      within(revisao).getByRole("button", { name: "Adicionar 2 item(ns) ao diário" }),
    );
    expect(await screen.findByText("2 item(ns) adicionado(s).")).toBeInTheDocument();
  });
});
