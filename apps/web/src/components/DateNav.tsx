"use client";

import { useId } from "react";
import { shiftDate } from "@/application/diary";
import type { IsoDate } from "@/application/types";

export function DateNav({ date, onChange }: { date: IsoDate; onChange: (d: IsoDate) => void }) {
  const id = useId();
  const btn = "rounded-md border border-stone-300 bg-white px-3 py-2 text-sm hover:bg-stone-100";
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        className={btn}
        onClick={() => onChange(shiftDate(date, -1))}
        aria-label="Dia anterior"
      >
        ‹
      </button>
      <label htmlFor={id} className="sr-only">
        Data
      </label>
      <input
        id={id}
        type="date"
        value={date}
        onChange={(e) => e.target.value && onChange(e.target.value)}
        className="rounded-md border border-stone-300 px-2 py-2"
      />
      <button
        type="button"
        className={btn}
        onClick={() => onChange(shiftDate(date, 1))}
        aria-label="Próximo dia"
      >
        ›
      </button>
    </div>
  );
}
