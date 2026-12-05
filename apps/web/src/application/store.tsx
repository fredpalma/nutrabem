"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { LocalStorageRepository } from "@/infrastructure/local-storage-repository";
import {
  createHttpTransport,
  loadSyncMeta,
  OfflineError,
  saveSyncMeta,
} from "@/infrastructure/sync-transport";
import type { AccountStatus, SyncTransport } from "@/infrastructure/sync-transport";
import { DEMO_COMBOS } from "@/data/demo-combos";
import { EMPTY_STATE } from "./diary";
import type { Deps } from "./diary";
import { reconcile } from "./sync";
import type { SyncMeta } from "./sync";
import type { AppState } from "./types";

type Status = "carregando" | "pronto" | "erro";

/** Situação da sincronização mostrada à pessoa. */
export type SyncStatus =
  | "local" // sem conta: dados só neste navegador
  | "sincronizando"
  | "sincronizado"
  | "offline" // alterações guardadas aqui; serão enviadas quando a conexão voltar
  | "conflito"
  | "erro";

export interface AccountState {
  readonly syncEnabled: boolean;
  readonly passwordResetEnabled: boolean;
  readonly email: string | null;
  readonly role: "USUARIO" | "PROFISSIONAL" | "PESQUISADOR" | "ADMIN";
  readonly sync: SyncStatus;
  /** Em conflito: versão do servidor, para a pessoa decidir. */
  readonly conflict: { readonly server: AppState; readonly revision: number } | null;
}

interface StoreValue {
  readonly state: AppState;
  readonly status: Status;
  /** Aplica uma transição pura e persiste; `undoLabel` habilita "Desfazer". */
  dispatch(update: (s: AppState, deps: Deps) => AppState, undoLabel?: string): void;
  readonly undo: { readonly label: string; run(): void; dismiss(): void } | null;
  exportData(): string;
  eraseAll(): void;
  readonly account: AccountState;
  /** Releitura da sessão (após entrar/criar conta). */
  refreshAccount(): Promise<void>;
  resolveConflict(keep: "este_dispositivo" | "servidor"): void;
  signOut(): Promise<void>;
  deleteAccount(password: string): Promise<string | null>;
  readonly transport: SyncTransport | null;
}

const StoreContext = createContext<StoreValue | null>(null);

const deps: Deps = {
  clock: { now: () => new Date() },
  ids: { next: () => crypto.randomUUID() },
};

const PUSH_DELAY_MS = 1200;

function withDemoCombos(s: AppState): AppState {
  const missing = DEMO_COMBOS.filter((c) => !s.combos.some((x) => x.id === c.id));
  return missing.length ? { ...s, combos: [...missing, ...s.combos] } : s;
}

const LOCAL_ONLY: AccountState = {
  syncEnabled: false,
  passwordResetEnabled: false,
  email: null,
  role: "USUARIO",
  sync: "local",
  conflict: null,
};

