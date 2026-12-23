import { useState } from "react";
import useWhatsAppInboxStore from "@stores/WhatsAppInboxStore";
import useAlert from "@hooks/useAlert";

// "Open WhatsApp chat" from a student profile: resolves the student's thread and opens it
// in the inbox in a new window (the inbox deep-links with ?c=<conversationId>).
function useStudentWhatsAppChat(studentId) {
  const getStudentConversationId = useWhatsAppInboxStore((s) => s.getStudentConversationId);
  const alert = useAlert();
  const [loading, setLoading] = useState(false);

  const openChat = async () => {
    if (!studentId) return;
    setLoading(true);
    try {
      const conversationId = await getStudentConversationId(studentId);
      if (!conversationId) throw new Error("Could not open the WhatsApp chat");
      window.open(`/manager/whatsapp-inbox?c=${conversationId}`, "_blank", "noopener");
    } catch (error) {
      alert.error(error.message || "Could not open the WhatsApp chat");
    } finally {
      setLoading(false);
    }
  };

  return { openChat, loading };
}

export default useStudentWhatsAppChat;
