import { useState } from 'react';
import { useStore } from '../store/useStore';
import LectureList from '../components/LectureList';
import Pomodoro from '../components/Pomodoro';
import Leaderboard from '../components/Leaderboard';
import Chat from '../components/Chat';
import QuizPortal from '../components/QuizPortal';
import AdminDashboard from '../components/AdminDashboard';

type Tab = 'lectures' | 'pomodoro' | 'leaderboard' | 'chat' | 'quizzes' | 'admin';

export default function Home() {
  const { profile, signOut } = useStore();
  const [tab, setTab] = useState<Tab>('lectures');
  const isAdmin = profile?.role === 'admin';

  return (
    <div className="app">
      <div style={{ padding: '12px 16px', background: '#0f172a', color: 'white',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: 12, opacity: 0.7 }}>مرحبًا</div>
          <div style={{ fontWeight: 600 }}>{profile?.display_name || 'مستخدم'}</div>
        </div>
        <button onClick={signOut} className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: 12 }}>
          خروج
        </button>
      </div>

      <div className="content">
        {tab === 'lectures' && <LectureList />}
        {tab === 'pomodoro' && <Pomodoro />}
        {tab === 'leaderboard' && <Leaderboard />}
        {tab === 'chat' && <Chat />}
        {tab === 'quizzes' && <QuizPortal />}
        {tab === 'admin' && isAdmin && <AdminDashboard />}
      </div>

      <nav className="tabbar">
        <button className={tab === 'lectures' ? 'active' : ''} onClick={() => setTab('lectures')}>
          <span className="icon">📚</span><span>محاضرات</span>
        </button>
        <button className={tab === 'pomodoro' ? 'active' : ''} onClick={() => setTab('pomodoro')}>
          <span className="icon">⏱️</span><span>مؤقت</span>
        </button>
        <button className={tab === 'leaderboard' ? 'active' : ''} onClick={() => setTab('leaderboard')}>
          <span className="icon">🏆</span><span>ترتيب</span>
        </button>
        <button className={tab === 'chat' ? 'active' : ''} onClick={() => setTab('chat')}>
          <span className="icon">💬</span><span>دردشة</span>
        </button>
        <button className={tab === 'quizzes' ? 'active' : ''} onClick={() => setTab('quizzes')}>
          <span className="icon">📝</span><span>اختبارات</span>
        </button>
        {isAdmin && (
          <button className={tab === 'admin' ? 'active' : ''} onClick={() => setTab('admin')}>
            <span className="icon">⚙️</span><span>أدمن</span>
          </button>
        )}
      </nav>
    </div>
  );
}