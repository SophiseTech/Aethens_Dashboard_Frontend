import facultyTrainingService from "@/services/FacultyTraining";
import handleInternalError from "@utils/handleInternalError";
import handleSuccess from "@utils/handleSuccess";
import { create } from "zustand";

// Faculty Training Program state. Components never call this directly: they go through
// the hooks in src/hooks (useFacultyTraining, useFtpReviewQueue, useFtpTeam, useFtpFlags,
// useFtpLogs, useFtpTemplates), and the hooks call these actions.
const run = async (action, success) => {
  try {
    const result = await action();
    if (success) handleSuccess(success);
    return { ok: true, data: result };
  } catch (error) {
    handleInternalError(error);
    return { ok: false };
  }
};

const facultyTrainingStore = create((set, get) => ({
  // Faculty
  program: null,
  tasks: [],
  counts: null,
  // Reviewers
  reviewQueue: [],
  // Admin / manager
  overview: [],
  assignable: [],
  flags: [],
  flagType: "training_overdue",
  logs: { rows: [], total: 0, page: 1, limit: 50 },
  templates: [],
  loading: false,

  loadMyProgram: async () => {
    set({ loading: true });
    const { ok, data } = await run(() => facultyTrainingService.getMyProgram());
    if (ok) set({ program: data.program, tasks: data.tasks, counts: data.counts });
    set({ loading: false });
    return ok;
  },

  submitTask: async (taskId, payload) => {
    const { ok } = await run(() => facultyTrainingService.submitTask(taskId, payload), "Task submitted for review");
    if (ok) await get().loadMyProgram();
    return ok;
  },

  loadReviewQueue: async () => {
    set({ loading: true });
    const { ok, data } = await run(() => facultyTrainingService.getReviewQueue());
    if (ok) set({ reviewQueue: data });
    set({ loading: false });
    return ok;
  },

  reviewTask: async (taskId, payload) => {
    const { ok } = await run(
      () => facultyTrainingService.reviewTask(taskId, payload),
      payload.decision === "approve" ? "Task approved" : "Task sent back for rework"
    );
    if (ok) await get().loadReviewQueue();
    return ok;
  },

  skipTask: async (taskId, reason) => {
    const { ok } = await run(() => facultyTrainingService.skipTask(taskId, reason), "Task skipped");
    if (ok) await get().refreshAdminViews();
    return ok;
  },

  revertSkip: async (taskId) => {
    const { ok } = await run(() => facultyTrainingService.revertSkip(taskId), "Skip reverted");
    if (ok) await get().refreshAdminViews();
    return ok;
  },

  // After a skip or revert, refresh whichever admin lists are loaded.
  refreshAdminViews: async () => {
    const { flagType } = get();
    await Promise.all([get().loadFlags(flagType), get().loadReviewQueue()]);
  },

  startProgram: async (facultyId, startDate) => {
    const { ok } = await run(() => facultyTrainingService.startProgram(facultyId, startDate), "Training started");
    return ok;
  },

  loadOverview: async (centerId) => {
    set({ loading: true });
    const { ok, data } = await run(() => facultyTrainingService.getOverview(centerId));
    if (ok) set({ overview: data });
    set({ loading: false });
    return ok;
  },

  // Active faculty in the centre with no programme yet (for Assign faculty).
  loadAssignable: async (centerId) => {
    const { ok, data } = await run(() => facultyTrainingService.getAssignableFaculty(centerId));
    if (ok) set({ assignable: data });
    return ok;
  },

  loadFlags: async (type, centerId) => {
    set({ loading: true, flagType: type });
    const { ok, data } = await run(() => facultyTrainingService.getFlags(type, centerId));
    if (ok) set({ flags: data });
    set({ loading: false });
    return ok;
  },

  loadLogs: async (filters = {}, page = 1, limit = 50) => {
    set({ loading: true });
    const { ok, data } = await run(() => facultyTrainingService.getLogs(filters, page, limit));
    if (ok) set({ logs: data });
    set({ loading: false });
    return ok;
  },

  loadTemplates: async () => {
    set({ loading: true });
    const { ok, data } = await run(() => facultyTrainingService.getTemplates());
    if (ok) set({ templates: data });
    set({ loading: false });
    return ok;
  },

  updateTemplate: async (id, payload) => {
    const { ok } = await run(() => facultyTrainingService.updateTemplate(id, payload), "Task updated");
    if (ok) await get().loadTemplates();
    return ok;
  },
}));

export default facultyTrainingStore;
