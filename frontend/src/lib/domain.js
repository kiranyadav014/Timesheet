import { useEffect, useState } from "react";
import { api } from "./api";

export const PHASE_META = {
  pre: { label: "Pre-Silicon", short: "PRE-SI", color: "#4F46E5", chip: "chip-pre" },
  post: { label: "Post-Silicon", short: "POST-SI", color: "#0D9488", chip: "chip-post" },
  general: { label: "General", short: "GEN", color: "#D97706", chip: "chip-general" },
  unallocated: { label: "Unallocated", short: "N/A", color: "#94A3B8", chip: "chip-unallocated" },
};

export const PHASE_ORDER = ["pre", "post", "general", "unallocated"];

export function PhaseChip({ phase, children }) {
  const meta = PHASE_META[phase] || PHASE_META.unallocated;
  return <span className={`tag ${meta.chip}`}>{children || meta.short}</span>;
}

/** Horizontal stacked bar showing hours split by phase. */
export function PhaseBar({ split, total, height = 8, showLegend = false }) {
  const sum = total ?? PHASE_ORDER.reduce((s, k) => s + (split?.[k] || 0), 0);
  return (
    <div>
      <div className="w-full flex overflow-hidden rounded-full bg-slate-100" style={{ height }}>
        {sum > 0 && PHASE_ORDER.map((k) => {
          const v = split?.[k] || 0;
          if (!v) return null;
          return <div key={k} title={`${PHASE_META[k].label}: ${v}h`} style={{ width: `${(v / sum) * 100}%`, background: PHASE_META[k].color }} />;
        })}
      </div>
      {showLegend && (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink2">
          {PHASE_ORDER.filter((k) => split?.[k]).map((k) => (
            <span key={k} className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ background: PHASE_META[k].color }} />
              {PHASE_META[k].label} <b className="font-mono text-ink">{split[k]}h</b>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function splitAllocations(allocations = [], dayHours = 0) {
  const split = { pre: 0, post: 0, general: 0, unallocated: 0 };
  let allocated = 0;
  for (const a of allocations) {
    const phase = a.phase || "unallocated"; // rows without an activity yet count as unallocated
    split[phase] = (split[phase] || 0) + Number(a.hours || 0);
    allocated += Number(a.hours || 0);
  }
  if (Number(dayHours) - allocated > 0.001) split.unallocated = Number(dayHours) - allocated;
  return split;
}

// Catalog + projects are small and rarely change: cache them for the session.
let catalogCache = null;
let catalogPromise = null;

export function useCatalog({ includeInactive = false } = {}) {
  const [catalog, setCatalog] = useState(catalogCache);
  const [projects, setProjects] = useState([]);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!catalogCache) {
      catalogPromise = catalogPromise || api.get("/catalog").then((r) => (catalogCache = r.data));
      catalogPromise.then(setCatalog).catch(() => { catalogPromise = null; });
    }
  }, []);

  useEffect(() => {
    api.get("/projects", { params: { include_inactive: includeInactive } })
      .then((r) => setProjects(r.data))
      .catch(() => setProjects([]));
  }, [includeInactive, version]);

  const activityMap = Object.fromEntries((catalog?.activities || []).map((a) => [a.key, a]));
  return { catalog, activityMap, projects, reloadProjects: () => setVersion((v) => v + 1) };
}
