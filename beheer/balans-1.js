// Archived renderer for the balans-1 grid. Units match the 520 × 300 world of In balans.
function dailyIndex(seed){
  const y=Math.floor(seed/10000),m=Math.floor(seed/100)%100,d=seed%100;
  return (Date.UTC(y,m-1,d)-Date.UTC(2026,11,17))/86400000;
}
function cycle(n,length){return ((n%length)+length)%length;}
function random(seed) {
  let state = seed >>> 0;
  return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
}
function bounds(points) {
  const x = points.map(p => p.x), y = points.map(p => p.y);
  return { left: Math.min(...x), right: Math.max(...x), top: Math.min(...y), bottom: Math.max(...y) };
}
function moments(poly) {
  let twice = 0, x = 0, y = 0;
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length], cross = a.x * b.y - b.x * a.y;
    twice += cross; x += (a.x + b.x) * cross; y += (a.y + b.y) * cross;
  });
  return { area: Math.abs(twice / 2), x: twice ? x / (3 * twice) : 0, y: twice ? y / (3 * twice) : 0 };
}
function drawPath(c, poly) {
  c.beginPath();
  poly.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y));
  c.closePath();
}
const pt = (x, y) => ({x, y});
function curvedPath(start, curves) {
  const list = [pt(...start)];
  for (const [ax, ay, bx, by, ex, ey] of curves) {
    const s = list[list.length - 1];
    for (let k = 1; k <= 14; k++) {
      const t = k / 14, u = 1 - t;
      list.push(pt(u*u*u*s.x + 3*u*u*t*ax + 3*u*t*t*bx + t*t*t*ex, u*u*u*s.y + 3*u*u*t*ay + 3*u*t*t*by + t*t*t*ey));
    }
  }
  return list;
}
function outline(kind, rng) {
  if(kind==='pizza')return curvedPath([-97,-61],[
    [-67,-88,49,-97,103,-55],[109,-51,108,-46,101,-40],[79,-12,32,55,9,91],
    [6,97,1,98,-3,90],[-32,44,-69,-10,-101,-47],[-107,-54,-104,-58,-97,-61]
  ]);
  if(kind==='speculaas'){
    const points=[];
    for(let i=0;i<180;i++){
      const t=i*Math.PI/90,x=Math.cos(t),y=Math.sin(t),edge=1+.022*Math.cos(24*t);
      points.push(pt(106*Math.sign(x)*Math.abs(x)**.48*edge,65*Math.sign(y)*Math.abs(y)**.48*edge));
    }
    return points;
  }
  if(kind==='fish')return curvedPath([-71,-9],[
    [-44,-55,19,-66,66,-37],[88,-25,107,-7,112,0],[94,20,71,41,38,48],
    [3,65,-46,53,-70,17],[-79,21,-102,39,-115,43],[-112,14,-99,-2,-114,-41],[-97,-35,-82,-18,-71,-9]
  ]);
  if(kind==='whale')return curvedPath([-103,-9],[
    [-107,-52,-66,-69,-26,-58],[23,-55,41,-14,68,0],[72,-19,76,-40,103,-48],
    [106,-23,98,-10,87,-2],[103,-11,119,-8,127,-2],[122,14,103,23,78,22],
    [47,54,9,64,-38,55],[-79,49,-111,28,-103,-9]
  ]);
  if(kind==='cat')return curvedPath([-88,57],[
    [-92,26,-67,6,-41,6],[-37,-9,-28,-26,-18,-39],[-30,-53,-31,-70,-27,-91],
    [-15,-87,-7,-75,-1,-69],[9,-72,22,-71,33,-65],[44,-73,54,-83,59,-87],
    [64,-65,60,-52,55,-38],[67,-12,49,1,31,7],[37,25,30,43,41,54],
    [56,57,65,58,66,66],[46,75,-5,68,-39,70],[-75,80,-104,73,-117,50],
    [-130,23,-119,2,-109,6],[-99,11,-112,27,-104,43],[-101,52,-95,56,-88,57]
  ]);
  if(kind==='pear')return curvedPath([-4,-73],[
    [-6,-91,3,-101,10,-108],[15,-111,20,-105,16,-99],[8,-90,7,-82,8,-73],
    [31,-72,30,-44,38,-24],[44,-8,71,14,72,43],[74,79,44,96,7,93],
    [-25,98,-61,86,-70,56],[-83,22,-53,-4,-42,-23],[-30,-43,-34,-72,-4,-73]
  ]);
  if (kind === 'pastry') {
    const inset = rng()*9;
    return curvedPath([-121,-55],[
      [-90,-57,75,-58,101,-56],[99,-47,107,-39,118,-39],[110,-33,115,-20,125,-20],
      [119,-11,123,-4,128,-2],[127,12,126,37,126,51],[100,55,-86,56,-121,55],
      [-128,54,-129,51,-128,44],[-127,12,-130,-28,-128,-49],[-128,-53,-126,-55,-121,-55]
    ]).map(p => pt(p.x - (p.x>90 && p.y<0 ? inset*(1+p.y/60) : 0),p.y));
  }
  if (kind === 'pancake') {
    const phase=rng()*6, h=rng()*6;
    return Array.from({length:168},(_,i)=>{
      const t=i*Math.PI/84, r=1+.051*Math.sin(t*3+phase)+.028*Math.cos(t*7+h)+.012*Math.sin(13*t);
      return pt(114*r*Math.cos(t),79*r*Math.sin(t));
    });
  }
  if (kind === 'toast') return curvedPath([-76,77],[
    [-87,76,-93,64,-89,48],[-86,19,-89,-2,-91,-20],[-110,-27,-110,-49,-98,-62],
    [-83,-83,-50,-85,-34,-83],[-12,-94,8,-91,24,-84],[45,-89,78,-78,91,-63],
    [110,-42,102,-27,85,-19],[83,-1,88,41,85,62],[83,75,71,78,59,77],
    [26,76,-40,78,-76,77]
  ]);
  if (kind === 'rabbit') return curvedPath([-105,54],[
    [-121,54,-126,42,-120,34],[-117,29,-112,27,-106,29],[-109,-2,-87,-28,-59,-36],
    [-38,-43,-20,-39,-3,-34],[5,-45,15,-58,24,-62],[12,-80,-4,-123,5,-129],
    [14,-138,40,-99,48,-75],[49,-98,50,-132,60,-131],[75,-129,72,-85,64,-61],
    [77,-58,84,-47,88,-39],[95,-31,109,-29,107,-19],[106,-8,95,-3,81,-2],
    [77,18,61,34,51,43],[64,47,73,53,70,59],[68,65,41,67,22,62],
    [4,68,-23,67,-42,64],[-57,70,-88,70,-99,63],[-104,61,-106,57,-105,54]
  ]);
  return curvedPath([-116,-11],[
    [-102,-7,-91,3,-73,2],[-48,-13,-16,-15,6,-6],[13,-14,19,-25,19,-38],
    [15,-57,23,-75,42,-80],[60,-85,78,-78,85,-63],[91,-58,88,-52,92,-49],
    [105,-47,119,-48,122,-42],[120,-33,107,-28,87,-27],[79,-9,73,0,66,8],
    [63,28,47,53,18,61],[-15,71,-49,66,-74,50],[-94,38,-107,13,-116,-11]
  ]);
}

