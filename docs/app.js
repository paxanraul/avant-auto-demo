import { stock, title, price, mileage, findCar } from './stock.js';
import { advise } from './advisor.js';

const $ = selector => document.querySelector(selector);
const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const hero = $('.hero');
const feature = hero.querySelector('.feature');
const rotation = hero.querySelector('.rotation');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let autoPlay = !reducedMotion.matches;
let hovering = false;
let slideTimer;
const slides = ['911', 'range', 'm4'].map(findCar);
let current = 0;

function slide(step) {
  current = (current + step + slides.length) % slides.length;
  const car = slides[current];
  const photo = $('.scene');
  $('.hero source').srcset = 'assets/' + car.scene + '-mobile.webp';
  photo.src = 'assets/' + car.scene + '.webp';
  photo.alt = car.color + ' ' + title(car);
  feature.querySelector('h1').textContent = title(car);
  feature.querySelector('p').textContent = car.version;
  feature.querySelector('strong').textContent = price(car);
  feature.querySelector('button').dataset.detail = car.id;
  $('.position span').textContent = '0' + (current + 1);
  $('.track').style.setProperty('--index', current);
}

function scheduleSlide() {
  clearTimeout(slideTimer);
  const focused = hero.contains(document.activeElement) &&
    document.activeElement !== rotation && document.activeElement.matches(':focus-visible');
  const running = autoPlay && !hovering && !focused && !document.hidden;
  feature.setAttribute('aria-live', running ? 'off' : 'polite');
  if (running) {
    slideTimer = setTimeout(() => {
      if (!document.querySelector('dialog[open]')) slide(1);
      scheduleSlide();
    }, 6000);
  }
}

function setAutoPlay(enabled) {
  autoPlay = enabled;
  rotation.classList.toggle('paused', !enabled);
  rotation.setAttribute('aria-label', enabled ? 'Приостановить автопоказ' : 'Запустить автопоказ');
  scheduleSlide();
}

rotation.addEventListener('click', () => setAutoPlay(!autoPlay));
hero.addEventListener('pointerenter', event => {
  if (event.pointerType !== 'mouse') return;
  hovering = true;
  scheduleSlide();
});
hero.addEventListener('pointerleave', event => {
  if (event.pointerType !== 'mouse') return;
  hovering = false;
  scheduleSlide();
});
hero.addEventListener('focusin', scheduleSlide);
hero.addEventListener('focusout', () => setTimeout(scheduleSlide, 0));
document.addEventListener('visibilitychange', scheduleSlide);
reducedMotion.addEventListener('change', event => setAutoPlay(!event.matches));
setAutoPlay(autoPlay);

function manualSlide(step) {
  slide(step);
  scheduleSlide();
}

let swipe;
hero.addEventListener('touchstart', event => { swipe = event.touches[0]; }, { passive: true });
hero.addEventListener('touchend', event => {
  if (!swipe) return;
  const dx = event.changedTouches[0].clientX - swipe.clientX;
  const dy = event.changedTouches[0].clientY - swipe.clientY;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) manualSlide(dx < 0 ? 1 : -1);
  swipe = null;
});

const favorites = new Set();
try {
  const saved = JSON.parse(localStorage.getItem('avant.favorites') || '[]');
  for (const id of saved) if (findCar(id)) favorites.add(id);
} catch { /* Избранное остаётся доступным в текущей вкладке. */ }

function updateHearts() {
  $('.saved span').hidden = !favorites.size;
  $('.saved span').textContent = favorites.size;
  document.querySelectorAll('[data-heart]').forEach(button => {
    const car = findCar(button.dataset.heart);
    const saved = favorites.has(car.id);
    button.setAttribute('aria-pressed', String(saved));
    button.setAttribute('aria-label', (saved ? 'Убрать из избранного ' : 'В избранное ') + title(car) + ', ' + car.color);
  });
}

function toggleFavorite(id) {
  if (favorites.has(id)) favorites.delete(id);
  else favorites.add(id);
  try { localStorage.setItem('avant.favorites', JSON.stringify([...favorites])); } catch {}
  updateHearts();
}

const defaults = { type: 'all', brand: '', body: '', max: '', sort: '' };
let filters = { ...defaults };
const visible = values => stock.filter(car =>
  (!values.brand || values.brand === car.brand) &&
  (!values.body || values.body === car.body) &&
  (!values.max || car.price <= Number(values.max)) &&
  (values.type === 'all' || (values.type === 'used') === Boolean(car.km))
);

function card(car) {
  return `<article class="card">
    <button class="listing" data-detail="${car.id}">
      <img src="assets/${car.id}.webp" alt="${car.color} ${title(car)}" loading="lazy" width="536" height="320">
      <span class="name">${title(car)}</span>
      <span class="summary">${car.version} · ${car.year} · ${mileage(car)}</span>
      <strong>${price(car)}</strong>
    </button>
    <button class="circle heart" data-heart="${car.id}">${icon('heart')}</button>
  </article>`;
}

