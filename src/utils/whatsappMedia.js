// Files the inbox can send. Mirrors server/lib/whatsapp/outboundMediaLimits.js:
// keep the two in sync.
const MB = 1024 * 1024;

const RULES = {
  "image/jpeg": { kind: "image", maxBytes: 5 * MB, caption: true },
  "image/png": { kind: "image", maxBytes: 5 * MB, caption: true },
  "video/mp4": { kind: "video", maxBytes: 16 * MB, caption: true },
  "video/3gpp": { kind: "video", maxBytes: 16 * MB, caption: true },
  "audio/aac": { kind: "audio", maxBytes: 16 * MB, caption: false },
  "audio/mp4": { kind: "audio", maxBytes: 16 * MB, caption: false },
  "audio/mpeg": { kind: "audio", maxBytes: 16 * MB, caption: false },
  "audio/amr": { kind: "audio", maxBytes: 16 * MB, caption: false },
  "audio/ogg": { kind: "audio", maxBytes: 16 * MB, caption: false },
  "application/pdf": { kind: "document", maxBytes: 60 * MB, caption: true },
  "application/msword": { kind: "document", maxBytes: 60 * MB, caption: true },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": { kind: "document", maxBytes: 60 * MB, caption: true },
  "application/vnd.ms-excel": { kind: "document", maxBytes: 60 * MB, caption: true },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": { kind: "document", maxBytes: 60 * MB, caption: true },
  "application/vnd.ms-powerpoint": { kind: "document", maxBytes: 60 * MB, caption: true },
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": { kind: "document", maxBytes: 60 * MB, caption: true },
  "text/plain": { kind: "document", maxBytes: 60 * MB, caption: true },
};

export const MEDIA_ACCEPT = Object.keys(RULES).join(",");

export const MAX_CAPTION_LENGTH = 1024;

// Why a file can't be sent, or null when it can. `caption` is the text typed with it.
export function attachmentError(file, caption = "") {
  const rule = RULES[file.type];
  if (!rule) return "This file type cannot be sent on WhatsApp";
  if (!file.size) return "The file is empty";
  if (file.size > rule.maxBytes) return `This ${rule.kind} is too large. The limit is ${Math.round(rule.maxBytes / MB)} MB`;
  if (caption.trim() && !rule.caption) return "Voice and audio messages cannot have a text caption. Send the text separately.";
  return null;
}

export function attachmentKind(file) {
  return RULES[file?.type]?.kind || null;
}

// Reads a file as base64 without the "data:...;base64," prefix.
export function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
    reader.onerror = () => reject(new Error("Could not read the file"));
    reader.readAsDataURL(file);
  });
}
