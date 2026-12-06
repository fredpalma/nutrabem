import { useEffect } from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ConflictBanner } from "@/components/ConflictBanner";
import { OfflineError } from "@/infrastructure/sync-transport";
import type { SyncTransport } from "@/infrastructure/sync-transport";
import { EMPTY_STATE } from "./diary";
import { AppStoreProvider, useAppStore } from "./store";
import type { AppState } from "./types";

function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, v),
  };
}

function fakeServer(initial: { revision: number; state: AppState | null }) {
  const server = { ...initial, offline: false };
  const transport: SyncTransport = {
    status: async () => ({ syncEnabled: true, user: { id: "u1", email: "a@b.c" } }),
    pull: async () => {
      if (server.offline) throw new OfflineError("x");
      return { revision: server.revision, state: server.state };
    },
    push: vi.fn(async (base: number, state: AppState) => {
      if (server.offline) throw new OfflineError("x");
      if (base !== server.revision) return { kind: "conflito" as const };
      server.revision += 1;
      server.state = state;
      return { kind: "ok" as const, revision: server.revision };
    }),
    signIn: async () => null,
    signUp: async () => null,
    signOut: vi.fn(async () => {}),
    deleteAccount: async () => null,
    exportAccount: async () => "{}",
    requestPasswordReset: async () => null,
    resetPassword: async () => null,
  };
  return { server, transport };
}

const probe: { api: ReturnType<typeof useAppStore> | null } = { api: null };
function Probe() {
  const api = useAppStore();
  useEffect(() => {
    probe.api = api;
  });
  return <p data-testid="sync">{api.account.sync}</p>;
}

const addWeight = (kg: number) =>
  act(() =>
    probe.api?.dispatch((s) => ({
      ...s,
      weights: [...s.weights, { date: "2026-12-05", weightKg: kg }],
    })),
  );

describe("sincronização no store", () => {
  it("conta nova: envia o que já havia no navegador", async () => {
    const storage = memoryStorage();
    storage.setItem(
      "nutrabem:v1",
      JSON.stringify({ ...EMPTY_STATE, weights: [{ date: "2026-12-01", weightKg: 70 }] }),
    );
    const { server, transport } = fakeServer({ revision: 0, state: null });
    render(
      <AppStoreProvider storage={storage} transport={transport}>
        <Probe />
      </AppStoreProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("sync")).toHaveTextContent("sincronizado"));
    expect(server.revision).toBe(1);
    expect(server.state?.weights).toHaveLength(1);
  });

  it("alterações locais são enviadas com a revisão base", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { server, transport } = fakeServer({ revision: 0, state: null });
    render(
      <AppStoreProvider storage={memoryStorage()} transport={transport}>
        <Probe />
      </AppStoreProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("sync")).toHaveTextContent("sincronizado"));
    addWeight(71);
    await act(() => vi.advanceTimersByTimeAsync(2000));
    await waitFor(() => expect(server.revision).toBe(2));
    expect(server.state?.weights.at(-1)?.weightKg).toBe(71);
    vi.useRealTimers();
  });

  it("offline: mantém local e informa", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { server, transport } = fakeServer({ revision: 0, state: null });
    render(
      <AppStoreProvider storage={memoryStorage()} transport={transport}>
        <Probe />
      </AppStoreProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("sync")).toHaveTextContent("sincronizado"));
    server.offline = true;
    addWeight(72);
    await act(() => vi.advanceTimersByTimeAsync(2000));
    await waitFor(() => expect(screen.getByTestId("sync")).toHaveTextContent("offline"));
    expect(probe.api?.state.weights.at(-1)?.weightKg).toBe(72);
    server.offline = false;
    await act(async () => {
      window.dispatchEvent(new Event("online"));
    });
    await waitFor(() => expect(server.state?.weights.at(-1)?.weightKg).toBe(72));
    vi.useRealTimers();
  });

  it("conflito: mostra as duas versões e respeita a escolha", async () => {
    const storage = memoryStorage();
    const local = { ...EMPTY_STATE, weights: [{ date: "2026-12-01", weightKg: 70 }] };
    storage.setItem("nutrabem:v1", JSON.stringify(local));
    storage.setItem(
      "nutrabem:sync:v1",
      JSON.stringify({ userId: "u1", baseRevision: 1, dirty: true }),
    );
    const remote = { ...EMPTY_STATE, weights: [{ date: "2026-12-02", weightKg: 80 }] };
    const { server, transport } = fakeServer({ revision: 2, state: remote });
    const user = userEvent.setup();
    render(
      <AppStoreProvider storage={storage} transport={transport}>
        <Probe />
        <ConflictBanner />
      </AppStoreProvider>,
    );
    expect(await screen.findByRole("alertdialog")).toHaveTextContent("Seus registros mudaram");
    expect(transport.push).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Manter a deste navegador" }));
    await waitFor(() => expect(server.revision).toBe(3));
    expect(server.state?.weights[0]?.weightKg).toBe(70);
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("sair limpa o navegador", async () => {
    const storage = memoryStorage();
    const { transport } = fakeServer({
      revision: 1,
      state: { ...EMPTY_STATE, weights: [{ date: "2026-12-01", weightKg: 70 }] },
    });
    render(
      <AppStoreProvider storage={storage} transport={transport}>
        <Probe />
      </AppStoreProvider>,
    );
    await waitFor(() => expect(probe.api?.state.weights).toHaveLength(1));
    await act(() => probe.api?.signOut() ?? Promise.resolve());
    expect(transport.signOut).toHaveBeenCalled();
    expect(probe.api?.state.weights).toHaveLength(0);
    expect(storage.getItem("nutrabem:sync:v1")).toBeNull();
    expect(probe.api?.account.email).toBeNull();
  });
});
