import { useState } from "react";
import { api, formatApiErrorDetail } from "../../lib/api";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../ui/dialog";
import { toast } from "sonner";
import { Plus, Cpu, Archive, PencilSimple, CalendarCheck } from "@phosphor-icons/react";
import { PhaseBar, PhaseChip, useCatalog } from "../../lib/domain";
import { EmptyState } from "../common/Kit";

const EMPTY = { code: "", name: "", process_node: "", stage: "spec", tapeout_date: "" };

function daysTo(dateStr) {
  if (!dateStr) return null;
  const ms = new Date(`${dateStr}T00:00:00`) - new Date(new Date().toDateString());
  return Math.round(ms / 86400000);
}

export default function ProjectsPanel({ projects, analytics, onChanged }) {
  const { catalog } = useCatalog();
  const stages = catalog?.stages || [];
  const [editing, setEditing] = useState(null); // null | "new" | project
  const [form, setForm] = useState(EMPTY);
  const [showArchived, setShowArchived] = useState(false);

  const hoursByCode = Object.fromEntries((analytics?.by_project || []).map((p) => [p.code, p]));
  const visible = projects.filter((p) => showArchived || p.active);

  const openNew = () => { setForm(EMPTY); setEditing("new"); };
  const openEdit = (p) => {
    setForm({ code: p.code, name: p.name, process_node: p.process_node || "", stage: p.stage, tapeout_date: p.tapeout_date || "" });
    setEditing(p);
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      const body = { name: form.name, process_node: form.process_node, stage: form.stage, tapeout_date: form.tapeout_date || null };
      if (editing === "new") {
        await api.post("/projects", { ...body, code: form.code });
        toast.success(`Created ${form.code.toUpperCase()}`);
      } else {
        await api.patch(`/projects/${editing.id}`, body);
        toast.success(`Updated ${editing.code}`);
      }
      setEditing(null);
      onChanged();
    } catch (err) {
      toast.error(formatApiErrorDetail(err.response?.data?.detail));
    }
  };

  const setActive = async (p, active) => {
    if (!active && !window.confirm(`Archive ${p.code}? Engineers can no longer book hours to it; existing hours stay in reports.`)) return;
    try {
      if (active) await api.patch(`/projects/${p.id}`, { active: true });
      else await api.delete(`/projects/${p.id}`);
      toast.success(active ? `${p.code} restored` : `${p.code} archived`);
      onChanged();
    } catch (err) {
      toast.error(formatApiErrorDetail(err.response?.data?.detail));
    }
  };

  return (
    <div className="space-y-5" data-testid="projects-panel">
      <div className="surface p-4 flex flex-wrap items-center gap-4">
        <div>
          <div className="overline">Portfolio</div>
          <div className="font-heading font-semibold text-lg">{projects.filter((p) => p.active).length} active chips</div>
        </div>
        <label className="ml-4 flex items-center gap-2 text-sm text-ink2">
          <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} /> Show archived
        </label>
        <div className="flex-1" />
        <Button className="rounded-lg btn-primary" onClick={openNew} data-testid="add-project-button">
          <Plus size={16} className="mr-2" /> New project
        </Button>
      </div>

      {visible.length === 0 ? (
        <div className="surface"><EmptyState icon={Cpu} title="No projects yet">Create a chip/program so engineers can book pre- and post-silicon hours to it.</EmptyState></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-5">
          {visible.map((p) => (
            <ProjectCard key={p.id} p={p} stages={stages} hours={hoursByCode[p.code]} onEdit={() => openEdit(p)} onToggle={(a) => setActive(p, a)} />
          ))}
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => { if (!o) setEditing(null); }}>
        <DialogContent className="rounded-2xl max-w-lg bg-white text-ink" data-testid="project-dialog">
          <DialogHeader><DialogTitle className="font-heading">{editing === "new" ? "New project" : `Edit ${editing?.code}`}</DialogTitle></DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="overline">Code</Label>
                <Input required disabled={editing !== "new"} value={form.code} maxLength={24} placeholder="ORION-A0"
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className="mt-2 rounded-lg font-mono" data-testid="project-code-input" />
              </div>
              <div>
                <Label className="overline">Process node</Label>
                <Input value={form.process_node} maxLength={24} placeholder="3nm"
                  onChange={(e) => setForm({ ...form, process_node: e.target.value })} className="mt-2 rounded-lg font-mono" data-testid="project-node-input" />
              </div>
            </div>
            <div>
              <Label className="overline">Name</Label>
              <Input required value={form.name} maxLength={100} placeholder="AI accelerator SoC"
                onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-2 rounded-lg" data-testid="project-name-input" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="overline">Lifecycle stage</Label>
                <select value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })} className="field mt-2" data-testid="project-stage-select">
                  {stages.map((s) => <option key={s.key} value={s.key}>{s.label} ({s.phase === "pre" ? "Pre-Si" : "Post-Si"})</option>)}
                </select>
              </div>
              <div>
                <Label className="overline">Tape-out date</Label>
                <Input type="date" value={form.tapeout_date} onChange={(e) => setForm({ ...form, tapeout_date: e.target.value })}
                  className="mt-2 rounded-lg font-mono" data-testid="project-tapeout-input" />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" className="rounded-lg" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit" className="rounded-lg btn-primary" data-testid="project-save-button">Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ProjectCard({ p, stages, hours, onEdit, onToggle }) {
  const stageIdx = stages.findIndex((s) => s.key === p.stage);
  const d = daysTo(p.tapeout_date);
  let tapeoutText = "No tape-out date";
  if (d !== null) tapeoutText = d > 0 ? `Tape-out in ${d} days` : d === 0 ? "Tape-out today" : `Taped out ${-d} days ago`;

  return (
    <div className={`surface accent-top p-5 ${p.active ? "" : "opacity-60"}`} data-testid={`project-card-${p.code}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold text-lg">{p.code}</span>
            {p.process_node && <span className="tag">{p.process_node}</span>}
          </div>
          <div className="text-sm text-ink2 truncate">{p.name}</div>
        </div>
        <PhaseChip phase={p.phase} />
      </div>

      {/* Lifecycle pipeline */}
      <div className="mt-5">
        <div className="flex gap-1">
          {stages.map((s, i) => (
            <div key={s.key} title={s.label} className="h-1.5 flex-1 rounded-full"
              style={{ background: i <= stageIdx ? (s.phase === "pre" ? "#4F46E5" : "#0D9488") : "#E2E8F0" }} />
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[11px] font-mono text-ink2">
          <span>SPEC</span>
          <span className="text-ink font-semibold uppercase">{stages[stageIdx]?.label}</span>
          <span>PROD</span>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 text-sm text-ink2">
        <CalendarCheck size={16} /> {tapeoutText}
      </div>

      <div className="mt-4 pt-4 border-t border-line">
        <div className="flex justify-between text-sm mb-1.5"><span className="overline">Effort in window</span><span className="font-mono font-semibold">{hours?.total || 0}h</span></div>
        <PhaseBar split={hours || {}} total={hours?.total || 0} />
      </div>

      <div className="mt-4 flex gap-2">
        <Button size="sm" variant="outline" className="rounded-lg" onClick={onEdit} data-testid={`edit-project-${p.code}`}>
          <PencilSimple size={14} className="mr-1" /> Edit
        </Button>
        <Button size="sm" variant="ghost" className="rounded-lg text-ink2" onClick={() => onToggle(!p.active)} data-testid={`toggle-project-${p.code}`}>
          <Archive size={14} className="mr-1" /> {p.active ? "Archive" : "Restore"}
        </Button>
      </div>
    </div>
  );
}
