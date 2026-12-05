"use client";

import { useMemo } from "react";
import { entriesFor, iqdForDate } from "@/application/diary";
import { useAppStore } from "@/application/store";
import { MEALS } from "@/application/types";
import { DEMO_FOODS, DEMO_FOODS_BY_ID } from "@/data/demo-foods";
import { useSelectedDate } from "@/lib/useSelectedDate";
import { energyTargetFor } from "@/application/profile";
import { DateNav } from "./DateNav";
import { IqdSummary } from "./IqdSummary";
import { MealSection } from "./MealSection";
import { StatusGate } from "./StatusGate";

export function DiaryScreen() {
  const { state } = useAppStore();
  const [date, setDate] = useSelectedDate();
  const result = useMemo(() => iqdForDate(state, date, DEMO_FOODS_BY_ID), [state, date]);
  const target = energyTargetFor(state.profile);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Diário alimentar</h1>
        <DateNav date={date} onChange={setDate} />
      </div>
      <StatusGate>
        <IqdSummary result={result} {...(target ? { energyTargetKcal: target.kcal } : {})} />
        <div className="grid gap-4 md:grid-cols-2">
          {MEALS.map((m) => (
            <MealSection
              key={m.id}
              date={date}
              meal={m.id}
              label={m.label}
              entries={entriesFor(state, date, m.id)}
              foods={DEMO_FOODS}
              foodsById={DEMO_FOODS_BY_ID}
            />
          ))}
        </div>
      </StatusGate>
    </div>
  );
}
