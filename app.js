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
