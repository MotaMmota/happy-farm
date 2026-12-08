/* Собирает автономный однофайловый dist/farm-standalone.html
   (все стили и скрипты встроены — работает без сети, в песочнице и как файл). */
'use strict';
const fs = require('fs');
const path = require('path');
const pub = path.join(__dirname, 'public');
let html = fs.readFileSync(path.join(pub, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(pub, 'style.css'), 'utf8');
const sprites = fs.readFileSync(path.join(pub, 'sprites.js'), 'utf8');
const game = fs.readFileSync(path.join(pub, 'game.js'), 'utf8');
html = html.replace('<link rel="stylesheet" href="style.css">', '<style>\n' + css + '\n</style>');
html = html.replace('<script src="sprites.js"></script>', '<script>\n' + sprites + '\n</script>');
html = html.replace('<script src="game.js"></script>', '<script>\n' + game + '\n</script>');
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'farm-standalone.html'), html);
console.log('✅ dist/farm-standalone.html собран (' + Math.round(html.length / 1024) + ' КБ)');
