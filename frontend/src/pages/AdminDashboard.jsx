import { useEffect, useState, useCallback } from "react";
import { api, formatApiErrorDetail, API } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { toast } from "sonner";
import {
  Download, EnvelopeSimple, UsersThree, FileText, ChartBar, Calendar, SquaresFour, Cpu, TestTube,
  HourglassMedium, Warning, Stack, Timer, ArrowsClockwise,
} from "@phosphor-icons/react";

import AppShell from "../components/layout/AppShell";
import TimesheetTable from "../components/admin/TimesheetTable";
import LeavesTable from "../components/admin/LeavesTable";
import EmployeesPanel from "../components/admin/EmployeesPanel";
import ProjectsPanel from "../components/admin/ProjectsPanel";
import { StatCard, Panel, tableHead } from "../components/common/Kit";
import { PhaseDonut, TrendChart, ActivityBars } from "../components/common/Charts";
import { PhaseBar, useCatalog } from "../lib/domain";

const TITLES = {
  overview: ["Control room", "Engineering overview"],
  timesheets: ["Review queue", "Timesheets"],
  projects: ["Silicon portfolio", "Projects & chips"],
  employees: ["Roster", "Engineers"],
  leaves: ["Time off", "Leave requests"],
  reports: ["Exports", "Reports & reminders"],
};

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState("overview");
  const [summary, setSummary] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [weeks, setWeeks] = useState(8);
  const [employees, setEmployees] = useState([]);
  const [timesheets, setTimesheets] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [filterStatus, setFilterStatus] = useState("pending");
  const [filterEmp, setFilterEmp] = useState("");
  const [leaveStatus, setLeaveStatus] = useState("pending");
  const { activityMap, projects, reloadProjects } = useCatalog({ includeInactive: true });

  const loadSummary = useCallback(async () => {
    try {
      const { data } = await api.get("/admin/reports/summary");
      setSummary(data);
    } catch {
      // non-fatal: leave summary as-is
    }
  }, []);

  const loadAnalytics = useCallback(async () => {
    try {
      const { data } = await api.get("/admin/analytics", { params: { weeks } });
      setAnalytics(data);
    } catch {
      // non-fatal
    }
  }, [weeks]);

  const loadEmployees = useCallback(async () => {
    try {
      const { data } = await api.get("/employees");
      setEmployees(data);
    } catch {
      // non-fatal
    }
  }, []);

  const loadTimesheets = useCallback(async () => {
    try {
      const params = {};
      if (filterStatus) params.status_filter = filterStatus;
      if (filterEmp) params.employee_id = filterEmp;
      const { data } = await api.get("/admin/timesheets", { params });
      setTimesheets(data);
    } catch (err) {
      toast.error(formatApiErrorDetail(err.response?.data?.detail));
    }
  }, [filterStatus, filterEmp]);

  const loadLeaves = useCallback(async () => {
    try {
      const params = {};
      if (leaveStatus) params.status_filter = leaveStatus;
      const { data } = await api.get("/admin/leaves", { params });
      setLeaves(data);
    } catch (err) {
      toast.error(formatApiErrorDetail(err.response?.data?.detail));
    }
  }, [leaveStatus]);

  useEffect(() => { loadSummary(); loadEmployees(); }, [loadSummary, loadEmployees]);
  useEffect(() => { loadAnalytics(); }, [loadAnalytics]);
  useEffect(() => { loadTimesheets(); }, [loadTimesheets]);
  useEffect(() => { loadLeaves(); }, [loadLeaves]);

  const downloadCsv = async () => {
    try {
      const params = new URLSearchParams();
      if (filterStatus) params.set("status_filter", filterStatus);
      if (filterEmp) params.set("employee_id", filterEmp);
      const res = await fetch(`${API}/admin/reports/csv?${params}`, { credentials: "include" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `silicon_timesheets_${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("CSV downloaded");
    } catch (err) {
      toast.error(`Download failed: ${err.message}`);
    }
  };

  const sendReminder = async (kind) => {
    try {
      const { data } = await api.post(`/admin/send-${kind}-reminders`);
      toast.success(`${kind === "daily" ? "Daily" : "Friday"} reminders: targeted=${data.missing_employees ?? 0}, sent=${data.sent ?? 0}`);
    } catch (err) {
      toast.error(formatApiErrorDetail(err.response?.data?.detail));
    }
  };

  const refreshTs = () => { loadTimesheets(); loadSummary(); loadAnalytics(); };
  const refreshLeaves = () => { loadLeaves(); loadSummary(); };
  const refreshEmployees = () => { loadEmployees(); loadSummary(); };
  const refreshProjects = () => { reloadProjects(); loadAnalytics(); };

  const nav = [
    { key: "overview", label: "Overview", icon: SquaresFour },
    { key: "timesheets", label: "Timesheets", icon: FileText, badge: summary?.pending || 0 },
    { key: "projects", label: "Projects", icon: Cpu },
    { key: "employees", label: "Engineers", icon: UsersThree },
    { key: "leaves", label: "Leaves", icon: Calendar, badge: summary?.pending_leaves || 0 },
    { key: "reports", label: "Reports", icon: ChartBar },
  ];
  const [subtitle, title] = TITLES[tab];

  return (
    <AppShell nav={nav} active={tab} onNavigate={setTab} user={user} onLogout={logout} roleLabel="Admin · Engineering lead"
      title={title} subtitle={subtitle}
      actions={<span className="tag chip-pre" data-testid="admin-tag">Admin</span>}>
      {tab === "overview" && (
        <OverviewSection summary={summary} analytics={analytics} weeks={weeks} setWeeks={setWeeks}
          onRefresh={() => { loadSummary(); loadAnalytics(); }} goTo={setTab} />
      )}

      {tab === "timesheets" && (
        <div className="space-y-4">
          <div className="surface p-4 flex flex-wrap items-end gap-4" data-testid="filters-row">
            <div className="min-w-[180px]">
              <Label className="overline">Status</Label>
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="field mt-2" data-testid="filter-status">
                {["all", "pending", "approved", "rejected", "draft"].map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
              </select>
            </div>
            <div className="min-w-[180px]">
              <Label className="overline">Employee ID</Label>
              <Input value={filterEmp} onChange={(e) => setFilterEmp(e.target.value.toUpperCase())} placeholder="EMP001" className="mt-2 rounded-lg h-9 font-mono" data-testid="filter-employee" />
            </div>
            <div className="flex-1" />
            <Button onClick={downloadCsv} variant="outline" className="rounded-lg h-9" data-testid="export-csv-button">
              <Download size={16} className="mr-2" /> Export CSV
            </Button>
          </div>
          <TimesheetTable items={timesheets} onChanged={refreshTs} activityMap={activityMap} />
        </div>
      )}

      {tab === "projects" && <ProjectsPanel projects={projects} analytics={analytics} onChanged={refreshProjects} />}

      {tab === "employees" && <EmployeesPanel employees={employees} analytics={analytics} onChanged={refreshEmployees} />}

      {tab === "leaves" && (
        <div className="space-y-4">
          <div className="surface p-4" data-testid="leaves-toolbar">
            <Label className="overline">Status</Label>
            <select value={leaveStatus} onChange={(e) => setLeaveStatus(e.target.value)} className="field mt-2 !w-[200px]" data-testid="leave-filter">
              {["all", "pending", "approved", "rejected"].map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
            </select>
          </div>
          <LeavesTable items={leaves} onChanged={refreshLeaves} />
        </div>
      )}

      {tab === "reports" && <ReportsSection downloadCsv={downloadCsv} sendReminder={sendReminder} />}
    </AppShell>
  );
}

function OverviewSection({ summary, analytics, weeks, setWeeks, onRefresh, goTo }) {
  return (
    <div className="space-y-6">
      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4" data-testid="summary-stats">
          <StatCard label="Engineers" value={summary.total_employees} icon={UsersThree} testid="stat-employees" />
          <StatCard label="Active chips" value={analytics?.active_projects ?? "—"} icon={Stack} tone="gen" testid="stat-projects" />
          <StatCard label="Pending review" value={summary.pending} icon={HourglassMedium} tone="pre" testid="stat-pending" />
          <StatCard label="Submitted wk" value={summary.submitted_this_week} icon={FileText} tone="ok" testid="stat-submitted" />
          <StatCard label="Missing wk" value={summary.missing_this_week} icon={Warning} tone={summary.missing_this_week ? "warn" : "ok"} testid="stat-missing" />
          <StatCard label="Pending leaves" value={summary.pending_leaves} icon={Calendar} tone="post" testid="stat-pending-leaves" />
        </div>
      )}

      <div className="surface p-4 flex flex-wrap items-center gap-4">
        <div className="overline">Analytics window</div>
        <div className="flex gap-1 bg-slate-100 rounded-lg p-1">
          {[4, 8, 12, 26].map((w) => (
            <button key={w} onClick={() => setWeeks(w)}
              className={`px-3 py-1 rounded-md text-xs font-mono ${weeks === w ? "bg-white shadow-sm text-brand font-semibold" : "text-ink2"}`}
              data-testid={`weeks-${w}`}>{w}W</button>
          ))}
        </div>
        <div className="flex-1" />
        <Button variant="ghost" size="sm" onClick={onRefresh} className="rounded-lg text-ink2"><ArrowsClockwise size={14} className="mr-1" /> Refresh</Button>
      </div>

      {analytics && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <StatCard label={`Logged (${weeks}W)`} value={analytics.total_hours} unit="h" icon={Timer} />
            <StatCard label="Pre-silicon effort" value={analytics.by_phase.pre} unit="h" icon={Cpu} tone="pre"
              hint={pct(analytics.by_phase.pre, analytics.total_hours)} />
            <StatCard label="Post-silicon effort" value={analytics.by_phase.post} unit="h" icon={TestTube} tone="post"
              hint={pct(analytics.by_phase.post, analytics.total_hours)} />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-[1.5fr_1fr] gap-6">
            <Panel overline="Weekly trend" title="Effort by silicon phase"><TrendChart trend={analytics.trend} height={280} /></Panel>
            <Panel overline="Distribution" title="Phase split"><PhaseDonut byPhase={analytics.by_phase} total={analytics.total_hours} /></Panel>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <Panel overline="Burn by chip" title="Project effort" actions={<Button size="sm" variant="ghost" className="rounded-lg text-brand" onClick={() => goTo("projects")}>Manage →</Button>}>
              <ProjectBurn projects={analytics.by_project} />
            </Panel>
            <Panel overline="Where time goes" title="Top activities"><ActivityBars activities={analytics.by_activity} /></Panel>
          </div>

          <Panel overline="Team" title="Engineer load" bodyClassName="overflow-x-auto">
            <EngineerLoad rows={analytics.by_employee} weeks={weeks} />
          </Panel>
        </>
      )}
    </div>
  );
}

const pct = (v, total) => (total ? `${Math.round((v / total) * 100)}% of logged hours` : "No hours yet");

function ProjectBurn({ projects }) {
  if (!projects.length) return <div className="text-sm text-ink2">No hours booked against chips yet. Create projects and ask engineers to split their hours.</div>;
  const max = Math.max(...projects.map((p) => p.total), 1);
  return (
    <div className="space-y-4" data-testid="project-burn">
      {projects.slice(0, 8).map((p) => (
        <div key={p.code}>
          <div className="flex justify-between text-sm">
            <span className="font-mono font-semibold">{p.code}</span>
            <span className="font-mono">{p.total}h</span>
          </div>
          {/* Bar length is relative to the busiest chip; colours show its phase mix. */}
          <div className="mt-1.5" style={{ width: `${Math.max((p.total / max) * 100, 4)}%` }}><PhaseBar split={p} total={p.total} /></div>
        </div>
      ))}
    </div>
  );
}

function EngineerLoad({ rows, weeks }) {
  if (!rows.length) return <div className="p-5 text-sm text-ink2">No submissions in this window.</div>;
  return (
    <table className="w-full text-sm" data-testid="engineer-load">
      <thead className={tableHead}>
        <tr>
          <th className="px-5 py-3">Engineer</th>
          <th className="px-5 py-3 w-[40%]">Phase mix</th>
          <th className="px-5 py-3 text-right">Pre</th>
          <th className="px-5 py-3 text-right">Post</th>
          <th className="px-5 py-3 text-right">Total</th>
          <th className="px-5 py-3 text-right">Avg / wk</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((e) => (
          <tr key={e.employee_id} className="border-b border-line row-hover">
            <td className="px-5 py-3"><div className="font-medium">{e.name}</div><div className="text-xs font-mono text-ink2">{e.employee_id}</div></td>
            <td className="px-5 py-3"><PhaseBar split={e} total={e.total} /></td>
            <td className="px-5 py-3 text-right font-mono text-pre">{e.pre}h</td>
            <td className="px-5 py-3 text-right font-mono text-post">{e.post}h</td>
            <td className="px-5 py-3 text-right font-mono font-semibold">{e.total}h</td>
            <td className="px-5 py-3 text-right font-mono text-ink2">{Math.round((e.total / weeks) * 10) / 10}h</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ReportsSection({ downloadCsv, sendReminder }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Panel overline="Export" title="Effort report (CSV)" className="accent-top">
        <p className="text-sm text-ink2">
          One row per allocation with <b>Project</b>, <b>Phase</b> (Pre / Post-Silicon) and <b>Activity</b> columns. It uses the filters from the Timesheets view.
        </p>
        <Button onClick={downloadCsv} className="mt-5 rounded-lg btn-primary" data-testid="reports-export-csv">
          <Download size={16} className="mr-2" /> Export current view
        </Button>
      </Panel>
      <Panel overline="Compliance" title="Reminders">
        <p className="text-sm text-ink2">Reminders are sent automatically (Mon–Fri 18:00 UTC and Friday 09:00 UTC). Trigger them manually here.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button onClick={() => sendReminder("daily")} variant="outline" className="rounded-lg" data-testid="reports-send-daily">
            <EnvelopeSimple size={16} className="mr-2" /> Daily reminders
          </Button>
          <Button onClick={() => sendReminder("friday")} variant="outline" className="rounded-lg" data-testid="reports-send-friday">
            <EnvelopeSimple size={16} className="mr-2" /> Friday reminders
          </Button>
        </div>
      </Panel>
    </div>
  );
}
