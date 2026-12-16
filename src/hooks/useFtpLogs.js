import facultyTrainingStore from "@stores/FacultyTrainingStore";
import { useEffect, useState } from "react";
import { useStore } from "zustand";

// Admin event log, paginated, with event/faculty/task filters.
function useFtpLogs() {
  const logs = useStore(facultyTrainingStore, (s) => s.logs);
  const loading = useStore(facultyTrainingStore, (s) => s.loading);
  const load = useStore(facultyTrainingStore, (s) => s.loadLogs);
  const [filters, setFilters] = useState({});
  const [page, setPage] = useState(1);

  useEffect(() => {
    load(filters, page);
  }, [load, filters, page]);

  return { logs, loading, filters, setFilters, page, setPage };
}

export default useFtpLogs;