export function AppStoreProvider({
  children,
  storage,
  transport: transportProp,
}: {
  children: ReactNode;
  /** Injeção para testes; padrão: window.localStorage. */
  storage?: Storage;
  /** Injeção para testes; padrão: HTTP. `null` desliga a sincronização. */
  transport?: SyncTransport | null;
}) {
  const [state, setState] = useState<AppState>(EMPTY_STATE);
  const [status, setStatus] = useState<Status>("carregando");
  const [undo, setUndo] = useState<{ label: string; previous: AppState } | null>(null);
  const [account, setAccount] = useState<AccountState>(LOCAL_ONLY);
  const repoRef = useRef<LocalStorageRepository | null>(null);
  const storageRef = useRef<Storage | null>(null);
  const stateRef = useRef<AppState>(EMPTY_STATE);
  const userRef = useRef<string | null>(null);
  const metaRef = useRef<SyncMeta | null>(null);
  const conflictRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pushingRef = useRef(false);

  const transport = useMemo<SyncTransport | null>(
    () => (transportProp === undefined ? createHttpTransport() : transportProp),
    [transportProp],
  );

  const setMeta = useCallback((meta: SyncMeta | null) => {
    metaRef.current = meta;
    if (storageRef.current) saveSyncMeta(storageRef.current, meta);
  }, []);

  const setSync = useCallback((sync: SyncStatus) => {
    setAccount((a) => (a.sync === sync ? a : { ...a, sync }));
  }, []);

  /** Grava localmente sem marcar como alteração (usado ao receber do servidor). */
  const applyLocal = useCallback((next: AppState) => {
    stateRef.current = next;
    setState(next);
    try {
      repoRef.current?.save(next);
    } catch {
      setStatus("erro");
    }
  }, []);

  const pushRef = useRef<() => Promise<void>>(async () => {});
  const connectRef = useRef<() => Promise<void>>(async () => {});

  const schedulePush = useCallback((delay = PUSH_DELAY_MS) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => void pushRef.current(), delay);
  }, []);

  useEffect(() => {
    pushRef.current = async () => {
      const userId = userRef.current;
      const meta = metaRef.current;
      if (!transport || !userId || !meta?.dirty || conflictRef.current) return;
      if (pushingRef.current) return schedulePush();
      pushingRef.current = true;
      setSync("sincronizando");
      const sent = stateRef.current;
      try {
        const r = await transport.push(meta.baseRevision, sent);
        if (r.kind === "ok") {
          const stillDirty = stateRef.current !== sent;
          setMeta({ userId, baseRevision: r.revision, dirty: stillDirty });
          if (stillDirty) schedulePush();
          else setSync("sincronizado");
        } else if (r.kind === "conflito") {
          await connectRef.current();
        } else {
          userRef.current = null;
          setAccount((a) => ({ ...a, email: null, role: "USUARIO", sync: "local" }));
        }
      } catch (e) {
        setSync(e instanceof OfflineError ? "offline" : "erro");
      } finally {
        pushingRef.current = false;
      }
    };

    connectRef.current = async () => {
      const userId = userRef.current;
      if (!transport || !userId) return;
      setSync("sincronizando");
      try {
        const server = await transport.pull();
        const decision = reconcile(userId, stateRef.current, metaRef.current, server);
        switch (decision.kind) {
          case "em_dia":
            setSync("sincronizado");
            break;
          case "usar_servidor":
            applyLocal(withDemoCombos(decision.state));
            setMeta({ userId, baseRevision: decision.revision, dirty: false });
            setSync("sincronizado");
            break;
          case "enviar_local":
            setMeta({ userId, baseRevision: decision.baseRevision, dirty: true });
            await pushRef.current();
            break;
          case "conflito":
            conflictRef.current = true;
            setAccount((a) => ({
              ...a,
              sync: "conflito",
              conflict: { server: decision.server, revision: decision.serverRevision },
            }));
            break;
        }
      } catch (e) {
        setSync(e instanceof OfflineError ? "offline" : "erro");
      }
    };
  }, [transport, applyLocal, schedulePush, setMeta, setSync]);

  const persist = useCallback(
    (next: AppState) => {
      applyLocal(next);
      const userId = userRef.current;
      if (userId && metaRef.current) {
        setMeta({ ...metaRef.current, dirty: true });
        schedulePush();
      }
    },
    [applyLocal, schedulePush, setMeta],
  );

  const refreshAccount = useCallback(async () => {
    if (!transport) return;
    let s: AccountStatus;
    try {
      s = await transport.status();
    } catch {
      return; // offline ou sem servidor: segue local
    }
    userRef.current = s.user?.id ?? null;
    setAccount({
      syncEnabled: s.syncEnabled,
      passwordResetEnabled: s.passwordResetEnabled ?? false,
      email: s.user?.email ?? null,
      role: s.user?.role ?? "USUARIO",
      sync: s.user ? "sincronizando" : "local",
      conflict: null,
    });
    if (s.user) await connectRef.current();
  }, [transport]);

  useEffect(() => {
    try {
      const store = storage ?? window.localStorage;
      storageRef.current = store;
      const repo = new LocalStorageRepository(store);
      repoRef.current = repo;
      metaRef.current = loadSyncMeta(store);
      const loaded = withDemoCombos(repo.load());
      stateRef.current = loaded;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hidratação do armazenamento local
      setState(loaded);
      setStatus("pronto");
    } catch {
      setStatus("erro");
      return;
    }
    void refreshAccount();
    const onOnline = () => {
      if (userRef.current) void connectRef.current();
    };
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("online", onOnline);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [storage, refreshAccount]);

  const dispatch = useCallback<StoreValue["dispatch"]>(
    (update, undoLabel) => {
      const previous = stateRef.current;
      persist(update(previous, deps));
      setUndo(undoLabel ? { label: undoLabel, previous } : null);
    },
    [persist],
  );

  const resetLocal = useCallback(() => {
    repoRef.current?.clear();
    setMeta(null);
    setUndo(null);
    applyLocal(withDemoCombos(EMPTY_STATE));
    repoRef.current?.clear();
  }, [applyLocal, setMeta]);

  const resolveConflict = useCallback<StoreValue["resolveConflict"]>(
    (keep) => {
      const userId = userRef.current;
      const conflict = account.conflict;
      if (!userId || !conflict) return;
      conflictRef.current = false;
      setAccount((a) => ({ ...a, conflict: null }));
      if (keep === "servidor") {
        applyLocal(withDemoCombos(conflict.server));
        setMeta({ userId, baseRevision: conflict.revision, dirty: false });
        setSync("sincronizado");
      } else {
        setMeta({ userId, baseRevision: conflict.revision, dirty: true });
        void pushRef.current();
      }
    },
    [account.conflict, applyLocal, setMeta, setSync],
  );

  const signOut = useCallback(async () => {
    if (!transport) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    try {
      await pushRef.current(); // envia o que estiver pendente
      await transport.signOut();
    } catch {
      // mesmo offline, a sessão local é encerrada
    }
    userRef.current = null;
    conflictRef.current = false;
    // Os dados continuam na conta; o navegador é limpo (dispositivo pode ser compartilhado).
    resetLocal();
    setAccount((a) => ({ ...a, email: null, role: "USUARIO", sync: "local", conflict: null }));
  }, [transport, resetLocal]);

  const deleteAccount = useCallback<StoreValue["deleteAccount"]>(
    async (password) => {
      if (!transport) return "Sincronização indisponível.";
      if (timerRef.current) clearTimeout(timerRef.current);
      let error: string | null;
      try {
        error = await transport.deleteAccount(password);
      } catch {
        return "Sem conexão. Tente de novo quando estiver on-line.";
      }
      if (error) return error;
      userRef.current = null;
      conflictRef.current = false;
      resetLocal();
      setAccount((a) => ({ ...a, email: null, role: "USUARIO", sync: "local", conflict: null }));
      return null;
    },
    [transport, resetLocal],
  );

  const value = useMemo<StoreValue>(
    () => ({
      state,
      status,
      dispatch,
      undo: undo
        ? {
            label: undo.label,
            run: () => {
              persist(undo.previous);
              setUndo(null);
            },
            dismiss: () => setUndo(null),
          }
        : null,
      exportData: () => repoRef.current?.exportJson() ?? "{}",
      eraseAll: () => {
        setUndo(null);
        if (userRef.current) {
          // Com conta: apaga os registros aqui e na conta (a conta continua existindo).
          persist(withDemoCombos(EMPTY_STATE));
        } else {
          resetLocal();
        }
      },
      account,
      refreshAccount,
      resolveConflict,
      signOut,
      deleteAccount,
      transport,
    }),
    [
      state,
      status,
      dispatch,
      undo,
      persist,
      resetLocal,
      account,
      refreshAccount,
      resolveConflict,
      signOut,
      deleteAccount,
      transport,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useAppStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useAppStore deve ser usado dentro de AppStoreProvider");
  return ctx;
}
