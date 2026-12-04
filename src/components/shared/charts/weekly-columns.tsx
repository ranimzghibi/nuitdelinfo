"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/** Validated with the dataviz palette checker on the navy card surface (#0B2A42): all checks pass. */
export const SERIES_COLOR = { sessions: "#2BB5A7", observations: "#CE8A2E" } as const;

type Week = { week: string; sessions: number; observations: number };
const SERIES = [
  { key: "sessions", label: "Sessions logged" },
  { key: "observations", label: "Observations reported" },
] as const;

const W = 560;
const H = 220;
const PAD = { top: 16, right: 8, bottom: 28, left: 28 };

function weekLabel(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(new Date(iso));
}

/** Grouped weekly columns: one axis, thin rounded marks, hover/focus tooltip and a table view. */
export function WeeklyColumns({ data, title }: { data: Week[]; title: string }) {
  const [active, setActive] = useState<number | null>(null);
  const [asTable, setAsTable] = useState(false);
  const max = Math.max(4, ...data.flatMap((d) => [d.sessions, d.observations]));
  const ticks = [0, Math.ceil(max / 2), max];
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const slot = plotW / data.length;
  const barW = Math.min(14, (slot - 10) / 2);
  const y = (v: number) => PAD.top + plotH - (v / max) * plotH;

  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold">{title}</span>
        <button type="button" className="text-xs text-teal-600 underline-offset-4 hover:underline" onClick={() => setAsTable((v) => !v)}>
          {asTable ? "Show chart" : "Show as table"}
        </button>
      </figcaption>
      <ul className="flex flex-wrap gap-4 text-xs text-muted" aria-label="Legend">
        {SERIES.map((s) => (
          <li key={s.key} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm" style={{ background: SERIES_COLOR[s.key] }} aria-hidden />
            {s.label}
          </li>
        ))}
      </ul>
      {asTable ? (
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="py-1 font-normal">Week of</th>
              <th className="py-1 text-right font-normal">Sessions</th>
              <th className="py-1 text-right font-normal">Observations</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.week} className="border-t border-line">
                <td className="py-1.5">{weekLabel(d.week)}</td>
                <td className="py-1.5 text-right tabular-nums">{d.sessions}</td>
                <td className="py-1.5 text-right tabular-nums">{d.observations}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="relative">
          <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`${title}. Use the table view for exact values.`}>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="rgba(241,232,213,0.08)" strokeWidth={1} />
                <text x={PAD.left - 6} y={y(t) + 4} textAnchor="end" fontSize={10} fill="#9FB3C3">
                  {t}
                </text>
              </g>
            ))}
            <g role="list" aria-label="Weeks">
            {data.map((d, i) => {
              const x0 = PAD.left + i * slot + (slot - (barW * 2 + 2)) / 2;
              return (
                <g
                  key={d.week}
                  tabIndex={0}
                  role="listitem"
                  aria-label={`Week of ${weekLabel(d.week)}: ${d.sessions} sessions, ${d.observations} observations`}
                  onMouseEnter={() => setActive(i)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className="outline-none"
                >
                  <rect x={PAD.left + i * slot} y={PAD.top} width={slot} height={plotH} fill={active === i ? "rgba(241,232,213,0.05)" : "transparent"} />
                  {SERIES.map((s, j) => {
                    const v = d[s.key];
                    const h = Math.max(v > 0 ? 2 : 0, (v / max) * plotH);
                    return <rect key={s.key} x={x0 + j * (barW + 2)} y={PAD.top + plotH - h} width={barW} height={h} rx={Math.min(4, barW / 2)} fill={SERIES_COLOR[s.key]} />;
                  })}
                  <text x={PAD.left + i * slot + slot / 2} y={H - 8} textAnchor="middle" fontSize={10} fill="#9FB3C3">
                    {weekLabel(d.week)}
                  </text>
                </g>
              );
            })}
            </g>
          </svg>
          {active !== null && (
            <div
              role="status"
              className={cn("pointer-events-none absolute top-2 rounded-sm border border-line bg-paper px-3 py-2 text-xs shadow-glow")}
              style={{ left: `${Math.min(70, ((active + 0.5) / data.length) * 100)}%` }}
            >
              <p className="mb-1 font-semibold">Week of {weekLabel(data[active].week)}</p>
              {SERIES.map((s) => (
                <p key={s.key} className="flex items-center gap-1.5 text-ink">
                  <span className="size-2 rounded-sm" style={{ background: SERIES_COLOR[s.key] }} aria-hidden />
                  {s.label}: <strong className="tabular-nums">{data[active][s.key]}</strong>
                </p>
              ))}
            </div>
          )}
        </div>
      )}
    </figure>
  );
}
