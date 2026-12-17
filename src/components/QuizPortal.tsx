import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useStore } from '../store/useStore';

export default function QuizPortal() {
  const { user, profile } = useStore();
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<number, any>>({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [showWrong, setShowWrong] = useState(false);
  const [wrongList, setWrongList] = useState<any[]>([]);

  useEffect(() => { loadQuizzes(); loadWrong(); }, []);

  async function loadQuizzes() {
    const { data } = await supabase.from('quizzes').select('*').eq('published', true).order('created_at', { ascending: false });
    setQuizzes(data || []);
  }

  async function loadWrong() {
    if (!user) return;
    const { data } = await supabase.from('quiz_attempts').select('wrong_questions')
      .eq('user_id', user.id).order('created_at', { ascending: false });
    const flat: any[] = [];
    (data || []).forEach((r: any) => (r.wrong_questions || []).forEach((w: any) => flat.push(w)));
    setWrongList(flat);
  }

  async function uploadQuizJson(e: any) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      if (!json.title || !json.module || !Array.isArray(json.questions)) {
        alert('صيغة JSON غير صحيحة: يجب وجود title و module و questions');
        return;
      }
      const { error } = await supabase.from('quizzes').insert({
        title: json.title, module_code: json.module,
        description: json.description || '',
        questions: json.questions, published: true, created_by: user?.id,
      });
      if (error) alert('فشل: ' + error.message);
      else { alert('تم رفع الاختبار بنجاح'); loadQuizzes(); }
    } catch (err: any) {
      alert('ملف JSON غير صالح: ' + err.message);
    }
  }

  async function submitQuiz() {
    if (!selected || !user) return;
    let correctCount = 0;
    const wrong: any[] = [];
    selected.questions.forEach((q: any, idx: number) => {
      if (q.type === 'mcq') {
        if (answers[idx] === q.correct) correctCount++;
        else wrong.push({ question: q.question, correct: q.options?.[q.correct], explanation: q.explanation });
      }
    });
    const totalMcq = selected.questions.filter((q: any) => q.type === 'mcq').length;
    const finalScore = totalMcq ? Math.round((correctCount / totalMcq) * 100) : 100;
    setScore(finalScore);
    setSubmitted(true);
    await supabase.from('quiz_attempts').insert({
      user_id: user.id, quiz_id: selected.id,
      answers, score: finalScore, wrong_questions: wrong,
    });
    loadWrong();
  }

  if (selected) {
    return (
      <div>
        <button className="btn btn-secondary" style={{ marginBottom: 12 }} onClick={() => { setSelected(null); setSubmitted(false); setAnswers({}); }}>
          رجوع
        </button>
        <div className="card">
          <h3>{selected.title}</h3>
          <p style={{ fontSize: 13, color: '#64748b' }}>{selected.description}</p>
        </div>

        {selected.questions.map((q: any, idx: number) => (
          <div key={idx} className="card">
            <div style={{ fontWeight: 600, marginBottom: 8 }}>
              {idx + 1}. {q.question}
            </div>
            {q.type === 'mcq' ? (
              q.options?.map((opt: string, oi: number) => {
                const chosen = answers[idx] === oi;
                const isCorrect = submitted && oi === q.correct;
                const isWrong = submitted && chosen && oi !== q.correct;
                return (
                  <div key={oi} onClick={() => !submitted && setAnswers({ ...answers, [idx]: oi })}
                    style={{
                      padding: '8px 12px', marginBottom: 6, borderRadius: 8, cursor: submitted ? 'default' : 'pointer',
                      background: isCorrect ? '#d1fae5' : isWrong ? '#fee2e2' : chosen ? '#e0f2fe' : '#f8fafc',
                      border: '1px solid #cbd5e1',
                    }}>
                    {opt} {isCorrect ? '✓' : ''} {isWrong ? '✗' : ''}
                  </div>
                );
              })
            ) : (
              <>
                <textarea className="input" rows={3} placeholder="اكتب إجابتك..."
                  value={answers[idx] || ''} disabled={submitted}
                  onChange={e => setAnswers({ ...answers, [idx]: e.target.value })} />
                {submitted && (
                  <div style={{ fontSize: 13, background: '#f1f5f9', padding: 10, borderRadius: 8 }}>
                    <b>نموذج الإجابة:</b> {q.answer}<br />
                    <b>الشرح:</b> {q.explanation}
                  </div>
                )}
              </>
            )}
            {submitted && q.type === 'mcq' && q.explanation && (
              <div style={{ fontSize: 12, color: '#475569', marginTop: 6 }}>{q.explanation}</div>
            )}
          </div>
        ))}

        {!submitted ? (
          <button className="btn btn-block" onClick={submitQuiz}>إرسال الإجابات</button>
        ) : (
          <div className="card" style={{ textAlign: 'center', fontWeight: 700 }}>
            نتيجتك: {score}%
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      {profile?.role === 'admin' && (
        <div className="card">
          <h4 style={{ marginBottom: 8 }}>رفع اختبار JSON (للأدمن)</h4>
          <input type="file" accept=".json" onChange={uploadQuizJson} />
        </div>
      )}

      <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
        <button className={`btn ${!showWrong ? '' : 'btn-secondary'}`} onClick={() => setShowWrong(false)} style={{ flex: 1 }}>الاختبارات</button>
        <button className={`btn ${showWrong ? 'btn-danger' : 'btn-secondary'}`} onClick={() => setShowWrong(true)} style={{ flex: 1 }}>
          أخطائي ({wrongList.length})
        </button>
      </div>

      {showWrong ? (
        <div>
          {wrongList.length === 0 && <div className="card">لا توجد أخطاء مسجلة</div>}
          {wrongList.map((w: any, i: number) => (
            <div key={i} className="card">
              <div style={{ fontWeight: 600, marginBottom: 6 }}>{w.question}</div>
              <div style={{ color: '#10b981', fontSize: 13 }}>الإجابة الصحيحة: {w.correct}</div>
              {w.explanation && <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>{w.explanation}</div>}
            </div>
          ))}
        </div>
      ) : (
        <div>
          {quizzes.length === 0 && <div className="card">لا توجد اختبارات منشورة بعد.</div>}
          {quizzes.map((q: any) => (
            <div key={q.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 600 }}>{q.title}</div>
                <div style={{ fontSize: 12, color: '#64748b' }}>مديول {q.module_code} · {q.questions?.length} سؤال</div>
              </div>
              <button className="btn" onClick={() => { setSelected(q); setAnswers({}); setSubmitted(false); }}>بدء</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}