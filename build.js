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
  return html.replace(globalRe, () => replacement);
}

let html = readPub('index.html');
// Автономный файл не должен обращаться к Telegram даже при наличии сети.
html = inline(html, /<script src="https:\/\/telegram\.org\/js\/telegram-web-app\.js"[^>]*><\/script>/i, '', 'Telegram SDK');
const css = readPub('style.css');
const sprites = readPub('sprites.js');
const spritesWithImages = sprites.replace(
  /(['"])(sprites\/[\w/-]+\.png)\1/g,
  (match, quote, file) => {
    const png = fs.readFileSync(path.join(PUB, file)).toString('base64');
    return quote + 'data:image/png;base64,' + png + quote;
  }
);
html = inline(html, /<script src="economy\.js"><\/script>/, '<script>\n'+escapeJs(readPub('economy.js'))+'\n</script>', 'economy.js');
html = inline(html, /<script src="premium\.js"><\/script>/, '<script>\n'+escapeJs(readPub('premium.js'))+'\n</script>', 'premium.js');
const game = readPub('game.js');
for (const name of ['workshop-art', 'workshop']) {
  html = inline(html, new RegExp('<script src="' + name + '\\.js"></script>'),
    '<script>\n' + escapeJs(readPub(name+'.js')) + '\n</script>', name);
}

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

function output(file, content) {
  if (process.argv.includes('--check')) {
    if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== content) {
      throw new Error('Файл отсутствует или устарел: ' + path.relative(__dirname, file));
    }
  } else {
    fs.mkdirSync(path.dirname(file), {recursive:true});
    fs.writeFileSync(file, content, 'utf8');
  }
}
output(OUT_FILE, html);
if (process.argv.includes('--playtest')) {
  for (let n = 1; n <= 10; n++) {
    const id = String(n).padStart(2, '0');
    const page = inline(html, /<html lang="ru">/, '<html lang="ru" data-trial="' + id + '">', 'html');
    output(path.join(OUT_DIR, 'playtest', 'farm-' + id + '.html'), page);
  }
  console.log('Тестовые фермы 01–10 соответствуют исходникам.');
}
console.log('Автономная версия соответствует исходникам.');
