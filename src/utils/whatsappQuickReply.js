// Mirrors server/model/v2/WhatsAppQuickReply.js
export const QUICK_REPLY_SHORTCUT_PATTERN = /^[a-z0-9_-]{1,30}$/;
export const QUICK_REPLY_MAX_BODY = 4096;
export const QUICK_REPLY_PICKER_LIMIT = 8;

// "/fee" → "fee"; null when the picker should not be open. Only a leading "/" with
// no whitespace after it counts — "/fees please" or "a/b" is plain text.
export function getSlashQuery(text) {
  if (typeof text !== "string" || !text.startsWith("/")) return null;
  const query = text.slice(1);
  if (/\s/.test(query)) return null;
  return query.toLowerCase();
}

// Shortcut prefix matches first, then shortcut/title/body contains
export function matchQuickReplies(replies = [], query = "", limit = QUICK_REPLY_PICKER_LIMIT) {
  if (!query) return replies.slice(0, limit);
  const prefix = [];
  const contains = [];
  for (const reply of replies) {
    const shortcut = reply.shortcut?.toLowerCase() || "";
    if (shortcut.startsWith(query)) prefix.push(reply);
    else if (
      shortcut.includes(query) ||
      reply.title?.toLowerCase().includes(query) ||
      reply.body?.toLowerCase().includes(query)
    ) contains.push(reply);
  }
  return [...prefix, ...contains].slice(0, limit);
}

// Fill {{name}}; left as-is when no real name is known so staff notice it
export function fillQuickReply(body = "", { name } = {}) {
  if (!name) return body;
  return body.replace(/\{\{\s*name\s*\}\}/gi, name);
}

// A usable contact name: the display name unless it is just the phone number,
// else the WhatsApp profile name
export function resolveContactName({ displayName, profileName, phone } = {}) {
  const digits = (value) => (value || "").replace(/\D/g, "");
  const looksLikePhone = (value) => !value || (digits(value).length >= 7 && digits(value) === digits(phone || value));
  if (displayName && !looksLikePhone(displayName)) return displayName.trim();
  if (profileName && !looksLikePhone(profileName)) return profileName.trim();
  return null;
}
