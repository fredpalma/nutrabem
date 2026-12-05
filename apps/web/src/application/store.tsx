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
import { DEMO_COMBOS } from "@/data/demo-combos";
import { EMPTY_STATE } from "./diary";
import type { Deps } from "./diary";
import type { AppState } from "./types";

type Status = "carregando" | "pronto" | "erro";

interface StoreValue {
  readonly state: AppState;
  readonly status: Status;
  /** Aplica uma transição pura e persiste; `undoLabel` habilita "Desfazer". */
  dispatch(update: (s: AppState, deps: Deps) => AppState, undoLabel?: string): void;
  readonly undo: { readonly label: string; run(): void; dismiss(): void } | null;
  exportData(): string;
  eraseAll(): void;
}

const StoreContext = createContext<StoreValue | null>(null);

const deps: Deps = {
  clock: { now: () => new Date() },
  ids: { next: () => crypto.randomUUID() },
};

function withDemoCombos(s: AppState): AppState {
  const missing = DEMO_COMBOS.filter((c) => !s.combos.some((x) => x.id === c.id));
  return missing.length ? { ...s, combos: [...missing, ...s.combos] } : s;
}

export function AppStoreProvider({
  children,
  storage,
}: {
  children: ReactNode;
  /** Injeção para testes; padrão: window.localStorage. */
  storage?: Storage;
}) {
  const [state, setState] = useState<AppState>(EMPTY_STATE);
  const [status, setStatus] = useState<Status>("carregando");
  const [undo, setUndo] = useState<{ label: string; previous: AppState } | null>(null);
  const repoRef = useRef<LocalStorageRepository | null>(null);
  const stateRef = useRef<AppState>(EMPTY_STATE);

  const persist = useCallback((next: AppState) => {
    stateRef.current = next;
    setState(next);
    try {
      repoRef.current?.save(next);
    } catch {
      setStatus("erro");
    }
  }, []);

  useEffect(() => {
    try {
      const repo = new LocalStorageRepository(storage ?? window.localStorage);
      repoRef.current = repo;
      const loaded = withDemoCombos(repo.load());
      stateRef.current = loaded;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hidratação do armazenamento local
      setState(loaded);
      setStatus("pronto");
    } catch {
      setStatus("erro");
    }
  }, [storage]);

  const dispatch = useCallback<StoreValue["dispatch"]>(
    (update, undoLabel) => {
      const previous = stateRef.current;
      persist(update(previous, deps));
      setUndo(undoLabel ? { label: undoLabel, previous } : null);
    },
    [persist],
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
        repoRef.current?.clear();
        setUndo(null);
        const fresh = withDemoCombos(EMPTY_STATE);
        stateRef.current = fresh;
        setState(fresh);
      },
    }),
    [state, status, dispatch, undo, persist],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useAppStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useAppStore deve ser usado dentro de AppStoreProvider");
  return ctx;
}
