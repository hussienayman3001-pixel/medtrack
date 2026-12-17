import { useState } from 'react';
import { supabase } from '../lib/supabase';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setErr('بيانات الدخول غير صحيحة');
    setBusy(false);
  }

  return (
    <div style={{ padding: 24, maxWidth: 400, margin: '60px auto' }}>
      <h1 style={{ marginBottom: 20, textAlign: 'center' }}>MedTrack</h1>
      <form onSubmit={submit} className="card">
        <input className="input" type="email" placeholder="الإيميل"
          value={email} onChange={e => setEmail(e.target.value)} required />
        <input className="input" type="password" placeholder="كلمة المرور"
          value={password} onChange={e => setPassword(e.target.value)} required />
        {err && <div style={{ color: '#ef4444', marginBottom: 10, fontSize: 13 }}>{err}</div>}
        <button className="btn btn-block" disabled={busy}>
          {busy ? 'جاري الدخول...' : 'دخول'}
        </button>
      </form>
    </div>
  );
}