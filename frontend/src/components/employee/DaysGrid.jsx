import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { Button } from "../ui/button";
import { FloppyDisk, Plus, Trash, Copy, Lightning } from "@phosphor-icons/react";
import { PhaseBar, PhaseChip, splitAllocations, PHASE_META } from "../../lib/domain";
import { dayHours } from "../../hooks/useEmployeeTimesheet";

const NEW_ALLOCATION = { project_id: "", activity: "", hours: "", note: "" };

/** Week editor: one card per weekday, each split into project / activity allocations. */
export default function DaysGrid({ days, editable, missingDates, onChange, onSave, dayRefsRef, catalog, activityMap, projects, savingDate }) {
  return (
    <div className="space-y-4" data-testid="days-grid">
      {days.map((d, i) => (
        <DayCard
          key={d.date}
          d={d}
          prev={i > 0 ? days[i - 1] : null}
          editable={editable}
          isMissing={missingDates.includes(d.date)}
          onChange={onChange}
          onSave={onSave}
          saving={savingDate === d.date}
          catalog={catalog}
          activityMap={activityMap}
          projects={projects}
          setRef={(el) => { if (dayRefsRef) dayRefsRef.current[d.date] = el; }}
        />
      ))}
    </div>
  );
}

function DayCard({ d, prev, editable, isMissing, onChange, onSave, saving, catalog, activityMap, projects, setRef }) {
  const allocations = d.allocations || [];
  const isWork = d.type === "work" && !d.from_leave;
  const locked = !editable || d.from_leave;
  const hours = dayHours(d);
  const split = splitAllocations(allocations, hours);

  const setAllocations = (next) => onChange(d.date, { allocations: next });
  const patchAllocation = (idx, patch) => setAllocations(allocations.map((a, i) => (i === idx ? { ...a, ...patch } : a)));
  const addAllocation = () => {
    // Seed the first allocation with any quick-entry hours so nothing is lost.
    const seedHours = allocations.length === 0 && Number(d.hours) > 0 ? String(d.hours) : "";
    setAllocations([...allocations, { ...NEW_ALLOCATION, hours: seedHours }]);
  };
  const copyPrevious = () => {
    if (!prev) return;
    onChange(d.date, {
      type: "work",
      allocations: (prev.allocations || []).map((a) => ({ ...a })),
      hours: prev.hours,
      tasks: prev.tasks,
    });
  };

  const border = isMissing ? "ring-2 ring-warn/40" : d.dirty ? "ring-2 ring-brand/30" : "";

  return (
    <div ref={setRef} className={`surface overflow-hidden animate-rise ${border}`} data-testid={`day-row-${d.date}`}>
      <div className="px-5 py-4 flex flex-wrap items-center gap-4 border-b border-line bg-slate-50/50">
        <div className="w-24">
          <div className="font-heading font-bold text-lg leading-none">{d.day}</div>
          <div className="text-[11px] text-ink2 font-mono mt-1">{d.date}</div>
        </div>

        {d.from_leave ? (
          <span className="tag tag-approved" data-testid={`leave-tag-${d.date}`}>Approved leave</span>
        ) : (
          <select
            disabled={!editable}
            value={d.type}
            onChange={(e) => onChange(d.date, { type: e.target.value, ...(e.target.value !== "work" ? { allocations: [], hours: 0 } : {}) })}
            className="field !w-32"
            data-testid={`day-type-${d.date}`}
          >
            <option value="work">Work</option>
            <option value="leave">Leave</option>
            <option value="holiday">Holiday</option>
          </select>
        )}

        <div className="flex-1 min-w-[160px]">{isWork && <PhaseBar split={split} total={hours} />}</div>

        <div className="text-right">
          <div className="font-heading font-bold text-2xl leading-none" data-testid={`day-total-${d.date}`}>{hours}<span className="text-sm text-ink2 ml-0.5">h</span></div>
          {d.dirty && <div className="text-[10px] font-mono text-brand mt-1">UNSAVED</div>}
        </div>

        {!locked && (
          <Button size="sm" onClick={() => onSave(d)} disabled={saving}
            className={`rounded-lg ${d.dirty ? "btn-primary" : "bg-white text-ink border border-line2 hover:bg-slate-50"}`}
            data-testid={`save-day-${d.date}`}>
            <FloppyDisk size={14} className="mr-1" /> {saving ? "Saving…" : "Save"}
          </Button>
        )}
      </div>

      {isWork && (
        <div className="px-5 py-4 space-y-3">
          {allocations.length > 0 ? (
            <div className="space-y-2">
              <div className="hidden md:grid grid-cols-[1.1fr_1.4fr_90px_1.6fr_36px] gap-2 overline px-1">
                <div>Project / chip</div><div>Activity</div><div>Hours</div><div>Note</div><div />
              </div>
              {allocations.map((a, idx) => (
                <AllocationRow
                  key={idx}
                  a={a}
                  locked={locked}
                  catalog={catalog}
                  activityMap={activityMap}
                  projects={projects}
                  onPatch={(patch) => patchAllocation(idx, patch)}
                  onRemove={() => setAllocations(allocations.filter((_, i) => i !== idx))}
                  testid={`alloc-${d.date}-${idx}`}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-ink2">Quick hours</span>
                <Input type="number" step="0.5" min="0" max="24" disabled={locked} value={d.hours}
                  onChange={(e) => onChange(d.date, { hours: e.target.value })}
                  className="h-9 rounded-lg tabular-nums w-20" data-testid={`day-hours-${d.date}`} />
              </div>
              <span className="text-xs text-ink2">
                <Lightning size={12} className="inline mr-1 text-caution" weight="fill" />
                Split hours by chip and activity for phase analytics.
              </span>
            </div>
          )}

          {!locked && (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" className="rounded-lg border-dashed border-brand/50 text-brand hover:bg-brand-soft"
                onClick={addAllocation} data-testid={`add-alloc-${d.date}`}>
                <Plus size={14} className="mr-1" /> Add allocation
              </Button>
              {prev && !prev.from_leave && (prev.allocations?.length > 0 || Number(prev.hours) > 0) && (
                <Button size="sm" variant="ghost" className="rounded-lg text-ink2" onClick={copyPrevious} data-testid={`copy-prev-${d.date}`}>
                  <Copy size={14} className="mr-1" /> Copy {prev.day}
                </Button>
              )}
            </div>
          )}

          <Textarea
            rows={2}
            disabled={locked}
            value={d.tasks}
            onChange={(e) => onChange(d.date, { tasks: e.target.value })}
            placeholder="Day summary — e.g. closed CDC violations on DDR PHY, ran 2k-seed regression…"
            className="rounded-lg text-sm"
            data-testid={`day-tasks-${d.date}`}
          />
        </div>
      )}

      {!isWork && (
        <div className="px-5 py-3 text-sm text-ink2" data-testid={`day-tasks-${d.date}`}>
          {d.tasks || (d.type === "holiday" ? "Public holiday" : "Leave")}
        </div>
      )}
    </div>
  );
}

function AllocationRow({ a, locked, catalog, activityMap, projects, onPatch, onRemove, testid }) {
  const activity = activityMap[a.activity];
  const needsProject = activity && activity.phase !== "general";
  // Keep a reference to archived projects already on the entry so the select still shows them.
  const knownProject = projects.find((p) => p.id === a.project_id);
  return (
    <div className="grid grid-cols-1 md:grid-cols-[1.1fr_1.4fr_90px_1.6fr_36px] gap-2 items-center" data-testid={testid}>
      <select disabled={locked} value={a.project_id || ""}
        onChange={(e) => onPatch({ project_id: e.target.value, project_code: projects.find((p) => p.id === e.target.value)?.code || "" })}
        className={`field ${needsProject && !a.project_id ? "!border-warn" : ""}`} data-testid={`${testid}-project`}>
        <option value="">{needsProject ? "Select chip…" : "— No project —"}</option>
        {!knownProject && a.project_id && <option value={a.project_id}>{a.project_code || "Archived"}</option>}
        {projects.map((p) => <option key={p.id} value={p.id}>{p.code} · {p.name}</option>)}
      </select>

      <div className="flex items-center gap-2">
        <select disabled={locked} value={a.activity}
          onChange={(e) => onPatch({ activity: e.target.value, phase: activityMap[e.target.value]?.phase || "unallocated" })}
          className="field" data-testid={`${testid}-activity`}>
          <option value="">Select activity…</option>
          {(catalog?.phases || []).map((ph) => (
            <optgroup key={ph.key} label={ph.label}>
              {catalog.activities.filter((x) => x.phase === ph.key).map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
            </optgroup>
          ))}
        </select>
        {activity && <span className="hidden xl:inline-flex"><PhaseChip phase={activity.phase} /></span>}
      </div>

      <Input type="number" step="0.5" min="0" max="24" disabled={locked} value={a.hours}
        onChange={(e) => onPatch({ hours: e.target.value })}
        className="h-9 rounded-lg tabular-nums" style={{ borderColor: activity ? PHASE_META[activity.phase].color + "66" : undefined }}
        data-testid={`${testid}-hours`} />

      <Input disabled={locked} value={a.note || ""} onChange={(e) => onPatch({ note: e.target.value })}
        placeholder="Block / testcase / ticket" className="h-9 rounded-lg text-sm" maxLength={300} data-testid={`${testid}-note`} />

      {!locked ? (
        <button onClick={onRemove} className="h-9 w-9 grid place-items-center rounded-lg text-slate-400 hover:text-warn hover:bg-warn-bg" aria-label="Remove allocation">
          <Trash size={16} />
        </button>
      ) : <div />}
    </div>
  );
}
