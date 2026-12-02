import { useEffect } from "react";
import { useStore } from "zustand";
import useWhatsAppQuickReplyStore from "@stores/WhatsAppQuickReplyStore";
import useAlert from "@hooks/useAlert";

// Admin "Quick Replies" page: list + create/edit/delete/toggle with feedback.
function useWhatsAppQuickReplies() {
  const store = useStore(useWhatsAppQuickReplyStore);
  const alert = useAlert();
  const { fetch } = store;

  useEffect(() => {
    fetch().catch((error) => alert.error(error.message || "Failed to load quick replies"));
  }, [fetch]);

  const save = async (values) => {
    const payload = {
      shortcut: values.shortcut?.trim().replace(/^\//, "").toLowerCase(),
      title: values.title?.trim(),
      body: values.body?.trim(),
      isActive: values.isActive !== false,
    };
    try {
      if (store.selected?._id) await store.update(store.selected._id, payload);
      else await store.create(payload);
      alert.success("Quick reply saved");
    } catch (error) {
      alert.error(error.message || "Failed to save quick reply");
    }
  };

  const remove = async (id) => {
    try {
      await store.remove(id);
      alert.success("Quick reply deleted");
    } catch (error) {
      alert.error(error.message || "Failed to delete quick reply");
    }
  };

  const toggleActive = async (record, isActive) => {
    try {
      await store.update(record._id, { isActive });
    } catch (error) {
      alert.error(error.message || "Failed to update quick reply");
    }
  };

  return {
    quickReplies: store.quickReplies,
    loading: store.loading,
    saving: store.saving,
    selected: store.selected,
    modalOpen: store.modalOpen,
    openEditor: store.openEditor,
    closeEditor: store.closeEditor,
    save,
    remove,
    toggleActive,
  };
}

export default useWhatsAppQuickReplies;
