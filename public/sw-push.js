// Web push handlers, pulled into the Workbox service worker via importScripts
// (vite.config.js). One push subscription = one BROWSER; several accounts can be
// linked to it (shared/family devices), so every notification is labelled with the
// account(s) it is for.

const DEFAULT_TITLE = 'Aethens Notification';
const DEFAULT_URL = '/?notifications=open';
const DEFAULT_ICON = '/icons/launchericon-192x192.png';
const DEFAULT_BADGE = '/favicon.ico';

// ---- WhatsApp inbox: one notification listing every unread message ----
// Each push carries one message (payload.inbox). The lines are kept in IndexedDB, not
// only in the notification, so they survive the user swiping it away. A chat's lines
// leave when the page reports that chat as opened. Every change goes through one
// queue, so two pushes arriving together can't overwrite each other's list.
const INBOX_TYPE = 'whatsapp_inbox';
const INBOX_TAG = 'whatsapp-inbox';
const INBOX_URL = '/manager/whatsapp-inbox';
const INBOX_MAX_LINES = 6;
const INBOX_DB = 'aethens-push-inbox';
const INBOX_MESSAGES = 'messages';
const INBOX_META = 'meta';
const SERVER_COUNT_KEY = 'serverUnreadCount';

let inboxDbPromise = null;

function openInboxDb() {
  if (!inboxDbPromise) {
    inboxDbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(INBOX_DB, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        db.createObjectStore(INBOX_MESSAGES, { keyPath: 'messageId' });
        db.createObjectStore(INBOX_META, { keyPath: 'key' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        inboxDbPromise = null;
        reject(request.error);
      };
    });
  }
  return inboxDbPromise;
}

// Runs `operate(store)` inside one transaction. Resolves with the request's result
// (when it returns a request) once the transaction has committed.
function inboxTx(storeName, mode, operate) {
  return openInboxDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const request = operate(tx.objectStore(storeName));
        let result;
        if (request) request.onsuccess = () => (result = request.result);
        tx.oncomplete = () => resolve(result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      })
  );
}

async function loadInboxMessages() {
  const all = (await inboxTx(INBOX_MESSAGES, 'readonly', (store) => store.getAll())) || [];
  return all.sort((a, b) => a.at - b.at);
}

async function readServerCount() {
  const row = await inboxTx(INBOX_META, 'readonly', (store) => store.get(SERVER_COUNT_KEY));
  return typeof row?.value === 'number' ? row.value : undefined;
}

async function writeServerCount(value) {
  if (typeof value !== 'number') return;
  await inboxTx(INBOX_META, 'readwrite', (store) => store.put({ key: SERVER_COUNT_KEY, value }));
}

let inboxQueue = Promise.resolve();
function queueInbox(task) {
  const run = inboxQueue.then(task);
  inboxQueue = run.catch(() => {});
  return run;
}

// Unread count on the installed app's icon (Badging API). Not every browser or
// install supports it; the notification still works without it.
async function setInboxBadge(count) {
  try {
    if (count > 0) await self.navigator.setAppBadge(count);
    else await self.navigator.clearAppBadge();
  } catch {
    // Badging unavailable here.
  }
}

