const PAL = {
  b: '#5b3a29', d: '#8a5a2b', D: '#6e441f', l: '#a06c35',
  g: '#3e8948', G: '#265c42', h: '#59c135',
  o: '#e8681a', O: '#b34a10',
  r: '#d93b3b', R: '#a32626',
  y: '#f2c94c', Y: '#d9a520',
  w: '#f7f3e8', W: '#cfc9b8',
  k: '#33291f', p: '#e89ab0',
  t: '#7a4a21', a: '#4aa3e0', s: '#9fd8ef',
  P: '#8b5fbf', Q: '#6a4396', q: '#d17f98',
  n: '#b8b2a4', N: '#8f897c'
};

const E = '................';

const SPRITES = {
  sprout: [
    E, E, E, E, E, E, E,
    '......h..h......',
    '.....h.g.h......',
    '......hgh.......',
    '.......g........',
    '.......g........',
    '.......g........',
    E, E, E
  ],
  bush: [
    E, E, E, E,
    '......hh........',
    '.....h..h.......',
    '....h.gG.h......',
    '.....hgGh.......',
    '....h.gG.h......',
    '.....hgGh.......',
    '......gG........',
    '......gG........',
    '......gG........',
    E, E, E
  ],
  wheat: [
    E, E,
    '...Y...Y...Y....',
    '..YyY.YyY.YyY...',
    '..YyY.YyY.YyY...',
    '...y...y...y....',
    '...y...y...y....',
    '...y...y...y....',
    '...y...y...y....',
    '...y.h.y.h.y....',
    '...yh..yh..y....',
    '...y...y...y....',
    '...y...y...y....',
    E, E, E
  ],
  carrot: [
    E, E,
    '....h..h..h.....',
    '.....h.h.h......',
    '....hhghghh.....',
    '.....gghgg......',
    '......ggg.......',
    '......oOo.......',
    '......oOo.......',
    '......oOo.......',
    '.......oO.......',
    '.......oO.......',
    '.......o........',
    E, E, E
  ],
  tomato: [
    E, E, E,
    '......gg........',
    '....gggggg......',
    '...gGhggGgg.....',
    '...ggrrggrrg....',
    '...gGrRggrRg....',
    '....gggrrgg.....',
    '.....ggrRg......',
    '......ggg.......',
    '.......g........',
    '.......g........',
    E, E, E
  ],
  corn: [
    E, E, E,
    '......hh........',
    '.....h..h.......',
    '....h.yy.h......',
    '.....yyyy.......',
    '.....yyyy.......',
    '.....yyyy.......',
    '......yy........',
    '......gG........',
    '......gG........',
    '......gG........',
    E, E, E
  ],
  pumpkin: [
    E, E, E,
    '.......tt.h.....',
    '.......tthh.....',
    '.....oooooo.....',
    '....oOooOooo....',
    '...woOooOoooo...',
    '...ooOooOoooo...',
    '...ooOooOoooo...',
    '...ooOooOoooo...',
    '....oOooOooo....',
    '.....oooooo.....',
    E, E, E
  ],
  eggplant: [
    E, E, E,
    '......gg........',
    '.....gPPg.......',
    '....gPPPPg......',
    '....gPPPPg......',
    '....gPPPPg......',
    '.....gPPg.......',
    '......gg........',
    '.......g........',
    '.......g........',
    '.......g........',
    E, E, E
  ],
  strawberry: [
    E, E, E, E, E,
    '.....gggg.......',
    '....ghgghg......',
    '...gggggggg.....',
    '...grrgggrrg....',
    '...grygggrRg....',
    '....ggrrggg.....',
    '.....gryg.......',
    '......gg........',
    E, E, E
  ],
  sunflower: [
    E, E, E,
    '.....yyyy.......',
    '....yYYYYy......',
    '...yYkkkYy......',
    '...yYkkkYy......',
    '....yYYYYy......',
    '.....yyyy.......',
    '......gG........',
    '......gG........',
    '......gG........',
    '......gG........',
    E, E, E
  ],
  chicken: [
    E, E,
    '......rr........',
    '.....wwr........',
    '.....wkwyy......',
    '.....wwww.......',
    '..W..wwww.......',
    '..Wwwwwwww......',
    '...wwWWwwww.....',
    '...wwWWwwww.....',
    '...wwwwwww......',
    '....wwwww.......',
    '.....y..y.......',
    '....yy..yy......',
    E, E
  ],
  rabbit: [
    E, E, E,
    '.....ww.........',
    '.....ww.........',
    '....wwww........',
    '....wkwkw.......',
    '....wwwww.......',
    '.....www........',
    '......w.........',
    '.....w.w........',
    '....w...w.......',
    E, E, E
  ],
  cow: [
    E, E,
    '..W...W.........',
    '..wwwww.wwwww...',
    '..wkwWWwwwwwww..',
    '..wwwwwwkkwwww..',
    '..pppwwwkkwwWw..',
    '..pppwwwwwwwWw..',
    '...wwwwwwkkwww..',
    '...wwwwwwkkwww..',
    '...wwwwppwwwww..',
    '....k......k....',
    '....k......k....',
    '....k......k....',
    E, E
  ],
  pig: [
    E, E, E,
    '.....pp.........',
    '....pppp........',
    '...ppkkpp.......',
    '...pppppp.......',
    '....pppp........',
    '.....pp.........',
    '....p..p........',
    '....p..p........',
    E, E, E
  ],
  sheep: [
    E, E, E,
    '.....WwWwW......',
    '....wWwWwWw.....',
    '..kkwWwWwWwW....',
    '..kwkwWwWwWw....',
    '..kkwWwWwWwW....',
    '...wwWwWwWw.....',
    '....WwWwWw......',
    '.....wWw........',
    '....k....k......',
    '....k....k......',
    '....k....k......',
    E, E
  ],
  goat: [
    E, E, E,
    '.....ww.........',
    '....wWWw........',
    '....wkwkw.......',
    '....wwwww.......',
    '.....www........',
    '......w.........',
    '.....w.w........',
    '....w...w.......',
    E, E, E
  ],
  egg: [
    E, E, E, E, E,
    '......ww........',
    '.....wwww.......',
    '.....wwwW.......',
    '....wwwwWW......',
    '....wwwwWW......',
    '....wwwwWW......',
    '.....wwWW.......',
    '......WW........',
    E, E, E
  ],
  down: [
    E, E, E, E,
    '.......w........',
    '......wwW.......',
    '.....wwwW.......',
    '....wwwwW.......',
    '...wwwwW........',
    '....wwW.........',
    '.....W..........',
    '....W...........',
    '...W............',
    E, E, E
  ],
  milk: [
    E, E, E,
    '......aa........',
    '......aa........',
    '......ww........',
    '.....wwww.......',
    '.....wwww.......',
    '.....waaW.......',
    '.....waaW.......',
    '.....waaW.......',
    '.....wwwW.......',
    '.....wwwW.......',
    E, E, E
  ],
  truffle: [
    E, E, E, E, E,
    '......tt........',
    '.....tktkt......',
    '....tkttktt.....',
    '....ttkttkt.....',
    '...tkttkttkt....',
    '...ttkttkttt....',
    '....tttkttt.....',
    '.....ttttt......',
    E, E, E
  ],
  wool: [
    E, E, E, E,
    '.....WwWW.......',
    '....wWwWwW......',
    '...WwWwWwWW.....',
    '...wWwWwWwW.....',
    '...WwWwWwWW.....',
    '...wWwWwWwW.....',
    '....WwWwWW......',
    '.....WWWW.......',
    E, E, E
  ],
  goatmilk: [
    E, E, E,
    '......gg........',
    '......gg........',
    '......ww........',
    '.....wwww.......',
    '.....wwww.......',
    '.....wggW.......',
    '.....wggW.......',
    '.....wggW.......',
    '.....wwwW.......',
    '.....wwwW.......',
    E, E, E
  ],
  coin: [
    E, E, E, E,
    '.....YYYY.......',
    '....YyyyyY......',
    '...YywyyyyY.....',
    '...YyyyyyyY.....',
    '...YyyyyyyY.....',
    '...YyyyyyyY.....',
    '....YyyyyY......',
    '.....YYYY.......',
    E, E, E
  ],
  star: [
    E, E, E,
    '.......y........',
    '.......y........',
    '......yyy.......',
    '..yyyyyyyyyyy...',
    '...yyyyyyyyy....',
    '....yyyyyyy.....',
    '....yyyyyyy.....',
    '...yyy...yyy....',
    '...y.......y....',
    E, E, E
  ],
  lock: [
    E, E, E,
    '.....WWWW.......',
    '....WW..WW......',
    '....WW..WW......',
    '...YYYYYYYY.....',
    '...YyyyyyyY.....',
    '...YyykkyyY.....',
    '...YyykkyyY.....',
    '...YyyykyyY.....',
    '...YyyyyyyY.....',
    '...YYYYYYYY.....',
    E, E, E
  ],
  drop: [
    E, E, E,
    '.......a........',
    '......aaa.......',
    '......aaa.......',
    '.....aaaaa......',
    '.....awaaa......',
    '....aawaaaa.....',
    '....aaaaaaa.....',
    '....aaaaaaa.....',
    '.....aaaaa......',
    E, E, E
  ],
  heart: [
    E, E, E, E,
    '....rr...rr.....',
    '...rrrr.rrrr....',
    '...rwrrrrrrr....',
    '...rrrrrrrrr....',
    '....rrrrrrr.....',
    '.....rrrrr......',
    '......rrr.......',
    '.......r........',
    E, E, E
  ]
};

