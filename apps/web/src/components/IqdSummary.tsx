"use client";

import { roundTo } from "@nutrabem/core";
import type { IqdResult } from "@nutrabem/core";
import { Link } from "@/i18n/Link";
import { useI18n } from "@/i18n/I18nProvider";

/** Resumo compacto do IQD-R do dia, com linguagem não punitiva. */
export function IqdSummary({
  result,
  energyTargetKcal,
}: {
  result: IqdResult;
  energyTargetKcal?: number;
}) {
  const { t, fmt } = useI18n();
  const m = t.iqdSummary;
  if (result.status !== "ok") {
    return (
      <div className="rounded-xl border border-dashed border-stone-300 bg-white p-4 text-stone-600">
        <p className="font-medium">{m.title}</p>
        <p className="text-sm">{m.empty}</p>
      </div>
    );
  }
  const score = roundTo(result.totalScore, 1);
  const pct = Math.min(100, Math.max(0, result.totalScore));
  const room = result.components
    .map((c) => ({ c, gap: c.maxScore - c.score }))
    .filter((x) => x.gap > 0.05)
    .sort((a, b) => b.gap - a.gap)
    .slice(0, 2);

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-sm text-stone-600">{m.title}</p>
          <p className="text-3xl font-bold text-brand-700">
            {fmt(score, 1)} <span className="text-base font-normal text-stone-500">/ 100</span>
          </p>
        </div>
        <p className="text-sm text-stone-600">
          {fmt(result.totalKcal)} kcal
          {energyTargetKcal ? m.ofTarget(fmt(energyTargetKcal)) : ""}
        </p>
      </div>
      <div
        role="meter"
        aria-label={m.meter}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={score}
        className="mt-2 h-3 w-full overflow-hidden rounded-full bg-stone-100"
      >
        <div className="h-full rounded-full bg-brand-600" style={{ width: `${pct}%` }} />
      </div>
      {room.length > 0 && (
        <p className="mt-3 text-sm text-stone-700">
          {m.room(room.map((r) => t.iqdComponents[r.c.id].toLowerCase()))}
        </p>
      )}
      <Link href="/iqd" className="mt-2 inline-block text-sm text-brand-700 underline">
        {m.details}
      </Link>
    </div>
  );
}
