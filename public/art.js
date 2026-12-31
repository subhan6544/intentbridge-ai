// A small set of interface icons. All paths are constant application assets.
const paths = {
  pen:'M14 5l5 5M4 20l5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L5 15Z',
  check:'M8 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M9 10l4 4 8-10',
  bookmark:'M5 4q0-1 1-1h12q1 0 1 1v17l-7-5-7 5Z',
  layers:'M2 7l10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  shield:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5Zm-4 9 3 3 5-5',
  plus:'M5 12h14M12 5v14', x:'M6 6l12 12M6 18 18 6',
  tick:'M4 12l5 5L20 6', arrow:'M4 12h16m-6-6 6 6-6 6',
  sliders:'M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  copy:'M10 8h9q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2v-9q0-2 2-2ZM15 5q0-2-2-2H5q-2 0-2 2v8q0 2 2 2',
  download:'M12 3v12M7 10l5 5 5-5M4 16v4h16v-4',
  expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  spark:'M10 4l2.5 7L19 13l-6.5 2L10 22l-2.5-7L1 13l6.5-2ZM19 1v6m-3-3h6',
  trash:'M3 6h18M5 6l1 15h12l1-15m-10 0V3h6v3m-5 4v7m4-7v7',
  github:'M12 1a11 11 0 0 0-3.5 21.4c.6.1.8-.3.8-.6v-2.2c-3.2.7-3.9-1.4-3.9-1.4-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.1.1 1.7 1.2 1.7 1.2 1 1.8 2.6 1.3 3.3 1 .1-.7.4-1.2.7-1.5-2.5-.3-5.1-1.3-5.1-5.6 0-1.2.4-2.2 1.1-3-.1-.3-.5-1.5.1-3 0 0 .9-.3 3.1 1.1a11 11 0 0 1 5.7 0C17 4.6 18 4.9 18 4.9c.6 1.5.2 2.7.1 3 .7.8 1.1 1.8 1.1 3 0 4.3-2.6 5.3-5.1 5.6.4.4.8 1.1.8 2.1v3.2c0 .3.2.7.8.6A11 11 0 0 0 12 1Z'
};

export function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  const path = document.createElementNS(ns,'path');
  path.setAttribute('d',paths[name]);
  path.setAttribute('fill',name === 'github' ? 'currentColor' : 'none');
  path.setAttribute('stroke',name === 'github' ? 'none' : 'currentColor');
  path.setAttribute('stroke-width','1.8');
  path.setAttribute('stroke-linecap','round');
  path.setAttribute('stroke-linejoin','round');
  svg.append(path);
  return svg;
}

// An original illustrated bay. Render at twice the display resolution.
export function drawBridge(canvas) {
  const ctx = canvas.getContext('2d');
  ctx.scale(2,2);
  const shape = (d,color,width=0) => {
    const path = new Path2D(d);
    if (width) { ctx.strokeStyle=color; ctx.lineWidth=width; ctx.stroke(path); }
    else { ctx.fillStyle=color; ctx.fill(path); }
  };
  const rust='#b64228', clay='#db5734';
  ctx.fillStyle='#ffad74';
  ctx.beginPath(); ctx.arc(276,74,39,0,Math.PI*2); ctx.fill();
  shape('M0 120Q87 102 154 96T223 81Q250 75 284 90T368 69L400 53V119Z','#ffd0b5');
  shape('M94 119Q161 91 200 97T290 87Q340 71 400 43V119Z','#f6a078');
  shape('M47 120Q94 112 133 106T188 94Q212 89 228 101L280 115V119Z','#ed865e');
  shape('M98 109H400V119H98Z','#ffc099');
  for (const [x,y] of [[198,53],[212,42],[229,48]]) {
    shape('M'+x+' '+y+'q3-1 5 2 2-4 6-4','#bf6646',1.1);
  }
  for (const [x,y,w] of [[261,112,35],[248,115,22],[308,114,16],[225,112,12],[195,116,26]]) {
    ctx.fillStyle='#fff0dc'; ctx.fillRect(x,y,w,1.3);
  }
  const left=184, right=338, span=right-left;
  const cable = x => x<left ? 54+34*(1-((x-100)/84)**2) :
    x>right ? 24+47*(1-((400-x)/62)**2) :
    54-30*(x-left)/span+143*(x-left)*(right-x)/(span*span);
  const deck = x => 104 - x*.05;
  for (let x=110;x<400;x+=9) {
    shape('M'+x+' '+cable(x)+'V'+deck(x),clay,.75);
  }
  let d='M100 88';
  for(let x=101;x<=400;x++) d+='L'+x+' '+cable(x);
  shape(d,clay,2);
  for(const [x,y,w] of [[left,49,4],[right,18,6]]) {
    ctx.fillStyle=rust;
    ctx.fillRect(x-w,y,w,110-y);
    ctx.fillRect(x+w,y,w,110-y);
    ctx.fillStyle=clay;
    for(let h=y+5;h<deck(x);h+=14) ctx.fillRect(x-w,h,w*3,3);
    ctx.fillRect(x-w-2,105,w*3+4,6);
  }
  shape('M100 99L400 84V90L100 102Z',rust);
  shape('M100 96L400 81',clay,1.2);
  shape('M0 119Q74 115 95 102T149 103L190 119Z','#e77950');
  shape('M315 119Q342 114 360 96T400 74V119Z','#bd482e');
  shape('M355 119Q380 96 400 98V119Z','#983d2b');
  const fade = ctx.createLinearGradient(0,0,168,0);
  fade.addColorStop(0,'#0000'); fade.addColorStop(1,'#000');
  ctx.globalCompositeOperation='destination-in';
  ctx.fillStyle=fade; ctx.fillRect(0,0,400,119);
}