function drawSprite(ctx, name, x, y, scale, palOverride) {
  const image = CROP_SPRITES[name];
  if (image && image.complete && image.naturalWidth) {
    ctx.imageSmoothingEnabled = false;
    // Спрайт PNG занимает весь холст. Превью магазина уменьшается через CSS.
    ctx.drawImage(image, x, y, ctx.canvas.width, ctx.canvas.height);
    return;
  }
  const rows = SPRITES[name];
  if (!rows) return;
  const pal = palOverride ? Object.assign({}, PAL, palOverride) : PAL;
  for (let ry = 0; ry < rows.length; ry++) {
    const row = rows[ry];
    for (let rx = 0; rx < row.length; rx++) {
      const c = row[rx];
      if (c === '.' || c === ' ') continue;
      const col = pal[c];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x + rx * scale, y + ry * scale, scale, scale);
    }
  }
}

const CROP_SPRITES = {};
['wheat', 'carrot', 'tomato', 'corn', 'pumpkin', 'eggplant', 'strawberry', 'sunflower'].forEach(name => {
  const image = new Image();
  image.onload = () => {
    if (typeof window !== 'undefined') {
      if (typeof window.renderFarm === 'function') window.renderFarm();
      if (typeof window.paintSprites === 'function') {
        document.querySelectorAll(`canvas[data-sprite="${name}"]`).forEach(canvas => {
          canvas.dataset.painted = '';
        });
        window.paintSprites(document);
      }
    }
  };
  image.src = `sprites/crops/${name}.png`;
  CROP_SPRITES[name] = image;
});

// Одобренный чистовик хранится отдельным PNG.
const EMPTY_BED = new Image();
EMPTY_BED.onload = () => {
  if (typeof window !== "undefined" && typeof window.renderFarm === "function") window.renderFarm();
};
EMPTY_BED.src = "sprites/empty-bed-pilot.png";

function drawSoil(ctx, x, y, scale, wet) {
  if (!EMPTY_BED.complete || !EMPTY_BED.naturalWidth) return;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(EMPTY_BED, x, y, 64 * scale, 64 * scale);
  if (wet) {
    ctx.fillStyle = "rgba(63, 35, 18, 0.28)";
    ctx.fillRect(x + 7 * scale, y + 8 * scale, 50 * scale, 47 * scale);
  }
}

const api = { PAL, SPRITES, drawSprite, drawSoil };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.FarmSprites = api;
else if (typeof globalThis !== 'undefined') globalThis.FarmSprites = api;
