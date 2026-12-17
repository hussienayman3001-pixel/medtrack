const WORKER_URL = import.meta.env.VITE_D1_WORKER_URL;

async function d1Request(path: string, options: RequestInit = {}) {
  const res = await fetch(`${WORKER_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  if (!res.ok) throw new Error(`D1 request failed: ${res.status}`);
  return res.json();
}

export const d1 = {
  async getProgress(userId: string) {
    return d1Request(`/progress/${userId}`);
  },
  async saveProgress(userId: string, payload: any) {
    return d1Request(`/progress/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
      headers: { 'Idempotency-Key': crypto.randomUUID() },
    });
  },
  async sendMessage(payload: any) {
    return d1Request('/messages', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  async getMessages(room: string) {
    return d1Request(`/messages?room=${encodeURIComponent(room)}`);
  },
};