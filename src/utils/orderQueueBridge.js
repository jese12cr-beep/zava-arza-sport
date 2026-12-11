const SYNC_QUEUE_STORAGE_KEY = 'arza_pending_sync_queue_v1';
const MAX_QUEUED_ORDERS = 25;
const MAX_RETRIES_PER_SESSION = 5;
const REQUEST_TIMEOUT_MS = 12000;

let isFlushing = false;
let retryTimer = null;
let listenerInitialized = false;

function getOrdersWebhookUrl() {
  try {
    return String(import.meta.env?.VITE_ARZA_ORDERS_WEBHOOK_URL || '').trim();
  } catch {
    return '';
  }
}

function buildCompactOrderPayload(order) {
  if (!order || typeof order !== 'object') return null;
  const { renderImageUrl: _omittedImg, ...rest } = order;
  return {
    folio: String(rest.folio || `ARZA-${Date.now()}`),
    queuedAt: new Date().toISOString(),
    attempts: 0,
    payload: {
      ...rest,
      snapshotItems: Array.isArray(rest.snapshotItems)
        ? rest.snapshotItems.map(({ renderImageUrl: _itemImg, ...cleanItem }) => cleanItem)
        : [],
    },
  };
}

export function loadPendingOrderQueue() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SYNC_QUEUE_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function savePendingOrderQueue(entries) {
  if (typeof window === 'undefined') return;
  try {
    const trimmed = entries.slice(0, MAX_QUEUED_ORDERS);
    if (trimmed.length === 0) {
      window.localStorage.removeItem(SYNC_QUEUE_STORAGE_KEY);
    } else {
      window.localStorage.setItem(SYNC_QUEUE_STORAGE_KEY, JSON.stringify(trimmed));
    }
    window.dispatchEvent(
      new CustomEvent('arza_sync_queue_updated', { detail: { pending: trimmed.length } })
    );
  } catch {
    // Silencioso si el almacenamiento está restringido en navegación privada
  }
}

export function getPendingOrderSyncCount() {
  return loadPendingOrderQueue().length;
}

/**
 * Encola un pedido de forma idempotente (deduplicado por folio) para sincronización
 * tolerante a caídas de red cuando exista un webhook de backend configurado.
 */
export function enqueueOrderForSync(order) {
  if (typeof window === 'undefined' || !order) return false;
  const entry = buildCompactOrderPayload(order);
  if (!entry) return false;

  const current = loadPendingOrderQueue().filter((item) => item?.folio !== entry.folio);
  savePendingOrderQueue([entry, ...current]);

  if (getOrdersWebhookUrl()) {
    void flushPendingOrderQueue();
  }
  return true;
}

export async function flushPendingOrderQueue() {
  if (typeof window === 'undefined' || isFlushing) return { synced: 0, remaining: 0 };
  const webhookUrl = getOrdersWebhookUrl();
  const queue = loadPendingOrderQueue();
  if (!webhookUrl || queue.length === 0) {
    return { synced: 0, remaining: queue.length };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { synced: 0, remaining: queue.length };
  }

  isFlushing = true;
  clearTimeout(retryTimer);

  const remaining = [];
  let synced = 0;

  try {
    for (const item of queue) {
      const attempts = Number(item?.attempts || 0);
      if (attempts >= MAX_RETRIES_PER_SESSION) {
        remaining.push(item);
        continue;
      }

      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timeoutId = controller
        ? setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
        : null;

      try {
        const resp = await fetch(webhookUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Idempotency-Key': String(item.folio || ''),
          },
          body: JSON.stringify(item.payload),
          signal: controller?.signal,
        });

        if (resp.ok || resp.status === 409) {
          synced += 1;
        } else {
          remaining.push({ ...item, attempts: attempts + 1, lastStatus: resp.status });
        }
      } catch {
        remaining.push({ ...item, attempts: attempts + 1, lastStatus: 'network_error' });
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
      }
    }

    savePendingOrderQueue(remaining);

    const retryable = remaining.filter((item) => Number(item?.attempts || 0) < MAX_RETRIES_PER_SESSION);
    if (retryable.length > 0) {
      const maxAttempts = Math.max(...retryable.map((item) => Number(item?.attempts || 1)));
      const delayMs = Math.min(45000, 2000 * Math.pow(3, Math.max(0, maxAttempts - 1)));
      retryTimer = setTimeout(() => {
        void flushPendingOrderQueue();
      }, delayMs);
    }
  } finally {
    isFlushing = false;
  }

  return { synced, remaining: remaining.length };
}

export function initOrderSyncListener() {
  if (typeof window === 'undefined' || listenerInitialized) return;
  listenerInitialized = true;

  window.addEventListener('online', () => {
    void flushPendingOrderQueue();
  });

  if (getOrdersWebhookUrl() && loadPendingOrderQueue().length > 0) {
    setTimeout(() => {
      void flushPendingOrderQueue();
    }, 1500);
  }
}
