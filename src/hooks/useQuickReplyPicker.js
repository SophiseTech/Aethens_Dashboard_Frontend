import { useEffect, useMemo, useState } from "react";
import { useStore } from "zustand";
import useWhatsAppQuickReplyStore from "@stores/WhatsAppQuickReplyStore";
import useAlert from "@hooks/useAlert";
import { fillQuickReply, getSlashQuery, matchQuickReplies } from "@utils/whatsappQuickReply";

// "/" as the first character of a free-text reply opens a filtered list of the
// admin's quick replies. ↑/↓ move, Enter/Tab insert, Esc closes. Inserting replaces
// the draft with the reply text ({{name}} filled) for staff to edit and send.
function useQuickReplyPicker({ text, setText, enabled, contactName }) {
  const activeReplies = useStore(useWhatsAppQuickReplyStore, (s) => s.activeReplies);
  const activeLoaded = useStore(useWhatsAppQuickReplyStore, (s) => s.activeLoaded);
  const fetchActive = useStore(useWhatsAppQuickReplyStore, (s) => s.fetchActive);
  const alert = useAlert();

  const [activeIndex, setActiveIndex] = useState(0);
  const [dismissedText, setDismissedText] = useState(null);
  const [loading, setLoading] = useState(false);

  const query = enabled ? getSlashQuery(text) : null;
  const open = query !== null && dismissedText !== text;

  // Load lazily, the first time "/" is typed in this session
  useEffect(() => {
    if (!open || activeLoaded || loading) return;
    setLoading(true);
    fetchActive()
      .catch((error) => alert.error(error.message || "Failed to load quick replies"))
      .finally(() => setLoading(false));
  }, [open, activeLoaded]);

  const items = useMemo(
    () => (open ? matchQuickReplies(activeReplies, query) : []),
    [open, activeReplies, query]
  );

  // Back to the top match whenever the filter changes
  useEffect(() => setActiveIndex(0), [query]);

  const close = () => setDismissedText(text);

  const pick = (reply) => {
    if (!reply) return;
    setText(fillQuickReply(reply.body, { name: contactName }));
    setDismissedText(null);
  };

  // Returns true when the key was handled here (the caller must not also act on it)
  const onKeyDown = (event) => {
    if (!open) return false;
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return true;
    }
    if (!items.length) {
      // Don't send a half-typed "/xyz" by accident; Esc first to send it as text
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        return true;
      }
      return false;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((i) => (i + step + items.length) % items.length);
      return true;
    }
    if ((event.key === "Enter" && !event.shiftKey) || event.key === "Tab") {
      event.preventDefault();
      pick(items[activeIndex] || items[0]);
      return true;
    }
    return false;
  };

  return { open, items, activeIndex, setActiveIndex, loading: loading && !activeLoaded, pick, close, onKeyDown };
}

export default useQuickReplyPicker;
