import { create } from "zustand";
import staffItemService from "@services/StaffItem";
import handleError from "@utils/handleError";

// Items issued to one staff member at a time (the one whose drawer/page is open),
// plus the shared item-name list for the dropdown.
const staffItemStore = create((set, get) => ({
  staffId: null,
  staff: null,
  items: [],
  types: [],
  loading: false,
  submitting: false,

  loadTypes: async () => {
    try {
      const types = await staffItemService.listTypes();
      set({ types: types || [] });
    } catch (error) {
      handleError(error);
    }
  },

  // Loads the list for a staff member and remembers who it belongs to.
  loadForStaff: async (staffId) => {
    if (!staffId) return;
    try {
      set({ loading: true, staffId });
      const result = await staffItemService.listForStaff(staffId);
      // Ignore a late response for a staff member that is no longer selected
      if (get().staffId !== staffId) return;
      set({ staff: result?.staff ?? null, items: result?.items ?? [] });
    } catch (error) {
      handleError(error);
    } finally {
      set({ loading: false });
    }
  },

  // Runs a write, then refreshes the list and the type list. Returns true on success.
  _mutate: async (request) => {
    try {
      set({ submitting: true });
      await request();
      await get().loadTypes();
      await get().loadForStaff(get().staffId);
      return true;
    } catch (error) {
      handleError(error);
      return false;
    } finally {
      set({ submitting: false });
    }
  },

  assign: (payload) =>
    get()._mutate(() => staffItemService.assign(get().staffId, payload)),

  update: (id, payload) =>
    get()._mutate(() => staffItemService.update(id, payload)),

  markReturned: (id, payload) =>
    get()._mutate(() => staffItemService.markReturned(id, payload)),

  reopen: (id) =>
    get()._mutate(() => staffItemService.reopen(id)),

  remove: (id) =>
    get()._mutate(() => staffItemService.remove(id)),
}));

export default staffItemStore;
