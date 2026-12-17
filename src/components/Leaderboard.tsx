import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export default function Leaderboard() {
  const [users, setUsers] = useState<any[]>([]);
  const [studyingNow, setStudyingNow] = useState<any[]>([]);

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);

  async function load() {
    const { data: profiles } = await supabase.from('profiles').select('*').eq('is_active', true);
    const { data: points } = await supabase.from('points_ledger').select('user_id, points');
    const { data: active } = await supabase.from('active_sessions').select('*').eq('is_studying', true);

    const totals: Record<string, number> = {};
    (points || []).forEach((p: any) => {
      totals[p.user_id] = (totals[p.user_id] || 0) + p.points;
    });

    const list = (profiles || []).map((u: any) => ({
      ...u,
      totalPoints: totals[u.id] || 0,
      hours: Math.round(((totals[u.id] || 0) / 60) * 10) / 10,
    })).sort((a: any, b: any) => b.totalPoints - a.totalPoints);

    setUsers(list);
    setStudyingNow((active || []).map((a: any) => {
      const u = list.find((x: any) => x.id === a.user_id);
      return u ? { ...u, started_at: a.started_at } : null;
    }).filter(Boolean));
  }

  return (
    <div>
      <div className="card">
        <h3 style={{ marginBottom: 10 }}>مين بيذاكر دلوقتي؟</h3>
        {studyingNow.length === 0 && <div style={{ fontSize: 13, color: '#64748b' }}>مفيش حد بيذاكر حاليًا</div>}
        {studyingNow.map((u: any) => (
          <div key={u.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: 14 }}>
            <span>{u.display_name}</span>
            <span style={{ fontSize: 12, color: '#64748b' }}>
              {u.started_at ? new Date(u.started_at).toLocaleTimeString('ar-EG') : ''}
            </span>
          </div>
        ))}
      </div>

      <div className="card">
        <h3 style={{ marginBottom: 10 }}>الترتيب حسب النقاط</h3>
        {users.map((u: any, i: number) => (
          <div key={u.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #e2e8f0' }}>
            <span>
              #{i + 1} {u.display_name} {u.role === 'admin' ? '★' : ''}
            </span>
            <span style={{ color: '#0ea5e9', fontWeight: 600 }}>{u.totalPoints} نقطة ({u.hours} ساعة)</span>
          </div>
        ))}
      </div>
    </div>
  );
}