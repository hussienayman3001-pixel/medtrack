import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export default function AdminDashboard() {
  const [users, setUsers] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [details, setDetails] = useState<any>({});

  useEffect(() => { load(); }, []);

  async function load() {
    const { data: profiles } = await supabase.from('profiles').select('*').order('created_at');
    const { data: points } = await supabase.from('points_ledger').select('user_id, points');
    const { data: progress } = await supabase.from('lecture_progress').select('user_id, completed');
    const { data: active } = await supabase.from('active_sessions').select('*');

    const ptsMap: Record<string, number> = {};
    (points || []).forEach((p: any) => ptsMap[p.user_id] = (ptsMap[p.user_id] || 0) + p.points);
    const doneMap: Record<string, number> = {};
    (progress || []).forEach((p: any) => { if (p.completed) doneMap[p.user_id] = (doneMap[p.user_id] || 0) + 1; });
    const activeMap: Record<string, any> = {};
    (active || []).forEach((a: any) => activeMap[a.user_id] = a);

    setUsers((profiles || []).map((u: any) => ({
      ...u, points: ptsMap[u.id] || 0,
      completedLectures: doneMap[u.id] || 0,
      isStudying: activeMap[u.id]?.is_studying || false,
    })));
  }

  async function openUser(u: any) {
    setSelectedUser(u);
    const { data: attempts } = await supabase.from('quiz_attempts').select('*').eq('user_id', u.id).order('created_at', { ascending: false }).limit(10);
    const { data: goals } = await supabase.from('goals').select('*').eq('user_id', u.id);
    setDetails({ attempts: attempts || [], goals: goals || [] });
  }

  async function toggleActive(u: any) {
    await supabase.from('profiles').update({ is_active: !u.is_active }).eq('id', u.id);
    load();
  }

  async function setRole(u: any, role: string) {
    await supabase.from('profiles').update({ role }).eq('id', u.id);
    load();
  }

  if (selectedUser) {
    return (
      <div>
        <button className="btn btn-secondary" style={{ marginBottom: 12 }} onClick={() => setSelectedUser(null)}>رجوع</button>
        <div className="card">
          <h3>{selectedUser.display_name}</h3>
          <div style={{ fontSize: 13, color: '#64748b' }}>{selectedUser.username}</div>
          <div style={{ marginTop: 8 }}>النقاط: <b>{selectedUser.points}</b> · المحاضرات المكتملة: <b>{selectedUser.completedLectures}</b></div>
          <div>الحالة: {selectedUser.is_studying ? 'بيذاكر الآن' : 'غير متصل'}</div>
        </div>
        <div className="card">
          <h4>آخر نتائج الاختبارات</h4>
          {details.attempts?.length === 0 && <div style={{ fontSize: 13, color: '#64748b' }}>لا يوجد</div>}
          {details.attempts?.map((a: any) => (
            <div key={a.id} style={{ fontSize: 13, padding: '4px 0' }}>
              نتيجة: <b>{a.score}%</b> · {new Date(a.created_at).toLocaleDateString('ar-EG')}
              {a.wrong_questions?.length > 0 && <span style={{ color: '#ef4444' }}> · أخطاء: {a.wrong_questions.length}</span>}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="card" style={{ background: '#0f172a', color: 'white' }}>
        <h3>لوحة تحكم الأدمن</h3>
        <div style={{ fontSize: 13, opacity: 0.8 }}>إجمالي المستخدمين: {users.length}</div>
      </div>

      {users.map((u: any) => (
        <div key={u.id} className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600 }}>
                {u.display_name} {u.role === 'admin' ? '★' : ''} {u.isStudying ? '(بيذاكر)' : ''}
              </div>
              <div style={{ fontSize: 12, color: '#64748b' }}>
                {u.username} · {u.points} نقطة · {u.completedLectures} محاضرة
              </div>
              <div style={{ fontSize: 11, color: u.is_active ? '#10b981' : '#ef4444' }}>
                {u.is_active ? 'نشط' : 'معطل'}
              </div>
            </div>
            <button className="btn" style={{ padding: '6px 10px', fontSize: 12 }} onClick={() => openUser(u)}>تفاصيل</button>
          </div>
          <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
            <button className="btn btn-secondary" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => toggleActive(u)}>
              {u.is_active ? 'تعطيل' : 'تفعيل'}
            </button>
            <button className="btn btn-secondary" style={{ padding: '4px 8px', fontSize: 11 }}
              onClick={() => setRole(u, u.role === 'admin' ? 'user' : 'admin')}>
              {u.role === 'admin' ? 'إزالة أدمن' : 'ترقية لأدمن'}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}