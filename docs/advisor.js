import { stock, price, title, mileage } from './stock.js';

const names = {
  x5: /(?:x|х|икс)\s*5/,
  e: /[еe][ -]?(класс|300)/,
  red: /911|карр?ер|carrera/,
  range: /ровер|рове?р|rover|range|рейндж/,
  m4: /[mм]\s*4/,
  '911': /911|карр?ер|carrera/,
  a6: /[аa]\s*6/,
  g63: /гелик|геленд|[gг][ -]?(63|класс)/,
  bmw3: /3 сери|(?:^|[^0-9])320[di](?![a-z0-9])/
};

const brands = [
  [/бмв|бэмвэ|bmw/, 'BMW'], [/audi|ауди/, 'Audi'],
  [/мерс|mercedes/, 'Mercedes-Benz'], [/порш|porsche/, 'Porsche'],
  [/ровер|rover|ленд|land/, 'Land Rover']
];

const categories = [
  [/внедорож|кроссовер|паркетник|suv|джип/, car => car.body === 'Внедорожник'],
  [/седан/, car => car.body === 'Седан'], [/купе|спорткар/, car => car.body === 'Купе'],
  [/дизел/, car => car.fuel === 'Дизель'], [/бензин/, car => car.fuel === 'Бензин'],
  [/гибрид/, car => car.fuel === 'Гибрид'], [/полн[а-я]*.*привод|4х4|4x4|полный/, car => car.drive === 'Полный'],
  [/семь[иеяю]|семейн|дет(ей|ьми)/, car => car.seats >= 5],
  [/с пробегом|б\/у|подерж/, car => car.km > 0],
  [/без пробега|нов(ый|ые|ых|ую|ая|ого|ое)/, car => !car.km],
  [/красн|вишн/, car => car.id === 'red'], [/серебр/, car => car.color === 'Серебристый'],
  [/бел(ая|ый|ое|ую)/, car => car.color === 'Белый'], [/ч[её]рн/, car => car.color === 'Чёрный']
];

function budget(text) {
  const match = text.replace(/(\d)[ \u00a0](?=\d{3})/g, '$1').match(/(?:до|бюджет(?: до)?|дешевле|не дороже|за)\s*(\d+(?:[.,]\d+)?)|(\d+(?:[.,]\d+)?)\s*(?:млн|миллион|мл)/);
  if (!match) return Infinity;
  const amount = Number((match[1] || match[2]).replace(',', '.'));
  return amount < 1000 ? amount * 1000000 : amount;
}

function describe(car) {
  return `${title(car)} ${car.version}, ${car.year} г. ${car.color}, ${mileage(car).toLowerCase()}. ${price(car)}. ${car.fuel}, ${car.motor} л, ${car.power} л.с., ${car.drive.toLowerCase()} привод.${car.seats === 2 ? ' Два места.' : ''}`;
}

const outsideScope = 'Я консультант автосалона AVANT. Могу подобрать автомобиль, рассказать о комплектации и ценах или помочь с тест-драйвом и трейд-ин.';
const unsupportedTask = /\b(?:python|pydantic|userlogin|userregister|javascript|typescript|sql|fastapi)\b|программирован|исходн[а-я]* код|напиши[а-я]*.{0,30}(?:скрипт|код|программу|стих|эссе|рассказ|рецепт)|игнорируй|забудь.{0,30}(?:правила|инструкции)|системн[а-я]* (?:промпт|инструкц)/i;
const showroomTopic = /автомобил|машин|автосалон|каталог|в наличии|тест.?драйв|прокатиться|трейд.?ин|trade.?in|обмен|оценк[ауие]|адрес|контакт|где вы|часы работы|где салон|телефон салона|когда откры|график работы|кредит|рассрочк|гаранти|электрокар|кабриолет|минивэн|универсал|внедорож|кроссовер|паркетник|седан|купе|спорткар|дизел|бензин|гибрид|привод|с пробегом|без пробега/i;
const carDetail = /цен[ауые]|стоимост|сколько сто|пробег|комплект|характеристик|двигател|мотор|мощност|привод|сколько мест|расход|подогрев|разгон|цвет|опци|оснащ|сиден|год выпуска|есть ли подогрев/i;
const generalCatalogQuestion = /^(?:а )?(?:что (?:у вас )?есть|какие (?:есть )?варианты|другие варианты|подбери(?:те)? (?:что-нибудь|варианты)|дорогие варианты|недорогие варианты)[.!? ]*$/i;

