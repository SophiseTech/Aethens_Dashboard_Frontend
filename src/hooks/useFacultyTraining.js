import facultyTrainingStore from "@stores/FacultyTrainingStore";
import { useEffect, useMemo, useState } from "react";

const DONE = ["approved", "skipped"];
import { useStore } from "zustand";

export const TASK_FILTERS = {
  all: () => true,
  open: (t) => t.status === "pending" || t.status === "rework",
  overdue: (t) => t.isOverdue,
  rework: (t) => t.status === "rework",
};

// Faculty's own training programme: summary counts, task list (filterable), submit.
function useFacultyTraining() {
  const program = useStore(facultyTrainingStore, (s) => s.program);
  const tasks = useStore(facultyTrainingStore, (s) => s.tasks);
  const counts = useStore(facultyTrainingStore, (s) => s.counts);
  const loading = useStore(facultyTrainingStore, (s) => s.loading);
  const load = useStore(facultyTrainingStore, (s) => s.loadMyProgram);
  const submit = useStore(facultyTrainingStore, (s) => s.submitTask);
  const [filter, setFilter] = useState("all");
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    load();
  }, [load]);

  const visibleTasks = useMemo(() => tasks.filter(TASK_FILTERS[filter] || TASK_FILTERS.all), [tasks, filter]);

  // Visible tasks grouped by week, with a done count per week for the section header.
  const weeks = useMemo(() => {
    const byWeek = new Map();
    visibleTasks.forEach((t) => {
      if (!byWeek.has(t.week)) byWeek.set(t.week, []);
      byWeek.get(t.week).push(t);
    });
    return [...byWeek.entries()].map(([week, items]) => ({
      week,
      items,
      done: items.filter((t) => DONE.includes(t.status)).length,
    }));
  }, [visibleTasks]);

  // The first task that is not done yet: the one the faculty should work on next.
  const nextTask = useMemo(() => tasks.find((t) => !DONE.includes(t.status)) || null, [tasks]);

  // Default view: only the week of the next task. "Show all" or a non-All filter lifts the limit.
  const currentWeek = nextTask?.week ?? weeks[weeks.length - 1]?.week;
  const weekLimited = !showAll && filter === "all";
  const visibleWeeks = useMemo(
    () => (weekLimited ? weeks.filter((w) => w.week === currentWeek) : weeks),
    [weeks, weekLimited, currentWeek]
  );
  const hiddenWeekCount = weeks.length - visibleWeeks.length;

  return {
    program,
    tasks,
    visibleTasks,
    weeks: visibleWeeks,
    hiddenWeekCount,
    showAll,
    setShowAll,
    canToggleWeeks: filter === "all" && weeks.length > 1,
    nextTask,
    counts,
    loading,
    filter,
    setFilter,
    reload: load,
    submitTask: submit,
  };
}

export default useFacultyTraining;
