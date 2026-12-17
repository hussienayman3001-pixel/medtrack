import { useState } from 'react';
import data from '../data/lectures.json';
import { useStore } from '../store/useStore';

export default function LectureList() {
  const { progress, toggleProgress } = useStore();
  const [selectedModule, setSelectedModule] = useState(data.modules[0].code);
  const [filter, setFilter] = useState<'all' | 'lecture' | 'practical' | 'cbl'>('all');

  const mod = data.modules.find(m => m.code === selectedModule);
  const lectures = (mod?.lectures || []).filter((l: any) => filter === 'all' || l.type === filter);
  const completedCount = (mod?.lectures || []).filter((l: any) => progress[l.id]?.completed).length;
  const total = mod?.lectures.length || 0;
  const pct = total ? Math.round((completedCount / total) * 100) : 0;

  return (
    <div>
      <div className="card">
        <h3 style={{ marginBottom: 10 }}>جدول الامتحانات</h3>
        {data.examSchedule.map((ex: any) => (
          <div key={ex.module} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '4px 0' }}>
            <span>{ex.name} ({ex.module})</span>
            <span style={{ color: '#64748b' }}>{ex.date}</span>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
        {data.modules.map(m => (
          <button key={m.code} onClick={() => setSelectedModule(m.code)}
            className={`btn ${selectedModule === m.code ? '' : 'btn-secondary'}`}
            style={{ padding: '6px 12px', fontSize: 13 }}>
            {m.code}
          </button>
        ))}
      </div>

      <div className="card">
        <h3>{mod?.name}</h3>
        <div className="progress-bar"><div style={{ width: `${pct}%` }} /></div>
        <div style={{ fontSize: 12, color: '#64748b' }}>
          تم إنجاز {completedCount} من {total} ({pct}%)
        </div>
      </div>

      <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
        {(['all', 'lecture', 'practical', 'cbl'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`btn ${filter === f ? '' : 'btn-secondary'}`}
            style={{ padding: '4px 10px', fontSize: 12 }}>
            {f === 'all' ? 'الكل' : f === 'lecture' ? 'نظري' : f === 'practical' ? 'عملي' : 'CBL'}
          </button>
        ))}
      </div>

      <div className="card">
        {lectures.map((l: any) => {
          const p = progress[l.id] || {};
          return (
            <div key={l.id} className={`lecture ${p.completed ? 'done' : ''}`}>
              <div className="lecture-actions">
                <button className={p.completed ? 'active done-toggle' : ''}
                  onClick={() => toggleProgress(l.id, 'completed')}>
                  {p.completed ? '✅' : '⬜'}
                </button>
              </div>
              <div style={{ flex: 1 }}>
                <div className="lecture-title">{l.title}</div>
                <div className="lecture-meta">
                  {l.doctor} · أسبوع {l.week} · {l.type === 'lecture' ? 'نظري' : l.type === 'practical' ? 'عملي' : 'CBL'}
                </div>
              </div>
              <div className="lecture-actions">
                <button className={p.difficult ? 'active' : ''}
                  onClick={() => toggleProgress(l.id, 'difficult')} title="صعبة">⭐</button>
                <button className={p.needs_review ? 'review' : ''}
                  onClick={() => toggleProgress(l.id, 'needs_review')} title="تحتاج مراجعة">🔁</button>
                <button className={p.reviewed ? 'done-toggle' : ''}
                  onClick={() => toggleProgress(l.id, 'reviewed')} title="تمت المراجعة">👁️</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}