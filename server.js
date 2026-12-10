/* Пиксельные спрайты «Весёлой фермы». Каждый спрайт — 16×16, символ = цвет из PAL. */
(function (root) {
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
      E, E, E, E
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
      E, E, E, E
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
      E, E, E, E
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
      E, E, E, E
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
      E, E, E, E
    ],
    down: [
      E, E, E, E, '.......w........', '......wwW.......', '.....wwwW.......', '....wwwwW.......', '...wwwwW........', '....wwW.........', '.....W..........', '....W...........', '...W............', E, E, E
    ],
    truffle: [
      E, E, E, E, E, '......tt........', '.....tktkt......', '....tkttktt.....', '....ttkttkt.....', '...tkttkttkt....', '...ttkttkttt....', '....tttkttt.....', '.....ttttt......', E, E, E
    ],
    goatmilk: [
      E, E, E, '......gg........', '......gg........', '......ww........', '.....wwww.......', '.....wwww.......', '.....wggW.......', '.....wggW.......', '.....wggW.......', '.....wwwW.......', '.....wwwW.......', E, E, E
    ],
    corn: [
      '................', '................', '.......h........', '......hhh.......', '.....YyYyY......', '....YyyyyY......', '....YyYyYy......', '....YyyyyY......', '....YyYyYy......', '.....YyyY.......', '.....gYYg.......', '......gg........', '......g.........', '................', '................', '................'
    ],
    eggplant: [
      '................', '................', '................', '.......gg.......', '......gGg.......', '......PPP.......', '.....PPQQP......', '....PPQQQPP.....', '....PQQQQQP.....', '....PQQQQQP.....', '....PPQQQPP.....', '.....PPPPP......', '......PPP.......', '................', '................', '................'
    ],
    sunflower: [
      '................', '.......y........', '.....y.y.y......', '......yyy.......', '.....yYYYy......', '....yYtttYy.....', '...yYtttttYy....', '....yYtttYy.....', '.....yYYYy......', '......yyy.......', '.....y.g.y......', '.......g........', '......hg........', '.......g........', '................', '................'
    ],
    rabbit: [
      '................', '................', '....W..W........', '....W..W........', '....Ww.Ww.......', '....wwww........', '...wwkwww.......', '...wwwwpp.......', '..Wwwwwww.......', '..wwwwwwww......', '..wwwwwwww......', '...wwwwww.......', '....W..W........', '................', '................', '................'
    ],
    pig: [
      '................', '................', '................', '...p......p.....', '...pppppppp.....', '..pppppppppp....', '..pkppppppqp....', '..pppppqqppp....', '..ppppqqqppp....', '..pppppppppp....', '...pppppppp.....', '...p......p.....', '...p......p.....', '................', '................', '................'
    ],
    goat: [
      '................', '................', '...N......N.....', '....N....N......', '....nnnnnn......', '...nnknnnn......', '...nnnnnnn......', '...Wnnnnnnn.....', '..nnnnnnnnnn....', '..nnnnnnnnnn....', '..nnnnnnnnnn....', '...nnnnnnnn.....', '...N......N.....', '...N......N.....', '................', '................'
    ]
  };

  /* Рисует спрайт на canvas-контексте в точке (x,y) с масштабом scale. */
  function drawSprite(ctx, name, x, y, scale, palOverride) {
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

  /* Грядка 16×16: сухая или политая земля с бороздами. */
  function drawSoil(ctx, x, y, scale, wet) {
    const c = wet
      ? { edge: '#3f2814', base: '#5f3d1e', furrow: '#4a2f16', light: '#75502a' }
      : { edge: '#5b3a29', base: '#8a5a2b', furrow: '#6e441f', light: '#a06c35' };
    ctx.fillStyle = c.edge;
    ctx.fillRect(x, y, 16 * scale, 16 * scale);
    ctx.fillStyle = c.base;
    ctx.fillRect(x + scale, y + scale, 14 * scale, 14 * scale);
    ctx.fillStyle = c.furrow;
    for (let ry = 3; ry <= 13; ry += 3) {
      ctx.fillRect(x + 2 * scale, y + ry * scale, 12 * scale, scale);
    }
    ctx.fillStyle = c.light;
    const dots = [[2, 2], [6, 5], [11, 2], [13, 8], [4, 11], [9, 14], [13, 12], [2, 8]];
    for (const [dx, dy] of dots) ctx.fillRect(x + dx * scale, y + dy * scale, scale, scale);
  }

  const api = { PAL, SPRITES, drawSprite, drawSoil };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.FarmSprites = api;
})(typeof window !== 'undefined' ? window : globalThis);
