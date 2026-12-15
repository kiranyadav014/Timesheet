import { useState } from "react";
import { api, formatApiErrorDetail } from "../../lib/api";
import { Button } from "../ui/button";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../ui/dialog";
import { toast } from "sonner";
import { CheckCircle, XCircle, FileText } from "@phosphor-icons/react";
import { StatusTag } from "../../lib/status";
import { PhaseBar, PhaseChip, splitAllocations } from "../../lib/domain";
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

export default function TimesheetTable({ items, onChanged, activityMap = {} }) {
  const [reviewing, setReviewing] = useState(null);
  const [note, setNote] = useState("");

  const review = async (action) => {
    try {
      await api.post(`/admin/timesheets/${reviewing.id}/review`, { action, review_note: note });
      toast.success(`Timesheet ${action}d`);
      setReviewing(null);
      setNote("");
      onChanged();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    }
  };

  return (
    <Panel bodyClassName="overflow-x-auto" testid="timesheets-table">
      {items.length === 0 ? (
        <EmptyState icon={FileText} title="No timesheets match">Try another status filter.</EmptyState>
      ) : (
        <table className="w-full text-sm">
          <thead className={tableHead}>
            <tr>
              <th className="px-5 py-3">Engineer</th>
              <th className="px-5 py-3">Week</th>
              <th className="px-5 py-3 w-[26%]">Phase split</th>
              <th className="px-5 py-3 text-right">Hours</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Submitted</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((t) => (
              <tr key={t.id} className="border-b border-line row-hover" data-testid={`ts-row-${t.id}`}>
                <td className="px-5 py-3">
                  <div className="font-medium">{t.employee_name}</div>
                  <div className="text-xs text-ink2 font-mono">{t.employee_id}</div>
                </td>
                <td className="px-5 py-3 font-mono">{t.week_start}</td>
                <td className="px-5 py-3"><PhaseBar split={weekSplit(t)} /></td>
                <td className="px-5 py-3 text-right font-mono font-semibold">{t.total_hours}h</td>
                <td className="px-5 py-3"><StatusTag status={t.status} /></td>
                <td className="px-5 py-3 font-mono text-xs text-ink2">{t.submitted_at?.slice(0, 10) || "—"}</td>
                <td className="px-5 py-3 text-right">
                  <Button size="sm" variant="outline" className="rounded-lg" onClick={() => { setReviewing(t); setNote(t.review_note || ""); }} data-testid={`review-button-${t.id}`}>
                    Review
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <Dialog open={!!reviewing} onOpenChange={(o) => { if (!o) setReviewing(null); }}>
        <DialogContent className="rounded-2xl max-w-4xl max-h-[90vh] overflow-y-auto bg-white text-ink" data-testid="review-dialog">
          <DialogHeader><DialogTitle className="font-heading">Review timesheet</DialogTitle></DialogHeader>
          {reviewing && <ReviewBody reviewing={reviewing} note={note} setNote={setNote} activityMap={activityMap} />}
          <ReviewFooter reviewing={reviewing} onAction={review} onClose={() => setReviewing(null)} />
        </DialogContent>
      </Dialog>
    </Panel>
  );
}

function ReviewBody({ reviewing, note, setNote, activityMap }) {
  const split = weekSplit(reviewing);
  return (
    <div className="space-y-5 text-sm">
      <div className="grid grid-cols-3 gap-4">
        <div>
          <div className="overline">Engineer</div>
          <div className="mt-1 font-medium">{reviewing.employee_name}<div className="text-ink2 font-mono text-xs">{reviewing.employee_id}</div></div>
        </div>
        <div>
          <div className="overline">Week</div>
          <div className="mt-1 font-mono">{reviewing.week_start} → {reviewing.week_end}</div>
        </div>
        <div>
          <div className="overline">Total</div>
          <div className="mt-1 font-mono font-semibold text-lg">{reviewing.total_hours}h</div>
        </div>
      </div>

      <PhaseBar split={split} height={10} showLegend />

      <div>
        <div className="overline mb-2">Daily breakdown</div>
        <div className="border border-line rounded-xl overflow-hidden">
          {(reviewing.daily_entries || []).map((e) => (
            <div key={e.date} className="border-b border-line last:border-0 px-4 py-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="font-mono">{e.date}</span>
                  <span className="capitalize text-ink2">{e.type}</span>
                </div>
                <span className="font-mono font-semibold">{e.hours}h</span>
              </div>
              {(e.allocations || []).length > 0 && (
                <div className="mt-2 space-y-1">
                  {e.allocations.map((a, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs">
                      <PhaseChip phase={a.phase} />
                      <span className="font-mono font-semibold">{a.project_code || "—"}</span>
                      <span>{activityMap[a.activity]?.label || a.activity}</span>
                      {a.note && <span className="text-ink2 truncate">· {a.note}</span>}
                      <span className="ml-auto font-mono">{a.hours}h</span>
                    </div>
                  ))}
                </div>
              )}
              {e.tasks && <div className="mt-1.5 text-ink2 whitespace-pre-wrap">{e.tasks}</div>}
            </div>
          ))}
        </div>
      </div>

      {reviewing.notes && (
        <div>
          <div className="overline">Engineer notes</div>
          <div className="mt-1 p-3 bg-slate-50 border border-line rounded-lg whitespace-pre-wrap">{reviewing.notes}</div>
        </div>
      )}

      {reviewing.status === "pending" && (
        <div>
          <Label className="overline">Review note (optional)</Label>
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} className="mt-2 rounded-lg" rows={3} data-testid="review-note-input" />
        </div>
      )}
    </div>
  );
}

function ReviewFooter({ reviewing, onAction, onClose }) {
  if (!reviewing) return null;
  if (reviewing.status !== "pending") {
    return (
      <DialogFooter>
        <Button variant="outline" className="rounded-lg" onClick={onClose}>Close</Button>
      </DialogFooter>
    );
  }
  return (
    <DialogFooter>
      <Button variant="outline" className="rounded-lg border-warn/40 text-warn hover:bg-warn-bg" onClick={() => onAction("reject")} data-testid="reject-button">
        <XCircle size={16} className="mr-2" /> Reject
      </Button>
      <Button className="rounded-lg btn-primary" onClick={() => onAction("approve")} data-testid="approve-button">
        <CheckCircle size={16} className="mr-2" /> Approve
      </Button>
    </DialogFooter>
  );
}
