import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useStore } from '../store/useStore';

export default function Pomodoro() {
  const { user, addPoints } = useStore();
  const [studyMin, setStudyMin] = useState(25);
  const [breakMin, setBreakMin] = useState(5);
  const [remaining, setRemaining] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [mode, setMode] = useState<'study' | 'break'>('study');
  const intervalRef = useRef<any>(null);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setRemaining(r => {
          if (r <= 1) {
            clearInterval(intervalRef.current);
            setRunning(false);
            finishSession();
            return 0;
          }
          return r - 1;
        });
      }, 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [running]);

  async function finishSession() {
    if (!user) return;
    const sessionId = crypto.randomUUID();
    if (mode === 'study') {
      await supabase.from('pomodoro_sessions').insert({
        user_id: user.id, duration_minutes: studyMin, completed: true, ended_at: new Date().toISOString(),
      });
      await addPoints(studyMin, 'pomodoro_study', sessionId);
      await supabase.from('active_sessions').upsert({
        user_id: user.id, is_studying: false, updated_at: new Date().toISOString(),
      });
      setMode('break');
      setRemaining(breakMin * 60);
    } else {
      setMode('study');
      setRemaining(studyMin * 60);
    }
  }

  async function toggleRunning() {
    const next = !running;
    setRunning(next);
    if (user) {
      await supabase.from('active_sessions').upsert({
        user_id: user.id, is_studying: next && mode === 'study',
        started_at: next ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      });
    }
  }

  function reset() {
    setRunning(false);
    setRemaining((mode === 'study' ? studyMin : breakMin) * 60);
  }

  const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
  const ss = String(remaining % 60).padStart(2, '0');

  return (
    <div>
      <div className="card" style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 14, color: '#64748b', marginBottom: 10 }}>
          {mode === 'study' ? 'وقت المذاكرة' : 'وقت البريك'}
        </div>
        <div className="timer-display">{mm}:{ss}</div>
        <div className="timer-controls">
          <button className="btn" onClick={toggleRunning}>{running ? 'إيقاف مؤقت' : 'بدء'}</button>
          <button className="btn btn-secondary" onClick={reset}>إعادة</button>
        </div>
      </div>

      <div className="card">
        <h4 style={{ marginBottom: 10 }}>الإعدادات</h4>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
          {[25, 45, 50, 60].map(m => (
            <button key={m} className={`btn ${studyMin === m ? '' : 'btn-secondary'}`}
              style={{ padding: '6px 10px', fontSize: 12 }}
              onClick={() => { setStudyMin(m); if (!running && mode === 'study') setRemaining(m * 60); }}>
              {m} د
            </button>
          ))}
        </div>
        <label style={{ fontSize: 13 }}>مدة المذاكرة (دقيقة):</label>
        <input className="input" type="number" value={studyMin} min={1}
          onChange={e => { const v = Number(e.target.value); setStudyMin(v); if (!running && mode === 'study') setRemaining(v * 60); }} />
        <label style={{ fontSize: 13 }}>مدة البريك (دقيقة):</label>
        <input className="input" type="number" value={breakMin} min={1}
          onChange={e => setBreakMin(Number(e.target.value))} />
      </div>

      <div className="card" style={{ fontSize: 12, color: '#64748b' }}>
        النقاط تُحتسب فقط من جلسات المذاكرة المكتملة (1 دقيقة = 1 نقطة). لا تُحتسب فترات الراحة.
      </div>
    </div>
  );
}