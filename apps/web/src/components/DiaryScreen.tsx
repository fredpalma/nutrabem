"use client";

import { useMemo } from "react";
import { entriesFor, iqdForDate } from "@/application/diary";
import { useAppStore } from "@/application/store";
import { MEALS } from "@/application/types";
import { useCatalog } from "@/application/useCatalog";
import { useSelectedDate } from "@/lib/useSelectedDate";
import { energyTargetFor } from "@/application/profile";
import { AssistantPanel } from "./AssistantPanel";
import { DateNav } from "./DateNav";
import { HydrationCard } from "./HydrationCard";
import { IqdSummary } from "./IqdSummary";
import { MealSection } from "./MealSection";
import { StatusGate } from "./StatusGate";
import { useI18n } from "@/i18n/I18nProvider";

export function DiaryScreen() {
  const { state } = useAppStore();
  const { t, locale } = useI18n();
  const [date, setDate] = useSelectedDate();
  const catalog = useCatalog();
  const result = useMemo(() => iqdForDate(state, date, catalog.byId), [state, date, catalog]);
  const target = energyTargetFor(state.profile);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t.diary.title}</h1>
        <DateNav date={date} onChange={setDate} />
      </div>
      {locale !== "pt-BR" ? (
        <p className="text-sm text-stone-600">{t.common.foodNamesNote}</p>
      ) : null}
      <StatusGate>
        <div className="grid gap-4 md:grid-cols-[2fr_1fr]">
          <IqdSummary result={result} {...(target ? { energyTargetKcal: target.kcal } : {})} />
          <HydrationCard date={date} />
        </div>
        <AssistantPanel date={date} />
        <div className="grid gap-4 md:grid-cols-2">
          {MEALS.map((m) => (
            <MealSection
              key={m.id}
              date={date}
              meal={m.id}
              label={t.meals[m.id]}
              entries={entriesFor(state, date, m.id)}
              foods={catalog.foods}
              foodsById={catalog.byId}
            />
          ))}
        </div>
      </StatusGate>
    </div>
  );
}
