import { useState, useEffect, useCallback, useRef } from "react";
import { api, formatApiErrorDetail } from "../lib/api";
import { toast } from "sonner";

const sumAllocations = (allocations) =>
  Math.round(allocations.reduce((s, a) => s + Number(a.hours || 0), 0) * 100) / 100;

/** Hours for a day: allocations win when present, otherwise the quick-entry hours. */
export const dayHours = (d) => (d.type !== "work" ? 0 : d.allocations?.length ? sumAllocations(d.allocations) : Number(d.hours || 0));

/**
 * Loads timesheet status, week details, history, leaves and personal analytics for the logged-in engineer.
 * Encapsulates all data fetching and mutation calls.
 */
export function useEmployeeTimesheet() {
  const [status, setStatus] = useState(null);
  const [week, setWeek] = useState(null);
  const [history, setHistory] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [activeWeekStart, setActiveWeekStart] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [savingDate, setSavingDate] = useState(null);
  const dayRefs = useRef({});

  const loadAll = useCallback(async () => {
    try {
      const [s, h, l, a] = await Promise.all([
        api.get("/timesheets/status"),
        api.get("/timesheets/me"),
        api.get("/leaves/me"),
        api.get("/timesheets/analytics/me", { params: { weeks: 8 } }),
      ]);
      setStatus(s.data);
      setHistory(h.data);
      setLeaves(l.data);
      setAnalytics(a.data);
      setActiveWeekStart((prev) => {
        if (prev) return prev;
        return s.data.locked ? s.data.last_week_start : s.data.current_week_start;
      });
    } catch (err) {
      toast.error(formatApiErrorDetail(err.response?.data?.detail));
    }
  }, []);

  const loadWeek = useCallback(async (ws) => {
    if (!ws) return;
    try {
      const { data } = await api.get("/timesheets/week", { params: { week_start: ws } });
      setWeek(data);
      setNotes(data.notes || "");
    } catch (err) {
      toast.error(formatApiErrorDetail(err.response?.data?.detail));
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);
  useEffect(() => { loadWeek(activeWeekStart); }, [activeWeekStart, loadWeek]);

  const updateDay = useCallback((date, patch) => {
    setWeek((w) => {
      if (!w) return w;
      const nextDays = w.days.map((d) => (d.date === date ? { ...d, ...patch, dirty: true } : d));
      const total = nextDays.reduce((s, d) => s + dayHours(d), 0);
      return { ...w, days: nextDays, total_hours: Math.round(total * 100) / 100 };
    });
  }, []);

  const saveDay = useCallback(async (d) => {
    if (!week) return;
    if (["pending", "approved"].includes(week.status)) return;
    if (d.from_leave) return;
    const allocations = d.type === "work"
      ? (d.allocations || []).map((a) => ({
          project_id: a.project_id || null,
          activity: a.activity,
          hours: Number(a.hours || 0),
          note: a.note || "",
        }))
      : [];
    if (allocations.some((a) => !a.activity || !(a.hours > 0))) {
      toast.error(`${d.day}: every allocation needs an activity and hours`);
      return;
    }
    setSavingDate(d.date);
    try {
      await api.post("/timesheets/save-day", {
        week_start: week.week_start,
        entry: { date: d.date, type: d.type, hours: dayHours(d), tasks: d.tasks || "", allocations },
      });
      toast.success(`${d.day} saved · ${dayHours(d)}h`);
      await loadWeek(week.week_start);
      loadAll();
    } catch (err) {
      toast.error(formatApiErrorDetail(err.response?.data?.detail));
    } finally {
      setSavingDate(null);
    }
  }, [week, loadWeek, loadAll]);

  const submitWeek = useCallback(async () => {
    if (!week) return;
    setSubmitting(true);
    try {
      await api.post("/timesheets/submit-week", { week_start: week.week_start, notes });
      toast.success("Submitted for review");
      loadWeek(week.week_start);
      loadAll();
    } catch (err) {
      toast.error(formatApiErrorDetail(err.response?.data?.detail));
    } finally {
      setSubmitting(false);
    }
  }, [week, notes, loadWeek, loadAll]);

  return {
    status, week, history, leaves, analytics,
    activeWeekStart, setActiveWeekStart,
    notes, setNotes,
    submitting, savingDate,
    dayRefs,
    updateDay, saveDay, submitWeek, loadAll,
  };
}
