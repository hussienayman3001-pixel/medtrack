const WORKER_URL = import.meta.env.VITE_D1_WORKER_URL; // مثال: https://medtrack-d1.yourname.workers.dev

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
  // جلب تقدم المستخدم من D1
  async getProgress(userId: string) {
    return d1Request(`/progress/${userId}`);
  },
  // حفظ تقدم المستخدم (Idempotency Key لمنع التكرار)
  async saveProgress(userId: string, payload: any) {
    return d1Request(`/progress/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
      headers: { 'Idempotency-Key': crypto.randomUUID() },
    });
  },
  // إرسال رسالة دردشة
  async sendMessage(payload: any) {
    return d1Request('/messages', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  // جلب الرسائل
  async getMessages(room: string) {
    return d1Request(`/messages?room=${encodeURIComponent(room)}`);
  },
};
