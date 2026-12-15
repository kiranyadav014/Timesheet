import { ClockCounterClockwise } from "@phosphor-icons/react";
import { StatusTag } from "../../lib/status";
import { PhaseBar, splitAllocations } from "../../lib/domain";
import { EmptyState, Panel, tableHead } from "../common/Kit";

function weekSplit(t) {
  const split = { pre: 0, post: 0, general: 0, unallocated: 0 };
  for (const e of t.daily_entries || []) {
    if (e.type !== "work") continue;
    const s = splitAllocations(e.allocations || [], e.hours);
    for (const k of Object.keys(split)) split[k] += s[k] || 0;
  }
  return split;
}

export default function HistoryTable({ history }) {
  return (
    <Panel overline="Archive" title="Submission history" bodyClassName="overflow-x-auto" testid="history-table">
      {history.length === 0 ? (
        <EmptyState icon={ClockCounterClockwise} title="No submissions yet" />
      ) : (
        <table className="w-full text-sm">
          <thead className={tableHead}>
            <tr>
              <th className="px-5 py-3">Week</th>
              <th className="px-5 py-3 w-[30%]">Phase split</th>
              <th className="px-5 py-3 text-right">Hours</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Submitted</th>
            </tr>
          </thead>
          <tbody>
            {history.map((t) => (
              <tr key={t.id} className="border-b border-line row-hover" data-testid={`history-row-${t.week_start}`}>
                <td className="px-5 py-3 font-mono">{t.week_start} → {t.week_end}</td>
                <td className="px-5 py-3"><PhaseBar split={weekSplit(t)} /></td>
                <td className="px-5 py-3 text-right font-mono font-semibold">{t.total_hours}h</td>
                <td className="px-5 py-3"><StatusTag status={t.status} /></td>
                <td className="px-5 py-3 text-xs text-ink2 font-mono">{t.submitted_at?.slice(0, 10) || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Panel>
  );
}