// Rebuilds the single inbox notification from the stored lines. `pending` is a line
// that has just arrived and is merged in even if storing it failed. Re-shown without
// `alert` (renotify off), so a read does not buzz the phone again.
async function showInboxNotification({ alert, pending, serverCount }) {
  const stored = await loadInboxMessages().catch(() => []);
  const byId = new Map(stored.map((item) => [item.messageId, item]));
  if (pending) byId.set(pending.messageId, pending);
  const items = [...byId.values()].sort((a, b) => a.at - b.at);

  const count = serverCount ?? (await readServerCount().catch(() => undefined));
  await setInboxBadge(count ?? items.length);

  const existing = await self.registration.getNotifications({ tag: INBOX_TAG });
  if (!items.length) {
    existing.forEach((notification) => notification.close());
    return;
  }

  const total = count || items.length;
  const latest = items[items.length - 1];
  const chats = new Set(items.map((item) => item.conversationId));
  const url = chats.size === 1 ? `${INBOX_URL}?c=${latest.conversationId}` : INBOX_URL;

  await self.registration.showNotification(`WhatsApp: ${total} new message${total === 1 ? '' : 's'}`, {
    body: items.slice(-INBOX_MAX_LINES).map((item) => `${item.sender}: ${item.preview}`).join('\n'),
    icon: DEFAULT_ICON,
    badge: DEFAULT_BADGE,
    tag: INBOX_TAG,
    renotify: !!alert,
    // Stays in the notification centre until it is dismissed or the chat is opened,
    // instead of hiding after a few seconds.
    requireInteraction: true,
    timestamp: latest.at,
    vibrate: alert ? [100, 50, 100] : undefined,
    data: { url, userIds: latest.userIds || [], accountName: '' },
  });
}

async function addInboxMessage(payload) {
  const { inbox } = payload;
  const entry = {
    messageId: String(inbox.messageId),
    conversationId: String(inbox.conversationId),
    sender: inbox.sender || 'WhatsApp',
    preview: inbox.preview || '',
    at: Date.parse(inbox.at) || Date.now(),
    userIds: payload.userIds || [],
  };
  try {
    await inboxTx(INBOX_MESSAGES, 'readwrite', (store) => store.put(entry));
    await writeServerCount(inbox.unreadCount);
  } catch {
    // Storage unavailable: the notification below still shows this message.
  }
  await showInboxNotification({ alert: true, pending: entry, serverCount: inbox.unreadCount });
}

// The page opened a conversation: drop its lines and keep the rest.
async function clearInboxConversation(conversationId, unreadCount) {
  const stored = await loadInboxMessages().catch(() => []);
  const removed = stored.filter((item) => item.conversationId === String(conversationId));
  if (removed.length) {
    await inboxTx(INBOX_MESSAGES, 'readwrite', (store) => {
      removed.forEach((item) => store.delete(item.messageId));
      return null;
    });
  }

  let count = unreadCount;
  if (typeof count !== 'number') {
    const previous = await readServerCount().catch(() => undefined);
    count = previous === undefined ? undefined : Math.max(0, previous - removed.length);
  }
  await writeServerCount(count).catch(() => {});
  await showInboxNotification({ alert: false, serverCount: count });
}

// Used only if the normal path throws, so the push still shows something.
function showInboxFallback(payload) {
  return self.registration.showNotification('WhatsApp', {
    body: payload.inbox?.preview || payload.body || 'New WhatsApp message',
    icon: DEFAULT_ICON,
    badge: DEFAULT_BADGE,
    tag: INBOX_TAG,
    renotify: true,
  });
}

// The page posts { apiBaseUrl, endpoint } here (PUSH_CONFIG) because this static file
// can't read Vite env; pushsubscriptionchange needs both to report the new endpoint.
const CONFIG_CACHE = 'aethens-push-config';
const CONFIG_KEY = '/__push-config';

async function readConfig() {
  try {
    const cache = await caches.open(CONFIG_CACHE);
    const res = await cache.match(CONFIG_KEY);
    return res ? await res.json() : {};
  } catch {
    return {};
  }
}

async function writeConfig(config) {
  const cache = await caches.open(CONFIG_CACHE);
  const merged = { ...(await readConfig()), ...config };
  await cache.put(CONFIG_KEY, new Response(JSON.stringify(merged), { headers: { 'Content-Type': 'application/json' } }));
}

self.addEventListener('message', (event) => {
  // The page opened a WhatsApp inbox conversation (see pushNotificationService).
  if (event.data?.type === 'INBOX_CONVERSATION_READ') {
    const { conversationId, unreadCount } = event.data;
    if (conversationId) {
      event.waitUntil(queueInbox(() => clearInboxConversation(conversationId, unreadCount)));
    }
    return;
  }
  if (event.data?.type !== 'PUSH_CONFIG') return;
  const { apiBaseUrl, endpoint } = event.data;
  event.waitUntil(writeConfig({ apiBaseUrl, endpoint }));
});

