'use strict';
const n = navigator;
const media = query => matchMedia(query).matches;
const dimensions = (w,h) => w + ' × ' + h;
function panel(name, fields) {
  const section = document.createElement('section');
  const title = document.createElement('h2');
  title.textContent = name;
  const list = document.createElement('dl');
  section.append(title,list);
  document.querySelector('#cards').append(section);
  for (const [label,read] of Object.entries(fields)) {
    const key = document.createElement('dt');
    const value = document.createElement('dd');
    key.textContent = label;
    value.textContent = 'Проверяем…';
    list.append(key,value);
    Promise.resolve().then(read).then(result => {
      value.textContent = result == null || result === '' ? 'Нет данных' : typeof result === 'boolean' ? (result ? 'Да' : 'Нет') : result;
    }).catch(() => { value.textContent = 'Недоступно'; });
  }
}
const hints = Promise.resolve().then(() => n.userAgentData?.getHighEntropyValues([
  'model', 'platformVersion', 'architecture', 'bitness', 'formFactors'
])).catch(() => undefined);

async function deviceModel() {
  const model = (await hints)?.model?.trim();
  if (model) return model + ' (Client Hints)';
  const ua = n.userAgent;
  const android = ua.match(/Android[^;)]*;\s*(?:[a-z]{2}[-_][a-z]{2};\s*)?([^;()]+?)(?:\s+Build\/[^;)]*|[;)])/i);
  const candidate = android?.[1].trim();
  if (candidate && !/^(K|wv|mobile|tablet|android|[a-z]{2}[-_][a-z]{2})$/i.test(candidate)) {
    return candidate + ' (предположение по User-Agent)';
  }
  const family = ua.match(/iPhone|iPad|iPod|Android/i)?.[0];
  if (family) return family + ' — точная модель скрыта';
  return 'Браузер не сообщил модель';
}
function iphone16Profile(ua, width, height, density) {
  if (!/\biPhone\b/i.test(ua)) return 'Браузер не сообщает, что это iPhone';
  const short = Math.min(width, height);
  const long = Math.max(width, height);
  if (short === 393 && long === 852 && density === 3) {
    return 'Возможен iPhone 16. Такой же экран есть у iPhone 15.';
  }
  return 'Стандартный профиль iPhone 16 не совпал. Масштаб дисплея может менять результат.';
}
panel('Проверка на iPhone 16', {
  'Базовая модель, стандартный масштаб': () => iphone16Profile(n.userAgent, screen.width, screen.height, devicePixelRatio),
  'Экран, который видит страница': () => dimensions(screen.width, screen.height) + ' CSS-пикселей при ×' + devicePixelRatio
});
panel('Модель и система', {
  'Устройство': deviceModel,
  'iOS по данным браузера': () => {
    const version = n.userAgent.match(/\biPhone OS (\d+(?:[._]\d+)*)\b/i);
    if (!version) return 'Браузер не сообщил версию iOS';
    const reported = version[1].replaceAll('_', '.');
    return reported + (reported === '18.6' ? ' — это значение также сообщает Safari на iOS 26' : ' (User-Agent)');
  },
  'Форм-фактор': async () => (await hints)?.formFactors?.join(', '),
  'Платформа': () => n.userAgentData?.platform ?? n.platform,
  'Версия платформы по Client Hints': async () => (await hints)?.platformVersion,
  'Архитектура процессора': async () => (await hints)?.architecture,
  'Разрядность': async () => (await hints)?.bitness
});
panel('Браузер',{
  'User-Agent':()=>n.userAgent,'Платформа':()=>n.platform,'Языки по приоритету':()=>n.languages.join(', '),
  'Часовой пояс':()=>Intl.DateTimeFormat().resolvedOptions().timeZone,'Cookie включены':()=>n.cookieEnabled,
  'Сигнал Do Not Track':()=>n.doNotTrack,'Защищённый контекст':()=>isSecureContext
});
panel('Экран при открытии',{
  'Разрешение в CSS-пикселях':()=>dimensions(screen.width,screen.height),'Область страницы':()=>dimensions(innerWidth,innerHeight),
  'Плотность пикселей':()=>devicePixelRatio,'Глубина цвета, бит':()=>screen.colorDepth,'Ориентация':()=>screen.orientation?.type,
  'Тёмная тема':()=>media('(prefers-color-scheme: dark)'),'Сокращение анимации':()=>media('(prefers-reduced-motion: reduce)')
});
panel('Устройство',{
  'Логические процессоры':()=>n.hardwareConcurrency,'Оценка памяти, ГБ':()=>n.deviceMemory,'Точки касания':()=>n.maxTouchPoints,
  'Точный указатель':()=>media('(pointer: fine)'),'WebGL 2':()=>!!document.createElement('canvas').getContext('webgl2'),
  'Заряд батареи, %':async()=>Math.round((await n.getBattery()).level*100)
});
panel('Соединение и хранилище',{
  'Браузер в сети':()=>n.onLine,'Эффективный тип соединения':()=>n.connection?.effectiveType,'Оценка скорости, Мбит/с':()=>n.connection?.downlink,
  'Оценка задержки, мс':()=>n.connection?.rtt,'Экономия трафика':()=>n.connection?.saveData,
  'Квота хранилища сайта, МиБ':async()=>Math.round((await n.storage.estimate()).quota/1048576)
});
panel('Состояние разрешений',Object.fromEntries(Object.entries({'Геопозиция':'geolocation','Камера':'camera','Микрофон':'microphone','Уведомления':'notifications','Чтение буфера обмена':'clipboard-read'}).map(([label,name])=>[label,async()=>{
  const {state}=await n.permissions.query({name});
  return {prompt:'Браузер запросит разрешение',denied:'Доступ закрыт',granted:'Доступ разрешён'}[state];
}])));
document.querySelector('#geo').onclick = event => {
  const button = event.currentTarget;
  const output = document.querySelector('#coords');
  if (!n.geolocation) { output.textContent = 'Геопозиция недоступна'; return; }
  button.disabled = true;
  output.textContent = 'Ожидание ответа браузера…';
  n.geolocation.getCurrentPosition(({coords})=>{
    output.textContent = coords.latitude + '°, ' + coords.longitude + '° · точность около ' + Math.round(coords.accuracy) + ' м';
    button.disabled = false;
  },error=>{
    output.textContent = ['','Доступ закрыт','Координаты недоступны','Истекло время ожидания'][error.code] || 'Ошибка определения координат';
    button.disabled = false;
  },{timeout:15000});
};

