"use client";

import { useId, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { useI18n } from "@/i18n/I18nProvider";

export interface TrendPoint {
  readonly date: string;
  readonly value: number | null;
}

const W = 640;
const H = 190;
const PAD = { top: 16, right: 16, bottom: 28, left: 44 };
const SERIES = "#1f7a4d"; // validado: contraste ≥ 3:1 sobre branco

/**
 * Linha temporal de série única (sem legenda: o título nomeia a série).
 * Crosshair que encaixa no dia mais próximo, navegação por setas e tabela alternativa.
 * Para o leitor de tela o gráfico é um controle deslizante (role="slider") que percorre os
 * dias: é um papel interativo, então NVDA, JAWS, Orca, TalkBack e VoiceOver entregam as
 * setas, Home e End ao gráfico (com role="img" elas ficavam presas na leitura da página),
 * e cada dia é falado pelo aria-valuetext, sem depender de região viva.
 */
export function TrendChart({
  title,
  unit,
  points,
  decimals = 1,
  yMin,
  yMax,
}: {
  title: string;
  unit: string;
  points: readonly TrendPoint[];
  decimals?: number;
  yMin?: number;
  yMax?: number;
}) {
  const id = useId();
  const { t, fmt, fmtDate } = useI18n();
  const m = t.chart;
  const shortDate = (iso: string) => fmtDate(iso, { day: "2-digit", month: "2-digit" });
  const [active, setActive] = useState<number | null>(null);
  const values = points.flatMap((p) => (p.value === null ? [] : [p.value]));

  if (values.length === 0) {
    return (
      <figure className="rounded-xl border border-stone-200 bg-white p-4">
        <figcaption className="font-semibold">{title}</figcaption>
        <p className="mt-2 text-sm text-stone-600">{m.empty}</p>
      </figure>
    );
  }

  const lo = yMin ?? Math.min(...values);
  const hi = yMax ?? Math.max(...values);
  const span = hi - lo || 1;
  const y0 = yMin ?? lo - span * 0.1;
  const y1 = yMax ?? hi + span * 0.1;
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const x = (i: number) =>
    PAD.left + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const y = (v: number) => PAD.top + innerH - ((v - y0) / (y1 - y0)) * innerH;

  // Segmentos contínuos (dias sem registro quebram a linha, sem interpolar).
  const segments: string[] = [];
  let current = "";
  points.forEach((p, i) => {
    if (p.value === null) {
      if (current) segments.push(current);
      current = "";
    } else current += `${current ? "L" : "M"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`;
  });
  if (current) segments.push(current);

  const ticks = [y0, (y0 + y1) / 2, y1];
  const labelEvery = Math.max(1, Math.ceil(points.length / 7));

  const onMove = (e: PointerEvent<SVGRectElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rel = ((e.clientX - rect.left) / rect.width) * innerW;
    const i = points.length === 1 ? 0 : Math.round((rel / innerW) * (points.length - 1));
    setActive(Math.min(points.length - 1, Math.max(0, i)));
  };
  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key === "ArrowRight") setActive((a) => Math.min(points.length - 1, (a ?? -1) + 1));
    else if (e.key === "Home") setActive(0);
    else if (e.key === "End") setActive(points.length - 1);
    else if (e.key === "ArrowLeft") setActive((a) => Math.max(0, (a ?? points.length) - 1));
    else if (e.key === "Escape") setActive(null);
    else return;
    e.preventDefault();
  };
  const ap = active !== null ? points[active] : undefined;
  const focusIndex = active ?? points.length - 1;
  const dayText = (p: TrendPoint) =>
    `${shortDate(p.date)}: ${p.value === null ? m.noRecord : `${fmt(p.value, decimals)} ${unit}`}`;

  return (
    <figure className="rounded-xl border border-stone-200 bg-white p-4">
      <figcaption id={`${id}-t`} className="font-semibold">
        {title}
      </figcaption>
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="mt-2 h-auto w-full"
          role="slider"
          aria-orientation="horizontal"
          aria-labelledby={`${id}-t`}
          aria-describedby={`${id}-help`}
          aria-valuemin={0}
          aria-valuemax={points.length - 1}
          aria-valuenow={focusIndex}
          aria-valuetext={points[focusIndex] ? dayText(points[focusIndex]) : undefined}
          tabIndex={0}
          onKeyDown={onKey}
          onFocus={() => setActive((a) => a ?? points.length - 1)}
          onBlur={() => setActive(null)}
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={PAD.left}
                x2={W - PAD.right}
                y1={y(tick)}
                y2={y(tick)}
                stroke="#e7e5e4"
                strokeWidth={1}
              />
              <text x={PAD.left - 6} y={y(tick) + 4} textAnchor="end" fontSize={11} fill="#57534e">
                {fmt(tick, decimals)}
              </text>
            </g>
          ))}
          {points.map((p, i) =>
            i % labelEvery === 0 ? (
              <text
                key={p.date}
                x={x(i)}
                y={H - 8}
                textAnchor="middle"
                fontSize={11}
                fill="#57534e"
              >
                {shortDate(p.date)}
              </text>
            ) : null,
          )}
          {segments.map((d) => (
            <path
              key={d}
              d={d}
              fill="none"
              stroke={SERIES}
              strokeWidth={2}
              strokeLinejoin="round"
            />
          ))}
          {points.map((p, i) =>
            p.value === null ? null : (
              <circle
                key={p.date}
                cx={x(i)}
                cy={y(p.value)}
                r={4}
                fill={SERIES}
                stroke="#fff"
                strokeWidth={2}
              />
            ),
          )}
          {ap && active !== null && (
            <line
              x1={x(active)}
              x2={x(active)}
              y1={PAD.top}
              y2={PAD.top + innerH}
              stroke="#a8a29e"
              strokeWidth={1}
            />
          )}
          <rect
            x={PAD.left}
            y={PAD.top}
            width={innerW}
            height={innerH}
            fill="transparent"
            onPointerMove={onMove}
            onPointerLeave={() => setActive(null)}
          />
        </svg>
        {ap && active !== null && (
          <div
            className="pointer-events-none absolute top-2 rounded-md border border-stone-200 bg-white px-3 py-2 text-sm shadow"
            style={{ left: `${(x(active) / W) * 100}%`, transform: "translateX(-50%)" }}
          >
            <strong className="block">
              {ap.value === null ? m.noRecord : `${fmt(ap.value, decimals)} ${unit}`}
            </strong>
            <span className="text-stone-600">{shortDate(ap.date)}</span>
          </div>
        )}
      </div>
      <p id={`${id}-help`} className="sr-only">
        {m.arrows}
      </p>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-brand-700">{m.asTable}</summary>
        <table className="mt-2 w-full text-left">
          <thead>
            <tr>
              <th scope="col">{m.date}</th>
              <th scope="col" className="text-right">
                {unit}
              </th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.date}>
                <td>{shortDate(p.date)}</td>
                <td className="text-right tabular-nums">
                  {p.value === null ? "—" : fmt(p.value, decimals)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
