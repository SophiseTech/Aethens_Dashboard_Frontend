import { create } from "zustand";
import {
  listQuickReplies,
  createQuickReply,
  updateQuickReply,
  deleteQuickReply,
} from "@/services/WhatsAppQuickReply";

// quickReplies: every reply (admin page). activeReplies: enabled ones for the inbox
// picker, fetched once per session (activeLoaded) and refreshed after admin edits.
const useWhatsAppQuickReplyStore = create((set, get) => ({
  quickReplies: [],
  activeReplies: [],
  activeLoaded: false,
  loading: false,
  saving: false,
  selected: null,
  modalOpen: false,

  fetch: async () => {
    set({ loading: true });
    try {
      const data = await listQuickReplies();
      set({ quickReplies: data || [] });
    } finally {
      set({ loading: false });
    }
  },

  fetchActive: async ({ force = false } = {}) => {
    if (get().activeLoaded && !force) return;
    const data = await listQuickReplies({ active: true });
    set({ activeReplies: data || [], activeLoaded: true });
  },

  _afterChange: async () => {
    await get().fetch();
    // Keep the inbox picker in sync if it has already been loaded
    if (get().activeLoaded) await get().fetchActive({ force: true });
  },

  create: async (payload) => {
    set({ saving: true });
    try {
      await createQuickReply(payload);
      await get()._afterChange();
      set({ modalOpen: false, selected: null });
    } finally {
      set({ saving: false });
    }
  },

  update: async (id, payload) => {
    set({ saving: true });
    try {
      await updateQuickReply(id, payload);
      await get()._afterChange();
      set({ modalOpen: false, selected: null });
    } finally {
      set({ saving: false });
    }
  },

  remove: async (id) => {
    await deleteQuickReply(id);
    await get()._afterChange();
  },

  openEditor: (selected = null) => set({ selected, modalOpen: true }),
  closeEditor: () => set({ selected: null, modalOpen: false }),
}));

export default useWhatsAppQuickReplyStore;