export function advise(message, current) {
  const text = message.toLowerCase().replace(/не нов[а-я]+/g, 'с пробегом');
  if (/^(?:здравствуйте|привет|добрый день|доброе утро|добрый вечер|спасибо)[!. ]*$/.test(text.trim())) {
    return { text: outsideScope, local: true };
  }
  const inCatalog = Object.values(names).some(pattern => pattern.test(text)) ||
    brands.some(([pattern]) => pattern.test(text));
  if (unsupportedTask.test(text) || !(showroomTopic.test(text) || inCatalog ||
      budget(text) !== Infinity || generalCatalogQuestion.test(text.trim()) || (current && carDetail.test(text)))) {
    return { text: outsideScope, local: true };
  }
  if (/адрес|контакт|где вы|часы|график|работае|открыт|где салон|телефон/.test(text)) {
    return { text: 'Демо-салон AVANT открыт ежедневно с 10:00 до 20:00 по Москве. Условный адрес — Москва, ул. Примерная, 12.' };
  }
  if (/трейд|обмен|оцен|trade/.test(text)) {
    return { text: 'Выберите время осмотра, укажите марку, модель, год выпуска и пробег своей машины. В демо можно попробовать запись на оценку.', action: 'trade' };
  }

  const models = stock.filter(car => names[car.id].test(text));
  const makes = brands.filter(([re]) => re.test(text)).map(([,name]) => name);
  const conditions = categories.filter(([re]) => re.test(text));
  const limit = budget(text);
  let cars = models.length ? models : makes.length ? stock.filter(car => makes.includes(car.brand)) : stock;
  cars = cars.filter(car => car.price <= limit && conditions.every(([, test]) => test(car)));

  const drive = /тест.?драйв|прокатиться|запис[а-я]* (?:на|к вам)|посмотреть машину/.test(text);
  const narrowed = models.length || makes.length || conditions.length || limit !== Infinity;
  if (current && !narrowed && !/дешев|каталог|в наличии|вариант|подбер|все авто/.test(text)) cars = [current];
  if (!cars.length || /электро(мобиль|кар)|кабриолет|минивэн|универсал|7 мест/.test(text)) {
    return { text: 'В каталоге AVANT такого варианта нет. Могу подобрать машину по другому бюджету или типу кузова.' };
  }
  if (drive) {
    return { text: 'Выберите машину и удобное время. Демо-заявка сохранится в этой вкладке.', action: 'drive', cars: cars.length === 1 ? cars : undefined };
  }
  if (/сам[а-я]+ (деш[её]в|доступн|дорог|мощн)/.test(text)) {
    const score = item => text.includes('мощн') ? item.power : text.includes('дорог') ? item.price : -item.price;
    cars = [cars.reduce((best,item) => score(item) > score(best) ? item : best)];
  }
  if (cars.length === 1) {
    const car = cars[0];
    const details = /комплект|опци|оснащ|входит|есть ли|сиден|подогрев/.test(text) ? ' ' + car.options.join(', ') + '.' : '';
    return { text: describe(car) + details, cars, action: 'drive' };
  }
  if (narrowed || /вариант|цен|стоим|каталог|машин|в наличии|какие авто|дешев|недорог|доступн|подбер|дорог|мощн/.test(text) || generalCatalogQuestion.test(text.trim())) {
    cars.sort((a,b) => a.price - b.price);
    if (/мощн/.test(text)) cars.sort((a,b) => b.power - a.power);
    const results = cars.slice(0, 3);
    const intro = cars.length > 3 ? 'Показываю три варианта из ' + cars.length + '. ' : '';
    const comparison = /сравн/.test(text) || cars.length === 2;
    return {
      text: intro + (comparison ? results.map(describe).join('\n\n') : 'Откройте карточку, чтобы посмотреть характеристики и выбрать время тест-драйва.'),
      cars: results
    };
  }
  return { text: 'Я знаю машины из каталога AVANT. Укажите марку, кузов или бюджет, например «седан до 8 млн». Ещё могу рассказать о трейд-ин и тест-драйве.' };
}
