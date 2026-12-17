import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import { useStore } from './store/useStore';
import Login from './pages/Login';
import Home from './pages/Home';

export default function App() {
  const { user, setUser, loadProfile, loadProgress } = useStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        setUser(data.session.user);
        loadProfile(data.session.user.id).then(() => loadProgress());
      }
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session?.user) {
        setUser(session.user);
        loadProfile(session.user.id).then(() => loadProgress());
      } else {
        setUser(null);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  if (loading) return <div className="loading">جاري التحميل...</div>;
  return user ? <Home /> : <Login />;
}