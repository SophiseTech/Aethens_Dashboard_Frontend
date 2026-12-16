import facultyTrainingStore from "@stores/FacultyTrainingStore";
import { useEffect } from "react";
import { useStore } from "zustand";

// Escalation lists: training overdue, review pending past SLA, not started.
function useFtpFlags(type, centerId) {
  const flags = useStore(facultyTrainingStore, (s) => s.flags);
  const loading = useStore(facultyTrainingStore, (s) => s.loading);
  const load = useStore(facultyTrainingStore, (s) => s.loadFlags);
  const skip = useStore(facultyTrainingStore, (s) => s.skipTask);
  const revert = useStore(facultyTrainingStore, (s) => s.revertSkip);

  useEffect(() => {
    load(type, centerId);
  }, [load, type, centerId]);

  return { flags, loading, reload: () => load(type, centerId), skip, revert };
}

export default useFtpFlags;