function render() {
  const cars = visible(filters);
  if (filters.sort === 'low') cars.sort((a,b) => a.price - b.price);
  if (filters.sort === 'high') cars.sort((a,b) => b.price - a.price);
  if (filters.sort === 'year') cars.sort((a,b) => b.year - a.year);
  $('#count').textContent = cars.length;
  document.querySelectorAll('[data-type]').forEach(button =>
    button.setAttribute('aria-pressed', String(button.dataset.type === filters.type))
  );
  const applied = [filters.brand, filters.body, filters.max && 'До ' + Number(filters.max).toLocaleString('ru-RU') + ' ₽'].filter(Boolean);
  $('.filters b').textContent = applied.length;
  $('.filters b').hidden = !applied.length;
  $('#active').innerHTML = applied.length || filters.sort ?
    `<span>${applied.join(' · ')}</span><button data-reset>Сбросить ${icon('close')}</button>` : '';
  $('#results').innerHTML = cars.length ? cars.map(card).join('') :
    '<div class="empty"><h3>Таких машин пока нет</h3><button class="button dark" data-reset>Показать все</button></div>';
  updateHearts();
}

render();

const menu = $('.menu');
const modal = $('#modal');

function closeMenu() {
  menu.setAttribute('aria-expanded', 'false');
}

function showModal(heading, content, type = '') {
  closeMenu();
  modal.className = type;
  modal.innerHTML = `<div class="dialog-top">
    <h2 id="modal-heading">${heading}</h2>
    <button class="circle dismiss" data-close aria-label="Закрыть">${icon('close')}</button>
  </div>${content}`;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  $('.dismiss').focus({ preventScroll: true });
}

modal.addEventListener('click', event => {
  if (event.target !== modal) return;
  const box = modal.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) modal.close();
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menu.focus();
  }
});

function optionList(items, selected) {
  return items.map(([value, name]) =>
    `<option value="${value}" ${value === selected ? 'selected' : ''}>${name}</option>`
  ).join('');
}

function filterPanel() {
  const values = key => [...new Set(stock.map(car => car[key]))].sort().map(v => [v,v]);
  const order = [['','По умолчанию'], ['low','Сначала дешевле'], ['high','Сначала дороже'], ['year','Сначала новее']];
  showModal('Фильтры', `<form id="filters">
    <label>Марка<select name="brand"><option value="">Все марки</option>${optionList(values('brand'), filters.brand)}</select></label>
    <label>Кузов<select name="body"><option value="">Все типы</option>${optionList(values('body'), filters.body)}</select></label>
    <label>Цена до, ₽<input name="max" type="number" min="1" step="1" placeholder="Без ограничений" inputmode="numeric" value="${filters.max}"></label>
    <label>Сортировка<select name="sort">${optionList(order, filters.sort)}</select></label>
    <div class="row"><button type="button" class="button outline" data-clear>Сбросить</button>
    <button class="button dark grow" type="submit"></button></div>
  </form>`);
  const form = $('#filters');
  const read = () => ({ ...filters, ...Object.fromEntries(new FormData(form)) });
  function preview() {
    const count = visible(read()).length;
    form.querySelector('[type=submit]').textContent = count ? 'Показать (' + count + ')' : 'Нет совпадений';
    form.querySelector('[type=submit]').disabled = !count;
  }
  form.oninput = preview;
  form.querySelector('[data-clear]').onclick = () => {
    for (const field of form.querySelectorAll('select,input')) field.value = '';
    preview();
  };
  form.onsubmit = event => {
    event.preventDefault();
    filters = read();
    render();
    modal.close();
  };
  preview();
}

function smallCar(car, action = 'detail') {
  return `<button class="mini" data-${action}="${car.id}">
     <img src="assets/${car.id}.webp" alt="${car.color}">
     <span>${title(car)}<small>${mileage(car)} · ${price(car)}</small></span>
     ${icon('diagonal')}</button>`;
}

function savedPanel() {
  const content = [...favorites].map(id =>
    `<div class="row">${smallCar(findCar(id))}<button class="circle heart" data-heart="${id}">${icon('heart')}</button></div>`
  ).join('');
  showModal('Избранное', content || `<p>Нажмите на сердце рядом с машиной, чтобы сохранить её здесь.</p>
    <a class="button dark" href="#cars" data-close>Перейти в каталог</a>`, 'saved-list');
  updateHearts();
}

