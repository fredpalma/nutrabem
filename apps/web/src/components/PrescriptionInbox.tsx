"use client";

import { useCallback, useEffect, useState } from "react";
import { applyPrescription } from "@/application/prescription";
import type { ReceivedPrescription } from "@/application/prescription";
import { useAppStore } from "@/application/store";
import type { MealType } from "@/application/types";
import { useCatalog } from "@/application/useCatalog";
import { api } from "@/infrastructure/api";
import { primary, secondary } from "./ui";
import { useI18n } from "@/i18n/I18nProvider";

/** Prescrições recebidas: nada muda no diário até a pessoa aceitar. */
export function PrescriptionInbox() {
  const { account, dispatch } = useAppStore();
  const { t } = useI18n();
  const m = t.prescriptionInbox;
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
      dispatch((s, deps) => applyPrescription(s, first.payload, deps), m.appliedUndo);
    }
    setMsg(accepted ? m.applied : m.declined);
    setItems((xs) => xs.slice(1));
  };

  const p = first.payload;
  return (
    <section
      aria-labelledby="prescricao-titulo"
      className="mx-auto mt-4 max-w-5xl rounded-xl border border-brand-600/40 bg-brand-50 p-4 sm:mx-6"
    >
      <h2 id="prescricao-titulo" className="font-semibold">
        {m.title(first.professional)}
      </h2>
      <ul className="mt-2 space-y-1 text-sm">
        {p.energyKcal !== undefined ? (
          <li>
            {m.energy} <strong>{m.kcalDay(p.energyKcal)}</strong>
          </li>
        ) : null}
        {p.combos.map((c) => (
          <li key={c.name}>
            {m.combo} <strong>{c.name}</strong>
            {c.defaultMeal ? ` (${t.meals[c.defaultMeal as MealType]})` : ""}:{" "}
            {c.items
              .map((i) => `${catalog.byId.get(i.foodId)?.name ?? i.foodId} ${i.grams} g`)
              .join(", ")}
          </li>
        ))}
        {p.note ? <li className="italic">“{p.note}”</li> : null}
      </ul>
      <p className="mt-2 text-xs text-stone-600">{m.hint}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => void decide(true)} className={primary}>
          {m.accept}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void decide(false)}
          className={secondary}
        >
          {m.decline}
        </button>
      </div>
      <p role="status" className="sr-only">
        {msg}
      </p>
    </section>
  );
}
