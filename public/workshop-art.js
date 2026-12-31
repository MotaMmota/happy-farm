// Пиксельная сетка поляны 240×256, постройки 72×64, комнаты 192×84.
// Координаты целочисленные. Фон каждой сцены рисуется один раз.
const WorkshopArt=(()=>{
  const ink='#402633', deep='#69352b', wood='#a3512d', oak='#d5833c', honey='#ffc065',
    light='#ffe5a0', cream='#fff5d5', gold='#ffc32c', leaf='#568334';
  const red=['#712f3a','#a5382c','#d74e27','#f57938','#ffb04d'];
  const blue=['#27364c','#345078','#3c7c97','#5da6b6','#a4dfda'];
  const green=['#25433e','#236251','#36956a','#74bd5c','#bde176'];
  const timber=[ink,deep,wood,oak,honey];
  const steel=['#35354a','#646076','#8994a3','#bacdd1','#f4f6df'];
  const wheat=['#783923','#bb631c','#eb9124','#ffcb3e','#fff092'];
  const round=Math.round, sin=Math.sin, cos=Math.cos, turn=2*Math.PI;
  function tools(canvas){
    const c=canvas.getContext('2d');
    let seed=127;
    const rand=n=>(seed=seed*16807%2147483647)%n;
    function box(x,y,w,h,color){
      c.fillStyle=color;
      c.fillRect(round(x),round(y),round(w),round(h));
    }
    function oval(x,y,a,b,color){
      for(let j=-b;j<=b;j++){
        const w=round(a*Math.sqrt(1-(j/(b+.35))**2));
        box(x-w,y+j,w*2+1,1,color);
      }
    }
    function line(x,y,u,v,color,w=1){
      const n=Math.max(1,Math.ceil(Math.max(Math.abs(x-u),Math.abs(y-v))));
      for(let i=0;i<=n;i++) box(x+(u-x)*i/n,y+(v-y)*i/n,w,w,color);
    }
    function frame(x,y,w,h,fill,edge=ink){
      box(x,y,w,h,edge);box(x+1,y+1,w-2,h-2,fill);
    }
    // Брус со светлой кромкой и заклёпками.
    function beam(x,y,w,h,p=timber){
      frame(x,y,w,h,p[2],p[0]);
      box(x+1,y+1,w>h?w-2:1,w>h?1:h-2,p[4]);
      box(x+w-2,y+2,1,h-3,p[1]);box(x+2,y+h-2,w-3,1,p[1]);
      if(w>12) for(const i of [3,w-4])box(x+i,y+2,1,1,p[0]);
    }
    function barrel(x,y,r=6,h=14,p=timber,fill=p[1]){
      oval(x+1,y,r+1,2,'#43243566');
      frame(x-r,y-h,2*r+1,h,p[2],p[0]);
      box(x-r+2,y-h+1,2,h-2,p[3]);
      box(x+r-3,y-h+1,3,h-2,p[1]);
      for(let i=x-r+1;i<x+r;i+=4) box(i,y-h+2,1,h-3,p[1]);
      for(const j of [y-4,y-h+3]){
        box(x-r,j,2*r+1,2,ink); box(x-r+1,j,2*r-2,1,steel[2]);box(x-r+2,j,2,1,steel[4]);
      }
      oval(x,y-h,r,2,p[0]);oval(x,y-h,r-1,2,p[4]);oval(x,y-h,r-2,1,fill);
    }
    function sack(x,y,p=[ink,'#aa6541','#dda959','#ffdc90',cream]){
      oval(x,y-1,6,2,deep);
      oval(x,y-6,5,6,p[0]);oval(x,y-6,4,5,p[1]);oval(x-1,y-6,3,5,p[2]);
      oval(x-2,y-7,2,4,p[3]);box(x-3,y-9,1,4,p[4]);
      frame(x-3,y-15,7,4,p[3]);box(x-2,y-12,5,2,deep);
      line(x,y-4,x+2,y-7,p[1]);
    }
    function loaf(x,y){
      oval(x,y,5,3,deep);oval(x,y-1,4,2,oak);oval(x-1,y-2,3,1,honey);
      for(const i of [-2,1])line(x+i,y-3,x+i-1,y-1,cream);
    }
    function crate(x,y,goods){
      for(let i=0;i<4;i++){
        const u=x-6+i*4,v=y-7-i%2*2;
        if(goods==='bread') loaf(u,v);
        else if(goods==='sun'){
          box(u,v,1,5,leaf);oval(u,v-1,3,3,gold);oval(u,v-1,2,2,oak);oval(u,v-1,1,1,deep);
          box(u-2,v-3,2,1,light);
        }else{
          oval(u,v,2,2,['#ed4325','#78a72f','#ffb01c','#cd3444'][i]);box(u-1,v-1,1,1,light);box(u,v-3,2,1,leaf);
        }
      }
      frame(x-9,y-6,18,7,wood);box(x-8,y-5,16,1,honey);box(x-8,y-3,16,1,deep);
      for(const i of [-7,5])box(x+i,y-5,2,5,oak);
    }
    function can(x,y){
      barrel(x,y,5,11,steel);frame(x-3,y-16,7,5,steel[3]);
      box(x-4,y-15,9,1,steel[1]);box(x+1,y-15,2,4,steel[2]);
      box(x-4,y-9,2,7,cream);
    }
    function jar(x,y,color){
      frame(x-3,y-7,7,8,color);box(x-2,y-6,1,4,cream);box(x+1,y-5,1,4,'#60242955');
      box(x-2,y-9,5,2,ink);box(x-2,y-8,4,1,honey);
    }
    function sheaf(x,y){
      for(let i=-4;i<5;i++){
        line(x-round(i/2),y,x+i,y-12,wheat[1]);
        line(x+i,y-11,x+i*1.6,y-16+Math.abs(i),i%2?gold:light,2);
      }
      box(x-3,y-6,7,2,red[1]);box(x-2,y-6,3,1,red[3]);
    }
    function bricks(x,y,w,h,p=red){
      frame(x,y,w,h,p[1],p[0]);
      for(let j=1;j<h-2;j+=4)
        for(let i=1;i<w-2;i+=8){
          const u=i===1?i:i-(j%8===1?4:0);
          const n=Math.min(7,w-1-u);
          box(x+u,y+j,n,3,p[2+rand(2)]);box(x+u,y+j,n,1,p[4]);
        }
    }
    return {box,oval,line,frame,beam,barrel,sack,loaf,crate,can,jar,sheaf,bricks,rand};
  }
  function land(canvas,sites){
    const {box,oval,line,beam,rand}=tools(canvas);
    const greens=['#234735','#32683d','#478939','#71ae39','#a6cb3b','#d8e956'];
    const h=canvas.height, extra=h-256, cy=164+round(extra*.62);
    box(0,0,240,h,'#96cc50');
    for(let i=0;i<330;i++) oval(rand(240),rand(h),rand(13)+4,rand(6)+1,['#86bf48','#a3d455','#90c74b'][rand(3)]);
    for(let i=0;i<1350;i++){
      const x=rand(240),y=rand(h);
      box(x,y,2,1,'#73ae3d');box(x+2,y-1,1,1,'#c8e754');
      if(!rand(7)){
        box(x,y-2,1,3,leaf);box(x-1,y-3,3,2,[cream,'#ff9947','#fc6891','#fff167'][rand(4)]);
        box(x,y-3,1,1,gold);
      }
    }
    // Все тропинки выходят из одного пятачка. Общий контур под светлой засыпкой.
    for(const [d,color] of [[2,'#a5a642'],[1,'#da9a45'],[0,'#f4cb76']]){
      for(const {x,y} of [...sites,{x:120,y:h-51}]){
        const entrance=x===120;
        for(let i=0;i<=90;i++){
          const t=i/90;
          const u=120+(x-120)*t+sin(t*6)*(entrance?4:2);
          const v=cy+(y+56-cy)*t+sin(t*3)*((x-120)/21);
          const w=(entrance?9+round(3*t):5)+d;
          oval(u,v,w,w-2,color);
          if(!d && rand(3)===0)box(u+rand(8)-4,v,2,1,'#ffe596');
        }
        if(!entrance) oval(x,y+54,29+d,12+d,color);
      }
      oval(120,cy,18+d,12+d,color);
    }
    for(let i=0;i<110;i++){
      const x=105+rand(30),y=cy-9+rand(18);
      box(x,y,1+rand(3),1,rand(2)?'#ffdf85':'#e6b15e');
    }
    function bush(x,y,r){
      oval(x,y,r+1,r,greens[0]);oval(x,y-1,r,r,greens[1]);oval(x-1,y-2,r-1,r-2,greens[2]);
      for(let i=0;i<r*2;i++){
        const u=x-r+rand(r*2-3),v=y-r+rand(r);
        box(u,v,4,2,greens[3]);box(u+1,v-1,2,1,greens[4+rand(2)]);
      }
    }
    function tree(x,y){
      oval(x,y,17,5,'#38753a');beam(x-3,y-22,7,23);
      for(const [dx,dy,r] of [[0,20,14],[-10,22,10],[9,25,11],[-4,33,12],[4,38,9]]) bush(x+dx,y-dy,r);
    }
    function fence(x,y,n){
      for(const h of [3,8])beam(x,y+h,12*n,4);
      for(let i=0;i<=n;i++)beam(x+i*12-2,y,5,15);
    }
    for(let i=0;i<=240;i+=11) bush(i,rand(9)-3,9+rand(5));
    for(const x of [1,239]) for(let y=8;y<h;y+=11)bush(x,y,6+rand(6));
    for(const x of [10,146])fence(x,h-16,7);
    const top=round(extra*.2);
    fence(5,57+top,4);fence(186,57+top,4);
    for(const [x,y] of [[14,48],[38,31],[222,47],[234,77],[3,92],[7,195+round(extra*.76)],[238,190+round(extra*.76)],[2,h+2],[238,h+8]])tree(x,y);
    for(const [x,y] of [[83,cy-55],[151,cy-53],[84,cy+22],[155,cy+29],[39,65+top],[195,66+top],[21,h-8],[215,h-6]]){
      bush(x,y,7);bush(x+7,y+2,4);
      for(let i=0;i<6;i++)box(x-5+rand(12),y+rand(5),2,2,i%2?cream:'#ff7471');
    }
  }

  function outside(t,kind,locked){
    const {box,oval,line,beam,frame,barrel,sack,loaf,crate,can,jar,sheaf,bricks,rand}=t;
    oval(36,55,33,6,'#74401c66');
    function roof(x,y,w,h,peak,p){
      // Двускатная крыша. Боковой скат в тени, черепица идёт вразбежку.
      for(let j=0;j<=h;j++){
        const a=x+round((h-j)*peak/h),b=x+w-round((h-j)*(w-peak-11)/h);
        box(a-2,y+j,b-a+5,3,ink);
        const ridge=a+10;
        box(a,y+j,11,1,p[3]);
        box(ridge,y+j,b-ridge+1,1,p[j%4?2:1]);
        for(let i=0;i<11;i+=5)box(a+i,y+j,1,1,p[2]);
        for(let i=ridge+((j>>2)%2)*3;i<b;i+=6){
          box(i,y+j,1,1,p[1]);
          if(j%4===1)box(i+1,y+j,Math.min(4,b-i),1,p[3]);
        }
        box(a-1,y+j,2,1,p[4]);box(ridge,y+j,2,1,p[4]);
      }
      beam(x-2,y+h+1,w+5,4);
      box(x+peak-2,y-2,15,2,p[0]);box(x+peak,y-2,11,1,p[4]);
    }
    function door(x,y,w,h){
      frame(x,y,w,h,deep);box(x+1,y+1,w-2,2,honey);
      for(let j=2;j<w-2;j+=3)box(x+j,y+4,2,h-5,wood);
      box(x+2,y+h-5,w-4,2,ink);box(x+w-4,y+h-8,2,2,gold);
      beam(x-2,y+h-1,w+4,3);
    }
    function windowPane(x,y){
      frame(x,y,10,10,blue[2]);box(x+1,y+2,7,6,blue[4]);box(x+1,y+5,8,1,deep);
      box(x+4,y+1,1,8,deep);box(x+1,y+2,2,1,cream);beam(x-1,y+9,12,3);
    }
    function wall(x,y,w,h,p){
      frame(x,y,w,h,p[2]);box(x+1,y+1,w-9,h-2,p[3]);
      for(let j=3;j<h;j+=4){
        box(x+1,y+j,w-2,1,p[2]);box(x+2+rand(4),y+j-1,w-15,1,p[4]);
      }
      for(const i of [x,x+w-10,x+w-3])beam(i,y,4,h);
      beam(x-1,y+h-3,w+2,4);
    }
    const chalk=[ink,'#91583b','#d29a60','#f9d992',cream];
    const palette={mill:red,bakery:red,press:wheat,kitchen:green,dairy:blue,feed:timber}[kind];
    if(locked){
      bricks(10,48,53,8,steel);bricks(14,39,16,11);bricks(15,35,8,5);
      bricks(45,43,13,9);
      const apex=kind==='mill'?9:kind==='feed'?24:17;
      for(const x of [12,25,45,56])beam(x,29,4,22);
      beam(9,28,54,4);
      for(const x of [9,59]){
        line(x,29,33,apex,ink,4);line(x+1,29,34,apex+1,oak,2);
      }
      if(kind==='bakery')bricks(48,13,8,15);
      for(const x of [38,60])beam(x,21,4,34);
      line(40,25,60,45,deep,2);line(40,45,60,25,honey,2);
      beam(35,21,31,4);beam(35,40,31,4);
      for(let i=0;i<3;i++)beam(8+i*2,49+i*3,23,4);
      for(const x of [28,34])line(x,57,x+9,25,deep,2);
      for(let i=0;i<6;i++)line(29+i*1.5,53-i*5,35+i*1.5,53-i*5,honey);
      for(let i=0;i<6;i++)box(39+i*4,22,4,4,palette[2+i%2*2]);
      sack(58,58);
      if(kind==='press')crate(49,60,'sun');
      if(kind==='dairy')can(10,55);
      if(kind==='feed')sack(15,56);
      if(kind==='kitchen')crate(11,58,'fruit');
      return;
    }
    switch(kind){
      case 'mill':
        for(let y=21;y<=54;y++){
          const r=9+Math.floor((y-21)/5);
          box(35-r,y,r*2+2,1,ink);box(37-r,y,r*2-2,1,'#c48255');
          box(38-r,y,r+3,1,light);box(39-r,y,3,1,cream);
          if(!(y%3))box(41-r+rand(8),y,3,1,'#e1ac66');
        }
        roof(22,9,26,12,8,red);
        beam(16,36,39,5);door(29,41,12,14);
        for(let i=18;i<=51;i+=5)box(i,31,2,6,deep);
        box(17,31,38,1,honey);box(17,32,38,1,deep);
        sheaf(15,56);sheaf(9,56);sack(52,57);sack(60,59);
        for(let i=0;i<14;i++)box(18+rand(10),55+rand(4),2,1,i%2?gold:wood);
        break;
      case 'bakery':
        bricks(11,32,50,24);bricks(47,11,10,21);beam(45,9,14,4,red);
        roof(9,17,53,16,14,red);door(23,37,13,18);windowPane(42,38);
        frame(15,27,22,10,deep);loaf(24,32);loaf(29,32);
        crate(13,57,'bread');crate(51,58,'bread');sack(62,55);
        break;
      case 'press':
        wall(14,30,44,25,timber);roof(10,15,52,16,21,wheat);door(29,35,13,20);
        frame(17,37,10,10,deep);box(20,37,3,10,steel[2]);
        oval(36,26,7,7,deep);oval(36,26,6,6,gold);oval(36,26,4,4,wood);oval(35,25,2,2,deep);
        barrel(53,54,6,16);barrel(62,58,5,12,timber,gold);jar(45,58,gold);crate(16,57,'sun');
        break;
      case 'kitchen':
        bricks(18,12,8,18);wall(13,28,45,27,chalk);roof(9,16,52,13,26,green);
        windowPane(39,37);door(18,36,12,19);
        for(const x of [33,59])beam(x,37,4,19);
        for(let i=0;i<6;i++){
          const x=30+i*6;
          frame(x,32,7,8,i%2?cream:red[2]);box(x+1,39,5,2,i%2?light:red[1]);
        }
        crate(43,56,'fruit');crate(57,59,'fruit');jar(11,56,red[3]);
        break;
      case 'dairy':
        wall(7,35,52,20,[ink,steel[2],steel[3],cream,'#fff']);
        roof(6,23,55,12,20,blue);windowPane(12,40);
        wall(26,21,23,34,chalk);roof(23,11,28,13,9,blue);
        oval(37,31,5,5,blue[0]);oval(37,31,4,4,blue[3]);box(36,28,2,6,cream);box(34,30,6,2,cream);
        door(31,37,12,18);can(53,56);can(62,58);can(21,58);
        break;
      case 'feed':
        wall(10,27,39,28,timber);roof(8,15,42,14,11,red);
        frame(18,34,22,21,deep);
        for(const x of [18,29]){
          frame(x,34,11,21,wood);
          line(x+1,35,x+8,52,honey,2);line(x+8,35,x+1,52,honey,2);
        }
        beam(60,36,4,19);roof(43,30,20,7,1,timber);
        sack(11,55);sack(18,58);frame(43,45,17,10,oak);
        line(38,51,67,48,deep,2);sack(48,51);box(41,49,21,4,wood);
        for(const x of [45,58]){oval(x,55,4,4,ink);oval(x,55,2,2,honey);box(x,55,1,1,deep);}
    }
  }

  function inside(t,kind){
    const {box,oval,line,beam,frame,barrel,sack,loaf,crate,can,jar,sheaf,bricks,rand}=t;
    const wall=kind==='dairy'?['#79a8a2','#bee2c7','#f2f1ca']:
      kind==='kitchen'?['#a36b40','#dda454','#f2c578']:['#843c2e','#b45934','#d87c41'];
    box(0,0,192,84,wall[0]);
    for(let i=0;i<192;i+=8){
      box(i,0,7,60,wall[1]);box(i+1,0,1,60,wall[2]);
      for(let j=0;j<4;j++)box(i+rand(6),rand(50),1,rand(10),wall[0]);
    }
    for(let y=53;y<84;y+=6){
      box(0,y,192,6,deep);box(0,y+1,192,5,wood);box(0,y+1,192,1,oak);
      for(let i=0;i<14;i++)box(rand(192),y+rand(4)+1,rand(9)+2,1,i%2?oak:deep);
    }
    for(let i=-5;i<=5;i++)line(96+i*24,53,96+i*35,84,deep);
    beam(0,45,192,8);
    for(const x of [1,54,126,184])beam(x,0,8,56);
    beam(0,-2,192,10);
    for(const x of [4,185]){
      const u=x<10?24:165;
      line(x,22,u,4,deep,5);line(x+1,22,u+1,4,oak,3);
    }
    function windowView(x){
      frame(x-2,11,38,33,deep);frame(x,12,34,29,blue[4]);
      oval(x+24,18,4,4,cream);box(x+2,21,15,2,cream);
      oval(x+11,31,10,5,'#88bd77');oval(x+21,32,11,6,'#609858');
      box(x+1,32,32,8,'#bada53');
      for(const i of [6,12,27]){
        box(x+i,28,2,9,wood);oval(x+i,28,4,5,leaf);oval(x+i-1,26,3,3,'#9cc832');
      }
      beam(x+15,12,4,30);beam(x-4,40,42,5);box(x,23,34,2,deep);
      for(let y=0;y<35;y++)box(x-1+y,24+y,30,1,'#fff79724');
      for(let i=0;i<17;i++)box(x+rand(35),45+rand(14),1,1,light);
    }
    function table(x,y,w){
      oval(x+round(w/2),y+13,round(w/2),3,'#48233588');
      for(const i of [x+3,x+w-9])beam(i,y,6,15);
      beam(x+1,y+2,w-2,6);beam(x,y-4,w,8);
      box(x+2,y-2,w-5,1,oak);box(x+3,y,w-6,1,honey);
    }
    function shelf(x,y,w){
      for(const i of [x+4,x+w-9])beam(i,y,5,8);
      beam(x,y,w,5);
    }
    function cheese(x,y,r){
      frame(x-r,y-7,r*2+1,8,oak);
      oval(x,y-7,r,3,deep);oval(x,y-7,r-1,2,gold);
      box(x-r+1,y-5,r+2,5,gold);box(x-r+2,y-8,r,1,light);
      for(const i of [-4,0,4])box(x+i,y-4+(i?0:1),2,2,wood);
    }
    function oven(x){
      bricks(x+9,0,26,30);bricks(x,20,45,44);beam(x-2,18,49,6,timber);
      oval(x+22,43,17,15,deep);oval(x+22,44,14,13,ink);
      box(x+8,42,29,12,ink);beam(x-3,54,51,6,steel);
      for(let i=0;i<4;i++)beam(x+9+i*6,49-i%2*3,11,5);
      for(let i=0;i<9;i++){
        const a=i*Math.PI/8;
        frame(x+19+16*cos(a),40-14*sin(a),6,6,i%2?oak:honey,deep);
      }
    }
    const left=kind==='bakery'||kind==='press'||kind==='feed';
    windowView(left?15:142);
    const sx=left?138:12;
    shelf(sx,24,41);shelf(sx,40,41);
    for(let j=0;j<2;j++){
      const y=23+j*16;
      if(kind==='dairy'){cheese(sx+10,y,8);cheese(sx+29,y,9);}
      else if(kind==='bakery')for(let i=0;i<3;i++){loaf(sx+7+i*13,y-3);loaf(sx+9+i*12,y-7);}
      else for(let i=0;i<4;i++)jar(sx+5+10*i,y,[gold,green[3],red[3],cream][(i+j)%4]);
    }
    // Фонарь на балке
    const lx=left?57:131;
    line(lx,5,lx,16,ink);frame(lx-4,15,9,11,oak);box(lx-2,16,5,8,gold);box(lx-1,18,2,5,cream);
    beam(lx-5,12,11,4,steel);
    oval(95,68,42,7,'#3b1b2b88');
    switch(kind){
      case 'mill':
        for(const x of [65,117])beam(x,7,9,57);
        beam(60,12,72,8);beam(93,1,7,46);
        for(let i=0;i<16;i++)box(73+i,21+i,46-2*i,1,[deep,wood,oak,wood][i%4]);
        oval(96,22,22,4,ink);oval(96,22,20,3,gold);
        for(let i=0;i<24;i++)box(80+rand(32),20+rand(5),2,1,i%2?cream:oak);
        barrel(96,68,28,14,steel);beam(61,64,70,6);
        for(const x of [12,26,41])barrel(x,64,8,16,timber,gold);
        sheaf(19,77);sheaf(29,78);sack(45,76);sack(55,78);
        table(138,53,43);sack(145,49);sack(157,50);barrel(158,76,13,16,timber,cream);
        break;
      case 'bakery':
        oven(82);barrel(13,65,8,17);sack(26,66);
        table(24,62,54);oval(48,55,14,4,light);oval(46,53,10,4,cream);
        line(51,48,72,55,deep,3);line(55,48,67,52,honey,5);
        table(136,58,47);crate(149,54,'bread');crate(169,55,'bread');
        crate(155,76,'bread');crate(174,74,'bread');sack(17,77);
        break;
      case 'press':
        for(const x of [69,116])beam(x,9,9,57);
        beam(64,12,66,9);beam(64,54,66,7);
        barrel(97,55,17,12,timber,ink);beam(78,51,38,5);
        barrel(97,76,10,7,timber,gold);barrel(148,68,11,20);barrel(172,73,12,24,timber,gold);
        table(10,58,44);crate(24,54,'sun');jar(43,54,gold);sack(20,77);
        barrel(45,74,11,12,timber,ink);
        for(let i=0;i<30;i++)box(36+rand(18),60+rand(5),1,2,i%2?steel[2]:ink);
        break;
      case 'kitchen':
        oven(68);beam(65,36,51,5,steel);
        oval(90,31,16,10,ink);oval(90,30,14,9,steel[1]);
        frame(71,24,39,4,steel[2]);oval(90,24,15,4,ink);oval(90,24,13,2,red[3]);
        box(79,29,2,5,steel[3]);box(82,31,2,4,steel[3]);
        table(10,60,50);crate(20,57,'fruit');jar(37,56,red[2]);jar(46,56,leaf);
        table(134,59,48);crate(150,55,'fruit');
        for(let i=0;i<4;i++)oval(170,55-i*2,8,2,i%2?cream:blue[3]);
        for(const x of [119,130]){
          beam(x,29,4,14,steel);oval(x+2,45,6,6,ink);oval(x+2,45,4,4,steel[1]);
        }
        crate(141,75,'fruit');barrel(33,76,8,11);
        break;
      case 'dairy':
        table(11,60,44);cheese(23,56,10);cheese(44,55,8);
        for(const x of [17,29,41])can(x,76);
        barrel(93,68,27,26,steel,cream);oval(93,42,24,5,steel[0]);oval(93,43,23,4,cream);
        beam(88,10,10,22,blue);beam(79,11,29,7,blue);
        table(134,58,48);barrel(146,54,8,10,timber,cream);barrel(167,54,8,10,timber,cream);
        cheese(150,75,12);cheese(151,66,11);can(177,74);
        break;
      case 'feed':
        table(65,58,65);barrel(97,58,26,25,blue,gold);
        oval(97,33,24,6,ink);oval(97,34,23,5,wheat[2]);
        beam(92,6,10,17,steel);beam(80,10,34,8,timber);
        frame(87,48,21,12,steel[1]);frame(91,52,13,8,ink);
        barrel(97,77,12,11,timber,gold);
        for(const x of [13,26,39,52]){sack(x,60);sack(x+5,73);}
        barrel(152,64,10,18,timber,gold);sheaf(168,72);sack(178,76);sack(147,75);
        break;
    }
  }

  function motion(t,kind,room,busy,time){
    const {box,oval,line,frame,beam}=t;
    const a=busy?time*turn:0;
    function smoke(x,y,color){
      if(!busy)return;
      for(let i=0;i<3;i++){
        const f=(time*.57+i/3)%1;
        oval(x+sin(f*7)*2+f*3,y-f*(room?15:10),1+round(f*2),1+round(f),color);
      }
    }
    function churn(x,y,rx,ry){
      const dx=rx*cos(a*.48),dy=ry*sin(a*.48);
      for(const s of [-1,1]){
        line(x,y,x+s*dx,y+s*dy,deep,2);frame(x+s*dx-2,y+s*dy-1,5,4,oak);
      }
      beam(x-2,y-17,5,18,steel);box(x-1,y-2,3,2,light);
    }
    if(!room){
      if(kind==='mill'){
        // Поворачиваем решётку по целым пикселям, без сглаживания краёв.
        for(let i=0;i<4;i++){
          const b=.75+i*turn/4+a/12;
          const point=(r,w)=>[35+r*cos(b)-w*sin(b),26+r*sin(b)+w*cos(b)];
          line(...point(0,-1),...point(24,-1),ink,3);
          line(...point(0,0),...point(24,0),honey);
          for(let j=7;j<24;j++){
            line(...point(j,1),...point(j,6),j%5===3?wood:cream);
          }
          for(const j of [7,24])line(...point(j,1),...point(j,6),deep);
          line(...point(7,6),...point(24,6),ink);
        }
        oval(36,27,5,5,ink);oval(36,26,4,4,oak);oval(36,26,2,2,honey);
      }
      if(kind==='bakery'){
        smoke(52,8,'#fff6dfcc');
        if(busy)box(43,39,7,7,sin(a)>0?'#ffde598f':'#ffaf319f');
      }
      if(kind==='kitchen')smoke(21,11,'#ffffffcd');
      if(kind==='press'){
        beam(16,39+2*sin(a*.6),12,4,steel);
        if(busy)box(21,44+(time*7)%5,2,2,gold);
      }
      if(kind==='dairy' && busy){
        oval(37,31,4,4,blue[3]);
        for(let i=0;i<4;i++)line(37,31,37+3*cos(a*.4+i*turn/4),31+3*sin(a*.4+i*turn/4),cream);
      }
      if(kind==='feed')smoke(49,39,'#ffec92c2');
      return;
    }
    if(kind==='mill'){
      frame(68,45,57,11,steel[1]);
      oval(96,53,28,5,ink);oval(96,52,27,5,steel[2]);
      oval(96,46,28,6,ink);oval(96,46,27,5,steel[3]);
      for(let i=0;i<12;i++){
        const b=i*turn/12+a*.21;
        line(96+6*cos(b),46+sin(b),96+26*cos(b),46+5*sin(b),steel[2]);
        if(sin(b)>0)box(96+26*cos(b),47+5*sin(b),2,5,steel[1]);
      }
      beam(93,37,7,11);
    }
    if(kind==='press'){
      const y=31+4*sin(a*.54);
      beam(93,20,7,y-18,steel);beam(78,y,38,7);
      if(busy)oval(97,60+(time*8)%9,1,2,gold);
    }
    if(kind==='dairy')churn(93,42,18,3);
    if(kind==='feed'){
      churn(97,33,18,4);smoke(109,30,'#ffe187a3');
      if(busy)for(let i=0;i<5;i++)box(94+i*2,58+((i*3+time*16)%10),1,2,gold);
    }
    if(kind==='kitchen')smoke(91,22,'#fff6ddca');
    if((kind==='bakery'||kind==='kitchen') && busy){
      const x=kind==='bakery'?104:90;
      oval(x,47,19,14,'#ff792e40');
      for(let i=-2;i<=2;i++){
        const h=round((kind==='bakery'?7:4)+2*sin(a*1.7+i*2));
        oval(x+i*4,50-h/2,3,h,red[3]);oval(x+i*4,50-h/3,2,round(h*.6),gold);
      }
      if(kind==='bakery')smoke(118,39,'#fff6dd66');
    }
  }
  function paint(scenes){
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const moving=[];
    for(const s of scenes){
      const {canvas,kind,room,locked}=s;
      const t=tools(canvas);
      if(room)inside(t,kind);else outside(t,kind,locked);
      if(locked)continue;
      if(s.until<=Date.now()){motion(t,kind,room,false,0);continue;}
      const still=canvas.cloneNode();
      still.getContext('2d').drawImage(canvas,0,0);
      moving.push(time=>{
        const c=canvas.getContext('2d');
        c.clearRect(0,0,canvas.width,canvas.height);
        c.drawImage(still,0,0);
        const busy=s.until>Date.now();
        motion(t,kind,room,busy,time);
        return busy;
      });
    }
    let id;
    function draw(){
      clearTimeout(id);
      if(document.hidden)return;
      const time=reduced.matches?0:performance.now()/1000;
      let active=false;
      for(const frame of moving)if(frame(time))active=true;
      if(active && !reduced.matches)id=setTimeout(draw,100);
    }
    if(!moving.length)return ()=>{};
    reduced.addEventListener('change',draw);
    document.addEventListener('visibilitychange',draw);
    draw();
    return ()=>{
      clearTimeout(id);
      reduced.removeEventListener('change',draw);
      document.removeEventListener('visibilitychange',draw);
    };
  }
  return {land,paint};
})();
