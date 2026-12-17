type QueueItem = {
  id: string;
  type: 'progress' | 'message' | 'goal' | 'session';
  payload: any;
  createdAt: number;
};

const QUEUE_KEY = 'medtrack_offline_queue';

export function getQueue(): QueueItem[] {
  return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
}

export function enqueue(item: Omit<QueueItem, 'id' | 'createdAt'>) {
  const q = getQueue();
  q.push({ ...item, id: crypto.randomUUID(), createdAt: Date.now() });
  localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
}

export async function flushQueue(sender: (item: QueueItem) => Promise<void>) {
  if (!navigator.onLine) return;
  const q = getQueue();
  const remaining: QueueItem[] = [];
  for (const item of q) {
    try {
      await sender(item);
    } catch {
      remaining.push(item);
    }
  }
  localStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
}

window.addEventListener('online', () => {
  // سيتم استدعاء flushQueue من المكون الرئيسي
  window.dispatchEvent(new CustomEvent('medtrack-online'));
});
