/* Собирает автономный однофайловый dist/farm-standalone.html
   (все стили и скрипты встроены — работает без сети, в песочнице и как файл). */
'use strict';

const fs = require('fs');
const path = require('path');

const PUB = path.join(__dirname, 'public');
const OUT_DIR = path.join(__dirname, 'dist');
const OUT_FILE = path.join(OUT_DIR, 'farm-standalone.html');

function readPub(rel) {
  const p = path.join(PUB, rel);
  if (!fs.existsSync(p)) {
    throw new Error(`Файл не найден: ${p}`);
  }
  return fs.readFileSync(p, 'utf8');
}

/* "</script>" внутри <script> закрывает тег для HTML-парсера.
   Заменяем на "<\/script>" — в JS-строках, шаблонных литералах и комментариях
   это эквивалентно "</script>", а HTML-парсер его уже не видит. */
function escapeJs(code) {
  return code.replace(/<\/script>/gi, '<\\/script>');
}

/* В строке-заместителе у String.replace "$" имеет особый смысл
   ($&, $1, $$). Экранируем, чтобы не съесть код из game.js. */
function escapeReplacement(s) {
  return s.replace(/\$/g, '\\$');
}

/* Ищет теги гибко (не зависит от порядка атрибутов, пробелов, defer и т.п.)
   и падает с ошибкой, если ничего не нашёл. */
function inline(html, re, replacement, label) {
  const globalRe = new RegExp(re.source, re.flags + 'g');
  const matches = html.match(globalRe);
  if (!matches) {
    throw new Error(`Не найден ${label} в index.html — инлайн не выполнен`);
  }
  if (matches.length > 1) {
    console.warn(`⚠ ${label}: вхождений ${matches.length}, заменяю все`);
  }
  return html.replace(globalRe, escapeReplacement(replacement));
}

let html = readPub('index.html');
const css = readPub('style.css');
const sprites = readPub('sprites.js');
const bedPng = fs.readFileSync(path.join(PUB, 'sprites', 'empty-bed-pilot.png')).toString('base64');
let spritesWithImages = sprites.replace(
  'sprites/empty-bed-pilot.png',
  'data:image/png;base64,' + bedPng
);
for (const crop of ['wheat', 'carrot', 'tomato', 'corn', 'pumpkin', 'eggplant', 'strawberry', 'sunflower']) {
  const png = fs.readFileSync(path.join(PUB, 'sprites', 'crops', crop + '.png')).toString('base64');
  spritesWithImages = spritesWithImages.replace(
    `sprites/crops/${crop}.png`,
    'data:image/png;base64,' + png
  );
}
const game = readPub('game.js');

html = inline(
  html,
  /<link[^>]*rel=["']stylesheet["'][^>]*href=["']style\.css["'][^>]*\/?>/i,
  '<style>\n' + css + '\n</style>',
  '<link rel="stylesheet" href="style.css">'
);

html = inline(
  html,
  /<script[^>]*src=["']sprites\.js["'][^>]*>\s*<\/script>/i,
  '<script>\n' + escapeJs(spritesWithImages) + '\n</script>',
  '<script src="sprites.js"></script>'
);

html = inline(
  html,
  /<script[^>]*src=["']game\.js["'][^>]*>\s*<\/script>/i,
  '<script>\n' + escapeJs(game) + '\n</script>',
  '<script src="game.js"></script>'
);

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(OUT_FILE, html, 'utf8');

const kb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
console.log(`✅ dist/farm-standalone.html собран (${kb} КБ)`);
