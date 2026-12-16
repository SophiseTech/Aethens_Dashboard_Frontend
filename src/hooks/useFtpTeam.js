import facultyTrainingStore from "@stores/FacultyTrainingStore";
import { useEffect, useMemo, useState } from "react";
import { useStore } from "zustand";

// Per-faculty progress for a centre, and starting a faculty's programme.
function useFtpTeam(centerId) {
  const overview = useStore(facultyTrainingStore, (s) => s.overview);
  const loading = useStore(facultyTrainingStore, (s) => s.loading);
  const load = useStore(facultyTrainingStore, (s) => s.loadOverview);
  const start = useStore(facultyTrainingStore, (s) => s.startProgram);
  const assignable = useStore(facultyTrainingStore, (s) => s.assignable);
  const loadAssignable = useStore(facultyTrainingStore, (s) => s.loadAssignable);

  const [search, setSearch] = useState("");

  useEffect(() => {
    load(centerId);
    loadAssignable(centerId);
  }, [load, loadAssignable, centerId]);

  // Filter by faculty name (case-insensitive).
  const visibleOverview = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return overview;
    return overview.filter((r) => (r.faculty?.username || "").toLowerCase().includes(term));
  }, [overview, search]);

  const startProgram = async (facultyId, startDate) => {
    const ok = await start(facultyId, startDate);
    if (ok) await Promise.all([load(centerId), loadAssignable(centerId)]);
    return ok;
  };

  // Assigning = creating the programme (if missing) and starting it with the chosen date.
  const assign = startProgram;

  return { overview: visibleOverview, assignable, search, setSearch, loading, reload: () => load(centerId), startProgram, assign };
}

export default useFtpTeam;
