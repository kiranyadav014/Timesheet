import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { Button } from "../components/ui/button";
import { Textarea } from "../components/ui/textarea";
import { Label } from "../components/ui/label";
import {
  PaperPlaneTilt, CalendarBlank, ChartLineUp, Airplane, ClockCounterClockwise,
  Timer, Cpu, TestTube, Stack,
} from "@phosphor-icons/react";

import AppShell from "../components/layout/AppShell";
import StatusBanners from "../components/employee/StatusBanners";
import DaysGrid from "../components/employee/DaysGrid";
import HistoryTable from "../components/employee/HistoryTable";
import LeavePanel from "../components/employee/LeavePanel";
import { StatCard, Panel } from "../components/common/Kit";
import { PhaseDonut, TrendChart, ActivityBars } from "../components/common/Charts";
import { StatusTag } from "../lib/status";
import { PhaseBar, splitAllocations, useCatalog } from "../lib/domain";
import { useEmployeeTimesheet, dayHours } from "../hooks/useEmployeeTimesheet";

const NAV = [
  { key: "week", label: "Timesheet", icon: CalendarBlank },
  { key: "insights", label: "My insights", icon: ChartLineUp },
  { key: "leave", label: "Leaves", icon: Airplane },
  { key: "history", label: "History", icon: ClockCounterClockwise },
];

const TITLES = {
  week: ["Engineering log", "Your week"],
  insights: ["Last 8 weeks", "My effort insights"],
  leave: ["Time off", "Leaves"],
  history: ["Archive", "History"],
};

export default function EmployeeDashboard() {
  const { user, logout } = useAuth();
  const [params] = useSearchParams();
  const missingFromUrl = (params.get("missing") || "").split(",").filter(Boolean);
  const [section, setSection] = useState("week");
  const { catalog, activityMap, projects } = useCatalog();

  const t = useEmployeeTimesheet();
  const { status, week, history, leaves, analytics, activeWeekStart, setActiveWeekStart,
          notes, setNotes, submitting, savingDate, dayRefs,
          updateDay, saveDay, submitWeek, loadAll } = t;

  // Scroll to first missing day mentioned in the email link
  useEffect(() => {
    if (!week || missingFromUrl.length === 0) return;
    const target = missingFromUrl.find((d) => dayRefs.current[d]);
    if (!target) return;
    const el = dayRefs.current[target];
    const id = setTimeout(() => el?.scrollIntoView({ behavior: "smooth", block: "center" }), 300);
    return () => clearTimeout(id);
  }, [week, missingFromUrl, dayRefs]);

  const pendingLeaves = leaves.filter((l) => l.status === "pending").length;
  const nav = NAV.map((n) => (n.key === "leave" && pendingLeaves ? { ...n, badge: pendingLeaves } : n));
  const [subtitle, title] = TITLES[section];

  return (
    <AppShell nav={nav} active={section} onNavigate={setSection} user={user} onLogout={logout}
      roleLabel="Engineer" title={section === "week" ? `${title}, ${user.name.split(" ")[0]}` : title} subtitle={subtitle}
      actions={week && <StatusTag status={week.status} />}>
      {!status || !week ? (
        <div className="text-ink2">Loading…</div>
      ) : (
        <>
          {section === "week" && (
            <WeekSection
              status={status} week={week} activeWeekStart={activeWeekStart} setActiveWeekStart={setActiveWeekStart}
              missingFromUrl={missingFromUrl} updateDay={updateDay} saveDay={saveDay} savingDate={savingDate} dayRefs={dayRefs}
              notes={notes} setNotes={setNotes} submitting={submitting} submitWeek={submitWeek}
              catalog={catalog} activityMap={activityMap} projects={projects}
            />
          )}
          {section === "insights" && <InsightsSection analytics={analytics} />}
          {section === "leave" && <LeavePanel leaves={leaves} onChanged={loadAll} />}
          {section === "history" && <HistoryTable history={history} />}
        </>
      )}
    </AppShell>
  );
}

