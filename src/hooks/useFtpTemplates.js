import facultyTrainingStore from "@stores/FacultyTrainingStore";
import { useEffect } from "react";
import { useStore } from "zustand";

// Admin-edited master list of FTP tasks. Edits never change programmes already started.
function useFtpTemplates() {
  const templates = useStore(facultyTrainingStore, (s) => s.templates);
  const loading = useStore(facultyTrainingStore, (s) => s.loading);
  const load = useStore(facultyTrainingStore, (s) => s.loadTemplates);
  const update = useStore(facultyTrainingStore, (s) => s.updateTemplate);

  useEffect(() => {
    load();
  }, [load]);

  return { templates, loading, reload: load, updateTemplate: update };
}

export default useFtpTemplates;
