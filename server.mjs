import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { stock, findCar } from './docs/stock.js';

const key = process.env.DEEPSEEK_API_KEY;
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain'
};
const calls = new Map();

async function respond(request, response) {
  function fail(status) {
    response.writeHead(status).end();
  }
  if (!key) return fail(503);
  if (!request.headers['content-type']?.startsWith('application/json')) return fail(415);
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 4096) return fail(413);
    chunks.push(chunk);
  }
  let body;
  try { body = JSON.parse(Buffer.concat(chunks).toString()); }
  catch { return fail(400); }
  if (typeof body?.question !== 'string' || !body.question.trim() || body.question.length > 400) return fail(400);

  const ip = request.socket.remoteAddress;
  const now = Date.now();
  for (const [address, window] of calls) if (window.until < now) calls.delete(address);
  const counter = calls.get(ip) || { count: 0, until: now + 60000 };
  if (counter.count >= 15) return fail(429);
  counter.count++;
  calls.set(ip, counter);

  const selected = findCar(body.car);
  const facts = 'Ты консультант демонстрационного автосалона AVANT. Отвечай кратко по-русски по каталогу. ' +
    'Москва, ул. Примерная, 12. Ежедневно с 10 до 20 по Москве. Цены в рублях. km равен нулю у новых машин. ' +
    'Не запрашивай контакты, не обещай скидки и не подтверждай бронь. Для пробной записи на тест-драйв и трейд-ин есть формы сайта. ' +
    'Не выдумывай характеристики и условия. Выбранная машина: ' + (selected?.id || 'нет') +
    '. Каталог: ' + JSON.stringify(stock);
  const result = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: process.env.DEEPSEEK_MODEL || 'deepseek-chat',
      messages: [{ role: 'system', content: facts }, { role: 'user', content: body.question }],
      max_tokens: 350, temperature: 0.2
    }),
    signal: AbortSignal.timeout(13000)
  });
  if (!result.ok) return fail(502);
  const data = await result.json();
  response.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify({ answer: data.choices?.[0]?.message?.content }));
}

createServer(async (request, response) => {
  try {
    const path = new URL(request.url, 'http://localhost').pathname;
    if (path === '/api/chat' && request.method === 'POST') return await respond(request, response);
    const file = path === '/' ? '/index.html' : path;
    if (!['GET', 'HEAD'].includes(request.method) ||
        !/^\/(?:index\.html|style\.css|(?:app|stock|advisor)\.js|assets\/[\w.-]+)$/.test(file)) {
      return response.writeHead(404).end();
    }
    const type = types[extname(file)];
    if (!type) return response.writeHead(404).end();
    let content = await readFile(new URL('./docs' + file, import.meta.url));
    if (key && file === '/index.html') {
      content = content.toString().replace('name="advisor" content="catalog"', 'name="advisor" content="deepseek"');
    }
    response.writeHead(200, { 'Content-Type': type }).end(content);
  } catch (error) {
    response.writeHead(error.code === 'ENOENT' ? 404 : 502).end();
  }
}).listen(Number(process.env.PORT || 8320), process.env.PORT ? '0.0.0.0' : '127.0.0.1');