const woodenShapes=[['rabbit','Houten konijn'],['whale','Houten walvis'],['cat','Houten kat'],['duck','Houten eend'],['pear','Houten peer'],['fish','Houten vis']];
function makeRound([kind,name],mode,dateSeed,offset) {
  const seed=dateSeed+(mode==='cut'?1:2)*13791,rng=random(seed);
  let local=outline(kind,rng);
  if(offset!==0){
    const warp=random(Math.imul(seed,2246822507)),phase=warp()*Math.PI*2;
    const bend=(warp()-.5)*.24,taper=(warp()-.5)*.32;
    local=local.map(p=>pt(p.x*(1+taper*p.y/100)+7*Math.sin(p.y/44+phase),p.y+bend*p.x*p.x/105+4*Math.sin(p.x/41-phase)));
  }
  const b=bounds(local);
  const scale = mode==='balance' ? 1.07 : kind==='pastry' ? 1.2 : 1.11;
  const sx = scale * (.96+rng()*.08) * (mode==='balance' && rng()<.5 ? -1 : 1);
  const sy = scale * (.96+rng()*.08);
  const angle = (kind==='pastry' ? -.13 : kind==='toast' ? .08 : 0) + (rng()-.5)*.24;
  const cos=Math.cos(angle), sin=Math.sin(angle), cx=(b.left+b.right)/2, cy=(b.top+b.bottom)/2;
  const m = [cos*sx,sin*sx,-sin*sy,cos*sy,0,0];
  m[4] = -m[0]*cx-m[2]*cy; m[5] = -m[1]*cx-m[3]*cy;
  const poly = local.map(p=>pt(m[0]*p.x+m[2]*p.y+m[4],m[1]*p.x+m[3]*p.y+m[5]));
  const box = bounds(poly);
  return { kind,name,mode,seed,local,poly,m,box,center:moments(poly),size:Math.max(box.right-box.left,box.bottom-box.top) };
}
function trace(c, pts, fill, stroke, width=1) {
  drawPath(c,pts);
  c.fillStyle=fill; c.fill();
  if (stroke) {c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
function stroke(c,x,y,xx,yy,color,w=1) {
  c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function oval(c,x,y,rx,ry,angle,color) {
  c.beginPath();c.ellipse(x,y,rx,ry,angle,0,2*Math.PI);c.fillStyle=color;c.fill();
}
function paint(c,r) {
  c.save();c.transform(...r.m);c.lineJoin='round';c.lineCap='round';
  const rng=random(r.seed+84), local=r.local, wood=r.mode==='balance';
  const pastry=r.kind==='pastry', pancake=r.kind==='pancake';
  const depth=pastry?11:wood?5:4;
  c.save();c.translate(2,depth+4);trace(c,local,'#57422335');c.restore();
  for(let y=depth;y>=1;y--) {
    c.save();c.translate(0,y);
    trace(c,local,wood?'#98613c':pastry?(y>8?'#be7a36':y>3?'#ffe9a7':'#ce8a46'):pancake?'#bd782d':'#95582f',y===depth?'#513f2d':null,1.3);
    c.restore();
  }
  const base=wood?'#ddb078':pastry?'#ed91aa':pancake?'#e7aa54':r.kind==='pizza'?'#f3c26b':r.kind==='speculaas'?'#bb8052':'#f1cb88';
  trace(c,local,base,'#624630',1.8);
  c.save();drawPath(c,local);c.clip();
  if(wood) {
    for(let i=0;i<75;i++) {
      const y=-145+i*3.1+rng()*2;
      c.beginPath();c.moveTo(-145,y);
      c.bezierCurveTo(-52,y-20+rng()*18,16,y+18+rng()*14,147,y-9);
      c.strokeStyle=i%4===0?'#97643d68':'#f9d99d88';c.lineWidth=.6+rng();c.stroke();
    }
    for(let i=0;i<5;i++){
      c.beginPath();c.ellipse(-54,24,7+i*5,1.8+i*1.6,.06,0,Math.PI*2);c.strokeStyle='#9b673b70';c.lineWidth=.7;c.stroke();
    }
  } else if(pastry) {
    c.strokeStyle='#f9b9c9';c.lineWidth=5;c.stroke();
    for(let i=0;i<110;i++){
      const x=-130+rng()*260,y=-59+rng()*118;
      stroke(c,x,y,x+2+rng()*14,y-.3-rng()*1.5,i%3?'#f7b2c2aa':'#d96f9160',.6+rng()*1.1);
    }
    for(let i=0;i<5;i++){
      const x=-121+i*49, y=-46+rng()*5;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+12,y-2,x+29,y-1);
      c.strokeStyle='#ffe2e6ae';c.lineWidth=2;c.stroke();
    }
  } else if(r.kind==='pizza'){
    c.lineWidth=7;c.strokeStyle='#c88a4a';c.stroke();
    c.beginPath();c.moveTo(-106,-55);c.quadraticCurveTo(-3,-102,105,-56);c.strokeStyle='#bc8047';c.lineWidth=13;c.stroke();
    for(const [x,y] of [[-54,-37],[17,-41],[4,25],[57,-31],[-21,-8]]){
      oval(c,x,y,12,11,.2,'#bb5d44');oval(c,x-3,y-3,3,1.8,.4,'#da8560');
    }
    for(let n=0;n<65;n++){const x=rng()*190-95,y=rng()*160-78;stroke(c,x,y,x+2,y+2,'#7c814a',1.2);}
  } else if(r.kind==='speculaas'){
    c.lineWidth=8;c.strokeStyle='#9f6941';c.stroke();
    c.lineWidth=3;c.strokeStyle='#d49b69';
    const mill=new Path2D('M -23 36 L -16 -2 L 5 -2 L 13 36 Z M -6 -10 L 25 -38 L 32 -31 L 2 -4 Z M -9 -6 L -37 -30 L -43 -23 L -17 0 Z M -4 0 L 22 24 L 29 18 L 5 -6 Z M -13 0 L -38 22 L -32 28 L -5 5 Z');
    c.stroke(mill);
  } else {
    c.lineWidth=pancake?7:13;c.strokeStyle=pancake?'#c88038':'#bf824e';c.stroke();
    for(let i=0;i<(pancake?530:470);i++){
      const x=-120+rng()*240,y=-98+rng()*196,rad=rng();
      oval(c,x,y,.5+rad*(pancake?4.7:2.5),.35+rad*(pancake?2.7:1.55),rng()*3,
        i%3?(pancake?'#b66f3659':'#b17f4b65'):'#ffe3a980');
    }
    if(pancake)for(let i=0;i<85;i++){
      const x=-100+rng()*200,y=-74+rng()*148;oval(c,x,y,2+rng()*7,1+rng()*4,rng()*3,'#9b522329');
    }
  }
  for(let i=0;i<340;i++){
    const x=-128+rng()*256,y=-135+rng()*223;oval(c,x,y,.25+rng()*.5,.25+rng()*.4,0,i%2?'#fff5cd80':'#63462c41');
  }
  c.restore();c.restore();
}
