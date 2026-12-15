import { useState } from "react";
import { api, formatApiErrorDetail } from "../../lib/api";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Textarea } from "../ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "../ui/dialog";
import { toast } from "sonner";
import { Plus, Trash, Airplane } from "@phosphor-icons/react";
import { StatusTag } from "../../lib/status";
import { EmptyState, Panel, tableHead } from "../common/Kit";

const EMPTY = { leave_type: "casual", start_date: "", end_date: "", reason: "" };
const LEAVE_TYPES = [
  ["sick", "Sick"], ["casual", "Casual"], ["earned", "Earned"], ["wfh", "Work from home"], ["other", "Other"],
];

export default function LeavePanel({ leaves, onChanged }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);

  const apply = async (e) => {
    e.preventDefault();
    try {
      await api.post("/leaves", form);
      toast.success("Leave request submitted");
      setForm(EMPTY);
      setOpen(false);
      onChanged();
    } catch (err) {
      toast.error(formatApiErrorDetail(err.response?.data?.detail));
    }
  };

  const cancel = async (id) => {
    if (!window.confirm("Cancel this leave request?")) return;
    try {
      await api.delete(`/leaves/${id}`);
      toast.success("Leave cancelled");
      onChanged();
    } catch (err) {
      toast.error(formatApiErrorDetail(err.response?.data?.detail));
    }
  };

  const action = (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="rounded-lg btn-primary" data-testid="apply-leave-button">
          <Plus size={16} className="mr-2" /> Apply for leave
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-2xl max-w-md bg-white text-ink" data-testid="apply-leave-dialog">
        <DialogHeader><DialogTitle className="font-heading">New leave request</DialogTitle></DialogHeader>
        <form onSubmit={apply} className="space-y-4">
          <div>
            <Label className="overline">Type</Label>
            <select value={form.leave_type} onChange={(e) => setForm({ ...form, leave_type: e.target.value })} className="field mt-2" data-testid="leave-type-select">
              {LEAVE_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="overline">From</Label>
              <Input type="date" required value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} className="mt-2 rounded-lg font-mono" data-testid="leave-start" />
            </div>
            <div>
              <Label className="overline">To</Label>
              <Input type="date" required value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} className="mt-2 rounded-lg font-mono" data-testid="leave-end" />
            </div>
          </div>
          <div>
            <Label className="overline">Reason</Label>
            <Textarea required rows={3} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="mt-2 rounded-lg" data-testid="leave-reason" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" className="rounded-lg" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" className="rounded-lg btn-primary" data-testid="submit-leave-button">Submit request</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );

  return (
    <Panel overline="Time off" title={`${leaves.length} requests`} actions={action} bodyClassName="overflow-x-auto" testid="leave-panel">
      {leaves.length === 0 ? (
        <EmptyState icon={Airplane} title="No leave requests yet">Approved leave auto-fills your timesheet.</EmptyState>
      ) : (
        <table className="w-full text-sm">
          <thead className={tableHead}>
            <tr>
              <th className="px-5 py-3">Type</th>
              <th className="px-5 py-3">From</th>
              <th className="px-5 py-3">To</th>
              <th className="px-5 py-3 text-right">Days</th>
              <th className="px-5 py-3">Reason</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {leaves.map((l) => (
              <tr key={l.id} className="border-b border-line row-hover" data-testid={`leave-row-${l.id}`}>
                <td className="px-5 py-3 capitalize">{l.leave_type}</td>
                <td className="px-5 py-3 font-mono">{l.start_date}</td>
                <td className="px-5 py-3 font-mono">{l.end_date}</td>
                <td className="px-5 py-3 text-right font-mono">{l.days}</td>
                <td className="px-5 py-3 max-w-xs truncate" title={l.reason}>{l.reason}</td>
                <td className="px-5 py-3"><StatusTag status={l.status} /></td>
                <td className="px-5 py-3 text-right">
                  {l.status === "pending" && (
                    <Button size="sm" variant="outline" className="rounded-lg border-warn/40 text-warn hover:bg-warn-bg"
                      onClick={() => cancel(l.id)} data-testid={`cancel-leave-${l.id}`}>
                      <Trash size={14} className="mr-1" /> Cancel
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Panel>
  );
}
