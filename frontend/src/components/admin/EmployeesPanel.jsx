import { useState } from "react";
import { api, formatApiErrorDetail } from "../../lib/api";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "../ui/dialog";
import { toast } from "sonner";
import { Plus, Trash, UsersThree } from "@phosphor-icons/react";
import { PhaseBar } from "../../lib/domain";
import { EmptyState, Panel, tableHead } from "../common/Kit";

const EMPTY_FORM = { employee_id: "", name: "", email: "", password: "", department: "", position: "" };

// Common semiconductor teams, offered as suggestions (free text still allowed).
const TEAMS = [
  "Architecture", "RTL Design", "Design Verification", "DFT", "Physical Design", "STA / Signoff",
  "Analog / Mixed-Signal", "Post-Si Validation", "Silicon Bring-up", "Characterization", "Product / ATE Test",
  "Firmware", "CAD / EDA",
];

export default function EmployeesPanel({ employees, analytics, onChanged }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const load = Object.fromEntries((analytics?.by_employee || []).map((e) => [e.employee_id, e]));

  const create = async (e) => {
    e.preventDefault();
    try {
      await api.post("/employees", form);
      toast.success(`Created ${form.employee_id}`);
      setOpen(false);
      setForm(EMPTY_FORM);
      onChanged();
    } catch (err) {
      toast.error(formatApiErrorDetail(err.response?.data?.detail));
    }
  };

  const remove = async (emp_id) => {
    if (!window.confirm(`Delete ${emp_id}? This also deletes all their timesheets and leaves.`)) return;
    try {
      await api.delete(`/employees/${emp_id}`);
      toast.success("Engineer deleted");
      onChanged();
    } catch (err) {
      toast.error(formatApiErrorDetail(err.response?.data?.detail));
    }
  };

  const action = (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="rounded-lg btn-primary" data-testid="add-employee-button">
          <Plus size={16} className="mr-2" /> Add engineer
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-2xl max-w-lg bg-white text-ink" data-testid="add-employee-dialog">
        <DialogHeader><DialogTitle className="font-heading">New engineer</DialogTitle></DialogHeader>
        <form onSubmit={create} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Employee ID" testid="emp-id-input" value={form.employee_id} onChange={(v) => setForm({ ...form, employee_id: v.toUpperCase() })} required mono placeholder="EMP001" />
            <Field label="Full name" testid="emp-name-input" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
            <Field label="Email" testid="emp-email-input" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} required />
            <Field label="Initial password" testid="emp-password-input" value={form.password} onChange={(v) => setForm({ ...form, password: v })} required mono />
            <Field label="Team" testid="emp-department-input" value={form.department} onChange={(v) => setForm({ ...form, department: v })} list="team-options" placeholder="Design Verification" />
            <Field label="Role" testid="emp-position-input" value={form.position} onChange={(v) => setForm({ ...form, position: v })} placeholder="Senior DV Engineer" />
          </div>
          <datalist id="team-options">{TEAMS.map((t) => <option key={t} value={t} />)}</datalist>
          <DialogFooter>
            <Button type="button" variant="outline" className="rounded-lg" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" className="rounded-lg btn-primary" data-testid="create-employee-submit">Create</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );

  return (
    <Panel overline="Roster" title={`${employees.length} engineers`} actions={action} bodyClassName="overflow-x-auto" testid="employees-panel">
      {employees.length === 0 ? (
        <EmptyState icon={UsersThree} title="No engineers yet">Add one to get started.</EmptyState>
      ) : (
        <table className="w-full text-sm">
          <thead className={tableHead}>
            <tr>
              <th className="px-5 py-3">Employee ID</th>
              <th className="px-5 py-3">Name</th>
              <th className="px-5 py-3">Team</th>
              <th className="px-5 py-3">Role</th>
              <th className="px-5 py-3 w-[22%]">Recent phase mix</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {employees.map((e) => (
              <tr key={e.id} className="border-b border-line row-hover" data-testid={`emp-row-${e.employee_id}`}>
                <td className="px-5 py-3 font-mono font-semibold">{e.employee_id}</td>
                <td className="px-5 py-3"><div>{e.name}</div><div className="text-xs text-ink2">{e.email}</div></td>
                <td className="px-5 py-3">{e.department ? <span className="tag">{e.department}</span> : "—"}</td>
                <td className="px-5 py-3">{e.position || "—"}</td>
                <td className="px-5 py-3">
                  {load[e.employee_id] ? (
                    <div><PhaseBar split={load[e.employee_id]} total={load[e.employee_id].total} /><div className="text-[11px] font-mono text-ink2 mt-1">{load[e.employee_id].total}h</div></div>
                  ) : <span className="text-xs text-ink2">No hours</span>}
                </td>
                <td className="px-5 py-3 text-right">
                  <Button size="sm" variant="outline" className="rounded-lg border-warn/40 text-warn hover:bg-warn-bg"
                    onClick={() => remove(e.employee_id)} data-testid={`delete-emp-${e.employee_id}`}>
                    <Trash size={14} className="mr-1" /> Delete
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Panel>
  );
}

function Field({ label, testid, value, onChange, required = false, type = "text", mono = false, placeholder = "", list }) {
  return (
    <div>
      <Label className="overline">{label}</Label>
      <Input type={type} required={required} value={value} placeholder={placeholder} list={list}
        onChange={(e) => onChange(e.target.value)} className={`mt-2 rounded-lg ${mono ? "font-mono" : ""}`} data-testid={testid} />
    </div>
  );
}
