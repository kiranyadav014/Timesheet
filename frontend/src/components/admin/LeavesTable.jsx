import { api, formatApiErrorDetail } from "../../lib/api";
import { Button } from "../ui/button";
import { toast } from "sonner";
import { CheckCircle, XCircle, Airplane } from "@phosphor-icons/react";
import { StatusTag } from "../../lib/status";
import { EmptyState, Panel, tableHead } from "../common/Kit";

export default function LeavesTable({ items, onChanged }) {
  const review = async (id, action) => {
    try {
      await api.post(`/admin/leaves/${id}/review`, { action });
      toast.success(`Leave ${action}d`);
      onChanged();
    } catch (e) {
      toast.error(formatApiErrorDetail(e.response?.data?.detail));
    }
  };

  return (
    <Panel bodyClassName="overflow-x-auto" testid="leaves-table">
      {items.length === 0 ? (
        <EmptyState icon={Airplane} title="No leaves match" />
      ) : (
        <table className="w-full text-sm">
          <thead className={tableHead}>
            <tr>
              <th className="px-5 py-3">Engineer</th>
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
            {items.map((l) => (
              <tr key={l.id} className="border-b border-line row-hover" data-testid={`leave-row-${l.id}`}>
                <td className="px-5 py-3">
                  <div className="font-medium">{l.employee_name}</div>
                  <div className="text-xs text-ink2 font-mono">{l.employee_id}</div>
                </td>
                <td className="px-5 py-3 capitalize">{l.leave_type}</td>
                <td className="px-5 py-3 font-mono">{l.start_date}</td>
                <td className="px-5 py-3 font-mono">{l.end_date}</td>
                <td className="px-5 py-3 text-right font-mono">{l.days}</td>
                <td className="px-5 py-3 max-w-xs truncate" title={l.reason}>{l.reason}</td>
                <td className="px-5 py-3"><StatusTag status={l.status} /></td>
                <td className="px-5 py-3 text-right">
                  {l.status === "pending" && (
                    <div className="flex gap-1 justify-end">
                      <Button size="sm" variant="outline" className="rounded-lg border-warn/40 text-warn hover:bg-warn-bg"
                        onClick={() => review(l.id, "reject")} data-testid={`reject-leave-${l.id}`} aria-label="Reject">
                        <XCircle size={14} />
                      </Button>
                      <Button size="sm" className="rounded-lg btn-primary" onClick={() => review(l.id, "approve")}
                        data-testid={`approve-leave-${l.id}`} aria-label="Approve">
                        <CheckCircle size={14} />
                      </Button>
                    </div>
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
