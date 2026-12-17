export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // CORS
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type,Idempotency-Key',
        },
      });
    }

    const headers = {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    };

    try {
      // حفظ/جلب تقدم المستخدم
      if (path.startsWith('/progress/')) {
        const userId = path.split('/')[2];
        if (request.method === 'GET') {
          const { results } = await env.DB.prepare(
            'SELECT * FROM progress WHERE user_id = ?'
          ).bind(userId).all();
          return Response.json(results, { headers });
        }
        if (request.method === 'PUT') {
          const body = await request.json();
          const idempotencyKey = request.headers.get('Idempotency-Key');
          // منع التكرار
          const existing = await env.DB.prepare(
            'SELECT id FROM progress WHERE user_id = ? AND lecture_id = ?'
          ).bind(userId, body.lecture_id).first();
          if (existing) {
            await env.DB.prepare(
              'UPDATE progress SET completed = ?, difficult = ?, needs_review = ?, reviewed = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
            ).bind(body.completed, body.difficult, body.needs_review, body.reviewed, existing.id).run();
          } else {
            await env.DB.prepare(
              'INSERT INTO progress (id, user_id, lecture_id, completed, difficult, needs_review, reviewed, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)'
            ).bind(crypto.randomUUID(), userId, body.lecture_id, body.completed, body.difficult, body.needs_review, body.reviewed).run();
          }
          return Response.json({ ok: true }, { headers });
        }
      }

      // الرسائل
      if (path === '/messages') {
        if (request.method === 'POST') {
          const body = await request.json();
          await env.DB.prepare(
            'INSERT INTO messages (id, room, user_id, display_name, content, file_url, created_at) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)'
          ).bind(crypto.randomUUID(), body.room, body.user_id, body.display_name, body.content, body.file_url || null).run();
          return Response.json({ ok: true }, { headers });
        }
        if (request.method === 'GET') {
          const room = url.searchParams.get('room') || 'general';
          const { results } = await env.DB.prepare(
            'SELECT * FROM messages WHERE room = ? ORDER BY created_at DESC LIMIT 100'
          ).bind(room).all();
          return Response.json(results.reverse(), { headers });
        }
      }

      return Response.json({ error: 'Not found' }, { status: 404, headers });
    } catch (e) {
      return Response.json({ error: e.message }, { status: 500, headers });
    }
  },
};
