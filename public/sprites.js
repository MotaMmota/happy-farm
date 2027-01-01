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
  'potato': 'sprites/crops/potato.png',
  'cabbage': 'sprites/crops/cabbage.png',
  'beet': 'sprites/crops/beet.png',
  'onion': 'sprites/crops/onion.png',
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
  'potato-1': 'sprites/growth/potato-1.png',
  'potato-2': 'sprites/growth/potato-2.png',
  'potato-3': 'sprites/growth/potato-3.png',
  'potato-4': 'sprites/growth/potato-4.png',
  'cabbage-1': 'sprites/growth/cabbage-1.png',
  'cabbage-2': 'sprites/growth/cabbage-2.png',
  'cabbage-3': 'sprites/growth/cabbage-3.png',
  'cabbage-4': 'sprites/growth/cabbage-4.png',
  'beet-1': 'sprites/growth/beet-1.png',
  'beet-2': 'sprites/growth/beet-2.png',
  'beet-3': 'sprites/growth/beet-3.png',
  'beet-4': 'sprites/growth/beet-4.png',
  'onion-1': 'sprites/growth/onion-1.png',
  'onion-2': 'sprites/growth/onion-2.png',
  'onion-3': 'sprites/growth/onion-3.png',
  'onion-4': 'sprites/growth/onion-4.png',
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
const PRODUCT_FILES = {
  kernels: 'sprites/products/kernels.png',
  sowing: 'sprites/products/sowing.png',
  oil: 'sprites/products/oil.png',
  roasted: 'sprites/products/roasted.png',
  friedPotato: 'sprites/products/friedPotato.png',
  mayo: 'sprites/products/mayo.png',
  salad: 'sprites/products/salad.png',
  stew: 'sprites/products/stew.png',
  friedFish: 'sprites/products/friedFish.png',
  fishVeg: 'sprites/products/fishVeg.png',
  pies: 'sprites/products/pies.png',
  henMix: 'sprites/products/henMix.png',
  cowMix: 'sprites/products/cowMix.png',
  pigMix: 'sprites/products/pigMix.png',
  goatMix: 'sprites/products/goatMix.png',
  flour: 'sprites/products/flour.png',
  bread: 'sprites/products/bread.png',
  pastry: 'sprites/products/pastry.png',
  croissant: 'sprites/products/croissant.png',
  curd: 'sprites/products/curd.png',
  cheese: 'sprites/products/cheese.png',
  butter: 'sprites/products/butter.png',
  soup: 'sprites/products/soup.png',
  juice: 'sprites/products/juice.png',
  jam: 'sprites/products/jam.png',
  preserves: 'sprites/products/preserves.png',
  cowFeed: 'sprites/products/cowFeed.png',
  sheepFeed: 'sprites/products/sheepFeed.png',
  goatFeed: 'sprites/products/goatFeed.png',
  meal: 'sprites/products/meal.png',
};
const SPRITE_IMAGES = Object.create(null);
for (const [name, src] of Object.entries({ ...CROP_FILES, ...ANIMAL_FILES, ...GROWTH_FILES, ...PRODUCT_FILES })) {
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
  if (PRODUCT_FILES[name]) return 32;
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

// Сад рисуется на собственной пиксельной сетке. Крона и салют
// используют один рисунок плода, значки других экранов не меняются.
const orchardFruit = {
  apple:  ['#a32626','#ed4533','#ff8761', ['....b.gg','..ggbgg..','.bb.b.bb.','b3322221b','b3w22221b','b2222211b','.b22211b.','.b11211b.','..bb.bb..']],
  pear:   ['#c97a19','#ffcd38','#fff080', ['.....bgg.','....bg...','...bb....','..b321b..','..b322b..','.b3w221b.','b3222221b','b2222211b','.bbbbbbb.']],
  cherry: ['#811738','#cf173a','#ff715b', ['...gggb..','..g..b...','....b.b..','...b..b..','.bb..bbb.','b32bb321b','b21bb211b','.bb..bbb.','.........']],
  plum:   ['#51276c','#9750be','#dc9af9', ['..gg.b...','....b....','...bbb...','..b332b..','.b3w221b.','.b32221b.','.b22211b.','..b211b..','...bbb...']],
  orange: ['#d65212','#ff9425','#ffd95a', ['.....gg..','...bbg...','..bbbbb..','.b33322b.','b3w22221b','b3222221b','b2222211b','.b21111b.','..bbbbb..']],
  peach:  ['#d0504f','#ff9583','#ffcf80', ['..gg..gg.','...gbgg..','.bbb.bbb.','b3321222b','b3w22121b','b3222121b','.b22211b.','..b211b..','...bbb...']]
};
function gardenStamp(ctx,x,y,rows,palette) {
  rows.forEach((row,j)=>{
    for (let i=0;i<row.length;i++) {
      if (row[i]==='.') continue;
      ctx.fillStyle=palette[row[i]];
      ctx.fillRect(x+i,y+j,1,1);
    }
  });
}
function drawOrchardFruit(ctx,key,x,y) {
  const [shade,skin,light,rows]=orchardFruit[key];
  gardenStamp(ctx,x,y,rows,{b:'#50262a',g:'#285330',w:'#fffde5',1:shade,2:skin,3:light});
}
function oval(ctx,x,y,w,h,color) {
  ctx.fillStyle=color;
  for (let dy=-h;dy<=h;dy++) {
    const r=Math.round(w*Math.sqrt(1-(dy/(h+0.25))**2));
    ctx.fillRect(x-r,y+dy,2*r+1,1);
  }
}
function drawOrchardTree(ctx,key,ripe) {
  ctx.clearRect(0,0,40,40);
  const wood=['#492b22','#814124','#b66731','#e69d4c','#ffda86'];
  oval(ctx,20,36,16,3,'#417537');
  if (!key) {
    oval(ctx,20,34,15,5,wood[0]);
    oval(ctx,20,33,14,5,wood[3]);
    oval(ctx,20,34,13,4,wood[2]);
    oval(ctx,20,33,9,3,wood[1]);
    gardenStamp(ctx,9,12,[
      '...0000000000000000...', '.00444444444444444400.', '.04333333000033333330.',
      '.03222220wwww02222210.', '043333330wwww033333210','032220000wwww000022210',
      '03220wwwwwwwwwwww02210','03220wwwwwwwwwwww02210','032220000wwww000022210',
      '.03222220wwww02222210.', '.03222220wwww02222210.', '.01111111000011111110.',
      '..000000000000000000..', '........032210........','........032210........',
      '........032210........', '........032210........','........032210........',
      '........032210........', '........021110........','........000000........'
    ],{...wood,w:'#fffae4'});
    return;
  }
  gardenStamp(ctx,9,21,[
    '0000...0000000....0000','03210..0322210...03210','032210.0322210..03210.',
    '.0322100322210.03210..','..03221232221003210...','...032223222112210....',
    '....0322322112210.....','.....03232211210......','......032211210.......',
    '.......0322210........','.......0321210........','......04321210........',
    '......032212210.......','.....0322212210.......','...00322122122100.....',
    '..0322110001122110....','..000000...0000000....'
  ],wood);
  const leaf = {
    apple:['#23442d','#29603c','#3e8b3c','#76b832','#b4d940'],
    pear:['#31462c','#477333','#70a42e','#a6ca39','#dce656'],
    plum:['#213d39','#225749','#357857','#55a457','#94cc5b'],
    cherry:['#273d30','#33603a','#528638','#8abb38','#d2dd55'],
    peach:['#284732','#337540','#59a53d','#8dcc46','#d1e663'],
    orange:['#203d31','#235d3b','#33873b','#60b434','#a5d944']
  }[key];
  const narrow = key==='pear' ? 3 : key==='plum' ? 1 : 0;
  const lobes=[[18,8,8],[26,10,7],[11+narrow,12,8],[30-narrow,17,8],
    [8+narrow,19,7],[15,21,8],[26,22,7],[20,15,8]];
  for (const [x,y,r] of lobes) oval(ctx,x,y,r+1,r,leaf[0]);
  for (const [x,y,r] of lobes) oval(ctx,x,y,r,r-1,leaf[1]);
  for (const [x,y,r] of lobes) {
    oval(ctx,x-1,y-2,r-1,r-3,leaf[2]);
    oval(ctx,x-2,y-4,r-3,2,leaf[3]);
    gardenStamp(ctx,x-5,y-6,['..44...33','44...33..','....2...2','..22..3..','.....33..'],leaf);
    gardenStamp(ctx,x-3,y+1,['..33...2','33...22.','....2...'],leaf);
  }
  for (const [x,y] of [[15,2],[5+narrow,10],[25-narrow,9],[12,17],[22,19]]) {
    if (ripe) drawOrchardFruit(ctx,key,x,y);
    else gardenStamp(ctx,x+3,y+4,['.w.','wYw','.w.'],PAL);
  }
}

function drawGrove(ctx) {
  let seed=93;
  const rand=n=>{ seed=(seed*16807)%2147483647; return seed%n; };
  const box=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
  box(0,0,180,204,'#92c94d');
  for (let i=0;i<170;i++)
    oval(ctx,rand(180),rand(204),4+rand(12),1+rand(5),['#87bf48','#9dd153','#a4d454'][rand(3)]);
  const leaves=['#294e3d','#34704a','#539348','#85b943','#b6d84e','#e3e76a'];
  for (let i=0;i<490;i++) {
    const x=rand(180),y=rand(204);
    gardenStamp(ctx,x,y,rand(4)?['4.3','33.']:['..2..','3.2.4','.332.'],leaves);
  }
  // Тропинка проходит между парами деревьев, ответвления ведут к посадкам.
  for (let y=0;y<204;y++) {
    const x=90+Math.round(6*Math.sin((y-10)/19)), r=6+rand(2)+Math.floor(y/64);
    box(x-r-2,y,r*2+4,1,'#b3b64c');
    box(x-r,y,2*r,1,'#dfad56');
    box(x-r+1,y,2*r-2,1,'#f1cb75');
    if (rand(3)) box(x-r+rand(r*2-2),y,2,1,rand(2)?'#ffde87':'#e6b964');
  }
  for (const y of [59,121,182]) {
    for (const dir of [-1,1]) {
      for (let i=0;i<6;i++) {
        const x=90+dir*(10+i*5), top=y-Math.round(i*i/5);
        oval(ctx,x,top,4,2,'#bda34d');
        oval(ctx,x,top-1,4,2,'#f6d582');
      }
    }
  }
  function shrub(x,y,r) {
    oval(ctx,x,y+1,r+1,r,leaves[0]);
    oval(ctx,x,y,r,r,leaves[1]);
    oval(ctx,x-1,y-2,r-1,r-2,leaves[2]);
    for(let i=0;i<r;i++)
      gardenStamp(ctx,x-r+rand(r*2-3),y-r+rand(r),['.44.','4333','..3.'],leaves);
  }
  for(let x=0;x<190;x+=10) if (x<81 || x>99) shrub(x,3,7+rand(5));
  for(let y=4;y<212;y+=9) {
    shrub(rand(5)-3,y,5+rand(7));
    shrub(180-rand(6),y,6+rand(6));
  }
  for (const [x,y] of [[13,13],[104,13],[6,198],[103,198]]) {
    const wood=['#5b3324','#985529','#c6803e','#f3ba64','#ffe097'];
    for (const dy of [-7,-2]) {
      box(x,y+dy,62,4,wood[0]);
      box(x,y+dy+1,62,1,wood[3]);
      box(x,y+dy+2,62,1,wood[2]);
    }
    for (let i=0;i<=60;i+=15) {
      gardenStamp(ctx,x+i-2,y-10,['..00..','.0440.','043330','032220','030120','032220',
        '032120','032120','030120','032120','032120','021110','000000'],wood);
    }
  }
  for (const [x,y] of [[13,20],[68,14],[114,18],[161,43],[18,68],[75,82],[109,61],[155,114],
    [22,124],[67,138],[108,148],[158,165],[17,187],[76,191],[113,193],[163,191]]) {
    for (let i=0;i<5;i++) {
      const petals=['#fff8df','#ffe158','#ff9160','#fff8df'][rand(4)];
      gardenStamp(ctx,x+rand(11)-5,y+rand(9)-4,['.p.','pYp','.p.','ghg'],{...PAL,p:petals});
    }
  }
}

// Пруд, 180 × 156. Блики на отдельном прозрачном слое.
function drawPond(ctx,glints) {
  let seed=71;
  const rand=n=>{ seed=seed*16807%2147483647; return seed%n; };
  const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  const stamp=(x,y,rows,palette)=>gardenStamp(ctx,x,y,rows,palette);
  const leaves=['#214b38','#346b3e','#52943f','#8fc644','#c8e753','#ffed82'];
  const wood=['#462a24','#844427','#b96331','#de9142','#f8bf61','#ffe498'];
  const water=['#276d82','#2d8d9f','#43adbd','#55c7cf','#8fe4dc','#d3ffed'];
  box(0,0,180,48,'#88d7eb');
  box(0,17,180,18,'#b1e6e9');
  for (const [x,y] of [[22,11],[103,17],[145,7]]) {
    oval(ctx,x,y,18,3,'#fff6d8');
    oval(ctx,x-5,y-3,7,5,'#fffbe6');
    oval(ctx,x+4,y-2,5,4,'#fffbe6');
    box(x-21,y+3,33,1,'#daefe4');
  }
  for (let x=0;x<205;x+=22) oval(ctx,x,39,34,10+rand(10),'#72b89e');
  for (let x=0;x<190;x+=12) oval(ctx,x,42,18,9+rand(7),'#489880');
  box(0,39,180,9,'#a8cd4c');
  box(0,46,180,3,'#a06335');
  box(0,45,180,2,'#e1bb58');
  function bush(x,y,r) {
    oval(ctx,x,y,r+1,r,leaves[0]);
    oval(ctx,x,y-1,r,r-1,leaves[1]);
    oval(ctx,x-1,y-2,r-1,r-2,leaves[2]);
    for (let i=0;i<r;i++) stamp(x-r+rand(r*2-2),y-r+rand(r),['.43','33.','..2'],leaves);
  }
  for (let x=1;x<180;x+=7) bush(x,37,4+rand(4));
  // Домик и изгородь на дальнем берегу.
  box(54,29,25,11,'#743826');
  box(55,30,13,9,'#ffde84');
  box(69,30,9,9,'#d68944');
  box(71,17,4,8,'#743826');
  for (let i=0;i<11;i++) {
    box(60-i,19+i,13+2*i,1,'#743826');
    box(61-i,19+i,11+2*i,1,i%3?'#d5462e':'#f47736');
    box(61-i,19+i,11,1,'#ff9641');
  }
  stamp(58,31,['00000','04340','03330','00000','02110','02110','02410','02110','00000'],wood);
  stamp(71,32,['00000','05050','00000','04040','00000'],wood);
  box(80,40,36,2,wood[2]);
  for(let x=80;x<118;x+=7) box(x,38,2,6,wood[1]);
  for (const [x,y,r] of [[10,25,17],[31,29,12],[44,34,8],[133,27,10],[153,23,14],[175,16,19]]) {
    box(x-2,y,5,44-y,wood[0]); box(x-1,y,2,44-y,wood[2]);
    for(const dx of [-1,1,0]) bush(x+dx*Math.floor(r*.6),y-(dx?0:Math.floor(r*.65)),r);
  }
  // Отражения берега и спокойные полосы воды.
  box(0,49,180,86,water[2]);
  for(let x=0;x<180;x+=2) {
    const depth=3+Math.round(Math.abs(x-90)/7)+rand(4);
    box(x,48,2,depth,'#338e91');
    box(x,48,2,Math.floor(depth*.6),'#327775');
    if(rand(3)) box(x,48,2,1,water[4]);
  }
  glints.clearRect(0,0,180,156);
  for(let i=0;i<220;i++) {
    const x=rand(180),y=50+rand(62);
    box(x,y,2+rand(12),1,water[1+rand(3)]);
    if (i%6===0 && (y<70 || (y<89 && x>38 && x<120))) {
      glints.fillStyle=water[5];
      glints.fillRect(x,y,2+rand(5),1);
      glints.fillRect(x+6,y-2,2,1);
    }
  }
  for(let i=0;i<24;i++) {
    const x=91+rand(31),y=54+rand(36);
    box(x,y,2+rand(5),1,water[3+rand(2)]);
  }
  for(const [x,y] of [[27,66],[57,76],[133,57],[94,82],[122,88],[150,70]]) {
    stamp(x,y,['..5..','44544','..5..'],water);
  }
  for(const [x,y,bloom] of [[14,74,0],[24,80,1],[37,83,0],[33,73,0],[136,86,1],[147,79,0],[157,87,0],[126,92,0],[44,102,1]]) {
    oval(ctx,x,y+1,7,3,water[0]);
    oval(ctx,x,y,6,2,leaves[2]);
    box(x-4,y-2,8,1,leaves[4]);box(x-5,y-1,3,1,leaves[3]);
    box(x+2,y,5,1,water[2]);
    if (bloom) stamp(x-5,y-7,['.....1....','..1.131.1.','..3113113.','.12333321.','..2334332.','...12221..'],
      ['#914562','#c84d6d','#ff93a0','#fff2dd','#ffca46']);
  }
  // Ближняя кромка берега и тропа.
  for(let x=0;x<180;x++) {
    const y=120-Math.round(21*((x-90)/90)**2+3*Math.sin(x/8))+rand(2);
    box(x,y-3,1,10,water[1]); box(x,y-1,1,4,water[4]);
    box(x,y,1,9,wood[1]); box(x,y+2,1,6,wood[3]);
    box(x,y+5,1,7,leaves[1]); box(x,y+7,1,55,leaves[3]);
  }
  for(let y=126;y<156;y++) {
    const x=85-Math.round((y-126)**2/55),r=12+rand(3);
    box(x-r-2,y,2*r+4,1,'#b5b54b');box(x-r,y,2*r,1,'#f1cb75');
    box(x-r+rand(2*r),y,3,1,'#dfad56');
  }
  for(let i=0;i<230;i++) {
    const x=rand(180),y=128+rand(28);
    if (x<51 || x>103) stamp(x,y,rand(6)?['2.4','.2.']:['.5.','555','2.2'],leaves);
  }
  for (const [x,y] of [[3,116],[16,121],[26,123],[43,126],[124,127],[148,122],[160,119],[176,116]]) {
    oval(ctx,x,y,12,3,leaves[1]);
    for(let i=0;i<12;i++) {
      const xx=x+rand(21)-10,h=8+rand(23);
      for(let j=0;j<h;j++) box(xx+Math.round((i%3-1)*j*j/120),y-j,2,1,leaves[1+i%3]);
      if(i%4===0) {
        box(xx,y-h-7,1,h+7,leaves[0]);
        stamp(xx-1,y-h-9,['.0.','030','032','032','021','021','010','.0.'],wood);
      }
    }
  }
  // Доски, шляпки гвоздей, сваи и ведёрко.
  oval(ctx,87,106,25,17,water[0]);
  for (let i=0;i<7;i++) {
    const x=68-i,y=91+i*6,w=36+2*i;
    box(x-1,y,w+2,8,wood[0]);box(x,y+1,w,5,wood[3]);
    box(x,y+1,w,1,wood[5]);box(x,y+5,w,1,wood[2]);
    for(let j=0;j<4;j++) box(x+rand(w-8),y+2+rand(3),2+rand(6),1,wood[2+rand(3)]);
    for (const dx of [5,w-6]) box(x+dx,y+3,1,1,wood[0]);
  }
  for(const [x,y] of [[67,87],[104,87],[62,119],[109,119]]) {
    box(x-4,y,9,13,wood[0]);box(x-3,y,7,12,wood[2]);box(x-2,y,2,11,wood[3]);
    oval(ctx,x,y,4,3,wood[0]);oval(ctx,x,y,3,2,wood[4]);box(x-1,y,3,1,wood[2]);
    box(x-4,y+6,9,2,wood[1]);box(x-4,y+6,7,1,wood[5]);
  }
  stamp(69,108,['..00000000..','.0333333330.','033000000330','002222222200','044444444440',
    '033333333330','.0433222210.','.0433222210.','.0433222210.','.0333222110.','..01111110..','...000000...'],
    ['#352933','#46627a','#6794a2','#9fcfd2','#ecf6dd']);
  // Удочка с изогнутым кончиком и красно-белый поплавок.
  for(let i=0;i<=37;i++) {
    const x=82+i,y=113-Math.round(2.7*i-.033*i*i);
    box(x-1,y-1,3,4,wood[0]);
  }
  for(let i=0;i<=37;i++) box(82+i,113-Math.round(2.7*i-.033*i*i),1,2,i<8?wood[2]:wood[4]);
  oval(ctx,89,101,4,4,wood[0]);oval(ctx,89,101,3,3,wood[3]);oval(ctx,89,101,1,1,wood[0]);
  box(119,59,1,16,water[5]);
  for (const [dx,dy,w] of [[-11,0,5],[6,0,5],[-5,2,10],[-3,4,7]]) box(119+dx,76+dy,w,1,water[5]);
  stamp(116,66,['...0...','...1...','...1...','..010..','.01210.','0121110','0111110','0333330','.03330.','..000..'],
    ['#572d27','#eb3523','#ffad64','#fff9de']);
}

const api = { PAL, SPRITES, drawSprite, drawSoil, spriteSize, drawGrove, drawOrchardTree, drawOrchardFruit, drawPond };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.FarmSprites = api;
else if (typeof globalThis !== 'undefined') globalThis.FarmSprites = api;
