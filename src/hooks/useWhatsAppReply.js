import { useEffect, useMemo, useState } from "react";
import { Form } from "antd";
import { useStore } from "zustand";
import useWhatsAppInboxStore from "@stores/WhatsAppInboxStore";
import useWhatsAppTemplateStore from "@stores/WhatsAppTemplateStore";
import useAlert from "@hooks/useAlert";
import useQuickReplyPicker from "@hooks/useQuickReplyPicker";
import { isSendableTemplate, substituteTemplate } from "@utils/whatsappTemplate";
import { attachmentError, readFileAsBase64 } from "@utils/whatsappMedia";

const templateKey = (template) => `${template.name}:${template.language}`;
const NO_VALUES = {};

// The reply box: free text while the 24-hour window is open, otherwise (or on
// request) an approved template with its variables filled in.
function useWhatsAppReply({ windowOpen, conversationId, contactName = null }) {
  const sending = useStore(useWhatsAppInboxStore, (s) => s.sending);
  const sendReply = useStore(useWhatsAppInboxStore, (s) => s.sendReply);
  const sendFile = useStore(useWhatsAppInboxStore, (s) => s.sendMedia);
  const sendTemplate = useStore(useWhatsAppInboxStore, (s) => s.sendTemplate);
  const templates = useStore(useWhatsAppTemplateStore, (s) => s.templates);
  const templatesLoading = useStore(useWhatsAppTemplateStore, (s) => s.loading);
  const fetchTemplates = useStore(useWhatsAppTemplateStore, (s) => s.fetch);
  const alert = useAlert();
  const [templateForm] = Form.useForm();

  const [text, setText] = useState("");
  // A file picked for the next free-text send. Its text box content becomes the caption.
  const [attachment, setAttachment] = useState(null);
  const [templateMode, setTemplateMode] = useState(!windowOpen);
  const [selectedKey, setSelectedKey] = useState(null);
  // "/" quick replies: free text inside the 24-hour window only
  const quickReplies = useQuickReplyPicker({
    text,
    setText,
    enabled: windowOpen && !templateMode,
    contactName,
  });
  const variableValues = Form.useWatch((values) => values, templateForm) || NO_VALUES;

  // Each conversation starts in the mode its window allows, with an empty draft.
  // The variables form is keyed by conversation + template (templateFormKey), so
  // switching either remounts it empty.
  useEffect(() => {
    setText("");
    setAttachment(null);
    setSelectedKey(null);
  }, [conversationId]);

  useEffect(() => {
    setTemplateMode(!windowOpen);
  }, [windowOpen, conversationId]);

  useEffect(() => {
    if (templateMode && !templates.length) fetchTemplates();
  }, [templateMode, templates.length, fetchTemplates]);

  const sendableTemplates = useMemo(() => templates.filter(isSendableTemplate), [templates]);
  const templateOptions = useMemo(
    () => sendableTemplates.map((t) => ({ value: templateKey(t), label: `${t.name} (${t.language})` })),
    [sendableTemplates]
  );
  const selectedTemplate = sendableTemplates.find((t) => templateKey(t) === selectedKey) || null;
  const templateVariables = useMemo(
    () => [...(selectedTemplate?.variables || [])].sort((a, b) => a.index - b.index),
    [selectedTemplate]
  );

  const templatePreview = useMemo(() => {
    if (!selectedTemplate) return "";
    const values = {};
    for (const variable of templateVariables) {
      const value = variableValues[`v${variable.index}`];
      if (value) values[variable.index] = value;
    }
    return substituteTemplate(selectedTemplate.bodyText, values);
  }, [selectedTemplate, templateVariables, variableValues]);

  const selectTemplate = (key) => setSelectedKey(key);

  // Checked when picked, so a bad file is reported straight away.
  const attachFile = (file) => {
    const problem = attachmentError(file);
    if (problem) {
      alert.error(problem);
      return;
    }
    setAttachment(file);
  };

  const submitText = async () => {
    const body = text.trim();
    if ((!body && !attachment) || sending) return;
    try {
      if (attachment) {
        const problem = attachmentError(attachment, body);
        if (problem) {
          alert.error(problem);
          return;
        }
        await sendFile({
          data: await readFileAsBase64(attachment),
          mimeType: attachment.type,
          filename: attachment.name,
          caption: body || undefined,
        });
        setAttachment(null);
      } else {
        await sendReply(body);
      }
      setText("");
    } catch (error) {
      alert.error(error.message || "Failed to send message");
    }
  };

  // Enter sends; Shift+Enter adds a new line. The quick reply picker gets the key first.
  const onTextKeyDown = (event) => {
    if (quickReplies.onKeyDown(event)) return;
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submitText();
    }
  };

  const submitTemplate = async () => {
    if (!selectedTemplate || sending) return;
    const values = await templateForm.validateFields();
    const variables = {};
    for (const variable of templateVariables) variables[variable.index] = values[`v${variable.index}`]?.trim();
    try {
      await sendTemplate({ templateName: selectedTemplate.name, language: selectedTemplate.language, variables });
      alert.success("Template sent");
      selectTemplate(null);
    } catch (error) {
      alert.error(error.message || "Failed to send template");
    }
  };

  return {
    sending,
    text,
    setText,
    onTextKeyDown,
    submitText,
    attachment,
    attachFile,
    clearAttachment: () => setAttachment(null),
    canSendText: !!text.trim() || !!attachment,
    quickReplies,
    templateMode,
    // Templates are always allowed; free text only inside the window.
    canUseText: windowOpen,
    showTemplates: () => setTemplateMode(true),
    showText: () => windowOpen && setTemplateMode(false),
    templateForm,
    templateFormKey: `${conversationId}:${selectedKey}`,
    templateOptions,
    templatesLoading,
    selectedKey,
    selectTemplate,
    templateVariables,
    templatePreview,
    submitTemplate,
  };
}

export default useWhatsAppReply;
