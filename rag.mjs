import { findCar } from './docs/stock.js';
import { advise } from './docs/advisor.js';

export async function answerFromCatalog(question, carId, key) {
  const selected = findCar(carId);
  const matches = advise(question, selected).cars || [];
  const facts = 'Ты консультант демонстрационного автосалона AVANT. Отвечай кратко по-русски по каталогу. ' +
    'Москва, ул. Примерная, 12. Ежедневно с 10 до 20 по Москве. Цены в рублях. km равен нулю у новых машин. ' +
    'Не запрашивай контакты, не обещай скидки и не подтверждай бронь. Для пробной записи на тест-драйв и трейд-ин есть формы сайта. ' +
    'Не выдумывай характеристики и условия. Выбранная машина: ' + (selected?.id || 'нет') +
    '. Релевантные записи каталога: ' + JSON.stringify(matches);
  const result = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: process.env.DEEPSEEK_MODEL || 'deepseek-chat',
      messages: [{ role: 'system', content: facts }, { role: 'user', content: question }],
      max_tokens: 350, temperature: 0.2
    }),
    signal: AbortSignal.timeout(13000)
  });
  if (!result.ok) throw new Error('DeepSeek HTTP ' + result.status);
  const data = await result.json();
  const answer = data.choices?.[0]?.message?.content;
  if (typeof answer !== 'string' || !answer.trim()) throw new Error('DeepSeek returned no answer');
  return { answer, sources: matches.map(car => car.id) };
}
