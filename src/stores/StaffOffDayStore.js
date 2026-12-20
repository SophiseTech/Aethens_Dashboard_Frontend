import staffOffDayService from "@services/StaffOffDay";
import handleInternalError from "@utils/handleInternalError";
import { create } from "zustand";

const viewKey = (facultyId, month) => `${facultyId}|${month}`;

// Off-day settings per staff member and month, from GET /api/v2/staff-off-days/:facultyId
const staffOffDayStore = create((set, get) => {
  // Runs a write, then reloads the month. Resolves true on success.
  const write = async (facultyId, month, action) => {
    try {
      set({ saving: true });
      await action();
      await get().fetchMonth(facultyId, month);
      return true;
    } catch (error) {
      handleInternalError(error);
      return false;
    } finally {
      set({ saving: false });
    }
  };

  return {
    views: {}, // { "<facultyId>|<YYYY-MM>": { month, defaultOffDays, weeks } }
    loading: false,
    saving: false,

    fetchMonth: async (facultyId, month) => {
      try {
        set({ loading: true });
        const view = await staffOffDayService.getOffDays(facultyId, month);
        set((state) => ({ views: { ...state.views, [viewKey(facultyId, month)]: view } }));
      } catch (error) {
        handleInternalError(error);
      } finally {
        set({ loading: false });
      }
    },

    saveDefault: (facultyId, month, offDays) =>
      write(facultyId, month, () => staffOffDayService.setDefault(facultyId, offDays)),

    saveWeek: (facultyId, month, weekStart, offDays) =>
      write(facultyId, month, () => staffOffDayService.setWeek(facultyId, weekStart, offDays)),

    clearWeek: (facultyId, month, weekStart) =>
      write(facultyId, month, () => staffOffDayService.clearWeek(facultyId, weekStart)),
  };
});

export { viewKey };
export default staffOffDayStore;
