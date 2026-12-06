"use client";

import { useCallback, useEffect, useState } from "react";
import { applyPrescription } from "@/application/prescription";
import type { ReceivedPrescription } from "@/application/prescription";
import { useAppStore } from "@/application/store";
import { MEALS } from "@/application/types";
import { useCatalog } from "@/application/useCatalog";
import { api } from "@/infrastructure/api";
import { primary, secondary } from "./ui";

const mealLabel = (id: string | undefined) => MEALS.find((m) => m.id === id)?.label;

/** Prescrições recebidas: nada muda no diário até a pessoa aceitar. */
export function PrescriptionInbox() {
  const { account, dispatch } = useAppStore();
  const catalog = useCatalog();
  const [items, setItems] = useState<ReceivedPrescription[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const r = await api<{ prescriptions: ReceivedPrescription[] }>("/api/prescricoes");
    if (r.ok) setItems(r.data.prescriptions);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial vinda do servidor
    if (account.email) void load();
    else setItems([]);
  }, [account.email, load]);

  const first = items[0];
  if (!first)
    return msg ? (
      <p role="status" className="sr-only">
        {msg}
      </p>
    ) : null;

  const decide = async (accepted: boolean) => {
    setBusy(true);
    const r = await api(`/api/prescricoes/${first.id}`, { method: "POST", body: { accepted } });
    setBusy(false);
    if (!r.ok) return setMsg(r.error);
    if (accepted) {
      dispatch((s, deps) => applyPrescription(s, first.payload, deps), "Prescrição aplicada");
    }
    setMsg(accepted ? "Prescrição aplicada." : "Prescrição recusada.");
    setItems((xs) => xs.slice(1));
  };

  const p = first.payload;
  return (
    <section
      aria-labelledby="prescricao-titulo"
      className="mx-auto mt-4 max-w-5xl rounded-xl border border-brand-600/40 bg-brand-50 p-4 sm:mx-6"
    >
      <h2 id="prescricao-titulo" className="font-semibold">
        {first.professional} enviou uma sugestão para você
      </h2>
      <ul className="mt-2 space-y-1 text-sm">
        {p.energyKcal !== undefined ? (
          <li>
            Meta de energia: <strong>{p.energyKcal} kcal/dia</strong>
          </li>
        ) : null}
        {p.combos.map((c) => (
          <li key={c.name}>
            Combo <strong>{c.name}</strong>
            {c.defaultMeal ? ` (${mealLabel(c.defaultMeal)})` : ""}:{" "}
            {c.items
              .map((i) => `${catalog.byId.get(i.foodId)?.name ?? i.foodId} ${i.grams} g`)
              .join(", ")}
          </li>
        ))}
        {p.note ? <li className="italic">“{p.note}”</li> : null}
      </ul>
      <p className="mt-2 text-xs text-stone-600">
        Os combos aparecem em Combos para você usar quando quiser; você pode editá-los depois.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => void decide(true)} className={primary}>
          Aceitar e aplicar
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void decide(false)}
          className={secondary}
        >
          Recusar
        </button>
      </div>
      <p role="status" className="sr-only">
        {msg}
      </p>
    </section>
  );
}
