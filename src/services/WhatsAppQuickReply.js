import { del, get, post, put } from "@utils/Requests";

const BASE = "/v2/whatsapp-quick-replies";

// active: true → only enabled replies (inbox picker); omitted → all (admin page)
export async function listQuickReplies({ active } = {}) {
  const query = active === undefined ? "" : `?active=${active}`;
  const res = await get(`${BASE}${query}`);
  return res.data;
}

export async function createQuickReply(data) {
  const res = await post(BASE, data);
  return res.data;
}

export async function updateQuickReply(id, data) {
  const res = await put(`${BASE}/${id}`, data);
  return res.data;
}

export async function deleteQuickReply(id) {
  return await del(`${BASE}/${id}`);
}
