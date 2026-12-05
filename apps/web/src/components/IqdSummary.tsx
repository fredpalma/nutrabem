import Link from "next/link";
import { roundTo } from "@nutrabem/core";
import type { IqdResult } from "@nutrabem/core";
import { fmt } from "@/lib/format";

/** Resumo compacto do IQD-R do dia, com linguagem não punitiva. */
export function IqdSummary({
  result,
  energyTargetKcal,
}: {
  result: IqdResult;
  energyTargetKcal?: number;
}) {
  if (result.status !== "ok") {
    return (
      <div className="rounded-xl border border-dashed border-stone-300 bg-white p-4 text-stone-600">
        <p className="font-medium">Qualidade da dieta (IQD-R)</p>
        <p className="text-sm">Registre a primeira refeição para ver seu índice do dia.</p>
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
          <p className="text-sm text-stone-600">Qualidade da dieta (IQD-R)</p>
          <p className="text-3xl font-bold text-brand-700">
            {fmt(score, 1)} <span className="text-base font-normal text-stone-500">/ 100</span>
          </p>
        </div>
        <p className="text-sm text-stone-600">
          {fmt(result.totalKcal)} kcal
          {energyTargetKcal ? ` de ${fmt(energyTargetKcal)} kcal da meta` : ""}
        </p>
      </div>
      <div
        role="meter"
        aria-label="Pontuação do IQD-R"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={score}
        className="mt-2 h-3 w-full overflow-hidden rounded-full bg-stone-100"
      >
        <div className="h-full rounded-full bg-brand-600" style={{ width: `${pct}%` }} />
      </div>
      {room.length > 0 && (
        <p className="mt-3 text-sm text-stone-700">
          Maior espaço para crescer hoje: {room.map((r) => r.c.label.toLowerCase()).join(" e ")}.
        </p>
      )}
      <Link href="/iqd" className="mt-2 inline-block text-sm text-brand-700 underline">
        Ver detalhes e por que cada alimento entrou em cada grupo
      </Link>
    </div>
  );
}