function WeekSection({ status, week, activeWeekStart, setActiveWeekStart, missingFromUrl, updateDay, saveDay, savingDate, dayRefs,
                       notes, setNotes, submitting, submitWeek, catalog, activityMap, projects }) {
  const editable = !["pending", "approved"].includes(week.status);
  const split = { pre: 0, post: 0, general: 0, unallocated: 0 };
  for (const d of week.days) {
    if (d.type !== "work") continue;
    const s = splitAllocations(d.allocations || [], dayHours(d));
    for (const k of Object.keys(split)) split[k] += s[k] || 0;
  }
  const chips = new Set(week.days.flatMap((d) => (d.allocations || []).map((a) => a.project_id).filter(Boolean)));
  const filledDays = week.days.filter((d) => d.from_leave || d.type !== "work" || dayHours(d) > 0).length;
  const unsaved = week.days.some((d) => d.dirty);

  return (
    <div className="space-y-6">
      <StatusBanners status={status} week={week} missingFromUrl={missingFromUrl} />

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Week total" value={week.total_hours} unit="h" icon={Timer} hint={`${filledDays}/5 days filled`} testid="stat-week-total" />
        <StatCard label="Pre-silicon" value={Math.round(split.pre * 10) / 10} unit="h" icon={Cpu} tone="pre" hint="Design · verification · implementation" />
        <StatCard label="Post-silicon" value={Math.round(split.post * 10) / 10} unit="h" icon={TestTube} tone="post" hint="Bring-up · validation · test" />
        <StatCard label="Chips touched" value={chips.size} icon={Stack} tone="gen" hint={`${projects.length} active projects`} />
      </div>

      <div className="surface p-4 flex flex-wrap items-center gap-4 justify-between" data-testid="week-toolbar">
        <div className="flex items-center gap-3">
          <CalendarBlank size={20} className="text-brand" />
          <select value={activeWeekStart} onChange={(e) => setActiveWeekStart(e.target.value)} className="field !w-[280px] font-mono" data-testid="week-select">
            <option value={status.last_week_start}>{status.last_week_start} · last week</option>
            <option value={status.current_week_start} disabled={status.locked}>
              {status.current_week_start} · current week{status.locked ? " (locked)" : ""}
            </option>
          </select>
        </div>
        <div className="flex-1 min-w-[220px] max-w-md"><PhaseBar split={split} showLegend /></div>
        <div className="text-right">
          <div className="overline">Total</div>
          <div className="font-heading font-bold text-2xl" data-testid="total-hours">{week.total_hours}h</div>
        </div>
      </div>

      <DaysGrid days={week.days} editable={editable} missingDates={missingFromUrl} onChange={updateDay} onSave={saveDay}
        savingDate={savingDate} dayRefsRef={dayRefs} catalog={catalog} activityMap={activityMap} projects={projects} />

      {editable && (
        <div className="surface accent-top p-6">
          <Label className="overline">Notes for reviewer (optional)</Label>
          <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)}
            placeholder="Blockers, tape-out risks, lab availability… anything your lead should know."
            className="mt-2 rounded-lg" data-testid="week-notes" />
          <div className="mt-4 flex items-center justify-between gap-3 flex-wrap">
            <div className="text-xs text-ink2">{unsaved ? "You have unsaved days — save them before submitting." : "All 5 weekdays must be saved before submitting."}</div>
            <Button onClick={submitWeek} disabled={submitting || unsaved} className="h-11 rounded-lg btn-primary px-6" data-testid="submit-week-button">
              {submitting ? "Submitting…" : <><PaperPlaneTilt size={16} className="mr-2" /> Submit for review</>}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function InsightsSection({ analytics }) {
  if (!analytics) return <div className="text-ink2">Loading…</div>;
  const weeksWithHours = analytics.trend.filter((t) => t.pre + t.post + t.general + t.unallocated > 0).length;
  const avg = weeksWithHours ? Math.round((analytics.total_hours / weeksWithHours) * 10) / 10 : 0;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Hours (8 wk)" value={analytics.total_hours} unit="h" icon={Timer} />
        <StatCard label="Avg / active week" value={avg} unit="h" icon={ChartLineUp} tone="gen" />
        <StatCard label="Pre-silicon" value={analytics.by_phase.pre} unit="h" icon={Cpu} tone="pre" />
        <StatCard label="Post-silicon" value={analytics.by_phase.post} unit="h" icon={TestTube} tone="post" />
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-[1.4fr_1fr] gap-6">
        <Panel overline="Weekly trend" title="Hours by phase"><TrendChart trend={analytics.trend} /></Panel>
        <Panel overline="Distribution" title="Phase split"><PhaseDonut byPhase={analytics.by_phase} total={analytics.total_hours} /></Panel>
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Panel overline="Where time goes" title="Top activities"><ActivityBars activities={analytics.by_activity} /></Panel>
        <Panel overline="Portfolio" title="Chips I worked on">
          {analytics.by_project.length === 0 ? (
            <div className="text-sm text-ink2">No project hours yet.</div>
          ) : (
            <div className="space-y-4">
              {analytics.by_project.map((p) => (
                <div key={p.code}>
                  <div className="flex justify-between text-sm"><span className="font-mono font-semibold">{p.code}</span><span className="font-mono">{p.total}h</span></div>
                  <div className="mt-1.5" style={{ width: `${Math.max((p.total / analytics.by_project[0].total) * 100, 4)}%` }}>
                    <PhaseBar split={p} total={p.total} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