function details(car, fromSaved) {
  const specs = [
    ['Год выпуска',car.year], ['Пробег',mileage(car)], ['Кузов',car.body],
    ['Цвет',car.color], ['Двигатель',car.fuel + ', ' + car.motor + ' л'],
    ['Мощность', car.power + ' л.с.'], ['Привод', car.drive], ['Мест', car.seats]
  ];
  showModal(title(car), `
    <div class="detail-body">
      <div>
        <div class="detail-photo">
          <img alt="${car.color} ${title(car)}" src="assets/${car.id}.webp">
          <button class="heart circle" data-heart="${car.id}">${icon('heart')}</button>
        </div>
        <p class="trim">${car.version}</p>
        <h3>${price(car)}</h3>
      </div>
      <div>
        <dl>${specs.map(([name,value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>
        <ul>${car.options.map(item => `<li>${icon('check')}${item}</li>`).join('')}</ul>
      </div>
    </div>
    <div class="row detail-actions">
      ${fromSaved ? '<button data-saved>К избранному</button>' : ''}
      <button class="button outline" data-chat="${car.id}">${icon('stars')}Задать вопрос</button>
      <button class="button dark" data-drive="${car.id}">${icon('wheel')}Тест-драйв</button>
    </div>`, 'detail');
  updateHearts();
}

const dateFormat = new Intl.DateTimeFormat('ru-RU', { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'Europe/Moscow' });

function visitDays() {
  return Array.from({length: 14}, (_, i) => dateFormat.format(Date.now() + (i + 1) * 86400000));
}

let lastRequest;
try { lastRequest = JSON.parse(sessionStorage.getItem('avant.visit')); } catch {}

function requestForm(car, trade = false) {
  const visit = visitDays().map(date => [date, date]);
  const hours = Array.from({length: 10}, (_, i) => (10 + i) + ':00');
  const cars = stock.map(item => [item.id, title(item) + ' · ' + item.color.toLowerCase()]);
  const tradeInfo = `<label>Ваша машина<input name="model" placeholder="Марка и модель" maxlength="60" required pattern=".*[^ ].*"></label>
    <div class="row">
      <label>Год выпуска<input name="year" type="number" min="1900" max="${new Date().getFullYear()}" required placeholder="2020"></label>
      <label>Пробег, км<input name="km" type="number" min="0" max="9999999" required placeholder="60 000"></label>
    </div>`;
  const testInfo = `<label>Автомобиль<select name="vehicle">${optionList(cars, car?.id)}</select></label>`;
  showModal(trade ? 'Оценка по трейд-ин' : 'Запись на тест-драйв', `<form id="visit">
    ${trade ? tradeInfo : testInfo}
    <div class="row">
      <label>День визита<select name="day">${optionList(visit)}</select></label>
      <label>Время, мск<select name="hour">${optionList(hours.map(h => [h,h]))}</select></label>
    </div>
    <p class="hint">Демо-заявка сохранится в этой вкладке. Настоящая запись в салон не создаётся.</p>
    <button type="submit" class="button dark">${trade ? 'Записаться на оценку' : 'Записаться на тест-драйв'}</button>
  </form>`);
  $('#visit').onsubmit = event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const selected = findCar(data.vehicle);
    lastRequest = {
      subject: trade ? 'Оценка · ' + data.model.trim() + ', ' + data.year + ', ' + data.km + ' км' :
        'Тест-драйв · ' + title(selected) + ', ' + selected.color.toLowerCase(),
      time: data.day + ', ' + data.hour + ' мск'
    };
    try { sessionStorage.setItem('avant.visit', JSON.stringify(lastRequest)); } catch {}
    showData(true);
  };
}

function showData(success = false) {
  showModal(success ? 'Демо-заявка готова' : 'Данные и заявки', `
    ${lastRequest ? '<div class="receipt"><h3></h3><p></p><button data-cancel>Удалить заявку</button></div>' : '<p>Заявок пока нет.</p>'}
    <p class="hint">Последняя заявка доступна до закрытия вкладки. Избранные машины сохраняются в браузере. Данные не отправляются в салон.</p>
    <button class="button dark" data-close>Закрыть</button>`);
  if (lastRequest) {
    $('.receipt h3').textContent = lastRequest.subject;
    $('.receipt p').textContent = lastRequest.time;
    $('[data-cancel]').onclick = () => {
      lastRequest = null;
      try { sessionStorage.removeItem('avant.visit'); } catch {}
      showData();
    };
  }
}

