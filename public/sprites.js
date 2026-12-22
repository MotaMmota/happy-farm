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

// Small in-game tiles, using the same palette as the existing 16 px sprites.
Object.assign(SPRITES,{
  barrel:[E,E,'....bbbbbbbb....','...bYyyYYdddb...','..bblldlldddbb..','..bNwwWnWnnNNb..','..bbllbllbdDbb..','..bYllbllbdDdb..','..bYllbllbdDdb..','..byllbllbdDdb..','..bYllbllbdDdb..','..bNwwWnWnnNNb..','..bbllbllbdDbb..','...bYYllldddb...','....bbbbbbbb....',E],
  scarecrow:[E,'......bbbb......','.....byyyYb.....','.....brrrRb.....','...byyyyyYYbb...','.....bkwwkb.....','.....bwrowb.....','......bRRb......','.yybaaaaasaabyY.','..ybssasaaaaby..','.....baaaab.....','....yyaYyYyy....','.......bd.......','.......bd.......','......gbdg......',E],
  goldDrop:[E,'.bYYYYYYYYYYYYb.','.bywwyyyyyyyyYb.','.bypPPPPPPPPpYb.','.byPPPPyPPPPQYb.','.byPPPyYyPPPQYb.','.byPPywyYYPPQYb.','.byPywyyyYYPQYb.','.byPywyyyYOPQYb.','.byPyyyyYYOPQYb.','.byPPYyyYOPPQYb.','.byPPPOOOPPPQYb.','.byQPPPPPPPPQYb.','.bYyyyyyyyyyYYb.','.bbbbbbbbbbbbbb.',E],
  oilBottle:[E,'......bbbb......','......bYYb......','......bwwb......','......bssb......','.....bwwssb.....','....bwwyyyYb....','....bwyyyyYb....','....bwwwwwwb....','....bwygoywb....','....bwwhgwwb....','....bwwwwwwb....','....bwyyyYYb....','....bYYYYYYb....','.....bbbbbb.....',E],
  helper:[E,'....bbbbbb......','...byyyyoyb.....','..byyyyyyyyb....','.bbbbbbbbbbbb...','...bdllwkwb.....','...bdlwwwwb.....','....brrrbb......','...bbaaarb..a..a','..bwbawbabbsabsa','..bbbbaabassssb.','....baaaabaaaab.','....bbbbb.bbbb..','....bd.bd.......','...bbb.bbb......',E],
  tree:[E,'......GGGG......','....GGhhhgGG....','...GhhhhhghgG...','..GhhghhhggggG..','.GghhhhggghhggG.','.GhhggghhgggggG.','.GggghgggggGggG.','..GGggggGgggGG..','....GGGldGdG....','......blld......','......bld.......','......bld.......','.....bllld......','...GGbbbbbbGG...',E],
  fish:[E,E,E,'......NNN.......','.....NaanN......','...bbbbbNbb...bb','..bswwwwsssb.bsb','.bskwssssaaabsab','.bssswsasaabbaab','..bwaaaaaab..bb.','...bbbbbbb......','......bOO.......',E,E,E,E],
  jar:[E,E,'....bbbbbbbb....','....byyyyyyb....','....bbbbbbbb....','...bwwwwwwwwb...','..bwsssssssswb..','..bwrrrrrrrrsb..','..bwRwwwwwwRsb..','..bwRwyyoywRsb..','..bwRwwwwwwRsb..','..bsRRRRRRRRsb..','..bssssssssssb..','...bbbbbbbbbb...',E,E],
  feed:[E,E,'....bdd.bdb.....','.....bdddb......','.....brrrb......','....bwwwwdb.....','...bwyyyyydb....','..bwyyhgyyydb...','..bwygghhyydb...','..bwyyggyyydb...','..bwyygyyyydb...','..bdyyyyyyddb...','...bdddddddb....','....bbbbbbb.....',E,E]
});
for (const [k,color] of Object.entries({potato:'Y',beet:'R',cabbage:'h',onion:'w',apple:'r',pear:'y',cherry:'R',plum:'P',orange:'o',peach:'p'})) {
  const edge={Y:'d',R:'q',h:'g',w:'Y',r:'R',y:'Y',P:'Q',o:'O',p:'q'}[color];
  const root=[E,E,'.....gg..hg.....','......hggh......','.....bbgbbb.....','....bwwxxxxb....','...bwwxxxxxzb...','...bwxxxxxxzb...','...bxxxxxxxzb...','...bxxxxxxzzb...','....bxxxxzzb....','.....bzzzzb.....','......bbbb......',E,E,E];
  if (k==='cabbage') { root[6]='...bgghhghhgb...'; root[8]='...bhggghghgb...'; }
  if (k==='potato') { root[2]=root[3]=E; root[4]='.....bbbbbb.....'; root[8]='...bxYdxxydzb...'; }
  if (k==='beet'||k==='onion') root[13]='.......b........';
  SPRITES[k]=root.map(row=>row.replaceAll('x',color).replaceAll('z',edge));
  SPRITES[k+'-1']=SPRITES.sprout;
  SPRITES[k+'-2']=SPRITES.bush;
  SPRITES[k+'-3']=SPRITES[k].map((row,i)=>i<8?SPRITES.bush[i]:row);
  SPRITES[k+'-4']=SPRITES[k];
  SPRITES['tree-'+k]=SPRITES.tree.map((row,i)=>{
    const x=({3:6,4:10,6:3,7:8,5:12})[i];
    return x?row.slice(0,x)+color+edge+row.slice(x+2):row;
  });
}
function drawSprite(ctx, name, x, y, scale, palOverride) {
  const image = SPRITE_IMAGES[name];
  if (image && image.complete && image.naturalWidth) {
    ctx.imageSmoothingEnabled = false;
    // Спрайт PNG занимает весь холст. Превью магазина уменьшается через CSS.
    ctx.drawImage(image, x, y, ctx.canvas.width, ctx.canvas.height);
    return;
  }
  if (GROWTH_FILES[name] && name.endsWith('-4')) {
    return drawSprite(ctx, name.slice(0, -2), x, y, scale, palOverride);
  }
  const rows = SPRITES[name] || (GROWTH_FILES[name] && SPRITES[name.endsWith('-1') ? 'sprout' : 'bush']);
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

const CROP_FILES = {
  wheat: 'sprites/crops/wheat.png',
  carrot: 'sprites/crops/carrot.png',
  tomato: 'sprites/crops/tomato.png',
  corn: 'sprites/crops/corn.png',
  pumpkin: 'sprites/crops/pumpkin.png',
  eggplant: 'sprites/crops/eggplant.png',
  strawberry: 'sprites/crops/strawberry.png',
  sunflower: 'sprites/crops/sunflower.png'
};
const ANIMAL_FILES = {
  chicken: 'sprites/animals/chicken.png',
  rabbit: 'sprites/animals/rabbit.png',
  cow: 'sprites/animals/cow.png',
  pig: 'sprites/animals/pig.png',
  sheep: 'sprites/animals/sheep.png',
  goat: 'sprites/animals/goat.png'
};
const GROWTH_FILES = {
  'wheat-1': 'sprites/growth/wheat-1.png',
  'wheat-2': 'sprites/growth/wheat-2.png',
  'wheat-3': 'sprites/growth/wheat-3.png',
  'wheat-4': 'sprites/growth/wheat-4.png',
  'carrot-1': 'sprites/growth/carrot-1.png',
  'carrot-2': 'sprites/growth/carrot-2.png',
  'carrot-3': 'sprites/growth/carrot-3.png',
  'carrot-4': 'sprites/growth/carrot-4.png',
  'tomato-1': 'sprites/growth/tomato-1.png',
  'tomato-2': 'sprites/growth/tomato-2.png',
  'tomato-3': 'sprites/growth/tomato-3.png',
  'tomato-4': 'sprites/growth/tomato-4.png',
  'corn-1': 'sprites/growth/corn-1.png',
  'corn-2': 'sprites/growth/corn-2.png',
  'corn-3': 'sprites/growth/corn-3.png',
  'corn-4': 'sprites/growth/corn-4.png',
  'pumpkin-1': 'sprites/growth/pumpkin-1.png',
  'pumpkin-2': 'sprites/growth/pumpkin-2.png',
  'pumpkin-3': 'sprites/growth/pumpkin-3.png',
  'pumpkin-4': 'sprites/growth/pumpkin-4.png',
  'eggplant-1': 'sprites/growth/eggplant-1.png',
  'eggplant-2': 'sprites/growth/eggplant-2.png',
  'eggplant-3': 'sprites/growth/eggplant-3.png',
  'eggplant-4': 'sprites/growth/eggplant-4.png',
  'strawberry-1': 'sprites/growth/strawberry-1.png',
  'strawberry-2': 'sprites/growth/strawberry-2.png',
  'strawberry-3': 'sprites/growth/strawberry-3.png',
  'strawberry-4': 'sprites/growth/strawberry-4.png',
  'sunflower-1': 'sprites/growth/sunflower-1.png',
  'sunflower-2': 'sprites/growth/sunflower-2.png',
  'sunflower-3': 'sprites/growth/sunflower-3.png',
  'sunflower-4': 'sprites/growth/sunflower-4.png'
};
const SPRITE_IMAGES = Object.create(null);
for (const [name, src] of Object.entries({ ...CROP_FILES, ...ANIMAL_FILES, ...GROWTH_FILES })) {
  const image = new Image();
  SPRITE_IMAGES[name] = image;
  image.onload = () => {
    if (typeof window !== 'undefined') {
      if ((CROP_FILES[name] || GROWTH_FILES[name]) && typeof window.renderFarm === 'function') window.renderFarm();
      if (typeof window.paintSprites === 'function') {
        document.querySelectorAll(`canvas[data-sprite="${name}"]`).forEach(canvas => {
          canvas.dataset.painted = '';
        });
        window.paintSprites(document);
      }
    }
  };
  image.src = src;
}

function spriteSize(name) {
  return SPRITE_IMAGES[name] ? 64 : 16;
}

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
    ctx.fillRect(x + 4 * scale, y + 4 * scale, 56 * scale, 56 * scale);
  }
}

const api = { PAL, SPRITES, drawSprite, drawSoil, spriteSize };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.FarmSprites = api;
else if (typeof globalThis !== 'undefined') globalThis.FarmSprites = api;