function parsePayload(event) {
  if (!event.data) return {};
  try {
    return event.data.json();
  } catch {
    return { body: event.data.text() };
  }
}

// Accepts the current payload ({ title, body, url, userId, userIds, accountName, tag })
// and the legacy one ({ title, body, data: { targetUrl, notificationId } }) still
// in flight during rollout.
function normalize(payload) {
  const legacy = payload.data || {};
  const userIds = payload.userIds?.length ? payload.userIds : payload.userId ? [payload.userId] : [];
  return {
    title: payload.title || DEFAULT_TITLE,
    body: payload.body || '',
    url: payload.url || legacy.targetUrl || legacy.url || DEFAULT_URL,
    tag: payload.tag || legacy.notificationId || 'aethens',
    userIds,
    accountName: payload.accountName || '',
    icon: payload.icon || DEFAULT_ICON,
    badge: payload.badge || DEFAULT_BADGE,
  };
}

self.addEventListener('push', (event) => {
  const payload = parsePayload(event);
  if (payload.type === INBOX_TYPE && payload.inbox) {
    event.waitUntil(queueInbox(() => addInboxMessage(payload)).catch(() => showInboxFallback(payload)));
    return;
  }

  // Always show a notification (userVisibleOnly), even for an empty/unparseable push.
  const n = normalize(payload);
  const title = n.accountName ? `${n.accountName}: ${n.title}` : n.title;
  // Per-account tag, so one account's notification never replaces another's.
  const tag = n.userIds.length ? `${n.tag}-${n.userIds.join('-')}` : n.tag;

  event.waitUntil(
    self.registration.showNotification(title, {
      body: n.body,
      icon: n.icon,
      badge: n.badge,
      tag,
      renotify: true,
      vibrate: [100, 50, 100],
      data: { url: n.url, userId: n.userIds[0], userIds: n.userIds, accountName: n.accountName },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const { url = DEFAULT_URL, userIds = [], accountName = '' } = event.notification.data || {};
  const target = new URL(url, self.location.origin);
  // The page checks forUser against the logged-in account and offers to switch
  // instead of showing another account's content (see ForUserGuard).
  if (userIds.length) {
    target.searchParams.set('forUser', userIds.join(','));
    if (accountName) target.searchParams.set('forAccount', accountName);
  }

  event.waitUntil(
    (async () => {
      const clientList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const existing = clientList.find((client) => 'focus' in client && new URL(client.url).origin === self.location.origin);
      if (existing) {
        try {
          await existing.navigate(target.href);
        } catch {
          // navigate() rejects for clients this worker doesn't control; focusing is still useful
        }
        return existing.focus();
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(target.href);
      }
      return undefined;
    })()
  );
});

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

// The browser rotated or expired the subscription. Re-subscribe and move every
// account's link from the old endpoint to the new one. The server authorizes this by
// possession of the old endpoint (there is no JWT in the service worker).
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    (async () => {
      const config = await readConfig();
      if (!config.apiBaseUrl) return;
      const apiBase = `${config.apiBaseUrl}/api/notifications/push/public`;

      const oldEndpoint = event.oldSubscription?.endpoint || config.endpoint;
      let newSubscription = event.newSubscription;

      if (!newSubscription) {
        let applicationServerKey = event.oldSubscription?.options?.applicationServerKey;
        if (!applicationServerKey) {
          const res = await fetch(`${apiBase}/public-key`);
          const publicKey = (await res.json())?.data?.publicKey;
          if (!publicKey) return;
          applicationServerKey = urlBase64ToUint8Array(publicKey);
        }
        newSubscription = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
      }

      // Without the old endpoint the links can't be moved; the next app load while
      // logged in re-links the account that opens the app.
      if (!oldEndpoint) return;

      await fetch(`${apiBase}/subscription-changed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oldEndpoint, newSubscription: newSubscription.toJSON() }),
      });
      await writeConfig({ endpoint: newSubscription.endpoint });
    })()
  );
});
