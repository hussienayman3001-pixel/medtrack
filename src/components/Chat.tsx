import { useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useStore } from '../store/useStore';
import { d1 } from '../lib/d1';

export default function Chat() {
  const { user, profile } = useStore();
  const [room, setRoom] = useState<'general' | 'questions'>('general');
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState('');
  const bottomRef = useRef<any>(null);

  useEffect(() => {
    loadMessages();
    const channel = supabase
      .channel('chat-room-' + room)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `room=eq.${room}` },
        (payload) => {
          setMessages(prev => [...prev, payload.new]);
        })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [room]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function loadMessages() {
    const { data } = await supabase.from('messages')
      .select('*').eq('room', room).order('created_at', { ascending: true }).limit(200);
    setMessages(data || []);
  }

  async function send() {
    if (!text.trim() || !user || !profile) return;
    const content = text.trim();
    setText('');
    await supabase.from('messages').insert({
      room, user_id: user.id, display_name: profile.display_name, content,
    });
    try {
      await d1.sendMessage({ room, user_id: user.id, display_name: profile.display_name, content });
    } catch (e) {}
  }

  async function uploadFile(e: any) {
    const file = e.target.files?.[0];
    if (!file || !user || !profile) return;
    const path = `${user.id}/${Date.now()}_${file.name}`;
    const { error } = await supabase.storage.from('files').upload(path, file);
    if (error) { alert('فشل رفع الملف: ' + error.message); return; }
    const { data: urlData } = supabase.storage.from('files').getPublicUrl(path);
    await supabase.from('messages').insert({
      room, user_id: user.id, display_name: profile.display_name,
      content: 'ملف: ' + file.name, file_url: urlData.publicUrl,
    });
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 180px)' }}>
      <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
        <button className={`btn ${room === 'general' ? '' : 'btn-secondary'}`}
          onClick={() => setRoom('general')} style={{ flex: 1, padding: '8px' }}>عام</button>
        <button className={`btn ${room === 'questions' ? '' : 'btn-secondary'}`}
          onClick={() => setRoom('questions')} style={{ flex: 1, padding: '8px' }}>أسئلة وملفات</button>
      </div>

      <div className="card" style={{ flex: 1, overflowY: 'auto' }}>
        <div className="chat-box">
          {messages.map((m: any) => (
            <div key={m.id} className={`msg ${m.user_id === user?.id ? 'own' : 'other'}`}>
              <div className="msg-author">{m.display_name}</div>
              {m.content && <div>{m.content}</div>}
              {m.file_url && (
                <a href={m.file_url} target="_blank" rel="noreferrer"
                  style={{ color: 'inherit', textDecoration: 'underline', fontSize: 12 }}>
                  فتح الملف
                </a>
              )}
              <div className="msg-time">{new Date(m.created_at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}</div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      </div>

      <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
        <input className="input" style={{ marginBottom: 0, flex: 1 }} value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') send(); }}
          placeholder="اكتب رسالة..." />
        <label className="btn btn-secondary" style={{ cursor: 'pointer', padding: '10px' }}>
          ملف
          <input type="file" style={{ display: 'none' }} onChange={uploadFile} />
        </label>
        <button className="btn" onClick={send}>إرسال</button>
      </div>
    </div>
  );
}