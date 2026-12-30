import { answerFromCatalog } from '../../rag.mjs';

export const config = { path: '/api/chat', rateLimit: { windowLimit: 12, windowSize: 60, aggregateBy: ['ip'] } };

export default async function (request) {
  const key = process.env.DEEPSEEK_API_KEY;
  if (request.method === 'GET') return Response.json({ enabled: Boolean(key) });
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  if (!key) return new Response(null, { status: 503 });
  let body;
  try { body = JSON.parse(await request.text()); }
  catch { return new Response(null, { status: 400 }); }
  if (typeof body?.question !== 'string' || !body.question.trim() || body.question.length > 400) {
    return new Response(null, { status: 400 });
  }
  try {
    return Response.json(await answerFromCatalog(body.question, body.car, key));
  } catch {
    return new Response(null, { status: 502 });
  }
}
