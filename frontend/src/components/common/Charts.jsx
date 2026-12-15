import { ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { ChartPieSlice } from "@phosphor-icons/react";
import { PHASE_META, PHASE_ORDER } from "../../lib/domain";
import { EmptyState } from "./Kit";

const axisStyle = { fontSize: 11, fill: "#64748B", fontFamily: "JetBrains Mono, monospace" };
const tooltipStyle = { borderRadius: 10, border: "1px solid #E2E8F0", fontSize: 12, boxShadow: "0 8px 24px -12px rgba(15,23,42,.2)" };

export function PhaseDonut({ byPhase, total }) {
  const data = PHASE_ORDER.map((k) => ({ key: k, name: PHASE_META[k].label, value: byPhase?.[k] || 0 })).filter((d) => d.value > 0);
  if (!data.length) return <EmptyState icon={ChartPieSlice} title="No hours logged yet" />;
  return (
    <div className="flex flex-col sm:flex-row items-center gap-6" data-testid="phase-donut">
      <div className="relative w-48 h-48 shrink-0">
        <ResponsiveContainer>
          <PieChart>
            <Pie data={data} dataKey="value" innerRadius={62} outerRadius={88} paddingAngle={2} stroke="none" isAnimationActive={false}>
              {data.map((d) => <Cell key={d.key} fill={PHASE_META[d.key].color} />)}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} formatter={(v) => `${v}h`} />
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 grid place-items-center pointer-events-none">
          <div className="text-center">
            <div className="font-heading font-bold text-3xl">{total}</div>
            <div className="overline">hours</div>
          </div>
        </div>
      </div>
      <div className="flex-1 w-full space-y-3">
        {data.map((d) => (
          <div key={d.key}>
            <div className="flex items-center justify-between text-sm">
              <span className="inline-flex items-center gap-2 whitespace-nowrap">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: PHASE_META[d.key].color }} />
                {d.name}
              </span>
              <span className="font-mono">
                {d.value}h <span className="text-ink2">· {total ? Math.round((d.value / total) * 100) : 0}%</span>
              </span>
            </div>
            <div className="mt-1.5 h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div className="h-full rounded-full" style={{ width: `${total ? (d.value / total) * 100 : 0}%`, background: PHASE_META[d.key].color }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TrendChart({ trend, height = 240 }) {
  const data = (trend || []).map((t) => ({ ...t, label: t.week_start.slice(5) }));
  return (
    <div style={{ height }} data-testid="trend-chart">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#EEF2F7" />
          <XAxis dataKey="label" tick={axisStyle} axisLine={false} tickLine={false} />
          <YAxis tick={axisStyle} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#F1F5FF" }} formatter={(v, n) => [`${v}h`, PHASE_META[n]?.label || n]} />
          {PHASE_ORDER.map((k, i) => (
            <Bar key={k} dataKey={k} stackId="a" fill={PHASE_META[k].color} isAnimationActive={false}
              radius={i === PHASE_ORDER.length - 1 ? [4, 4, 0, 0] : 0} maxBarSize={38} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ActivityBars({ activities, limit = 10 }) {
  const rows = (activities || []).slice(0, limit);
  if (!rows.length) return <EmptyState icon={ChartPieSlice} title="No activity data">Hours split by activity appear here.</EmptyState>;
  const max = Math.max(...rows.map((r) => r.hours), 1);
  return (
    <div className="space-y-3" data-testid="activity-bars">
      {rows.map((a) => (
        <div key={a.key}>
          <div className="flex items-center justify-between text-sm">
            <span>{a.label}</span>
            <span className="font-mono text-ink2">{a.hours}h</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full rounded-full" style={{ width: `${(a.hours / max) * 100}%`, background: `linear-gradient(90deg, ${PHASE_META[a.phase].color}, ${PHASE_META[a.phase].color}AA)` }} />
          </div>
        </div>
      ))}
    </div>
  );
}
