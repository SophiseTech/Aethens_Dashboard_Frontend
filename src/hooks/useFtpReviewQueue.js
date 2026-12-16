import facultyTrainingStore from "@stores/FacultyTrainingStore";
import { useEffect, useMemo, useState } from "react";
import { useStore } from "zustand";

// Tasks waiting for this reviewer's decision, with approve/reject and admin skip.
function useFtpReviewQueue() {
  const queue = useStore(facultyTrainingStore, (s) => s.reviewQueue);
  const loading = useStore(facultyTrainingStore, (s) => s.loading);
  const load = useStore(facultyTrainingStore, (s) => s.loadReviewQueue);
  const review = useStore(facultyTrainingStore, (s) => s.reviewTask);
  const skip = useStore(facultyTrainingStore, (s) => s.skipTask);

  const [search, setSearch] = useState("");

  useEffect(() => {
    load();
  }, [load]);

  // Filter by faculty name (case-insensitive).
  const visibleQueue = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return queue;
    return queue.filter((t) => (t.faculty_id?.username || "").toLowerCase().includes(term));
  }, [queue, search]);

  return { queue: visibleQueue, loading, search, setSearch, reload: load, review, skip };
}

export default useFtpReviewQueue;
