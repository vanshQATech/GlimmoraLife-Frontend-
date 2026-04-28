"use client";

/* Compact analytics primitives for the dashboard reference layout:
   - HBarChart  : horizontal stacked-or-paired bars with legend (e.g.
                  "Vendor Policy vs Claim" style)
   - DonutChart : donut with right-side legend (e.g. "Company Wise
                  Incidents" style)

   Pure SVG, no client state, suitable for any role dashboard. */

export type HBarRow = { label: string; values: number[] };

export interface HBarChartProps {
  rows: HBarRow[];
  series: { name: string; color: string }[]; // one entry per index in row.values
  max?: number;     // optional custom max (otherwise computed)
}

export function HBarChart({ rows, series, max }: HBarChartProps) {
  const computedMax = max ?? Math.max(1, ...rows.flatMap((r) => r.values));

  return (
    <div>
      {/* Legend */}
      <div className="flex items-center gap-4 mb-4 flex-wrap">
        {series.map((s) => (
          <div key={s.name} className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm" style={{ background: s.color }} />
            <span className="text-[11.5px] font-medium text-slate-600">{s.name}</span>
          </div>
        ))}
      </div>

      {/* Rows */}
      <div className="space-y-3.5">
        {rows.map((row) => (
          <div key={row.label} className="grid grid-cols-[88px_1fr] items-center gap-3">
            <div className="text-[12px] font-semibold text-slate-700 truncate">{row.label}</div>
            <div className="space-y-1.5">
              {row.values.map((v, i) => {
                const pct = (v / computedMax) * 100;
                return (
                  <div key={i} className="relative h-2.5 rounded-full bg-slate-100">
                    <div
                      className="absolute inset-y-0 left-0 rounded-full"
                      style={{
                        width: `${pct}%`,
                        background: series[i].color,
                        transition: "width 0.6s cubic-bezier(.4,0,.2,1)",
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export type DonutSlice = { label: string; value: number; color: string };

export interface DonutChartProps {
  slices: DonutSlice[];
  size?: number;
  stroke?: number;
}

export function DonutChart({ slices, size = 160, stroke = 22 }: DonutChartProps) {
  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  let acc = 0;

  return (
    <div className="flex items-center gap-6">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#F1F5F9" strokeWidth={stroke} fill="none" />
        {slices.map((s, i) => {
          const frac = s.value / total;
          const dash = frac * c;
          const el = (
            <circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={s.color}
              strokeWidth={stroke}
              fill="none"
              strokeDasharray={`${dash} ${c - dash}`}
              strokeDashoffset={-acc}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
              strokeLinecap="butt"
            />
          );
          acc += dash;
          return el;
        })}
      </svg>

      <div className="flex-1 min-w-0 space-y-2">
        {slices.map((s) => {
          const pct = Math.round((s.value / total) * 100);
          return (
            <div key={s.label} className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: s.color }} />
                <span className="text-[12px] text-slate-700 truncate">{s.label}</span>
              </div>
              <span className="text-[12px] font-semibold text-slate-900 tabular-nums">{pct}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Default palette used across dashboards — blue/teal-leaning, low-saturation,
// matches the "minimal, premium, enterprise" direction.
export const CHART_PALETTE = {
  primary: "#0F6C74",   // teal-700
  primarySoft: "#67C7CD",
  navy: "#1E3A8A",
  navySoft: "#6B8AD8",
  amber: "#B7791F",
  amberSoft: "#FBBF24",
  red: "#C0392B",
  redSoft: "#F87171",
  green: "#2E7D32",
  greenSoft: "#86EFAC",
  slate: "#475569",
  slateSoft: "#94A3B8",
};