document.addEventListener('click', event => {
  const target = event.target.closest('button,a');
  if (target === menu) {
    menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
    return;
  }
  closeMenu();
  if (!target) return;
  const data = target.dataset;
  if (data.step) manualSlide(Number(data.step));
  if (data.heart) toggleFavorite(data.heart);
  if (data.type) { filters.type = data.type; render(); }
  if ('reset' in data) { filters = { ...defaults }; render(); }
  if ('close' in data) modal.close();
  if ('filters' in data) filterPanel();
  if ('saved' in data || (data.heart && modal.classList.contains('saved-list') && modal.open)) savedPanel();
  if (data.detail) details(findCar(data.detail), modal.open && modal.classList.contains('saved-list'));
  if ('drive' in data) requestForm(findCar(data.drive) || slides[current]);
  if ('trade' in data) requestForm(null, true);
  if ('storage' in data) showData();
  if ('chat' in data) chat(findCar(data.chat));
});


let inference = $('meta[name=advisor]').content === 'deepseek';
function showAI() {
  inference = true;
  $('.assistant').lastChild.textContent = 'AI-консультант';
}
if (inference) showAI();
else if (location.hostname.endsWith('.netlify.app')) fetch('./api/chat')
  .then(response => response.ok ? response.json() : null)
  .then(config => { if (config?.enabled) showAI(); })
  .catch(() => {});

const conversation = [];
let context;
const examples = ['Седан до 8 млн', 'Семейный кроссовер', 'Тест-драйв', 'Трейд-ин', 'Адрес и часы работы'];

function chat(car) {
  if (car) {
    context = car;
    conversation.push({ text: 'Что хотите узнать про ' + title(car) + ' (' + car.color.toLowerCase() + ')?', cars: [car], action: 'drive' });
  }
  showModal('Консультант AVANT', `
    <div class="history">
      <div role="log" aria-live="polite">
        <p class="message">Здравствуйте! Какой автомобиль ищете? Подберу варианты по марке, кузову и бюджету.</p>
      </div>
      <div class="examples"></div>
    </div>
    <form class="composer">
      <input aria-label="Ваш вопрос" placeholder="Напишите вопрос" autocomplete="off" maxlength="400" required>
      <button class="circle dark" aria-label="Отправить">${icon('arrow')}</button>
    </form>`, 'chat');

  const log = $('[role=log]');
  const history = $('.history');
  const input = $('.composer input');
  const suggestions = $('.examples');

  function draw(entry) {
    const message = document.createElement('div');
    message.className = 'message' + (entry.user ? ' user' : '');
    message.textContent = entry.text;
    if (entry.cars) {
      message.insertAdjacentHTML('beforeend', entry.cars.map(item => smallCar(item)).join(''));
    }
    if (entry.action === 'trade') {
      message.insertAdjacentHTML('beforeend', '<button class="button dark" data-trade>Записаться на оценку</button>');
    }
    if (entry.action === 'drive') {
      message.insertAdjacentHTML('beforeend', `<button class="button dark" data-drive="${entry.cars?.[0]?.id || ''}">Выбрать время</button>`);
    }
    log.appendChild(message);
    return message;
  }

  function suggest() {
    const items = context ? ['Что входит в комплектацию?', 'Тест-драйв', 'Другие варианты'] : examples;
    suggestions.replaceChildren();
    for (const item of items) {
      const button = document.createElement('button');
      button.textContent = item;
      button.onclick = () => ask(item);
      suggestions.append(button);
    }
  }

  async function ask(question) {
    const entry = { user: true, text: question };
    const reply = advise(question, context);
    if (reply.cars) context = reply.cars.length === 1 ? reply.cars[0] : null;
    conversation.push(entry, reply);
    draw(entry);
    const bubble = draw(reply);
    suggest();
    history.scrollTop = Math.min(history.scrollHeight, bubble.offsetTop - 14);
    if (!inference || reply.local || reply.action === 'trade' || /тест|запис/i.test(question)) return;

    const pending = document.createElement('span');
    pending.textContent = 'Консультант печатает…';
    bubble.replaceChildren(pending);
    suggestions.hidden = true;
    input.disabled = true;
    $('.composer button').disabled = true;
    try {
      const result = await fetch('./api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, car: context?.id }),
        signal: AbortSignal.timeout(15000)
      });
      if (result.ok) {
        const { answer } = await result.json();
        if (typeof answer === 'string' && answer.trim()) reply.text = answer;
      }
    } catch { /* Используем подбор по каталогу при недоступности модели. */ }
    if (!log.isConnected) return;
    bubble.remove();
    const response = draw(reply);
    input.disabled = false;
    $('.composer button').disabled = false;
    suggestions.hidden = false;
    history.scrollTop = Math.min(history.scrollHeight, response.offsetTop - 14);
  }

  conversation.forEach(draw);
  suggest();
  history.scrollTop = history.scrollHeight;
  $('.composer').onsubmit = event => {
    event.preventDefault();
    if (input.value.trim()) ask(input.value.trim());
    input.value = '';
  };
  if (innerWidth > 640) input.focus();
}