panel('Среда страницы', {
  'Доступная область экрана': () => dimensions(screen.availWidth, screen.availHeight),
  'Масштаб видимой области': () => window.visualViewport?.scale,
  'Наведение указателем': () => media('(hover: hover)'),
  'Широкий цветовой охват P3': () => media('(color-gamut: p3)'),
  'Календарь': () => Intl.DateTimeFormat().resolvedOptions().calendar,
  'Система счисления': () => Intl.NumberFormat().resolvedOptions().numberingSystem,
  'Смещение от UTC, минут': () => -new Date().getTimezoneOffset(),
  'Поддержка просмотра PDF': () => n.pdfViewerEnabled,
  'Протокол загрузки страницы': () => performance.getEntriesByType('navigation')[0]?.nextHopProtocol,
  'Использовано хранилища сайта, байт': async () => (await n.storage.estimate()).usage
});

document.querySelector('#ip').onclick = async event => {
  const button = event.currentTarget;
  const output = document.querySelector('#address');
  button.disabled = true;
  output.textContent = 'Запрашиваем адрес…';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch('https://api64.ipify.org?format=json', {
      credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal: controller.signal
    });
    if (!response.ok) throw new Error();
    const {ip} = await response.json();
    if (typeof ip !== 'string' || !/^[a-f0-9:.]+$/i.test(ip)) throw new Error();
    output.textContent = (ip.includes(':') ? 'IPv6 · ' : 'IPv4 · ') + ip;
  } catch {
    output.textContent = 'Не удалось получить адрес от ipify. Можно повторить проверку.';
  } finally {
    clearTimeout(timer);
    button.disabled = false;
  }
};
