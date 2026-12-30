export const stock = [
  {
    id: 'x5', brand: 'BMW', model: 'X5', version: 'xDrive40i M Sport',
    price: 12990000, year: 2025, km: 0, color: 'Тёмно-синий', body: 'Внедорожник',
    motor: '3.0', fuel: 'Бензин', power: 381, drive: 'Полный', seats: 5,
    options: ['Панорамная крыша', 'Камеры кругового обзора', 'Подогрев сидений обоих рядов']
  },
  {
    id: 'e', brand: 'Mercedes-Benz', model: 'E-Класс', version: 'E 300 AMG Line',
    price: 8690000, year: 2024, km: 14800, color: 'Белый', body: 'Седан',
    motor: '2.0', fuel: 'Бензин', power: 258, drive: 'Задний', seats: 5,
    options: ['Адаптивные фары', 'Память передних сидений', 'Панорамная крыша']
  },
  {
    id: 'red', brand: 'Porsche', model: '911', version: 'Carrera GTS',
    price: 21900000, year: 2025, km: 5400, color: 'Вишнёвый', body: 'Купе',
    motor: '3.6', fuel: 'Гибрид', power: 541, drive: 'Задний', seats: 2,
    options: ['Пакет Sport Chrono', 'Спортивные сиденья', 'Камера заднего вида']
  },
  {
    id: 'range', brand: 'Land Rover', model: 'Range Rover', version: 'D350 Autobiography',
    price: 23100000, year: 2025, km: 0, color: 'Зелёный', body: 'Внедорожник',
    motor: '3.0', fuel: 'Дизель', power: 350, drive: 'Полный', seats: 5,
    options: ['Пневмоподвеска', 'Массаж передних сидений', 'Четырёхзонный климат-контроль'],
    scene: 'lake'
  },
  {
    id: 'm4', brand: 'BMW', model: 'M4', version: 'Competition M xDrive',
    price: 14200000, year: 2025, km: 0, color: 'Чёрный', body: 'Купе',
    motor: '3.0', fuel: 'Бензин', power: 530, drive: 'Полный', seats: 4,
    options: ['Карбоновая крыша', 'Адаптивная подвеска M', 'Спортивные сиденья M'],
    scene: 'city'
  },
  {
    id: '911', brand: 'Porsche', model: '911', version: 'Carrera GTS',
    price: 24900000, year: 2025, km: 0, color: 'Серебристый', body: 'Купе',
    motor: '3.6', fuel: 'Гибрид', power: 541, drive: 'Задний', seats: 2,
    options: ['Пакет Sport Chrono', 'Подъём передней оси', 'Адаптивные спортивные сиденья'],
    scene: 'coast'
  },
  {
    id: 'a6', brand: 'Audi', model: 'A6', version: '45 TFSI quattro',
    price: 5790000, year: 2023, km: 32500, color: 'Серебристый', body: 'Седан',
    motor: '2.0', fuel: 'Бензин', power: 245, drive: 'Полный', seats: 5,
    options: ['Матричные фары', 'Парктроники', 'Виртуальная приборная панель']
  },
  {
    id: 'g63', brand: 'Mercedes-Benz', model: 'G-Класс', version: 'AMG G 63',
    price: 29500000, year: 2025, km: 0, color: 'Чёрный', body: 'Внедорожник',
    motor: '4.0', fuel: 'Бензин', power: 585, drive: 'Полный', seats: 5,
    options: ['Пакет Night', 'Вентиляция передних сидений', 'Камеры кругового обзора']
  },
  {
    id: 'bmw3', brand: 'BMW', model: '3 серии', version: '320d xDrive',
    price: 4290000, year: 2022, km: 47200, color: 'Серый', body: 'Седан',
    motor: '2.0', fuel: 'Дизель', power: 190, drive: 'Полный', seats: 5,
    options: ['Спортивные сиденья', 'Подогрев руля', 'Камера заднего вида']
  }
];

export const title = car => car.id === 'range' ? car.model : car.brand + ' ' + car.model;
export const number = value => value.toLocaleString('ru-RU');
export const price = car => number(car.price) + ' ₽';
export const mileage = car => car.km ? number(car.km) + ' км' : 'Новый';
export const findCar = id => stock.find(car => car.id === id);
