const canvas = document.getElementById('gameCanvas'), ctx = canvas.getContext('2d');
let active = false, score = 0, speed = 0, roadZ = 0, px = 0, pCol = '#f8fafc', spin = 0, loopId = null, traffic = [], bldgs = [], lang = 'hi', smoothTurn = 0, singleCrossZ = 155;
const keys = { l: false, r: false, u: false, d: false };
const txt = {
  hi: { title: "3D सुपर कार रेसिंग", m1: "वन-वे", m2: "टू-वे", m3: "फ्री ट्रेनिंग", st: "रेस शुरू करें", sc: "स्कोर:", sp: "स्पीड:", ex: "मेन्यू" },
  en: { title: "3D Super Car Racing", m1: "One-Way", m2: "Two-Way", m3: "Free Training", st: "Start Race", sc: "Score:", sp: "Speed:", ex: "Menu" }
};
function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
window.addEventListener('resize', resize); resize();
function proj(x, y, z) { const s = 440 / Math.max(1, z); return { x: canvas.width / 2 + x * s, y: canvas.height * 0.42 + (3.0 - y) * s }; }
function poly(pts, fill) {
    const p = pts.map(v => proj(v[0], v[1], v[2]));
  ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y);

  for (let i = 1; i < p.length; i++) ctx.lineTo(p[i].x, p[i].y);
  ctx.closePath(); ctx.fill();
}
function rawBox(x, y, z, w, h, d, c1, c2, c3) {
  const hw = w / 2;
  poly([[x - hw, y + h, z], [x + hw, y + h, z], [x + hw, y + h, z + d], [x - hw, y + h, z + d]], c1);
  if (x > 0) poly([[x - hw, y, z], [x - hw, y + h, z], [x - hw, y + h, z + d], [x - hw, y, z + d]], c2);
  else poly([[x + hw, y, z], [x + hw, y + h, z], [x + hw, y + h, z + d], [x + hw, y, z + d]], c2);
  poly([[x - hw, y, z], [x + hw, y, z], [x + hw, y + h, z], [x - hw, y + h, z]], c3);
}
function drawEnv(w, hor, cycle) {
  ctx.fillStyle = '#4fc3f7'; ctx.fillRect(0, 0, w, hor);
  [{ x: 0.15, w: 0.36, h: 105 }, { x: 0.42, w: 0.38, h: 130 }, { x: 0.70, w: 0.40, h: 135 }, { x: 0.92, w: 0.35, h: 100 }].forEach(m => {
    const cx = w * m.x, mw = w * m.w, py = hor - m.h;
    ctx.fillStyle = '#475569'; ctx.beginPath(); ctx.moveTo(cx - mw / 2, hor); ctx.lineTo(cx, py); ctx.lineTo(cx + mw / 2, hor); ctx.fill();
    ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.moveTo(cx, py); ctx.lineTo(cx - mw * 0.15, py + m.h * 0.3); ctx.lineTo(cx + mw * 0.15, py + m.h * 0.3); ctx.fill();
  });
  ctx.fillStyle = (cycle >= 300 && cycle < 600) ? '#0284c7' : (cycle >= 600 ? '#15803d' : '#475569');
  ctx.fillRect(0, hor, w, canvas.height - hor);
}
function drawCar(x, z, col, isP) {
  const mode = document.getElementById('mode').value, isOn = (!isP && mode === 'twoway' && x > 0);
  if (isP) { spin += speed * 0.45; smoothTurn += (((speed > 0.02) ? (keys.l ? -1 : (keys.r ? 1 : 0)) : 0) - smoothTurn) * 0.14; }
  const wA = isP ? spin : (spin * 0.8 + z), turn = isP ? smoothTurn : 0, p = proj(x, 0, z), pT = proj(x, 1.35, z), ch = Math.abs(p.y - pT.y), cw = ch * 1.65;
  if (cw < 4) return;
  ctx.save(); ctx.translate(p.x, p.y); if (isP) ctx.rotate(turn * 0.08);
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.ellipse(0, 2, cw * 0.54, ch * 0.15, 0, 0, Math.PI * 2); ctx.fill();
  [-0.41, 0.41].forEach(tx => {
    const wx = tx * cw, wy = -ch * 0.15;
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(wx - cw * 0.08, wy - ch * 0.17, cw * 0.16, ch * 0.34, 5); ctx.fill();
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = Math.max(1.2, cw * 0.015); ctx.beginPath(); const sy = Math.sin(wA) * (ch * 0.08); ctx.moveTo(wx - cw * 0.04, wy + sy); ctx.lineTo(wx + cw * 0.04, wy + sy); ctx.stroke();
  });
  ctx.fillStyle = isP ? pCol : col; ctx.beginPath(); ctx.moveTo(-cw * 0.48, -ch * 0.16); ctx.quadraticCurveTo(-cw * 0.53, -ch * 0.45, -cw * 0.42, -ch * 0.58); ctx.lineTo(cw * 0.42, -ch * 0.58); ctx.quadraticCurveTo(cw * 0.53, -ch * 0.45, cw * 0.48, -ch * 0.16); ctx.fill();
  const cs = isP ? -turn * (cw * 0.04) : 0;
  ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.moveTo(-cw * 0.37, -ch * 0.56); ctx.quadraticCurveTo(-cw * 0.30 + cs, -ch * 0.94, -cw * 0.20 + cs, -ch * 0.96); ctx.lineTo(cw * 0.20 + cs, -ch * 0.96); ctx.quadraticCurveTo(cw * 0.30 + cs, -ch * 0.94, cw * 0.37, -ch * 0.56); ctx.fill();
  ctx.fillStyle = isP ? pCol : col; ctx.beginPath(); ctx.roundRect(-cw * 0.22 + cs, -ch * 0.98, cw * 0.44, ch * 0.08, 4); ctx.fill();
  if (isOn) {
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-cw * 0.44, -ch * 0.47, cw * 0.22, ch * 0.08, 3); ctx.roundRect(cw * 0.22, -ch * 0.47, cw * 0.22, ch * 0.08, 3); ctx.fill();
    ctx.restore(); return;
  }
  if (isP) {
    [[-0.09, '#38bdf8'], [-0.03, '#1e3a8a'], [0.03, '#dc2626']].forEach(([sx, sc]) => { ctx.fillStyle = sc; ctx.fillRect(sx * cw + cs * 0.5, -ch * 0.98, cw * 0.055, ch * 0.42); });
    ctx.fillStyle = '#0f172a'; ctx.fillRect(-cw * 0.25, -ch * 0.78, cw * 0.03, ch * 0.22); ctx.fillRect(cw * 0.22, -ch * 0.78, cw * 0.03, ch * 0.22);
    ctx.beginPath(); ctx.moveTo(-cw * 0.48, -ch * 0.82); ctx.quadraticCurveTo(0, -ch * 0.76, cw * 0.48, -ch * 0.82); ctx.lineTo(cw * 0.46, -ch * 0.75); ctx.quadraticCurveTo(0, -ch * 0.70, -cw * 0.46, -ch * 0.75); ctx.fill();
  }
  ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(-cw * 0.42, -ch * 0.32, cw * 0.84, ch * 0.17, 4); ctx.fill();
  ctx.fillStyle = (isP && keys.d) ? '#ff0000' : '#ff1744'; ctx.beginPath(); ctx.roundRect(-cw * 0.44, -ch * 0.49, cw * 0.22, ch * 0.08, 3); ctx.roundRect(cw * 0.22, -ch * 0.49, cw * 0.22, ch * 0.08, 3); ctx.fill();
  ctx.restore();
}
function setLang(l) {
  lang = l; document.getElementById('b-hi').classList.toggle('act', l === 'hi'); document.getElementById('b-en').classList.toggle('act', l === 'en');
  const t = txt[l]; document.getElementById('title').innerText = t.title; document.getElementById('m-1').innerText = t.m1; document.getElementById('m-2').innerText = t.m2; document.getElementById('m-3').innerText = t.m3;
  document.getElementById('start').innerText = t.st; document.getElementById('t-sc').innerText = t.sc; document.getElementById('t-sp').innerText = t.sp; document.getElementById('exit').innerText = t.ex;
}
function startGame() {
  if (loopId) cancelAnimationFrame(loopId);
  pCol = document.getElementById('car-col').value;
  document.getElementById('menu').classList.add('hide'); document.getElementById('hud').classList.remove('hide'); document.getElementById('ctrl').classList.remove('hide');
  traffic = []; bldgs = [];
  for (let z = 14; z < 158; z += 24) bldgs.push({ z, side: -14, h: 6 + (z % 6) }, { z, side: 14, h: 7 + (z % 5) });
  score = 0; speed = 0; px = 0; smoothTurn = 0; keys.l = keys.r = keys.u = keys.d = false;
  active = true; loopId = requestAnimationFrame(loop);
}
function resetMenu() {
  active = false; if (loopId) cancelAnimationFrame(loopId);
  document.getElementById('menu').classList.remove('hide'); document.getElementById('hud').classList.add('hide'); document.getElementById('ctrl').classList.add('hide');
}
function loop() {
  if (!active) return;
  const w = canvas.width, h = canvas.height, hor = h * 0.42, cycle = Math.floor(score) % 900;
  if (keys.u) speed = Math.min(speed + 0.025, 2.0); else if (keys.d) speed = Math.max(speed - 0.06, 0); else speed = Math.max(speed - 0.008, 0);
  if (speed > 0.02) { if (keys.l && px > -7.2) px -= 0.22; if (keys.r && px < 7.2) px += 0.22; }
  drawEnv(w, hor, cycle);
  const rNL = proj(-9, 0, 4), rNR = proj(9, 0, 4), rFL = proj(-9, 0, 160), rFR = proj(9, 0, 160);
  ctx.fillStyle = '#263238'; ctx.beginPath(); ctx.moveTo(rNL.x, rNL.y); ctx.lineTo(rNR.x, rNR.y); ctx.lineTo(rFR.x, rFR.y); ctx.lineTo(rFL.x, rFL.y); ctx.fill();
  roadZ = (roadZ + speed) % 10;
  [-6, -3, 0, 3, 6].forEach(lx => { for (let z = 10 - roadZ; z < 150; z += 10) if (z >= 4) rawBox(lx, 0.01, z, 0.22, 0.01, 4, lx === 0 ? '#ffb300' : '#fff', '#fff', '#fff'); });
  bldgs.sort((a, b) => b.z - a.z).forEach(b => {
    b.z -= speed; if (b.z < 5) b.z += 144;
    if (cycle >= 300 && cycle < 600) {
      const rX = b.side < 0 ? -9.5 : 9.5;
      poly([[rX - 0.2, 1.2, b.z], [rX + 0.2, 1.2, b.z], [rX + 0.2, 1.2, b.z + 24], [rX - 0.2, 1.2, b.z + 24]], '#f1f5f9');
    } else if (cycle >= 600) {
      const tx = b.side < 0 ? -13 : 13;
      rawBox(tx, 0, b.z, 0.8, 3, 0.8, '#4e342e', '#3e2723', '#4e342e');
      rawBox(tx, 2.8, b.z - 1, 3.8, 2.5, 3.8, '#22c55e', '#15803d', '#16a34a');
    } else {
      const c = [['#0284c7','#0369a1','#0ea5e9'], ['#9a3412','#7c2d12','#c2410c'], ['#475569','#1e293b','#334155']][Math.floor(b.h) % 3];
      rawBox(b.side, 0, b.z, 5.2, b.h, 5.2, c, c, c);
    }
  });
  const mode = document.getElementById('mode').value, level = Math.min(14, 1 + Math.floor(score / 200));
  if (mode !== 'free' && speed > 0.1 && traffic.length < 2 + level && Math.random() < 0.08) {
    const lanes = [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5], lx = lanes[Math.floor(Math.random() * 6)];
    if (!traffic.some(t => Math.abs(t.x - lx) < 1 && t.z > 125)) {
      traffic.push({ x: lx, z: 155, spd: (mode === 'twoway' && lx > 0) ? -(0.55 + level * 0.035) : (0.42 + level * 0.017), col: ['#d32f2f', '#388e3c', '#1976d2', '#f57c00', '#7b1fa2'][Math.floor(Math.random() * 5)] });
    }
  }
  traffic.sort((a, b) => b.z - a.z);
  for (let i = traffic.length - 1; i >= 0; i--) {
    const t = traffic[i]; t.z -= (speed - t.spd);
    if (t.z < 4 || t.z > 170) { traffic.splice(i, 1); if (t.z < 4) score += 10; continue; }
    drawCar(t.x, t.z, t.col, false);
    if (t.z < 10.5 && t.z > 6.2 && Math.abs(px - t.x) < 1.75) { active = false; alert((lang === 'hi' ? 'एक्सीडेंट! स्कोर: ' : 'Crashed! Score: ') + Math.floor(score)); resetMenu(); return; }
  }
  drawCar(px, 7.8, pCol, true);
  score += speed * 0.2; document.getElementById('sc').innerText = Math.floor(score); document.getElementById('sp').innerText = Math.floor(speed * 110);
  loopId = requestAnimationFrame(loop);
}
const bind = (id, k) => { const el = document.getElementById(id); if (el) { el.onmousedown = el.ontouchstart = e => { e.preventDefault(); keys[k] = true; }; el.onmouseup = el.ontouchend = el.onmouseleave = () => keys[k] = false; } };
bind('l-btn', 'l'); bind('r-btn', 'r'); bind('gas', 'u'); bind('brk', 'd');
function poly(pts, fill) {
  const p = pts.map(v => proj(v[0], v[1], v[2]));
  ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y);
  for (let i = 1; i < p.length; i++) ctx.lineTo(p[i].x, p[i].y);
  ctx.closePath(); ctx.fill();
}
['l-btn:l','r-btn:r','gas:u','brk:d'].forEach(s => {
  const [id, k] = s.split(':'), el = document.getElementById(id);
  if (el) { el.onpointerdown = () => keys[k] = true; el.onpointerup = el.onpointerleave = () => keys[k] = false; }
});
window.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') keys.l = true; if (e.key === 'ArrowRight') keys.r = true; if (e.key === 'ArrowUp') keys.u = true; if (e.key === 'ArrowDown') keys.d = true; });
window.addEventListener('keyup', e => { if (e.key === 'ArrowLeft') keys.l = false; if (e.key === 'ArrowRight') keys.r = false; if (e.key === 'ArrowUp') keys.u = false; if (e.key === 'ArrowDown') keys.d = false; });
function poly(pts, fill) {
  const p = pts.map(v => proj(v[0], v[1], v[2]));
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(p[0].x, p[0].y);
  for (let i = 1; i < p.length; i++) ctx.lineTo(p[i].x, p[i].y);
  ctx.closePath();
  ctx.fill();
}

const fixBtn = (id, k) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.onpointerdown = el.onmousedown = () => { keys[k] = true; };
  el.onpointerup = el.onpointerleave = el.onmouseup = () => { keys[k] = false; };
};
fixBtn('l-btn', 'l');
fixBtn('r-btn', 'r');
fixBtn('gas', 'u');
fixBtn('brk', 'd');

window.addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = true;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = true;
  if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.u = true;
  if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.d = true;
});

window.addEventListener('keyup', e => {
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = false;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = false;
  if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.u = false;
  if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.d = false;
});
function rawBox(x, y, z, w, h, d, c1, c2, c3) {
  const hw = w / 2, k1 = Array.isArray(c1) ? c1 : c1, k2 = Array.isArray(c2) ? c2 : c2, k3 = Array.isArray(c3) ? c3 : c3;
  poly([[x - hw, y + h, z], [x + hw, y + h, z], [x + hw, y + h, z + d], [x - hw, y + h, z + d]], k1);
  if (x > 0) poly([[x - hw, y, z], [x - hw, y + h, z], [x - hw, y + h, z + d], [x - hw, y, z + d]], k2);
  else poly([[x + hw, y, z], [x + hw, y + h, z], [x + hw, y + h, z + d], [x + hw, y, z + d]], k2);
  poly([[x - hw, y, z], [x + hw, y, z], [x + hw, y + h, z], [x - hw, y + h, z]], k3);
}
document.addEventListener('pointerdown', e => {
  if (e.target.id === 'gas') keys.u = true;
  if (e.target.id === 'brk') keys.d = true;
  if (e.target.id === 'l-btn') keys.l = true;
  if (e.target.id === 'r-btn') keys.r = true;
});
document.addEventListener('pointerup', () => { keys.u = keys.d = keys.l = keys.r = false; });
function rawBox(x, y, z, w, h, d, c1, c2, c3) {
  const hw = w / 2;
  const k1 = Array.isArray(c1) ? c1.at(0) : c1;
  const k2 = Array.isArray(c2) ? c2.at(1) : c2;
  const k3 = Array.isArray(c3) ? c3.at(2) : c3;
  poly([[x - hw, y + h, z], [x + hw, y + h, z], [x + hw, y + h, z + d], [x - hw, y + h, z + d]], k1);
  if (x > 0) poly([[x - hw, y, z], [x - hw, y + h, z], [x - hw, y + h, z + d], [x - hw, y, z + d]], k2);
  else poly([[x + hw, y, z], [x + hw, y + h, z], [x + hw, y + h, z + d], [x + hw, y, z + d]], k2);
  poly([[x - hw, y, z], [x + hw, y, z], [x + hw, y + h, z], [x - hw, y + h, z]], k3);
  if (h > 4 && w > 4) {
    for (let wy = 1.5; wy < h - 1; wy += 1.8) {
      poly([[x - 1.8, wy, z - 0.05], [x + 1.8, wy, z - 0.05], [x + 1.8, wy + 0.7, z - 0.05], [x - 1.8, wy + 0.7, z - 0.05]], '#fef08a');
    }
    poly([[x - 2, 0.2, z - 0.06], [x + 2, 0.2, z - 0.06], [x + 2, 1.2, z - 0.06], [x - 2, 1.2, z - 0.06]], '#38bdf8');
  }
}

let aCtx = null, o1 = null, o2 = null, gNode = null;
setInterval(() => {
  if (!active || !document.getElementById('menu').classList.contains('hide')) {
    if (gNode && aCtx) gNode.gain.setTargetAtTime(0, aCtx.currentTime, 0.05);
    return;
  }
  if (!aCtx && speed > 0.02) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      aCtx = new AC(); o1 = aCtx.createOscillator(); o2 = aCtx.createOscillator();
      o1.type = 'triangle'; o2.type = 'sine';
      gNode = aCtx.createGain(); gNode.gain.value = 0.001;
      o1.connect(gNode); o2.connect(gNode); gNode.connect(aCtx.destination);
      o1.start(); o2.start();
    }
  }
  if (aCtx && gNode) {
    if (aCtx.state === 'suspended') aCtx.resume();
    const f = 45 + speed * 60 + (keys.u ? 12 : 0);
    o1.frequency.setTargetAtTime(f, aCtx.currentTime, 0.08);
    o2.frequency.setTargetAtTime(f * 0.5, aCtx.currentTime, 0.08);
    gNode.gain.setTargetAtTime(speed > 0.02 ? 0.07 : 0.015, aCtx.currentTime, 0.08);
  }
}, 80);
const riverBoats = [
  { x: -24, z: 40, col: '#f8fafc', cabin: '#ef4444' },
  { x: 26, z: 75, col: '#fef08a', cabin: '#0284c7' },
  { x: -32, z: 112, col: '#e2e8f0', cabin: '#f59e0b' },
  { x: 30, z: 145, col: '#ffffff', cabin: '#10b981' }
];

function drawPremiumTree(tx, tz, sc) {
  const pB = proj(tx, 0, tz), pT = proj(tx, 6.4 * sc, tz), th = Math.abs(pB.y - pT.y);
  if (th < 6) return;
  const tw = th * 0.75;
  ctx.save();
  ctx.translate(pB.x, pB.y);
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath(); ctx.ellipse(0, 2, tw * 0.48, th * 0.08, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4e342e';
  ctx.fillRect(-tw * 0.08, -th * 0.42, tw * 0.16, th * 0.42);
  [
    { y: -th * 0.38, rx: tw * 0.50, ry: th * 0.22, c: '#14532d' },
    { y: -th * 0.54, rx: tw * 0.42, ry: th * 0.21, c: '#15803d' },
    { y: -th * 0.70, rx: tw * 0.30, ry: th * 0.19, c: '#22c55e' }
  ].forEach(l => {
    ctx.fillStyle = l.c;
    ctx.beginPath(); ctx.ellipse(0, l.y, l.rx, l.ry, 0, 0, Math.PI * 2); ctx.fill();
  });
  ctx.restore();
}

const origDrawEnv = drawEnv;
drawEnv = function(w, hor, cycle) {
  origDrawEnv(w, hor, cycle);
  if (cycle >= 300 && cycle < 600) {
    riverBoats.sort((a, b) => b.z - a.z).forEach(b => {
      b.z -= speed;
      if (b.z < 10) b.z += 150;
      const p = proj(b.x, 0, b.z), pTop = proj(b.x, 1.4, b.z), bh = Math.abs(p.y - pTop.y), bw = bh * 2.2;
      if (bw < 6) return;
      ctx.save(); ctx.translate(p.x, p.y);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = Math.max(1.2, bh * 0.06);
      ctx.beginPath(); ctx.ellipse(0, 2, bw * 0.55, bh * 0.12, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = b.col; ctx.beginPath(); ctx.moveTo(-bw * 0.55, -bh * 0.35); ctx.lineTo(bw * 0.55, -bh * 0.35); ctx.lineTo(bw * 0.38, 0); ctx.lineTo(-bw * 0.38, 0); ctx.fill();
      ctx.fillStyle = b.cabin; ctx.fillRect(-bw * 0.48, -bh * 0.32, bw * 0.96, bh * 0.09);
      ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.moveTo(-bw * 0.25, -bh * 0.35); ctx.lineTo(-bw * 0.15, -bh * 0.68); ctx.lineTo(bw * 0.20, -bh * 0.68); ctx.lineTo(bw * 0.28, -bh * 0.35); ctx.fill();
      ctx.restore();
    });
    [-9.4, 9.4].forEach(rx => {
      poly([[rx - 0.35, 0.35, 4], [rx + 0.35, 0.35, 4], [rx + 0.35, 0.35, 160], [rx - 0.35, 0.35, 160]], '#cbd5e1');
      [1.3, 0.8].forEach(ry => poly([[rx - 0.1, ry, 4], [rx + 0.1, ry, 4], [rx + 0.1, ry, 160], [rx - 0.1, ry, 160]], '#f8fafc'));
      for (let pz = 12 - roadZ; pz < 155; pz += 12) {
        if (pz < 4) continue;
        poly([[rx - 0.16, 0, pz], [rx + 0.16, 0, pz], [rx + 0.16, 1.4, pz], [rx - 0.16, 1.4, pz]], '#475569');
        poly([[rx - 0.12, 0, pz], [rx + 0.12, 0, pz], [rx + 0.12, 4.6, pz], [rx - 0.12, 4.6, pz]], '#334155');
        poly([[rx - 0.32, 4.6, pz], [rx + 0.32, 4.6, pz], [rx + 0.32, 4.85, pz], [rx - 0.32, 4.85, pz]], '#fef08a');
      }
    });
  }
  if (cycle >= 600) {
    for (let tz = 18 - roadZ; tz < 150; tz += 18) {
      if (tz < 5) continue;
      drawPremiumTree(-12.5, tz, 0.95);
      drawPremiumTree(12.5, tz, 0.95);
      drawPremiumTree(-19.5, tz + 8, 1.2);
      drawPremiumTree(19.5, tz + 8, 1.2);
    }
  }
};

const origRawBox = rawBox;
rawBox = function(x, y, z, w, h, d, c1, c2, c3) {
  const cycle = Math.floor(score) % 900;
  if (cycle >= 300 && Math.abs(x) > 10) return;
  origRawBox(x, y, z, w, h, d, c1, c2, c3);
};
function drawPremiumRailing(isLeft, z) {
  const rx = isLeft ? -9.5 : 9.5, inX = isLeft ? -9.1 : 9.1, outX = isLeft ? -10.0 : 10.0;
  // 1. आधुनिक स्लोप वाला कंक्रीट बैरियर (Highway Crash Barrier)
  poly([[outX, 0.95, z], [inX, 0.95, z], [inX, 0.95, z + 24], [outX, 0.95, z + 24]], '#334155');
  poly([[inX, 0, z], [inX, 0.95, z], [inX, 0.95, z + 24], [inX, 0, z + 24]], '#64748b');
  // 2. बैरियर पर चमकती हुई नियॉन-ब्लू और ऑरेंज रिफ्लेक्टर पट्टी
  poly([[inX + (isLeft ? 0.02 : -0.02), 0.62, z], [inX + (isLeft ? 0.02 : -0.02), 0.78, z], [inX + (isLeft ? 0.02 : -0.02), 0.78, z + 24], [inX + (isLeft ? 0.02 : -0.02), 0.62, z + 24]], '#38bdf8');
  
  // 3. विशाल लाल-नारंगी सस्पेंशन ब्रिज टावर (Suspension Bridge Tower)
  if (z >= 4) {
    poly([[rx - 0.35, 0, z], [rx + 0.35, 0, z], [rx + 0.25, 11.5, z], [rx - 0.25, 11.5, z]], '#ea580c');
    poly([[rx - 0.42, 11.2, z - 0.3], [rx + 0.42, 11.2, z - 0.3], [rx + 0.42, 11.8, z + 0.3], [rx - 0.42, 11.8, z + 0.3]], '#facc15');
    // टावर से लटकते हुए स्टील सस्पेंशन केबल (Cables)
    const pTop = proj(rx, 11.2, z), pNext = proj(rx, 1.2, z + 24), pPrev = proj(rx, 1.2, Math.max(4, z - 24));
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(pTop.x, pTop.y); ctx.quadraticCurveTo((pTop.x + pNext.x) / 2, pNext.y - 10, pNext.x, pNext.y); ctx.stroke();
    if (z > 12) {
      ctx.beginPath(); ctx.moveTo(pTop.x, pTop.y); ctx.quadraticCurveTo((pTop.x + pPrev.x) / 2, pPrev.y - 10, pPrev.x, pPrev.y); ctx.stroke();
    }
  }
}

function drawPremiumTree(tx, tz, sc) {
  if (tz < 5) return;
  const pB = proj(tx, 0, tz), pT = proj(tx, 8.2 * sc, tz), th = Math.abs(pB.y - pT.y);
  if (th < 8) return;
  const tw = th * 0.65;
  ctx.save(); ctx.translate(pB.x, pB.y);
  
  // ज़मीन पर गहरी परछाई
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(0, 2, tw * 0.55, th * 0.08, 0, 0, Math.PI * 2); ctx.fill();

  // मजबूत 3D तना और जड़ें
  ctx.fillStyle = '#3e2723';
  ctx.beginPath(); ctx.moveTo(-tw * 0.14, 0); ctx.lineTo(-tw * 0.05, -th * 0.85); ctx.lineTo(tw * 0.05, -th * 0.85); ctx.lineTo(tw * 0.14, 0); ctx.fill();

  // 4-लेयर 3D शंकुधारी देवदार (Pine Tree) पत्तियाँ + सुनहरी धूप की चमक
  [
    { y: -th * 0.24, w: tw * 0.55, h: th * 0.28, c1: '#064e3b', c2: '#047857' },
    { y: -th * 0.42, w: tw * 0.46, h: th * 0.26, c1: '#065f46', c2: '#059669' },
    { y: -th * 0.58, w: tw * 0.36, h: th * 0.24, c1: '#047857', c2: '#10b981' },
    { y: -th * 0.74, w: tw * 0.25, h: th * 0.24, c1: '#059669', c2: '#34d399' }
  ].forEach(tier => {
    // बायाँ गहरा हरा हिस्सा
    ctx.fillStyle = tier.c1;
    ctx.beginPath(); ctx.moveTo(-tier.w, tier.y); ctx.lineTo(0, tier.y - tier.h); ctx.lineTo(0, tier.y + th * 0.04); ctx.fill();
    // दायाँ चमकदार हरा हिस्सा (3D Light Effect)
    ctx.fillStyle = tier.c2;
    ctx.beginPath(); ctx.moveTo(0, tier.y - tier.h); ctx.lineTo(tier.w, tier.y); ctx.lineTo(0, tier.y + th * 0.04); ctx.fill();
  });
  ctx.restore();
}
function drawPremiumTree(tx, tz, sc) {
  if (tz < 5) return;
  const pB = proj(tx, 0, tz), pT = proj(tx, 8.2 * sc, tz), th = Math.abs(pB.y - pT.y);
  if (th < 8) return;
  const tw = th * 0.68;
  ctx.save();
  ctx.translate(pB.x, pB.y);

  // ज़मीन पर गहरी परछाई (जड़ के ठीक नीचे)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 1, tw * 0.52, th * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();

  // मज़बूत 3D तना और जड़ें
  ctx.fillStyle = '#3e2723';
  ctx.beginPath();
  ctx.moveTo(-tw * 0.14, 0);
  ctx.lineTo(-tw * 0.05, -th * 0.85);
  ctx.lineTo(tw * 0.05, -th * 0.85);
  ctx.lineTo(tw * 0.14, 0);
  ctx.closePath();
  ctx.fill();

  // 4-लेयर चौड़ी 3D देवदार (Pine) पत्तियाँ
  [
    { y: -th * 0.22, w: tw * 0.55, h: th * 0.28, c1: '#064e3b', c2: '#047857' },
    { y: -th * 0.40, w: tw * 0.45, h: th * 0.26, c1: '#065f46', c2: '#059669' },
    { y: -th * 0.56, w: tw * 0.35, h: th * 0.24, c1: '#047857', c2: '#10b981' },
    { y: -th * 0.72, w: tw * 0.24, h: th * 0.24, c1: '#059669', c2: '#34d399' }
  ].forEach(t => {
    ctx.fillStyle = t.c1;
    ctx.beginPath();
    ctx.moveTo(-t.w, t.y);
    ctx.lineTo(0, t.y - t.h);
    ctx.lineTo(0, t.y + th * 0.04);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = t.c2;
    ctx.beginPath();
    ctx.moveTo(0, t.y - t.h);
    ctx.lineTo(t.w, t.y);
    ctx.lineTo(0, t.y + th * 0.04);
    ctx.closePath();
    ctx.fill();
  });

  ctx.restore();
}
drawEnv = function(w, hor, cycle) {
  ctx.fillStyle = '#4fc3f7';
  ctx.fillRect(0, 0, w, hor);
  [
    { x: 0.08, w: 0.28, h: 110 },
    { x: 0.92, w: 0.28, h: 115 }
  ].forEach(m => {
    const cx = w * m.x, mw = w * m.w, py = hor - m.h;
    ctx.fillStyle = '#475569';
    ctx.beginPath(); ctx.moveTo(cx - mw / 2, hor); ctx.lineTo(cx, py); ctx.lineTo(cx + mw / 2, hor); ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.moveTo(cx, py); ctx.lineTo(cx - mw * 0.15, py + m.h * 0.3); ctx.lineTo(cx + mw * 0.15, py + m.h * 0.3); ctx.fill();
  });
  ctx.fillStyle = (cycle >= 300 && cycle < 600) ? '#0284c7' : (cycle >= 600 ? '#15803d' : '#475569');
  ctx.fillRect(0, hor, w, canvas.height - hor);
};
drawEnv = function(w, hor, cycle) {
  ctx.fillStyle = '#4fc3f7';
  ctx.fillRect(0, 0, w, hor);
  [
    { x: 0.08, w: 0.28, h: 110 },
    { x: 0.92, w: 0.28, h: 115 }
  ].forEach(m => {
    const cx = w * m.x, mw = w * m.w, py = hor - m.h;
    ctx.fillStyle = '#475569';
    ctx.beginPath(); ctx.moveTo(cx - mw / 2, hor); ctx.lineTo(cx, py); ctx.lineTo(cx + mw / 2, hor); ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.moveTo(cx, py); ctx.lineTo(cx - mw * 0.15, py + m.h * 0.3); ctx.lineTo(cx + mw * 0.15, py + m.h * 0.3); ctx.fill();
  });
  ctx.fillStyle = (cycle >= 300 && cycle < 600) ? '#0284c7' : (cycle >= 600 ? '#15803d' : '#475569');
  ctx.fillRect(0, hor, w, canvas.height - hor);

  if (cycle >= 300 && cycle < 600 && typeof riverBoats !== 'undefined') {
    riverBoats.sort((a, b) => b.z - a.z).forEach(b => {
      b.z -= speed;
      if (b.z < 10) b.z += 150;
      const p = proj(b.x, 0, b.z), pTop = proj(b.x, 1.4, b.z), bh = Math.abs(p.y - pTop.y), bw = bh * 2.2;
      if (bw < 6) return;
      ctx.save(); ctx.translate(p.x, p.y);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = Math.max(1.2, bh * 0.06);
      ctx.beginPath(); ctx.ellipse(0, 2, bw * 0.55, bh * 0.12, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = b.col; ctx.beginPath(); ctx.moveTo(-bw * 0.55, -bh * 0.35); ctx.lineTo(bw * 0.55, -bh * 0.35); ctx.lineTo(bw * 0.38, 0); ctx.lineTo(-bw * 0.38, 0); ctx.fill();
      ctx.fillStyle = b.cabin; ctx.fillRect(-bw * 0.48, -bh * 0.32, bw * 0.96, bh * 0.09);
      ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.moveTo(-bw * 0.25, -bh * 0.35); ctx.lineTo(-bw * 0.15, -bh * 0.68); ctx.lineTo(bw * 0.20, -bh * 0.68); ctx.lineTo(bw * 0.28, -bh * 0.35); ctx.fill();
      ctx.restore();
    });
  }
};

rawBox = function(x, y, z, w, h, d, c1, c2, c3) {
  const cycle = Math.floor(score) % 900;
  if (Math.abs(x) > 10) {
    if (cycle >= 300 && cycle < 600) { drawPremiumRailing(x < 0, z); return; }
    if (cycle >= 600) {
      drawPremiumTree(x < 0 ? -19.5 : 19.5, z + 12, 1.25);
      drawPremiumTree(x < 0 ? -12.8 : 12.8, z, 1.0);
      return;
    }
  }
  const hw = w / 2;
  const k1 = Array.isArray(c1) ? c1.at(0) : c1;
  const k2 = Array.isArray(c2) ? c2.at(1) : c2;
  const k3 = Array.isArray(c3) ? c3.at(2) : c3;
  poly([[x - hw, y + h, z], [x + hw, y + h, z], [x + hw, y + h, z + d], [x - hw, y + h, z + d]], k1);
  if (x > 0) poly([[x - hw, y, z], [x - hw, y + h, z], [x - hw, y + h, z + d], [x - hw, y, z + d]], k2);
  else poly([[x + hw, y, z], [x + hw, y + h, z], [x + hw, y + h, z + d], [x + hw, y, z + d]], k2);
  poly([[x - hw, y, z], [x + hw, y, z], [x + hw, y + h, z], [x - hw, y + h, z]], k3);
  if (h > 4 && w > 4) {
    for (let wy = 1.5; wy < h - 1; wy += 1.8) {
      poly([[x - 1.8, wy, z - 0.05], [x + 1.8, wy, z - 0.05], [x + 1.8, wy + 0.7, z - 0.05], [x - 1.8, wy + 0.7, z - 0.05]], '#fef08a');
    }
    poly([[x - 2, 0.2, z - 0.06], [x + 2, 0.2, z - 0.06], [x + 2, 1.2, z - 0.06], [x - 2, 1.2, z - 0.06]], '#38bdf8');
  }
};
const baseEnvWithRail = drawEnv;
drawEnv = function(w, hor, cycle) {
  baseEnvWithRail(w, hor, cycle);
  if (cycle >= 300 && cycle < 600) {
    // पुल के दोनों किनारों पर लगातार रेलिंग और सस्पेंशन टावर
    [-9.45, 9.45].forEach(rx => {
      const inX = rx < 0 ? -9.1 : 9.1, outX = rx < 0 ? -9.9 : 9.9;
      // 1. कंक्रीट बेस दीवार
      poly([[outX, 0.85, 4], [inX, 0.85, 4], [inX, 0.85, 160], [outX, 0.85, 160]], '#334155');
      poly([[inX, 0, 4], [inX, 0.85, 4], [inX, 0.85, 160], [inX, 0, 160]], '#64748b');
      // 2. चमकती नीली LED पट्टी
      const ledX = rx < 0 ? -9.08 : 9.08;
      poly([[ledX, 0.55, 4], [ledX, 0.72, 4], [ledX, 0.72, 160], [ledX, 0.55, 160]], '#38bdf8');
      // 3. ऊपर की स्टील रेलिंग
      poly([[rx - 0.12, 1.35, 4], [rx + 0.12, 1.35, 4], [rx + 0.12, 1.35, 160], [rx - 0.12, 1.35, 160]], '#f8fafc');
      // 4. चलते हुए सस्पेंशन टावर और स्टील केबल
      for (let tz = 24 - roadZ; tz < 155; tz += 24) {
        if (tz < 5) continue;
        poly([[rx - 0.35, 0, tz], [rx + 0.35, 0, tz], [rx + 0.25, 11.5, tz], [rx - 0.25, 11.5, tz]], '#ea580c');
        poly([[rx - 0.42, 11.2, tz - 0.3], [rx + 0.42, 11.2, tz - 0.3], [rx + 0.42, 11.8, tz + 0.3], [rx - 0.42, 11.8, tz + 0.3]], '#facc15');
        const pTop = proj(rx, 11.2, tz), pNext = proj(rx, 1.35, tz + 24);
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(pTop.x, pTop.y); ctx.quadraticCurveTo((pTop.x + pNext.x) / 2, pNext.y - 8, pNext.x, pNext.y); ctx.stroke();
      }
    });
  }
};
let bridgeZ = 0;
drawEnv = function(w, hor, cycle) {
  baseEnvWithRail(w, hor, cycle);
  if (cycle >= 300 && cycle < 600) {
    bridgeZ = (bridgeZ + speed) % 30;
    [-9.45, 9.45].forEach(rx => {
      const inX = rx < 0 ? -9.1 : 9.1, outX = rx < 0 ? -9.9 : 9.9;
      // 1. कंक्रीट बेस दीवार (स्मूथ और बिना कटे)
      poly([[outX, 0.85, 4], [inX, 0.85, 4], [inX, 0.85, 160], [outX, 0.85, 160]], '#334155');
      poly([[inX, 0, 4], [inX, 0.85, 4], [inX, 0.85, 160], [inX, 0, 160]], '#64748b');
      // 2. नीली LED पट्टी
      const ledX = rx < 0 ? -9.08 : 9.08;
      poly([[ledX, 0.55, 4], [ledX, 0.72, 4], [ledX, 0.72, 160], [ledX, 0.55, 160]], '#38bdf8');
      // 3. ऊपर की स्टील रेलिंग
      poly([[rx - 0.12, 1.35, 4], [rx + 0.12, 1.35, 4], [rx + 0.12, 1.35, 160], [rx - 0.12, 1.35, 160]], '#f8fafc');
      // 4. बिना झटके चलने वाले सस्पेंशन टावर और स्टील केबल
      for (let tz = 30 - bridgeZ; tz < 155; tz += 30) {
        if (tz < 5) continue;
        poly([[rx - 0.35, 0, tz], [rx + 0.35, 0, tz], [rx + 0.25, 11.5, tz], [rx - 0.25, 11.5, tz]], '#ea580c');
        poly([[rx - 0.42, 11.2, tz - 0.3], [rx + 0.42, 11.2, tz - 0.3], [rx + 0.42, 11.8, tz + 0.3], [rx - 0.42, 11.8, tz + 0.3]], '#facc15');
        const pTop = proj(rx, 11.2, tz), pNext = proj(rx, 1.35, tz + 30);
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(pTop.x, pTop.y); ctx.quadraticCurveTo((pTop.x + pNext.x) / 2, pNext.y - 8, pNext.x, pNext.y); ctx.stroke();
      }
    });
  }
};
drawEnv = function(w, hor, cycle) {
  baseEnvWithRail(w, hor, cycle);
  if (cycle >= 300 && cycle < 600) {
    bridgeZ = (bridgeZ + speed) % 30;
    [-9.45, 9.45].forEach(rx => {
      const inX = rx < 0 ? -9.1 : 9.1, outX = rx < 0 ? -9.9 : 9.9;
      // 1. कंक्रीट बेस दीवार (z = 1 से शुरू ताकि निचला कोना पूरा ढक जाए)
      poly([[outX, 0.85, 1], [inX, 0.85, 1], [inX, 0.85, 160], [outX, 0.85, 160]], '#334155');
      poly([[inX, 0, 1], [inX, 0.85, 1], [inX, 0.85, 160], [inX, 0, 160]], '#64748b');
      // 2. नीली LED पट्टी (z = 1 से शुरू)
      const ledX = rx < 0 ? -9.08 : 9.08;
      poly([[ledX, 0.55, 1], [ledX, 0.72, 1], [ledX, 0.72, 160], [ledX, 0.55, 160]], '#38bdf8');
      // 3. ऊपर की स्टील रेलिंग (z = 1 से शुरू)
      poly([[rx - 0.12, 1.35, 1], [rx + 0.12, 1.35, 1], [rx + 0.12, 1.35, 160], [rx - 0.12, 1.35, 160]], '#f8fafc');
      // 4. सस्पेंशन टावर और आगे-पीछे दोनों तरफ़ के स्टील केबल
      for (let tz = 30 - bridgeZ; tz < 155; tz += 30) {
        if (tz >= 2) {
          poly([[rx - 0.35, 0, tz], [rx + 0.35, 0, tz], [rx + 0.25, 11.5, tz], [rx - 0.25, 11.5, tz]], '#ea580c');
          poly([[rx - 0.42, 11.2, tz - 0.3], [rx + 0.42, 11.2, tz - 0.3], [rx + 0.42, 11.8, tz + 0.3], [rx - 0.42, 11.8, tz + 0.3]], '#facc15');
        }
        const pTop = proj(rx, 11.2, tz), pNext = proj(rx, 1.35, tz + 30);
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(pTop.x, pTop.y); ctx.quadraticCurveTo((pTop.x + pNext.x) / 2, pNext.y - 8, pNext.x, pNext.y); ctx.stroke();
        if (tz <= 30) {
          const pPrev = proj(rx, 1.35, Math.max(1, tz - 30));
          ctx.beginPath(); ctx.moveTo(pTop.x, pTop.y); ctx.quadraticCurveTo((pTop.x + pPrev.x) / 2, pPrev.y - 8, pPrev.x, pPrev.y); ctx.stroke();
        }
      }
    });
  }
};
drawEnv = function(w, hor, cycle) {
  // 1. आसमान और किनारे के पहाड़
  ctx.fillStyle = '#4fc3f7';
  ctx.fillRect(0, 0, w, hor);
  [{ x: 0.08, w: 0.28, h: 110 }, { x: 0.92, w: 0.28, h: 115 }].forEach(m => {
    const cx = w * m.x, mw = w * m.w, py = hor - m.h;
    ctx.fillStyle = '#475569';
    ctx.beginPath(); ctx.moveTo(cx - mw / 2, hor); ctx.lineTo(cx, py); ctx.lineTo(cx + mw / 2, hor); ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.moveTo(cx, py); ctx.lineTo(cx - mw * 0.15, py + m.h * 0.3); ctx.lineTo(cx + mw * 0.15, py + m.h * 0.3); ctx.fill();
  });

  // 2. ज़मीन / नदी / जंगल
  ctx.fillStyle = (cycle >= 300 && cycle < 600) ? '#0284c7' : (cycle >= 600 ? '#15803d' : '#475569');
  ctx.fillRect(0, hor, w, canvas.height - hor);

  // 3. नदी के पुल का दृश्य (नावें + स्थिर रेलिंग + बिना हिले चलने वाले तार)
  if (cycle >= 300 && cycle < 600) {
    if (typeof riverBoats !== 'undefined') {
      riverBoats.sort((a, b) => b.z - a.z).forEach(b => {
        b.z -= speed; if (b.z < 10) b.z += 150;
        const p = proj(b.x, 0, b.z), pTop = proj(b.x, 1.4, b.z), bh = Math.abs(p.y - pTop.y), bw = bh * 2.2;
        if (bw < 6) return;
        ctx.save(); ctx.translate(p.x, p.y);
        ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = Math.max(1.2, bh * 0.06);
        ctx.beginPath(); ctx.ellipse(0, 2, bw * 0.55, bh * 0.12, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = b.col; ctx.beginPath(); ctx.moveTo(-bw * 0.55, -bh * 0.35); ctx.lineTo(bw * 0.55, -bh * 0.35); ctx.lineTo(bw * 0.38, 0); ctx.lineTo(-bw * 0.38, 0); ctx.fill();
        ctx.fillStyle = b.cabin; ctx.fillRect(-bw * 0.48, -bh * 0.32, bw * 0.96, bh * 0.09);
        ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.moveTo(-bw * 0.25, -bh * 0.35); ctx.lineTo(-bw * 0.15, -bh * 0.68); ctx.lineTo(bw * 0.20, -bh * 0.68); ctx.lineTo(bw * 0.28, -bh * 0.35); ctx.fill();
        ctx.restore();
      });
    }

    bridgeZ = (bridgeZ + speed) % 30;
    [-9.45, 9.45].forEach(rx => {
      const inX = rx < 0 ? -9.1 : 9.1, outX = rx < 0 ? -9.9 : 9.9, ledX = rx < 0 ? -9.08 : 9.08;
      poly([[outX, 0.85, 1], [inX, 0.85, 1], [inX, 0.85, 160], [outX, 0.85, 160]], '#334155');
      poly([[inX, 0, 1], [inX, 0.85, 1], [inX, 0.85, 160], [inX, 0, 160]], '#64748b');
      poly([[ledX, 0.55, 1], [ledX, 0.72, 1], [ledX, 0.72, 160], [ledX, 0.55, 160]], '#38bdf8');
      poly([[rx - 0.12, 1.35, 1], [rx + 0.12, 1.35, 1], [rx + 0.12, 1.35, 160], [rx - 0.12, 1.35, 160]], '#f8fafc');

      for (let z1 = -bridgeZ; z1 < 150; z1 += 30) {
        const z2 = z1 + 30;
        if (z1 >= 1) {
          poly([[rx - 0.35, 0, z1], [rx + 0.35, 0, z1], [rx + 0.25, 11.5, z1], [rx - 0.25, 11.5, z1]], '#ea580c');
          poly([[rx - 0.42, 11.2, z1 - 0.3], [rx + 0.42, 11.2, z1 - 0.3], [rx + 0.42, 11.8, z1 + 0.3], [rx - 0.42, 11.8, z1 + 0.3]], '#facc15');
        }
        // असली 3D वक्र (Curve) जो कभी नहीं हिलेगा
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        let started = false;
        for (let step = 0; step <= 10; step++) {
          const t = step / 10, cz = z1 + t * 30;
          if (cz < 1) continue;
          const cy = 1.6 + 9.6 * Math.pow(2 * t - 1, 2);
          const pt = proj(rx, cy, cz);
          if (!started) { ctx.moveTo(pt.x, pt.y); started = true; }
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
      }
    });
  }
};
const envWithoutMountains = drawEnv;
drawEnv = function(w, hor, cycle) {
  envWithoutMountains(w, hor, cycle);
  // पहाड़ों को ढकने के लिए साफ़ नीला आसमान
  ctx.fillStyle = '#4fc3f7';
  ctx.fillRect(0, 0, w, hor);
};
let cityZ = 0;

function drawRealCityBuilding(x, z, h, type) {
  const isL = x < 0, hw = 2.7;
  // 1. गगनचुंबी काँच की इमारत (Glass Skyscraper + Antenna)
  if (type === 0) {
    const th = h + 4.5;
    poly([[x - hw, th, z], [x + hw, th, z], [x + hw, th, z + 5.4], [x - hw, th, z + 5.4]], '#0369a1');
    if (isL) poly([[x + hw, 0, z], [x + hw, th, z], [x + hw, th, z + 5.4], [x + hw, 0, z + 5.4]], '#0c4a6e');
    else poly([[x - hw, 0, z], [x - hw, th, z], [x - hw, th, z + 5.4], [x - hw, 0, z + 5.4]], '#0c4a6e');
    poly([[x - hw, 0, z], [x + hw, 0, z], [x + hw, th, z], [x - hw, th, z]], '#0284c7');
    for (let wy = 2.6; wy < th - 0.8; wy += 1.5) {
      poly([[x - 2.1, wy, z - 0.04], [x + 2.1, wy, z - 0.04], [x + 2.1, wy + 0.75, z - 0.04], [x - 2.1, wy + 0.75, z - 0.04]], '#bae6fd');
    }
    // छत का एंटीना और लाल बत्ती
    poly([[x - 0.12, th, z + 2.5], [x + 0.12, th, z + 2.5], [x + 0.12, th + 3.2, z + 2.5], [x - 0.12, th + 3.2, z + 2.5]], '#cbd5e1');
    poly([[x - 0.24, th + 3.2, z + 2.5], [x + 0.24, th + 3.2, z + 2.5], [x + 0.24, th + 3.6, z + 2.5], [x - 0.24, th + 3.6, z + 2.5]], '#ef4444');
  }
  // 2. ईंटों वाला आवासीय अपार्टमेंट (Apartment Building)
  else if (type === 1) {
    const th = h + 1.5;
    poly([[x - hw, th, z], [x + hw, th, z], [x + hw, th, z + 5.4], [x - hw, th, z + 5.4]], '#9a3412');
    if (isL) poly([[x + hw, 0, z], [x + hw, th, z], [x + hw, th, z + 5.4], [x + hw, 0, z + 5.4]], '#7c2d12');
    else poly([[x - hw, 0, z], [x - hw, th, z], [x - hw, th, z + 5.4], [x - hw, 0, z + 5.4]], '#7c2d12');
    poly([[x - hw, 0, z], [x + hw, 0, z], [x + hw, th, z], [x - hw, th, z]], '#c2410c');
    for (let wy = 2.6; wy < th - 0.8; wy += 1.9) {
      [-1.6, 0, 1.6].forEach(wx => {
        poly([[x + wx - 0.48, wy, z - 0.04], [x + wx + 0.48, wy, z - 0.04], [x + wx + 0.48, wy + 0.95, z - 0.04], [x + wx - 0.48, wy + 0.95, z - 0.04]], '#fef08a');
      });
    }
    poly([[x - 1.3, th, z + 1.2], [x + 1.3, th, z + 1.2], [x + 1.3, th + 1.1, z + 1.2], [x - 1.3, th + 1.1, z + 1.2]], '#fed7aa');
  }
  // 3. स्टेप-डिज़ाइन कॉर्पोरेट ऑफिस टावर (Corporate Office Tower)
  else if (type === 2) {
    const h1 = h * 0.65, h2 = h + 3.2;
    poly([[x - 2.9, h1, z], [x + 2.9, h1, z], [x + 2.9, h1, z + 5.5], [x - 2.9, h1, z + 5.5]], '#475569');
    if (isL) poly([[x + 2.9, 0, z], [x + 2.9, h1, z], [x + 2.9, h1, z + 5.5], [x + 2.9, 0, z + 5.5]], '#1e293b');
    else poly([[x - 2.9, 0, z], [x - 2.9, h1, z], [x - 2.9, h1, z + 5.5], [x - 2.9, 0, z + 5.5]], '#1e293b');
    poly([[x - 2.9, 0, z], [x + 2.9, 0, z], [x + 2.9, h1, z], [x - 2.9, h1, z]], '#334155');
    poly([[x - 1.8, h2, z + 0.8], [x + 1.8, h2, z + 0.8], [x + 1.8, h2, z + 4.4], [x - 1.8, h2, z + 4.4]], '#64748b');
    if (isL) poly([[x + 1.8, h1, z + 0.8], [x + 1.8, h2, z + 0.8], [x + 1.8, h2, z + 4.4], [x + 1.8, h1, z + 4.4]], '#334155');
    else poly([[x - 1.8, h1, z + 0.8], [x - 1.8, h2, z + 0.8], [x - 1.8, h2, z + 4.4], [x - 1.8, h1, z + 4.4]], '#334155');
    poly([[x - 1.8, h1, z + 0.8], [x + 1.8, h1, z + 0.8], [x + 1.8, h2, z + 0.8], [x - 1.8, h2, z + 0.8]], '#475569');
    for (let wy = h1 + 0.8; wy < h2 - 0.6; wy += 1.5) {
      poly([[x - 1.2, wy, z + 0.76], [x + 1.2, wy, z + 0.76], [x + 1.2, wy + 0.65, z + 0.76], [x - 1.2, wy + 0.65, z + 0.76]], '#fde047');
    }
  }
  // 4. आधुनिक शॉपिंग मॉल / प्लाज़ा (Modern Mall)
  else {
    const th = h + 1.8;
    poly([[x - hw, th, z], [x + hw, th, z], [x + hw, th, z + 5.4], [x - hw, th, z + 5.4]], '#115e59');
    if (isL) poly([[x + hw, 0, z], [x + hw, th, z], [x + hw, th, z + 5.4], [x + hw, 0, z + 5.4]], '#134e4a');
    else poly([[x - hw, 0, z], [x - hw, th, z], [x - hw, th, z + 5.4], [x - hw, 0, z + 5.4]], '#134e4a');
    poly([[x - hw, 0, z], [x + hw, 0, z], [x + hw, th, z], [x - hw, th, z]], '#0d9488');
    for (let wy = 2.6; wy < th - 0.8; wy += 1.9) {
      poly([[x - 2.1, wy, z - 0.04], [x - 0.3, wy, z - 0.04], [x - 0.3, wy + 0.95, z - 0.04], [x - 2.1, wy + 0.95, z - 0.04]], '#ccfbf1');
      poly([[x + 0.3, wy, z - 0.04], [x + 2.1, wy, z - 0.04], [x + 2.1, wy + 0.95, z - 0.04], [x + 0.3, wy + 0.95, z - 0.04]], '#ccfbf1');
    }
  }

  // हर इमारत के नीचे ग्राउंड फ्लोर शोरूम और रंग-बिरंगा साइनबोर्ड
  const signCols = ['#ef4444', '#2563eb', '#16a34a', '#d97706'];
  const sCol = signCols[(type + (isL ? 0 : 1)) % 4];
  poly([[x - 2.3, 1.55, z - 0.08], [x + 2.3, 1.55, z - 0.08], [x + 2.3, 2.15, z - 0.08], [x - 2.3, 2.15, z - 0.08]], sCol);
  poly([[x - 2.0, 0.25, z - 0.06], [x + 2.0, 0.25, z - 0.06], [x + 2.0, 1.45, z - 0.06], [x - 2.0, 1.45, z - 0.06]], '#e0f2fe');
}

const envWithRealCity = drawEnv;
drawEnv = function(w, hor, cycle) {
  envWithRealCity(w, hor, cycle);
  if (cycle < 300) {
    cityZ = (cityZ + speed) % 30;
    // 1. सड़क के दोनों तरफ़ फुटपाथ (Sidewalks)
    poly([[-12.2, 0.25, 1], [-9.0, 0.25, 1], [-9.0, 0.25, 160], [-12.2, 0.25, 160]], '#94a3b8');
    poly([[9.0, 0.25, 1], [12.2, 0.25, 1], [12.2, 0.25, 160], [9.0, 0.25, 160]], '#94a3b8');
    poly([[-9.0, 0, 1], [-9.0, 0.25, 1], [-9.0, 0.25, 160], [-9.0, 0, 160]], '#475569');
    poly([[9.0, 0, 1], [9.0, 0.25, 1], [9.0, 0.25, 160], [9.0, 0, 160]], '#475569');

    // 2. फुटपाथ पर काली-पीली कर्ब पट्टी और टाइल्स (स्मूथ cityZ से)
    for (let cz = 15 - (cityZ % 15); cz < 155; cz += 15) {
      if (cz < 1) continue;
      poly([[-9.35, 0.26, cz], [-9.0, 0.26, cz], [-9.0, 0.26, cz + 7.5], [-9.35, 0.26, cz + 7.5]], '#facc15');
      poly([[9.0, 0.26, cz], [9.35, 0.26, cz], [9.35, 0.26, cz + 7.5], [9.0, 0.26, cz + 7.5]], '#facc15');
      poly([[-9.35, 0.26, cz + 7.5], [-9.0, 0.26, cz + 7.5], [-9.0, 0.26, cz + 15], [-9.35, 0.26, cz + 15]], '#1e293b');
      poly([[9.0, 0.26, cz + 7.5], [9.35, 0.26, cz + 7.5], [9.35, 0.26, cz + 15], [9.0, 0.26, cz + 15]], '#1e293b');
    }

    // 3. शहर की आधुनिक स्ट्रीट लाइट्स और नीला दिशा साइनबोर्ड
    for (let lz = 30 - cityZ; lz < 150; lz += 30) {
      if (lz < 4) continue;
      [-9.6, 9.6].forEach(lx => {
        const armEnd = lx < 0 ? lx + 1.5 : lx - 1.5;
        poly([[lx - 0.11, 0.25, lz], [lx + 0.11, 0.25, lz], [lx + 0.11, 5.4, lz], [lx - 0.11, 5.4, lz]], '#1e293b');
        poly([[lx, 5.25, lz], [armEnd, 5.5, lz], [armEnd, 5.65, lz], [lx, 5.4, lz]], '#475569');
        poly([[armEnd - 0.3, 5.42, lz - 0.12], [armEnd + 0.3, 5.42, lz - 0.12], [armEnd + 0.3, 5.52, lz + 0.22], [armEnd - 0.3, 5.52, lz + 0.22]], '#fef08a');
      });
    }
  }
};

const boxWithRealCity = rawBox;
rawBox = function(x, y, z, w, h, d, c1, c2, c3) {
  const cycle = Math.floor(score) % 900;
  if (cycle < 300 && Math.abs(x) > 10 && h > 4) {
    const bType = Math.abs(Math.floor(h * 3 + (x < 0 ? 1 : 2))) % 4;
    drawRealCityBuilding(x, z, h, bType);
    return;
  }
  boxWithRealCity(x, y, z, w, h, d, c1, c2, c3);
};
const envWithSkyline = drawEnv;
drawEnv = function(w, hor, cycle) {
  envWithSkyline(w, hor, cycle);

  // 1. आसमान में चमकता सूरज और हल्के सफेद बादल
  ctx.save();
  const sunX = w * 0.82, sunY = hor * 0.32;
  const sunGrad = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 75);
  sunGrad.addColorStop(0, 'rgba(255, 253, 224, 1)');
  sunGrad.addColorStop(0.35, 'rgba(254, 240, 138, 0.5)');
  sunGrad.addColorStop(1, 'rgba(79, 195, 247, 0)');
  ctx.fillStyle = sunGrad;
  ctx.beginPath(); ctx.arc(sunX, sunY, 75, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  [
    { x: 0.14, y: 0.25, s: 1.0 },
    { x: 0.36, y: 0.18, s: 0.8 },
    { x: 0.62, y: 0.28, s: 1.1 }
  ].forEach(c => {
    const cx = w * c.x, cy = hor * c.y, r = 24 * c.s;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.9, cy - r * 0.2, r * 0.85, 0, Math.PI * 2);
    ctx.arc(cx + r * 1.7, cy, r * 0.75, 0, Math.PI * 2);
    ctx.fill();
  });

  // 2. शहर के हिस्से (0-300 स्कोर) में इमारतों के पीछे दूर की स्काईलाइन (Distant Skyline)
  if (cycle < 300) {
    // क्षितिज पर हल्की नीली-सुनहरी रोशनी
    const hGrad = ctx.createLinearGradient(0, hor - 95, 0, hor);
    hGrad.addColorStop(0, 'rgba(79, 195, 247, 0)');
    hGrad.addColorStop(1, 'rgba(186, 230, 253, 0.55)');
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, hor - 95, w, 95);

    // पीछे की लेयर (हल्के नीले-स्लेटी रंग की दूर वाली ऊँची इमारतें)
    const backTowers = [
      { x: 0.01, w: 0.06, h: 68 }, { x: 0.08, w: 0.05, h: 92 }, { x: 0.14, w: 0.07, h: 58 },
      { x: 0.22, w: 0.05, h: 105 }, { x: 0.28, w: 0.06, h: 74 }, { x: 0.35, w: 0.04, h: 88 },
      { x: 0.40, w: 0.05, h: 62 }, { x: 0.55, w: 0.05, h: 65 }, { x: 0.61, w: 0.06, h: 95 },
      { x: 0.68, w: 0.05, h: 72 }, { x: 0.74, w: 0.07, h: 108 }, { x: 0.82, w: 0.05, h: 78 },
      { x: 0.88, w: 0.06, h: 96 }, { x: 0.95, w: 0.05, h: 64 }
    ];
    backTowers.forEach(t => {
      const bx = w * t.x, bw = w * t.w;
      ctx.fillStyle = '#64748b';
      ctx.fillRect(bx, hor - t.h, bw, t.h);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(bx, hor - t.h, bw * 0.25, t.h);
    });

    // आगे की लेयर (गहरे रंग की इमारतें + छोटी पीली/नीली खिड़कियाँ)
    const midTowers = [
      { x: 0.03, w: 0.055, h: 52 }, { x: 0.11, w: 0.06, h: 76 }, { x: 0.19, w: 0.05, h: 48 },
      { x: 0.25, w: 0.055, h: 84 }, { x: 0.32, w: 0.05, h: 56 }, { x: 0.38, w: 0.04, h: 42 },
      { x: 0.58, w: 0.045, h: 46 }, { x: 0.64, w: 0.055, h: 78 }, { x: 0.71, w: 0.05, h: 54 },
      { x: 0.78, w: 0.06, h: 86 }, { x: 0.85, w: 0.05, h: 60 }, { x: 0.91, w: 0.06, h: 74 }
    ];
    midTowers.forEach((t, idx) => {
      const bx = w * t.x, bw = w * t.w;
      ctx.fillStyle = '#334155';
      ctx.fillRect(bx, hor - t.h, bw, t.h);
      // दूर की इमारतों की छोटी-छोटी खिड़कियाँ
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(254, 240, 138, 0.55)' : 'rgba(186, 230, 253, 0.55)';
      for (let wy = hor - t.h + 8; wy < hor - 6; wy += 9) {
        for (let wx = bx + 5; wx < bx + bw - 6; wx += 8) {
          ctx.fillRect(wx, wy, 4, 4);
        }
      }
    });
  }
  ctx.restore();
};
const boxWithSideCity = rawBox;
rawBox = function(x, y, z, w, h, d, c1, c2, c3) {
  const cycle = Math.floor(score) % 900;
  if (cycle < 300 && Math.abs(x) > 10 && h > 4) {
    const isL = x < 0;
    // 1. मुख्य इमारतों के ठीक पीछे बाएँ और दाएँ तरफ़ की दूसरी कतार की 3D इमारतें
    const sideX1 = isL ? -22.5 : 22.5;
    const sideX2 = isL ? -31.5 : 31.5;
    const t1 = Math.abs(Math.floor(h * 2 + 1)) % 4;
    const t2 = Math.abs(Math.floor(h * 3 + 2)) % 4;

    drawRealCityBuilding(sideX2, z + 6, h + 3.5, t2);
    drawRealCityBuilding(sideX1, z + 2, h + 1.8, t1);

    // 2. खाली ग्रे मैदान में पार्क की हरी घास और सड़क किनारे के पेड़
    if (z >= 4) {
      drawPremiumTree(isL ? -18.0 : 18.0, z + 10, 0.78);
      drawPremiumTree(isL ? -27.0 : 27.0, z + 14, 0.85);
    }
  }
  boxWithSideCity(x, y, z, w, h, d, c1, c2, c3);
};
function drawCoconutTree(tx, tz, sc) {
  if (tz < 6 || tz > 152) return;
  const pB = proj(tx, 0, tz), pT = proj(tx, 9.2 * sc, tz), th = Math.abs(pB.y - pT.y);
  if (th < 10) return;

  ctx.save();
  ctx.translate(pB.x, pB.y);

  // 1. ज़मीन पर परछाई
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.beginPath();
  ctx.ellipse(0, 1, th * 0.28, th * 0.05, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. हल्का मुड़ा हुआ नारियल का तना (Curved Segmented Trunk)
  const curveX = (tx < 0 ? 1 : -1) * th * 0.08;
  ctx.fillStyle = '#6d4c41';
  ctx.beginPath();
  ctx.moveTo(-th * 0.045, 0);
  ctx.quadraticCurveTo(curveX - th * 0.02, -th * 0.5, curveX - th * 0.018, -th * 0.88);
  ctx.lineTo(curveX + th * 0.018, -th * 0.88);
  ctx.quadraticCurveTo(curveX + th * 0.02, -th * 0.5, th * 0.045, 0);
  ctx.closePath();
  ctx.fill();

  // तने पर धारियाँ (Rings)
  ctx.strokeStyle = '#3e2723';
  ctx.lineWidth = Math.max(1, th * 0.012);
  for (let i = 1; i <= 6; i++) {
    const ry = -th * (i * 0.13);
    const rx = curveX * (i / 7);
    ctx.beginPath();
    ctx.moveTo(rx - th * 0.025, ry);
    ctx.lineTo(rx + th * 0.025, ry);
    ctx.stroke();
  }

  // 3. ऊपर लटके हुए नारियल (Coconuts)
  const topX = curveX, topY = -th * 0.88;
  ctx.fillStyle = '#3e2723';
  [[-0.025, 0.02], [0.025, 0.02], [0, 0.035]].forEach(([ox, oy]) => {
    ctx.beginPath();
    ctx.arc(topX + th * ox, topY + th * oy, Math.max(1.8, th * 0.024), 0, Math.PI * 2);
    ctx.fill();
  });

  // 4. नारियल के लंबे लहराते पत्ते (Palm Fronds)
  const fronds = [
    { dx: -0.42, dy: -0.05, cy: -0.22, c: '#15803d' },
    { dx: 0.42,  dy: -0.05, cy: -0.22, c: '#16a34a' },
    { dx: -0.36, dy: 0.14,  cy: -0.12, c: '#166534' },
    { dx: 0.36,  dy: 0.14,  cy: -0.12, c: '#15803d' },
    { dx: -0.22, dy: -0.18, cy: -0.28, c: '#22c55e' },
    { dx: 0.22,  dy: -0.18, cy: -0.28, c: '#22c55e' }
  ];
  fronds.forEach(f => {
    ctx.fillStyle = f.c;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(topX + th * (f.dx * 0.55), topY + th * f.cy, topX + th * f.dx, topY + th * f.dy);
    ctx.quadraticCurveTo(topX + th * (f.dx * 0.5), topY + th * (f.cy + 0.07), topX, topY + th * 0.02);
    ctx.closePath();
    ctx.fill();
  });

  ctx.restore();
}

rawBox = function(x, y, z, w, h, d, c1, c2, c3) {
  const cycle = Math.floor(score) % 900;
  if (cycle < 300 && Math.abs(x) > 10 && h > 4) {
    const isL = x < 0;
    // पीछे की इमारतें (मुख्य इमारत के बराबर z पर ताकि बिल्कुल न हिलें)
    drawRealCityBuilding(isL ? -31.5 : 31.5, z, h + 3.5, Math.abs(Math.floor(h * 3 + 2)) % 4);
    drawRealCityBuilding(isL ? -22.5 : 22.5, z, h + 1.8, Math.abs(Math.floor(h * 2 + 1)) % 4);

    // दो इमारतों के ठीक बीच की खुली जगह (z + 12) पर स्थिर नारियल के पेड़
    drawCoconutTree(isL ? -17.5 : 17.5, z + 12, 0.92);
    drawCoconutTree(isL ? -27.0 : 27.0, z + 12, 1.05);
  }
  boxWithRealCity(x, y, z, w, h, d, c1, c2, c3);
};
// 1. शहर के अंदर पुराने हिलते हुए पेड़ों को बंद करना और सिर्फ़ इमारतें बनाना
rawBox = function(x, y, z, w, h, d, c1, c2, c3) {
  const cycle = Math.floor(score) % 900;
  if (cycle < 300 && Math.abs(x) > 10 && h > 4) {
    const isL = x < 0;
    drawRealCityBuilding(isL ? -31.5 : 31.5, z, h + 3.5, Math.abs(Math.floor(h * 3 + 2)) % 4);
    drawRealCityBuilding(isL ? -22.5 : 22.5, z, h + 1.8, Math.abs(Math.floor(h * 2 + 1)) % 4);
    drawRealCityBuilding(x, z, h, Math.abs(Math.floor(h * 3 + (isL ? 1 : 2))) % 4);
    return;
  }
  const hw = w / 2;
  const k1 = Array.isArray(c1) ? c1.at(0) : c1;
  const k2 = Array.isArray(c2) ? c2.at(1) : c2;
  const k3 = Array.isArray(c3) ? c3.at(2) : c3;
  poly([[x - hw, y + h, z], [x + hw, y + h, z], [x + hw, y + h, z + d], [x - hw, y + h, z + d]], k1);
  if (x > 0) poly([[x - hw, y, z], [x - hw, y + h, z], [x - hw, y + h, z + d], [x - hw, y, z + d]], k2);
  else poly([[x + hw, y, z], [x + hw, y + h, z], [x + hw, y + h, z + d], [x + hw, y, z + d]], k2);
  poly([[x - hw, y, z], [x + hw, y, z], [x + hw, y + h, z], [x - hw, y + h, z]], k3);
};

// 2. नारियल के पेड़ों को अलग से दूर से पास की ओर (Smoothly) बनाना ताकि वे कभी न हिलें
let cocoZ = 0;
const envWithStableCoconuts = drawEnv;
drawEnv = function(w, hor, cycle) {
  envWithStableCoconuts(w, hor, cycle);
  if (cycle < 300) {
    cocoZ = (cocoZ + speed) % 24;
    for (let z = 144 - cocoZ; z >= 8; z -= 24) {
      drawCoconutTree(-18.2, z, 0.95);
      drawCoconutTree(18.2, z, 0.95);
      drawCoconutTree(-27.2, z + 12, 1.05);
      drawCoconutTree(27.2, z + 12, 1.05);
    }
  }
};
// 1. पिछले ओवरराइट को हटाकर साफ env चलाना
drawEnv = envWithSkyline;

// 2. नारियल के पेड़ों को इमारतों के साथ सही 3D क्रम में और फुटपाथ किनारे बनाना
rawBox = function(x, y, z, w, h, d, c1, c2, c3) {
  const cycle = Math.floor(score) % 900;
  if (cycle < 300 && Math.abs(x) > 10 && h > 4) {
    const isL = x < 0;
    // पीछे वाली इमारतें
    drawRealCityBuilding(isL ? -31.5 : 31.5, z, h + 3.5, Math.abs(Math.floor(h * 3 + 2)) % 4);
    drawRealCityBuilding(isL ? -22.5 : 22.5, z, h + 1.8, Math.abs(Math.floor(h * 2 + 1)) % 4);
    // मुख्य सड़क किनारे की इमारत
    drawRealCityBuilding(x, z, h, Math.abs(Math.floor(h * 3 + (isL ? 1 : 2))) % 4);
    // फुटपाथ किनारे (x = -10.8 / 10.8) और इमारतों के पास स्थिर नारियल के पेड़ (z पर ही ताकि बीच में गायब न हों)
    drawCoconutTree(isL ? -10.8 : 10.8, z, 0.85);
    drawCoconutTree(isL ? -18.2 : 18.2, z + 3, 1.0);
    return;
  }
  const hw = w / 2;
  const k1 = Array.isArray(c1) ? c1.at(0) : c1;
  const k2 = Array.isArray(c2) ? c2.at(1) : c2;
  const k3 = Array.isArray(c3) ? c3.at(2) : c3;
  poly([[x - hw, y + h, z], [x + hw, y + h, z], [x + hw, y + h, z + d], [x - hw, y + h, z + d]], k1);
  if (x > 0) poly([[x - hw, y, z], [x - hw, y + h, z], [x - hw, y + h, z + d], [x - hw, y, z + d]], k2);
  else poly([[x + hw, y, z], [x + hw, y + h, z], [x + hw, y + h, z + d], [x + hw, y, z + d]], k2);
  poly([[x - hw, y, z], [x + hw, y, z], [x + hw, y + h, z], [x - hw, y + h, z]], k3);
};
rawBox = function(x, y, z, w, h, d, c1, c2, c3) {
  const cycle = Math.floor(score) % 900;
  if (cycle < 300 && Math.abs(x) > 10 && h > 4) {
    const isL = x < 0;
    // पीछे वाली इमारतें
    drawRealCityBuilding(isL ? -31.5 : 31.5, z, h + 3.5, Math.abs(Math.floor(h * 3 + 2)) % 4);
    drawRealCityBuilding(isL ? -22.5 : 22.5, z, h + 1.8, Math.abs(Math.floor(h * 2 + 1)) % 4);
    // मुख्य सड़क किनारे की इमारत
    drawRealCityBuilding(x, z, h, Math.abs(Math.floor(h * 3 + (isL ? 1 : 2))) % 4);

    // पीछे वाली लाइन के पेड़ हटा दिए गए हैं, और आगे सिर्फ़ चुनिंदा इमारतों (आधे) के पास ही नारियल का पेड़ दिखेगा
    if (Math.floor(h) % 2 === 0) {
      drawCoconutTree(isL ? -10.8 : 10.8, z, 0.85);
    }
    return;
  }
  const hw = w / 2;
  const k1 = Array.isArray(c1) ? c1.at(0) : c1;
  const k2 = Array.isArray(c2) ? c2.at(1) : c2;
  const k3 = Array.isArray(c3) ? c3.at(2) : c3;
  poly([[x - hw, y + h, z], [x + hw, y + h, z], [x + hw, y + h, z + d], [x - hw, y + h, z + d]], k1);
  if (x > 0) poly([[x - hw, y, z], [x - hw, y + h, z], [x - hw, y + h, z + d], [x - hw, y, z + d]], k2);
  else poly([[x + hw, y, z], [x + hw, y + h, z], [x + hw, y + h, z + d], [x + hw, y, z + d]], k2);
  poly([[x - hw, y, z], [x + hw, y, z], [x + hw, y + h, z], [x - hw, y + h, z]], k3);
};
const envRestoreSkyline = drawEnv;
drawEnv = function(w, hor, cycle) {
  envRestoreSkyline(w, hor, cycle);

  if (cycle < 300) {
    ctx.save();
    // 1. क्षितिज पर हल्की नीली-सुनहरी रोशनी
    const hGrad = ctx.createLinearGradient(0, hor - 95, 0, hor);
    hGrad.addColorStop(0, 'rgba(79, 195, 247, 0)');
    hGrad.addColorStop(1, 'rgba(186, 230, 253, 0.55)');
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, hor - 95, w, 95);

    // 2. पीछे की लेयर (हल्के नीले-स्लेटी रंग की दूर वाली ऊँची इमारतें)
    const backTowers = [
      { x: 0.01, w: 0.06, h: 68 }, { x: 0.08, w: 0.05, h: 92 }, { x: 0.14, w: 0.07, h: 58 },
      { x: 0.22, w: 0.05, h: 105 }, { x: 0.28, w: 0.06, h: 74 }, { x: 0.35, w: 0.04, h: 88 },
      { x: 0.40, w: 0.05, h: 62 }, { x: 0.55, w: 0.05, h: 65 }, { x: 0.61, w: 0.06, h: 95 },
      { x: 0.68, w: 0.05, h: 72 }, { x: 0.74, w: 0.07, h: 108 }, { x: 0.82, w: 0.05, h: 78 },
      { x: 0.88, w: 0.06, h: 96 }, { x: 0.95, w: 0.05, h: 64 }
    ];
    backTowers.forEach(t => {
      const bx = w * t.x, bw = w * t.w;
      ctx.fillStyle = '#64748b';
      ctx.fillRect(bx, hor - t.h, bw, t.h);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(bx, hor - t.h, bw * 0.25, t.h);
    });

    // 3. आगे की लेयर (गहरे रंग की छायादार इमारतें + छोटी पीली/नीली खिड़कियाँ)
    const midTowers = [
      { x: 0.03, w: 0.055, h: 52 }, { x: 0.11, w: 0.06, h: 76 }, { x: 0.19, w: 0.05, h: 48 },
      { x: 0.25, w: 0.055, h: 84 }, { x: 0.32, w: 0.05, h: 56 }, { x: 0.38, w: 0.04, h: 42 },
      { x: 0.58, w: 0.045, h: 46 }, { x: 0.64, w: 0.055, h: 78 }, { x: 0.71, w: 0.05, h: 54 },
      { x: 0.78, w: 0.06, h: 86 }, { x: 0.85, w: 0.05, h: 60 }, { x: 0.91, w: 0.06, h: 74 }
    ];
    midTowers.forEach((t, idx) => {
      const bx = w * t.x, bw = w * t.w;
      ctx.fillStyle = '#334155';
      ctx.fillRect(bx, hor - t.h, bw, t.h);
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(254, 240, 138, 0.55)' : 'rgba(186, 230, 253, 0.55)';
      for (let wy = hor - t.h + 8; wy < hor - 6; wy += 9) {
        for (let wx = bx + 5; wx < bx + bw - 6; wx += 8) {
          ctx.fillRect(wx, wy, 4, 4);
        }
      }
    });
    ctx.restore();
  }
};
const envFixBridgeTop = drawEnv;
drawEnv = function(w, hor, cycle) {
  envFixBridgeTop(w, hor, cycle);
  if (cycle >= 300 && cycle < 600) {
    [-9.45, 9.45].forEach(rx => {
      for (let z1 = -bridgeZ; z1 < 150; z1 += 30) {
        if (z1 >= 1) {
          poly([[rx - 0.35, 0, z1], [rx + 0.35, 0, z1], [rx + 0.25, 11.5, z1], [rx - 0.25, 11.5, z1]], '#ea580c');
          poly([[rx - 0.42, 11.2, z1 - 0.3], [rx + 0.42, 11.2, z1 - 0.3], [rx + 0.42, 11.8, z1 + 0.3], [rx - 0.42, 11.8, z1 + 0.3]], '#facc15');
        }
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        let started = false;
        for (let step = 0; step <= 10; step++) {
          const t = step / 10, cz = z1 + t * 30;
          if (cz < 1) continue;
          const cy = 1.6 + 9.6 * Math.pow(2 * t - 1, 2);
          const pt = proj(rx, cy, cz);
          if (!started) { ctx.moveTo(pt.x, pt.y); started = true; }
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
      }
    });
  }
};
const boxWithJunglePine = rawBox;
rawBox = function(x, y, z, w, h, d, c1, c2, c3) {
  const cycle = Math.floor(score) % 900;
  if (cycle >= 600 && Math.abs(x) > 10) {
    // पुराने चौकोर पेड़ों के तने (y === 0) की जगह प्रीमियम 3D देवदार (Pine) के पेड़ बनाना
    if (y === 0) {
      drawPremiumTree(x < 0 ? -19.5 : 19.5, z + 12, 1.25);
      drawPremiumTree(x < 0 ? -12.8 : 12.8, z, 1.0);
    }
    return;
  }
  boxWithJunglePine(x, y, z, w, h, d, c1, c2, c3);
};
rawBox = function(x, y, z, w, h, d, c1, c2, c3) {
  const cycle = Math.floor(score) % 900;
  if (cycle < 300 && Math.abs(x) > 10 && h > 4) {
    const isL = x < 0;
    const baseIdx = Math.round(h * 7 + (isL ? 0 : 2));
    
    // पीछे वाली इमारतें (अलग-अलग रंगों और डिज़ाइन में)
    drawRealCityBuilding(isL ? -31.5 : 31.5, z, h + 3.5, (baseIdx + 2) % 4);
    drawRealCityBuilding(isL ? -22.5 : 22.5, z, h + 1.8, (baseIdx + 1) % 4);
    // मुख्य सड़क किनारे की इमारत (दाईं और बाईं दोनों तरफ़ अलग-अलग रंग)
    drawRealCityBuilding(x, z, h, baseIdx % 4);

    if (Math.floor(h) % 2 === 0) {
      drawCoconutTree(isL ? -10.8 : 10.8, z, 0.85);
    }
    return;
  }
  boxWithJunglePine(x, y, z, w, h, d, c1, c2, c3);
};
// दाईं और बाईं दोनों तरफ़ की इमारतों को अलग-अलग रंग और डिज़ाइन (0, 1, 2, 3) देना
if (typeof bldgs !== 'undefined') {
  bldgs.forEach((b, i) => { b.cType = (i + (b.side > 0 ? 1 : 0)) % 4; });
}

rawBox = function(x, y, z, w, h, d, c1, c2, c3) {
  const cycle = Math.floor(score) % 900;
  if (cycle < 300 && Math.abs(x) > 10 && h > 4) {
    const isL = x < 0;
    const match = bldgs.find(b => Math.abs(b.z - z) < 0.5 && (b.side < 0) === isL);
    const t = match ? (match.cType ?? (match.cType = Math.floor(Math.random() * 4))) : (isL ? 0 : 1);

    drawRealCityBuilding(isL ? -31.5 : 31.5, z, h + 3.5, (t + 2) % 4);
    drawRealCityBuilding(isL ? -22.5 : 22.5, z, h + 1.8, (t + 1) % 4);
    drawRealCityBuilding(x, z, h, t);

    if (t % 2 === 0) {
      drawCoconutTree(isL ? -10.8 : 10.8, z, 0.85);
    }
    return;
  }
  boxWithJunglePine(x, y, z, w, h, d, c1, c2, c3);
};
const currentBoxFn = rawBox;
rawBox = function(x, y, z, w, h, d, c1, c2, c3) {
  const cycle = Math.floor(score) % 900;
  if (cycle >= 600 && Math.abs(x) > 10) {
    if (y === 0) {
      drawPremiumTree(x < 0 ? -19.5 : 19.5, z + 12, 1.25);
      drawPremiumTree(x < 0 ? -12.8 : 12.8, z, 1.0);
    }
    return;
  }
  currentBoxFn(x, y, z, w, h, d, c1, c2, c3);
};
let weatherMode = 'day'; // 'day', 'night', 'rain'
let rainDrops = Array.from({ length: 120 }, () => ({
  x: Math.random() * window.innerWidth,
  y: Math.random() * window.innerHeight,
  l: 12 + Math.random() * 14,
  s: 11 + Math.random() * 8
}));
const nightStars = Array.from({ length: 65 }, () => ({
  x: Math.random(),
  y: Math.random() * 0.9,
  r: 0.8 + Math.random() * 1.4
}));

// 1. ऊपर HUD में 'मेन्यू' बटन की जगह/साथ '⚙️ सेटिंग्स' बटन और सेटिंग्स पैनल बनाना
(function initGameSettingsUI() {
  const exitBtn = document.getElementById('exit');
  if (exitBtn) {
    exitBtn.innerText = '⚙️ सेटिंग्स';
    exitBtn.style.background = '#334155';
    exitBtn.style.border = '1px solid #94a3b8';
    exitBtn.onclick = openSettingsModal;
  }

  let sModal = document.getElementById('settings-modal');
  if (!sModal) {
    sModal = document.createElement('div');
    sModal.id = 'settings-modal';
    Object.assign(sModal.style, {
      position: 'fixed', inset: '0', background: 'rgba(10, 15, 25, 0.82)',
      backdropFilter: 'blur(6px)', display: 'none', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', zIndex: '998', color: '#fff',
      fontFamily: 'sans-serif', textAlign: 'center'
    });
    sModal.innerHTML = `
      <div style="background: linear-gradient(145deg, #1e293b, #0f172a); border: 2px solid #38bdf8; border-radius: 18px; padding: 26px 32px; max-width: 350px; width: 90%; box-shadow: 0 20px 40px rgba(0,0,0,0.7);">
        <h2 style="color: #38bdf8; font-size: 1.6rem; margin-bottom: 16px;">⚙️ गेम सेटिंग्स</h2>
        
        <div style="text-align: left; margin-bottom: 10px; color: #cbd5e1; font-size: 0.95rem; font-weight: bold;">मौसम और समय चुनें:</div>
        <div style="display: flex; gap: 8px; margin-bottom: 22px;">
          <button id="w-day" onclick="setWeather('day')" style="flex:1; padding: 10px 6px; border-radius: 10px; border: 2px solid #facc15; background: #facc15; color: #0f172a; font-weight: bold; cursor: pointer;">☀️ दिन</button>
          <button id="w-night" onclick="setWeather('night')" style="flex:1; padding: 10px 6px; border-radius: 10px; border: 2px solid #6366f1; background: #1e293b; color: #fff; font-weight: bold; cursor: pointer;">🌙 रात</button>
          <button id="w-rain" onclick="setWeather('rain')" style="flex:1; padding: 10px 6px; border-radius: 10px; border: 2px solid #38bdf8; background: #1e293b; color: #fff; font-weight: bold; cursor: pointer;">🌧️ बारिश</button>
        </div>

        <div style="display: flex; flex-direction: column; gap: 10px;">
          <button onclick="closeSettingsModal()" style="padding: 12px; background: #22c55e; color: #052e16; border: none; border-radius: 10px; font-size: 1.05rem; font-weight: bold; cursor: pointer;">▶️ खेल जारी रखें</button>
          <button onclick="closeSettingsModal(); resetMenu();" style="padding: 12px; background: #ef4444; color: #fff; border: none; border-radius: 10px; font-size: 1.05rem; font-weight: bold; cursor: pointer;">🏠 मुख्य मेन्यू</button>
        </div>
      </div>
    `;
    document.body.appendChild(sModal);
  }
})();

function openSettingsModal() {
  active = false;
  if (loopId) cancelAnimationFrame(loopId);
  document.getElementById('settings-modal').style.display = 'flex';
}

function closeSettingsModal() {
  document.getElementById('settings-modal').style.display = 'none';
  if (document.getElementById('menu').classList.contains('hide')) {
    active = true;
    loopId = requestAnimationFrame(loop);
  }
}

function setWeather(mode) {
  weatherMode = mode;
  ['day', 'night', 'rain'].forEach(m => {
    const btn = document.getElementById('w-' + m);
    if (!btn) return;
    if (m === mode) {
      btn.style.background = m === 'day' ? '#facc15' : (m === 'night' ? '#6366f1' : '#38bdf8');
      btn.style.color = m === 'day' ? '#0f172a' : '#ffffff';
    } else {
      btn.style.background = '#1e293b';
      btn.style.color = '#ffffff';
    }
  });
}

// 2. दिन, रात और बारिश के हिसाब से आसमान और माहौल बदलना
const envBeforeWeather = drawEnv;
drawEnv = function(w, hor, cycle) {
  envBeforeWeather(w, hor, cycle);

  if (weatherMode === 'night') {
    // रात का गहरा नीला-काला आसमान
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, w, hor);
    // चमकते तारे और चाँद
    ctx.fillStyle = '#ffffff';
    nightStars.forEach(st => {
      ctx.beginPath(); ctx.arc(st.x * w, st.y * hor, st.r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath(); ctx.arc(w * 0.82, hor * 0.30, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#090d16';
    ctx.beginPath(); ctx.arc(w * 0.82 - 8, hor * 0.30 - 5, 19, 0, Math.PI * 2); ctx.fill();
    // रात में धरती को हल्का गहरा दिखाना
    ctx.fillStyle = 'rgba(5, 10, 22, 0.45)';
    ctx.fillRect(0, hor, w, canvas.height - hor);
  } else if (weatherMode === 'rain') {
    // बारिश के काले-स्लेटी बादल
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 0, w, hor);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.32)';
    ctx.fillRect(0, hor, w, canvas.height - hor);
  }
};

// 3. रात में कार की हेडलाइट बीम और बारिश की बूँदें बनाना
const carBeforeWeather = (typeof drawCar === 'function') ? drawCar : drawBMWCar;
function renderWeatherEffects() {
  if (weatherMode === 'night') {
    // रात का हल्का अंधेरा फिल्टर और कार की आगे चमकती हेडलाइट बीम
    ctx.fillStyle = 'rgba(4, 8, 20, 0.34)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const pCar = proj(px, 0.3, 7.8);
    const pFarL = proj(px - 4.2, 0, 55), pFarR = proj(px + 4.2, 0, 55);
    const beamGrad = ctx.createLinearGradient(pCar.x, pCar.y, pCar.x, pFarL.y);
    beamGrad.addColorStop(0, 'rgba(254, 249, 195, 0.48)');
    beamGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(pCar.x - 28, pCar.y - 6);
    ctx.lineTo(pFarL.x, pFarL.y);
    ctx.lineTo(pFarR.x, pFarR.y);
    ctx.lineTo(pCar.x + 28, pCar.y - 6);
    ctx.closePath();
    ctx.fill();
  }

  if (weatherMode === 'rain') {
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    rainDrops.forEach(d => {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 3, d.y + d.l);
      d.x -= 2.2;
      d.y += d.s + speed * 4;
      if (d.y > canvas.height) { d.y = -15; d.x = Math.random() * canvas.width; }
      if (d.x < 0) d.x = canvas.width;
    });
    ctx.stroke();
  }
}

// 4. गेम लूप में मौसम इफेक्ट जोड़ना और सेट भाषा अपडेट करना
const origSetLang = setLang;
setLang = function(l) {
  origSetLang(l);
  const ex = document.getElementById('exit');
  if (ex) ex.innerText = (l === 'hi') ? '⚙️ सेटिंग्स' : '⚙️ Settings';
};

const origLoopFn = loop;
loop = function() {
  origLoopFn();
  if (active) renderWeatherEffects();
};

window.openSettingsModal = openSettingsModal;
window.closeSettingsModal = closeSettingsModal;
window.setWeather = setWeather;
renderWeatherEffects = function() {
  if (weatherMode === 'night') {
    // 1. रात का हल्का अंधेरा फिल्टर
    ctx.fillStyle = 'rgba(4, 8, 20, 0.34)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 2. कार के ठीक आगे (z = 9.4 से शुरू होकर z = 62 तक) V-शेप (V-Shape) में फैलती दो हेडलाइट बीम
    const pNearL = proj(px - 0.85, 0.25, 9.4), pNearR = proj(px + 0.85, 0.25, 9.4);
    const pFarL = proj(px - 5.2, 0, 62), pFarMid = proj(px, 0, 62), pFarR = proj(px + 5.2, 0, 62);

    const beamGrad = ctx.createLinearGradient(pNearL.x, pNearL.y, pFarMid.x, pFarMid.y);
    beamGrad.addColorStop(0, 'rgba(254, 249, 195, 0.62)');
    beamGrad.addColorStop(0.55, 'rgba(254, 249, 195, 0.22)');
    beamGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');

    ctx.fillStyle = beamGrad;
    // बाईं हेडलाइट की V-बीम
    ctx.beginPath();
    ctx.moveTo(pNearL.x, pNearL.y);
    ctx.lineTo(pFarL.x, pFarL.y);
    ctx.lineTo(pFarMid.x + 12, pFarMid.y);
    ctx.closePath();
    ctx.fill();

    // दाईं हेडलाइट की V-बीम
    ctx.beginPath();
    ctx.moveTo(pNearR.x, pNearR.y);
    ctx.lineTo(pFarMid.x - 12, pFarMid.y);
    ctx.lineTo(pFarR.x, pFarR.y);
    ctx.closePath();
    ctx.fill();
  }

  if (weatherMode === 'rain') {
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    rainDrops.forEach(d => {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 3, d.y + d.l);
      d.x -= 2.2;
      d.y += d.s + speed * 4;
      if (d.y > canvas.height) { d.y = -15; d.x = Math.random() * canvas.width; }
      if (d.x < 0) d.x = canvas.width;
    });
    ctx.stroke();
  }
};
renderWeatherEffects = function() {
  if (weatherMode === 'night') {
    // 1. रात का हल्का अंधेरा फिल्टर
    ctx.fillStyle = 'rgba(4, 8, 20, 0.34)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 2. कार के ठीक आगे से सीधे सामने की ओर V-शेप (V-Shape) में फैलती एक ही चमकदार हेडलाइट बीम
    const pCar = proj(px, 0, 7.8);
    const startY = pCar.y - 42; // कार की छत/बोनट के ठीक ऊपर से शुरू
    const endY = startY - 145;  // सीधे आगे सड़क की ओर

    const beamGrad = ctx.createLinearGradient(pCar.x, startY, pCar.x, endY);
    beamGrad.addColorStop(0, 'rgba(254, 249, 195, 0.58)');
    beamGrad.addColorStop(0.6, 'rgba(254, 249, 195, 0.22)');
    beamGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');

    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(pCar.x - 16, startY);  // कार के आगे बायाँ कोना (सँकरा)
    ctx.lineTo(pCar.x + 16, startY);  // कार के आगे दायाँ कोना (सँकरा)
    ctx.lineTo(pCar.x + 135, endY);   // आगे सड़क पर दायाँ फैलाव (चौड़ा V-शेप)
    ctx.lineTo(pCar.x - 135, endY);   // आगे सड़क पर बायाँ फैलाव (चौड़ा V-शेप)
    ctx.closePath();
    ctx.fill();
  }

  if (weatherMode === 'rain') {
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    rainDrops.forEach(d => {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 3, d.y + d.l);
      d.x -= 2.2;
      d.y += d.s + speed * 4;
      if (d.y > canvas.height) { d.y = -15; d.x = Math.random() * canvas.width; }
      if (d.x < 0) d.x = canvas.width;
    });
    ctx.stroke();
  }
};
renderWeatherEffects = function() {
  if (weatherMode === 'night') {
    // 1. रात का हल्का अंधेरा फिल्टर
    ctx.fillStyle = 'rgba(4, 8, 20, 0.34)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 2. हेडलाइट की V-शेप बीम बनाना
    const pCar = proj(px, 0, 7.8);
    const startY = pCar.y - 36;
    const endY = startY - 150;

    const beamGrad = ctx.createLinearGradient(pCar.x, startY, pCar.x, endY);
    beamGrad.addColorStop(0, 'rgba(254, 249, 195, 0.65)');
    beamGrad.addColorStop(0.6, 'rgba(254, 249, 195, 0.24)');
    beamGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');

    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(pCar.x - 24, startY);
    ctx.lineTo(pCar.x + 24, startY);
    ctx.lineTo(pCar.x + 135, endY);
    ctx.lineTo(pCar.x - 135, endY);
    ctx.closePath();
    ctx.fill();

    // 3. बीम के ऊपर प्लेयर कार को दोबारा बनाना ताकि लाइट कार के ठीक आगे से निकलती दिखे
    if (typeof drawCar === 'function') drawCar(px, 7.8, pCol, true);
    else if (typeof drawBMWCar === 'function') drawBMWCar(px, 7.8, pCol, true);
  }

  if (weatherMode === 'rain') {
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    rainDrops.forEach(d => {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 3, d.y + d.l);
      d.x -= 2.2;
      d.y += d.s + speed * 4;
      if (d.y > canvas.height) { d.y = -15; d.x = Math.random() * canvas.width; }
      if (d.x < 0) d.x = canvas.width;
    });
    ctx.stroke();
  }
};
let hornTimer = 0;

// 1. स्क्रीन पर '📢' हॉर्न बटन बनाना और कीबोर्ड (H या Space) से जोड़ना
(function initHornUI() {
  const ctrl = document.getElementById('ctrl');
  if (ctrl && !document.getElementById('horn-btn')) {
    const hBtn = document.createElement('button');
    hBtn.id = 'horn-btn';
    hBtn.innerText = '📢';
    Object.assign(hBtn.style, {
      position: 'fixed', bottom: '20px', left: '200px', width: '75px', height: '75px',
      fontSize: '1.8rem', background: 'rgba(250, 204, 21, 0.88)', color: '#0f172a',
      border: '2px solid #fef08a', borderRadius: '12px', zIndex: '15', cursor: 'pointer',
      boxShadow: '0 4px 12px rgba(0,0,0,0.4)'
    });
    hBtn.onpointerdown = hBtn.onmousedown = (e) => { e.preventDefault(); triggerCarHorn(); };
    ctrl.appendChild(hBtn);
  }
})();

// 2. असली ड्यूल-टोन स्पोर्ट्स कार हॉर्न साउंड और आगे वाली कार को साइड करने का लॉजिक
function triggerCarHorn() {
  if (!active) return;
  hornTimer = 45; // इंडिकेटर चमकने का समय

  // असली कार हॉर्न साउंड (Dual-Tone 420Hz + 525Hz)
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      const hCtx = new AC();
      const osc1 = hCtx.createOscillator(), osc2 = hCtx.createOscillator(), gain = hCtx.createGain();
      osc1.type = 'sawtooth'; osc2.type = 'sawtooth';
      osc1.frequency.value = 420; osc2.frequency.value = 525;

      const filter = hCtx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 1800;

      gain.gain.setValueAtTime(0.14, hCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, hCtx.currentTime + 0.42);

      osc1.connect(filter); osc2.connect(filter);
      filter.connect(gain); gain.connect(hCtx.destination);
      osc1.start(); osc2.start();
      osc1.stop(hCtx.currentTime + 0.43); osc2.stop(hCtx.currentTime + 0.43);
      setTimeout(() => { if (hCtx.state !== 'closed') hCtx.close(); }, 500);
    }
  } catch (e) {}

  // सामने वाली ट्रैफिक कारों को इंडिकेटर देकर साइड हटने का निर्देश देना
  const mode = document.getElementById('mode').value;
  if (typeof traffic !== 'undefined') {
    traffic.forEach(t => {
      const isOncoming = (mode === 'twoway' && t.x > 0);
      // जो कार आपकी ही दिशा में आगे (z = 12 से 95) चल रही है और आपकी लेन के पास है
      if (!isOncoming && t.z > 12 && t.z < 95 && Math.abs(t.x - px) < 3.6) {
        if (t.targetX === undefined) {
          // तय करना कि कार बाएँ हटेगी या दाएँ (सड़क की सीमा -7.5 से 7.5 के अंदर)
          const minX = (mode === 'twoway') ? -7.5 : -7.5;
          const maxX = (mode === 'twoway') ? -1.5 : 7.5;
          if (t.x <= px && t.x - 3.0 >= minX) {
            t.targetX = t.x - 3.0;
            t.blinkSide = -1; // बायाँ इंडिकेटर
          } else if (t.x + 3.0 <= maxX) {
            t.targetX = t.x + 3.0;
            t.blinkSide = 1;  // दायाँ इंडिकेटर
          } else if (t.x - 3.0 >= minX) {
            t.targetX = t.x - 3.0;
            t.blinkSide = -1;
          }
        }
      }
    });
  }
}

window.addEventListener('keydown', e => {
  if (e.key === 'h' || e.key === 'H' || e.code === 'Space') {
    if (active) { e.preventDefault(); triggerCarHorn(); }
  }
});

// 3. ट्रैफिक कार का चमकता हुआ नारंगी इंडिकेटर बनाना और धीरे-धीरे साइड खिसकाना
const origDrawCarHorn = (typeof drawCar === 'function') ? drawCar : drawBMWCar;
function drawCarWithBlinker(x, z, col, isP) {
  origDrawCarHorn(x, z, col, isP);
  if (!isP && typeof traffic !== 'undefined') {
    const carObj = traffic.find(t => Math.abs(t.x - x) < 0.05 && Math.abs(t.z - z) < 0.05);
    if (carObj && carObj.blinkSide) {
      // कार को धीरे-धीरे नई लेन की तरफ़ खिसकाना
      if (carObj.targetX !== undefined && Math.abs(carObj.targetX - carObj.x) > 0.05) {
        carObj.x += (carObj.targetX - carObj.x) * 0.06;
      }
      // चमकता हुआ नारंगी इंडिकेटर (Blinker Light)
      if (Math.floor(Date.now() / 120) % 2 === 0) {
        const p = proj(carObj.x, 0, carObj.z), pT = proj(carObj.x, 1.35, carObj.z);
        const ch = Math.abs(p.y - pT.y), cw = ch * 1.65;
        if (cw >= 4) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 12;
          ctx.fillStyle = '#fbbf24';
          const bx = carObj.blinkSide < 0 ? -cw * 0.45 : cw * 0.31;
          ctx.beginPath();
          ctx.roundRect(bx, -ch * 0.48, cw * 0.14, ch * 0.09, 3);
          ctx.fill();
          ctx.restore();
        }
      }
    }
  }
}

if (typeof drawCar === 'function') drawCar = drawCarWithBlinker;
if (typeof drawBMWCar === 'function') drawBMWCar = drawCarWithBlinker;
triggerCarHorn = function() {
  if (!active) return;
  hornTimer = 45;

  // असली लग्ज़री कार का डबल 'पों-पों' (400Hz + 500Hz Major Third) हॉर्न साउंड
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      const hCtx = new AC();
      const playBlast = (startTime, duration) => {
        // दो हारमोनिक टोन (400Hz लो-टोन + 500Hz हाई-टोन) + हल्की वाइब्रेशन
        const o1 = hCtx.createOscillator(), o2 = hCtx.createOscillator(), oSub = hCtx.createOscillator();
        o1.type = 'sawtooth';
        o2.type = 'triangle';
        oSub.type = 'sine';

        // असली कार हॉर्न की हल्की पिच-ड्रॉप (अटैक पर तेज़, फिर स्थिर)
        o1.frequency.setValueAtTime(412, startTime);
        o1.frequency.exponentialRampToValueAtTime(398, startTime + 0.04);
        o2.frequency.setValueAtTime(516, startTime);
        o2.frequency.exponentialRampToValueAtTime(498, startTime + 0.04);
        oSub.frequency.setValueAtTime(200, startTime);

        // आवाज़ को मुलायम और असली बनाने के लिए डबल बैंडपास/लोपास फ़िल्टर
        const bp = hCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 650;
        bp.Q.value = 1.1;

        const lp = hCtx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 1350;

        const gain = hCtx.createGain();
        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.linearRampToValueAtTime(0.24, startTime + 0.02);
        gain.gain.setValueAtTime(0.22, startTime + duration - 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

        o1.connect(bp); o2.connect(bp); oSub.connect(lp);
        bp.connect(lp); lp.connect(gain); gain.connect(hCtx.destination);

        o1.start(startTime); o2.start(startTime); oSub.start(startTime);
        o1.stop(startTime + duration + 0.02);
        o2.stop(startTime + duration + 0.02);
        oSub.stop(startTime + duration + 0.02);
      };

      const now = hCtx.currentTime;
      playBlast(now, 0.13);        // पहला छोटा 'पों'
      playBlast(now + 0.17, 0.26); // दूसरा लंबा 'पों-ओ'
      setTimeout(() => { if (hCtx.state !== 'closed') hCtx.close(); }, 650);
    }
  } catch (e) {}

  // सामने वाली कार को इंडिकेटर देकर साइड हटने का निर्देश देना
  const mode = document.getElementById('mode').value;
  if (typeof traffic !== 'undefined') {
    traffic.forEach(t => {
      const isOncoming = (mode === 'twoway' && t.x > 0);
      if (!isOncoming && t.z > 12 && t.z < 95 && Math.abs(t.x - px) < 3.6) {
        if (t.targetX === undefined) {
          const minX = -7.5, maxX = (mode === 'twoway') ? -1.5 : 7.5;
          if (t.x <= px && t.x - 3.0 >= minX) {
            t.targetX = t.x - 3.0;
            t.blinkSide = -1;
          } else if (t.x + 3.0 <= maxX) {
            t.targetX = t.x + 3.0;
            t.blinkSide = 1;
          } else if (t.x - 3.0 >= minX) {
            t.targetX = t.x - 3.0;
            t.blinkSide = -1;
          }
        }
      }
    });
  }
};
function drawCustomVehicle(x, z, col, isP) {
  const mode = document.getElementById('mode').value;
  const isOncoming = (!isP && mode === 'twoway' && x > 0);
  if (isP) {
    spin += speed * 0.45;
    smoothTurn += (((speed > 0.02) ? (keys.l ? -1 : (keys.r ? 1 : 0)) : 0) - smoothTurn) * 0.14;
  }
  const wA = isP ? spin : (spin * 0.8 + z), turn = isP ? smoothTurn : 0;

  let vType = 0, carObj = null;
  if (!isP && typeof traffic !== 'undefined') {
    carObj = traffic.find(t => Math.abs(t.x - x) < 0.05 && Math.abs(t.z - z) < 0.05);
    if (carObj) {
      if (carObj.vType === undefined) {
        const cIdx = ['#d32f2f', '#388e3c', '#1976d2', '#f57c00', '#7b1fa2'].indexOf(col);
        carObj.vType = (cIdx >= 0) ? cIdx : Math.floor(Math.random() * 5);
      }
      vType = carObj.vType;
    }
  }

  const hScale = (!isP && vType === 2) ? 2.25 : (!isP && vType === 3 ? 2.15 : (!isP && vType === 1 ? 1.62 : 1.35));
  const p = proj(x, 0, z), pT = proj(x, hScale, z);
  const ch = Math.abs(p.y - pT.y), cw = (ch / (hScale / 1.35)) * 1.65;
  if (cw < 4) return;

  ctx.save();
  ctx.translate(p.x, p.y);
  if (isP) ctx.rotate(turn * 0.08);

  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.beginPath(); ctx.ellipse(0, 2, cw * 0.54, ch * 0.12, 0, 0, Math.PI * 2); ctx.fill();
  [-0.41, 0.41].forEach(tx => {
    const wx = tx * cw, wy = -cw * 0.11;
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(wx - cw * 0.08, wy - cw * 0.11, cw * 0.16, cw * 0.22, 4); ctx.fill();
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = Math.max(1.2, cw * 0.015);
    ctx.beginPath(); const sy = Math.sin(wA) * (cw * 0.05); ctx.moveTo(wx - cw * 0.04, wy + sy); ctx.lineTo(wx + cw * 0.04, wy + sy); ctx.stroke();
  });

  if (isP) {
    const mainC = pCol || '#f8fafc';
    const cs = -turn * (cw * 0.04);

    if (mainC === '#ffdd59') {
      ctx.fillStyle = mainC;
      ctx.beginPath(); ctx.moveTo(-cw * 0.50, -ch * 0.15); ctx.lineTo(-cw * 0.44, -ch * 0.54); ctx.lineTo(cw * 0.44, -ch * 0.54); ctx.lineTo(cw * 0.50, -ch * 0.15); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.moveTo(-cw * 0.36, -ch * 0.54); ctx.lineTo(-cw * 0.22 + cs, -ch * 0.88); ctx.lineTo(cw * 0.22 + cs, -ch * 0.88); ctx.lineTo(cw * 0.36, -ch * 0.54); ctx.fill();
      ctx.fillStyle = '#1e293b'; ctx.fillRect(-cw * 0.08 + cs * 0.5, -ch * 0.88, cw * 0.16, ch * 0.34);
      ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(-cw * 0.44, -ch * 0.34, cw * 0.88, ch * 0.18, 3); ctx.fill();
      ctx.fillStyle = '#94a3b8'; ctx.fillRect(-cw * 0.07, -ch * 0.28, cw * 0.14, ch * 0.08);
      ctx.fillStyle = keys.d ? '#ff0000' : '#ff1744';
      ctx.fillRect(-cw * 0.45, -ch * 0.48, cw * 0.26, ch * 0.05);
      ctx.fillRect(cw * 0.19, -ch * 0.48, cw * 0.26, ch * 0.05);
    } else if (mainC === '#1565c0') {
      ctx.fillStyle = mainC;
      ctx.beginPath(); ctx.moveTo(-cw * 0.49, -ch * 0.15); ctx.quadraticCurveTo(-cw * 0.55, -ch * 0.48, -cw * 0.40, -ch * 0.60);
      ctx.lineTo(cw * 0.40, -ch * 0.60); ctx.quadraticCurveTo(cw * 0.55, -ch * 0.48, cw * 0.49, -ch * 0.15); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.moveTo(-cw * 0.36, -ch * 0.58); ctx.quadraticCurveTo(-cw * 0.26 + cs, -ch * 0.94, 0 + cs, -ch * 0.95);
      ctx.quadraticCurveTo(cw * 0.26 + cs, -ch * 0.94, cw * 0.36, -ch * 0.58); ctx.fill();
      ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(-cw * 0.43, -ch * 0.35, cw * 0.86, ch * 0.19, 5); ctx.fill();
      ctx.fillStyle = keys.d ? '#ff0000' : '#ff1744';
      ctx.beginPath(); ctx.roundRect(-cw * 0.44, -ch * 0.47, cw * 0.88, ch * 0.05, 3); ctx.fill();
    } else if (mainC === '#d32f2f') {
      ctx.fillStyle = mainC;
      ctx.beginPath(); ctx.moveTo(-cw * 0.48, -ch * 0.15); ctx.quadraticCurveTo(-cw * 0.52, -ch * 0.46, -cw * 0.41, -ch * 0.57);
      ctx.lineTo(cw * 0.41, -ch * 0.57); ctx.quadraticCurveTo(cw * 0.52, -ch * 0.46, cw * 0.48, -ch * 0.15); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.moveTo(-cw * 0.35, -ch * 0.56); ctx.quadraticCurveTo(-cw * 0.28 + cs, -ch * 0.92, -cw * 0.18 + cs, -ch * 0.94);
      ctx.lineTo(cw * 0.18 + cs, -ch * 0.94); ctx.quadraticCurveTo(cw * 0.28 + cs, -ch * 0.92, cw * 0.35, -ch * 0.56); ctx.fill();
      ctx.fillStyle = mainC; ctx.beginPath(); ctx.roundRect(-cw * 0.20 + cs, -ch * 0.96, cw * 0.40, ch * 0.07, 4); ctx.fill();
      ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(-cw * 0.42, -ch * 0.32, cw * 0.84, ch * 0.16, 4); ctx.fill();
      ctx.fillStyle = keys.d ? '#ff0000' : '#ff5252';
      [-0.36, -0.24, 0.24, 0.36].forEach(lx => {
        ctx.beginPath(); ctx.arc(lx * cw, -ch * 0.46, cw * 0.045, 0, Math.PI * 2); ctx.fill();
      });
    } else {
      ctx.fillStyle = mainC;
      ctx.beginPath(); ctx.moveTo(-cw * 0.48, -ch * 0.16); ctx.quadraticCurveTo(-cw * 0.53, -ch * 0.45, -cw * 0.42, -ch * 0.58);
      ctx.lineTo(cw * 0.42, -ch * 0.58); ctx.quadraticCurveTo(cw * 0.53, -ch * 0.45, cw * 0.48, -ch * 0.16); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.moveTo(-cw * 0.37, -ch * 0.56); ctx.quadraticCurveTo(-cw * 0.30 + cs, -ch * 0.94, -cw * 0.20 + cs, -ch * 0.96);
      ctx.lineTo(cw * 0.20 + cs, -ch * 0.96); ctx.quadraticCurveTo(cw * 0.30 + cs, -ch * 0.94, cw * 0.37, -ch * 0.56); ctx.fill();
      ctx.fillStyle = mainC; ctx.beginPath(); ctx.roundRect(-cw * 0.22 + cs, -ch * 0.98, cw * 0.44, ch * 0.08, 4); ctx.fill();
      [[-0.09, '#38bdf8'], [-0.03, '#1e3a8a'], [0.03, '#dc2626']].forEach(([sx, sc]) => { ctx.fillStyle = sc; ctx.fillRect(sx * cw + cs * 0.5, -ch * 0.98, cw * 0.055, ch * 0.42); });
      ctx.fillStyle = '#0f172a'; ctx.fillRect(-cw * 0.25, -ch * 0.78, cw * 0.03, ch * 0.22); ctx.fillRect(cw * 0.22, -ch * 0.78, cw * 0.03, ch * 0.22);
      ctx.beginPath(); ctx.moveTo(-cw * 0.48, -ch * 0.82); ctx.quadraticCurveTo(0, -ch * 0.76, cw * 0.48, -ch * 0.82); ctx.lineTo(cw * 0.46, -ch * 0.75); ctx.quadraticCurveTo(0, -ch * 0.70, -cw * 0.46, -ch * 0.75); ctx.fill();
      ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(-cw * 0.42, -ch * 0.32, cw * 0.84, ch * 0.17, 4); ctx.fill();
      ctx.fillStyle = keys.d ? '#ff0000' : '#ff1744'; ctx.beginPath(); ctx.roundRect(-cw * 0.44, -ch * 0.49, cw * 0.22, ch * 0.08, 3); ctx.roundRect(cw * 0.22, -ch * 0.49, cw * 0.22, ch * 0.08, 3); ctx.fill();
    }
  }
  else {
    if (vType === 2) {
      ctx.fillStyle = '#1e293b'; ctx.fillRect(-cw * 0.46, -ch * 0.22, cw * 0.92, ch * 0.12);
      ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-cw * 0.48, -ch * 0.98, cw * 0.96, ch * 0.78, 5); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(-cw * 0.42, -ch * 0.92, cw * 0.84, ch * 0.65);
      ctx.fillStyle = '#facc15';
      [-0.2, 0, 0.2].forEach(lx => { ctx.beginPath(); ctx.arc(lx * cw, -ch * 0.94, cw * 0.025, 0, Math.PI * 2); ctx.fill(); });
      if (isOncoming) {
        ctx.fillStyle = '#0f172a'; ctx.fillRect(-cw * 0.38, -ch * 0.75, cw * 0.76, ch * 0.28);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(-cw * 0.42, -ch * 0.20, cw * 0.20, ch * 0.07); ctx.fillRect(cw * 0.22, -ch * 0.20, cw * 0.20, ch * 0.07);
      } else {
        ctx.fillStyle = '#ff1744'; ctx.fillRect(-cw * 0.42, -ch * 0.20, cw * 0.22, ch * 0.07); ctx.fillRect(cw * 0.20, -ch * 0.20, cw * 0.22, ch * 0.07);
      }
    } else if (vType === 3) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-cw * 0.47, -ch * 0.96, cw * 0.94, ch * 0.84, 8); ctx.fill();
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(-cw * 0.47, -ch * 0.52, cw * 0.94, ch * 0.10);
      ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(-cw * 0.40, -ch * 0.88, cw * 0.80, ch * 0.32, 5); ctx.fill();
      if (isOncoming) {
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-cw * 0.34, -ch * 0.22, cw * 0.06, 0, Math.PI * 2); ctx.arc(cw * 0.34, -ch * 0.22, cw * 0.06, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = '#ff1744'; ctx.fillRect(-cw * 0.42, -ch * 0.30, cw * 0.16, ch * 0.12); ctx.fillRect(cw * 0.26, -ch * 0.30, cw * 0.16, ch * 0.12);
      }
    } else if (vType === 1) {
      ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-cw * 0.47, -ch * 0.56, cw * 0.94, ch * 0.42, 5); ctx.fill();
      ctx.beginPath(); ctx.roundRect(-cw * 0.40, -ch * 0.92, cw * 0.80, ch * 0.40, 6); ctx.fill();
      ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(-cw * 0.34, -ch * 0.86, cw * 0.68, ch * 0.28, 4); ctx.fill();
      if (isOncoming) {
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-cw * 0.42, -ch * 0.46, cw * 0.20, ch * 0.08, 3); ctx.roundRect(cw * 0.22, -ch * 0.46, cw * 0.20, ch * 0.08, 3); ctx.fill();
      } else {
        ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.arc(0, -ch * 0.44, cw * 0.15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#64748b'; ctx.beginPath(); ctx.arc(0, -ch * 0.44, cw * 0.07, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff1744'; ctx.fillRect(-cw * 0.43, -ch * 0.50, cw * 0.15, ch * 0.14); ctx.fillRect(cw * 0.28, -ch * 0.50, cw * 0.15, ch * 0.14);
      }
    } else if (vType === 4) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(-cw * 0.50, -ch * 0.14); ctx.lineTo(-cw * 0.43, -ch * 0.52); ctx.lineTo(cw * 0.43, -ch * 0.52); ctx.lineTo(cw * 0.50, -ch * 0.14); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.moveTo(-cw * 0.35, -ch * 0.52); ctx.lineTo(-cw * 0.20, -ch * 0.84); ctx.lineTo(cw * 0.20, -ch * 0.84); ctx.lineTo(cw * 0.35, -ch * 0.52); ctx.fill();
      if (isOncoming) {
        ctx.fillStyle = '#ffffff'; ctx.fillRect(-cw * 0.44, -ch * 0.44, cw * 0.24, ch * 0.06); ctx.fillRect(cw * 0.20, -ch * 0.44, cw * 0.24, ch * 0.06);
      } else {
        ctx.fillStyle = '#ff1744'; ctx.fillRect(-cw * 0.44, -ch * 0.45, cw * 0.88, ch * 0.06);
      }
    } else {
      ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-cw * 0.46, -ch * 0.55, cw * 0.92, ch * 0.40, 6); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.moveTo(-cw * 0.36, -ch * 0.55); ctx.lineTo(-cw * 0.26, -ch * 0.90); ctx.lineTo(cw * 0.26, -ch * 0.90); ctx.lineTo(cw * 0.36, -ch * 0.55); ctx.fill();
      ctx.fillStyle = col; ctx.fillRect(-cw * 0.26, -ch * 0.92, cw * 0.52, ch * 0.06);
      if (isOncoming) {
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(-cw * 0.42, -ch * 0.46, cw * 0.20, ch * 0.08, 3); ctx.roundRect(cw * 0.22, -ch * 0.46, cw * 0.20, ch * 0.08, 3); ctx.fill();
      } else {
        ctx.fillStyle = '#ff1744'; ctx.beginPath(); ctx.roundRect(-cw * 0.42, -ch * 0.48, cw * 0.20, ch * 0.09, 3); ctx.roundRect(cw * 0.22, -ch * 0.48, cw * 0.20, ch * 0.09, 3); ctx.fill();
      }
    }

    if (carObj && carObj.blinkSide) {
      if (carObj.targetX !== undefined && Math.abs(carObj.targetX - carObj.x) > 0.05) {
        carObj.x += (carObj.targetX - carObj.x) * 0.06;
      }
      if (Math.floor(Date.now() / 120) % 2 === 0) {
        ctx.shadowColor = '#f59e0b'; ctx.shadowBlur = 12; ctx.fillStyle = '#fbbf24';
        const bx = carObj.blinkSide < 0 ? -cw * 0.46 : cw * 0.32;
        ctx.beginPath(); ctx.roundRect(bx, -ch * 0.46, cw * 0.14, ch * 0.09, 3); ctx.fill();
      }
    }
  }
  ctx.restore();
}

if (typeof drawCar === 'function') drawCar = drawCustomVehicle;
if (typeof drawBMWCar === 'function') drawBMWCar = drawCustomVehicle;
let nitroFuel = 100, isNitro = false, magnetTimer = 0, policeAlert = 0;
let coins = [], highScore = Number(localStorage.getItem('carRaceHighScore') || 0);

// 1. नाइट्रो बटन, नाइट्रो बार और हाई-स्कोर UI जोड़ना
(function initUltimateFeaturesUI() {
  const pill = document.querySelector('#hud .pill');
  if (pill && !document.getElementById('hs-box')) {
    const hsSpan = document.createElement('span');
    hsSpan.id = 'hs-box';
    hsSpan.innerHTML = ` &nbsp;|&nbsp; 🏆 बेस्ट: <b id="hs-val">${highScore}</b>`;
    pill.appendChild(hsSpan);
  }

  const ctrl = document.getElementById('ctrl');
  if (ctrl && !document.getElementById('nitro-btn')) {
    const nBtn = document.createElement('button');
    nBtn.id = 'nitro-btn';
    nBtn.innerText = '🔥 नाइट्रो';
    Object.assign(nBtn.style, {
      position: 'fixed', bottom: '108px', right: '20px', height: '54px', padding: '0 20px',
      fontSize: '1.1rem', background: 'linear-gradient(135deg, #0284c7, #38bdf8)', color: '#fff',
      border: '2px solid #bae6fd', borderRadius: '12px', fontWeight: 'bold', zIndex: '15',
      cursor: 'pointer', boxShadow: '0 0 15px rgba(56,189,248,0.6)'
    });
    nBtn.onpointerdown = nBtn.onmousedown = (e) => { e.preventDefault(); if (nitroFuel > 5) isNitro = true; };
    nBtn.onpointerup = nBtn.onpointerleave = nBtn.onmouseup = () => { isNitro = false; };
    ctrl.appendChild(nBtn);

    const barWrap = document.createElement('div');
    Object.assign(barWrap.style, {
      position: 'fixed', bottom: '168px', right: '20px', width: '125px', height: '10px',
      background: 'rgba(15,23,42,0.8)', border: '1px solid #38bdf8', borderRadius: '6px',
      overflow: 'hidden', zIndex: '15'
    });
    barWrap.innerHTML = `<div id="nitro-fill" style="width:100%; height:100%; background:linear-gradient(90deg,#38bdf8,#facc15); transition:width 0.1s;"></div>`;
    ctrl.appendChild(barWrap);
  }
})();

window.addEventListener('keydown', e => {
  if (e.key === 'Shift' || e.key === 'n' || e.key === 'N') { if (nitroFuel > 5) isNitro = true; }
});
window.addEventListener('keyup', e => {
  if (e.key === 'Shift' || e.key === 'n' || e.key === 'N') isNitro = false;
});

// 2. सिक्का पकड़ने की खनकती आवाज़
function playCoinBeep(isMag) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const cCtx = new AC(), osc = cCtx.createOscillator(), g = cCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isMag ? 520 : 880, cCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(isMag ? 1040 : 1320, cCtx.currentTime + 0.14);
    g.gain.setValueAtTime(0.12, cCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, cCtx.currentTime + 0.15);
    osc.connect(g); g.connect(cCtx.destination);
    osc.start(); osc.stop(cCtx.currentTime + 0.16);
    setTimeout(() => { if (cCtx.state !== 'closed') cCtx.close(); }, 250);
  } catch (e) {}
}

// 3. गोल स्पीडोमीटर डायल (Analog/Digital Speed Gauge) बनाना
function drawSportSpeedometer() {
  const cx = canvas.width - 75, cy = canvas.height - 235, r = 46;
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = isNitro ? '#38bdf8' : '#f59e0b';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();

  // RPM आर्क
  const kmh = Math.floor(speed * 110);
  const ratio = Math.min(1, kmh / 330);
  ctx.strokeStyle = ratio > 0.75 ? '#ef4444' : '#22c55e';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(cx, cy, r - 7, Math.PI * 0.75, Math.PI * 0.75 + ratio * Math.PI * 1.5); ctx.stroke();

  // सुई (Needle)
  const ang = Math.PI * 0.75 + ratio * Math.PI * 1.5;
  ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang) * (r - 10), cy + Math.sin(ang) * (r - 10)); ctx.stroke();

  // बीच में डिजिटल स्पीड
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(kmh, cx, cy + 16);
  ctx.fillStyle = '#94a3b8'; ctx.font = '9px sans-serif';
  ctx.fillText('KM/H', cx, cy + 27);
  ctx.restore();
}
// 4. मुख्य लूप में नाइट्रो बूस्ट, सिक्के, मैग्नेट, पुलिस सायरन और हाई-स्कोर जोड़ना
const loopBeforeUltimate = loop;
loop = function() {
  if (!active) return;

  // नाइट्रो बूस्ट और रीचार्ज लॉजिक
  if (isNitro && nitroFuel > 0 && speed > 0.1) {
    speed = Math.min(speed + 0.055, 3.0); // 330 km/h तक सुपर स्पीड!
    nitroFuel = Math.max(0, nitroFuel - 0.65);
    if (nitroFuel <= 0) isNitro = false;
  } else {
    nitroFuel = Math.min(100, nitroFuel + 0.18);
  }
  const nFill = document.getElementById('nitro-fill');
  if (nFill) nFill.style.width = nitroFuel + '%';

  loopBeforeUltimate();
  if (!active) return;

  // हाई-स्कोर अपडेट और सेव करना
  if (Math.floor(score) > highScore) {
    highScore = Math.floor(score);
    localStorage.setItem('carRaceHighScore', highScore);
    const hsEl = document.getElementById('hs-val');
    if (hsEl) hsEl.innerText = highScore;
  }

  // नाइट्रो के समय नीली-नारंगी आग और स्पीड लाइन्स
  if (isNitro && speed > 0.5) {
    const pCar = proj(px, 0, 7.8);
    const fLen = 22 + Math.random() * 18;
    [-16, 16].forEach(ox => {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.moveTo(pCar.x + ox - 6, pCar.y - 8); ctx.lineTo(pCar.x + ox, pCar.y + fLen); ctx.lineTo(pCar.x + ox + 6, pCar.y - 8); ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.moveTo(pCar.x + ox - 3, pCar.y - 8); ctx.lineTo(pCar.x + ox, pCar.y + fLen * 0.6); ctx.lineTo(pCar.x + ox + 3, pCar.y - 8); ctx.fill();
    });
    // तेज़ हवा की लकीरें
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      const sx = (i % 2 === 0 ? 40 : canvas.width - 40) + (Math.random() * 60 - 30);
      const sy = Math.random() * canvas.height;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy + 45); ctx.stroke();
    }
  }

  // सोने के सिक्के (Gold Coins) और मैग्नेट पावर-अप बनाना व पकड़ना
  if (speed > 0.1 && Math.random() < 0.045 && coins.length < 10) {
    const lanes = [-6, -3, 0, 3, 6];
    coins.push({
      x: lanes[Math.floor(Math.random() * lanes.length)],
      z: 155,
      isMagnet: Math.random() < 0.12 // 12% चांस मैग्नेट पावर-अप का
    });
  }
  if (magnetTimer > 0) magnetTimer--;

  for (let i = coins.length - 1; i >= 0; i--) {
    const c = coins[i];
    c.z -= speed;
    if (magnetTimer > 0 && !c.isMagnet && c.z < 55) {
      c.x += (px - c.x) * 0.14; // मैग्नेट सक्रिय होने पर सिक्के कार की तरफ़ खिंचेंगे
    }
    if (c.z < 3) { coins.splice(i, 1); continue; }

    const pc = proj(c.x, 0.45, c.z), pcTop = proj(c.x, 1.1, c.z);
    const rad = Math.max(4, Math.abs(pc.y - pcTop.y) * 0.55);
    ctx.save(); ctx.translate(pc.x, pc.y);
    if (c.isMagnet) {
      ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(0, 0, rad * 1.15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.max(10, rad)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText('🧲', 0, rad * 0.35);
    } else {
      const spinW = Math.max(0.25, Math.abs(Math.sin(Date.now() * 0.006 + c.z)));
      ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.ellipse(0, 0, rad * spinW, rad, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 1.5; ctx.stroke();
    }
    ctx.restore();

    // कार से सिक्का या मैग्नेट पकड़ना
    if (c.z < 10.2 && c.z > 6.0 && Math.abs(px - c.x) < 1.8) {
      if (c.isMagnet) { magnetTimer = 420; playCoinBeep(true); }
      else { score += 25; playCoinBeep(false); }
      coins.splice(i, 1);
    }
  }

  // पुलिस पीछा मोड (210+ km/h स्पीड पर लाल-नीली सायरन लाइट्स और चेतावनी)
  if (speed > 1.92) policeAlert = Math.min(100, policeAlert + 1.5);
  else policeAlert = Math.max(0, policeAlert - 0.8);

  if (policeAlert > 20) {
    const flash = Math.floor(Date.now() / 140) % 2 === 0;
    ctx.fillStyle = flash ? 'rgba(239, 68, 68, 0.22)' : 'rgba(59, 130, 246, 0.22)';
    ctx.fillRect(0, 0, canvas.width, 55);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(flash ? '🚨 POLICE CHASE! तेज़ रफ़्तार 🚨' : '🚓 सावधान! पुलिस पीछा कर रही है 🚓', canvas.width / 2, 72);
  }

  // मैग्नेट सक्रिय होने का संकेत और गोल स्पीडोमीटर बनाना
  if (magnetTimer > 0) {
    ctx.fillStyle = '#facc15'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('🧲 मैग्नेट सक्रिय: ' + Math.ceil(magnetTimer / 60) + 's', 20, 75);
  }
  drawSportSpeedometer();
};
// सिक्के (Coins) और मैग्नेट (Magnet) को पूरी तरह हटाना
coins = [];
magnetTimer = 0;

const loopCleanNoCoins = loop;
loop = function() {
  coins.length = 0;
  magnetTimer = 0;
  loopCleanNoCoins();
  coins.length = 0;
  magnetTimer = 0;
};
// पुलिस पीछा मोड (Police Chase Mode) को पूरी तरह बंद करना
policeAlert = 0;

const loopNoPolice = loop;
loop = function() {
  policeAlert = 0;
  loopNoPolice();
  policeAlert = 0;
};
let totalCoins = Number(localStorage.getItem('carRaceTotalCoins') || 0);
let currentTaskIdx = Number(localStorage.getItem('carRaceTaskIdx') || 0);
let hornCount = 0, nitroUsedFrames = 0, taskPopupTimer = 0, taskPopupText = '';

const gameTasks = [
  { id: 1, titleHi: '150 km/h की स्पीड पकड़ें', titleEn: 'Reach 150 km/h speed', target: 150, reward: 100, type: 'speed' },
  { id: 2, titleHi: '3 बार हॉर्न (📢) बजाएं', titleEn: 'Honk horn 3 times', target: 3, reward: 120, type: 'horn' },
  { id: 3, titleHi: 'नाइट्रो बूस्ट (🔥) का उपयोग करें', titleEn: 'Use Nitro Boost', target: 60, reward: 150, type: 'nitro' },
  { id: 4, titleHi: '500 स्कोर पूरा करें', titleEn: 'Score 500 points', target: 500, reward: 200, type: 'score' },
  { id: 5, titleHi: 'रात या बारिश में रेस करें', titleEn: 'Drive in Night or Rain', target: 1, reward: 250, type: 'weather' },
  { id: 6, titleHi: '250 km/h की तूफ़ानी रफ़्तार पकड़ें', titleEn: 'Reach 250 km/h speed', target: 250, reward: 350, type: 'speed' },
  { id: 7, titleHi: '1500 स्कोर पूरा करें', titleEn: 'Score 1500 points', target: 1500, reward: 500, type: 'score' }
];

// 1. ऊपर HUD में '🪙 कॉइन्स' और बाईं तरफ़ '🎯 मिशन कार्ड' बनाना
(function initTaskAndCoinUI() {
  const pill = document.querySelector('#hud .pill');
  if (pill && !document.getElementById('coin-box')) {
    const cSpan = document.createElement('span');
    cSpan.id = 'coin-box';
    cSpan.innerHTML = ` &nbsp;|&nbsp; 🪙 <b id="coin-val" style="color:#facc15;">${totalCoins}</b>`;
    pill.appendChild(cSpan);
  }

  if (!document.getElementById('task-card')) {
    const tCard = document.createElement('div');
    tCard.id = 'task-card';
    Object.assign(tCard.style, {
      position: 'fixed', top: '65px', left: '15px', background: 'rgba(15, 23, 42, 0.85)',
      border: '1.5px solid #facc15', borderRadius: '12px', padding: '10px 14px',
      color: '#fff', fontFamily: 'sans-serif', zIndex: '12', minWidth: '215px',
      boxShadow: '0 4px 12px rgba(0,0,0,0.45)'
    });
    tCard.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
        <span id="tk-lbl" style="color:#facc15; font-size:0.8rem; font-weight:bold;">🎯 मिशन #1</span>
        <span id="tk-rew" style="background:#facc15; color:#0f172a; font-size:0.75rem; font-weight:bold; padding:2px 6px; border-radius:6px;">+100 🪙</span>
      </div>
      <div id="tk-desc" style="font-size:0.9rem; margin-bottom:6px; color:#f8fafc;"></div>
      <div style="width:100%; height:7px; background:#334155; border-radius:4px; overflow:hidden;">
        <div id="tk-bar" style="width:0%; height:100%; background:#22c55e; transition:width 0.15s;"></div>
      </div>
    `;
    document.body.appendChild(tCard);
  }
})();

function playTaskCompleteSound() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const tCtx = new AC();
    [523.25, 659.25, 783.99, 1046.50].forEach((freq, idx) => {
      const osc = tCtx.createOscillator(), g = tCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, tCtx.currentTime + idx * 0.08);
      g.gain.setValueAtTime(0.14, tCtx.currentTime + idx * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, tCtx.currentTime + idx * 0.08 + 0.25);
      osc.connect(g); g.connect(tCtx.destination);
      osc.start(tCtx.currentTime + idx * 0.08);
      osc.stop(tCtx.currentTime + idx * 0.08 + 0.26);
    });
    setTimeout(() => { if (tCtx.state !== 'closed') tCtx.close(); }, 800);
  } catch (e) {}
}
// 2. हॉर्न बजाने पर टास्क गिनती बढ़ाना
if (typeof triggerCarHorn === 'function') {
  const origHornForTask = triggerCarHorn;
  triggerCarHorn = function() {
    origHornForTask();
    if (active) hornCount++;
  };
}

// 3. हर फ्रेम में टास्क की प्रगति जाँचना और कॉइन्स इनाम देना
function updateAndDrawTasks() {
  const card = document.getElementById('task-card');
  const isMenu = !document.getElementById('menu').classList.contains('hide');
  if (card) card.style.display = isMenu ? 'none' : 'block';
  if (isMenu) return;

  const task = gameTasks[currentTaskIdx % gameTasks.length];
  const cycleNum = Math.floor(currentTaskIdx / gameTasks.length);
  const targetVal = task.target * (1 + cycleNum * 0.5);
  const rewardVal = Math.round(task.reward * (1 + cycleNum * 0.25));

  let prog = 0;
  const kmh = Math.floor(speed * 110);
  if (task.type === 'speed') prog = kmh;
  else if (task.type === 'horn') prog = hornCount;
  else if (task.type === 'nitro') prog = nitroUsedFrames;
  else if (task.type === 'score') prog = Math.floor(score);
  else if (task.type === 'weather') prog = (weatherMode === 'night' || weatherMode === 'rain') ? 1 : 0;

  const pct = Math.min(100, (prog / targetVal) * 100);
  const isHi = (lang === 'hi');
  document.getElementById('tk-lbl').innerText = (isHi ? '🎯 मिशन #' : '🎯 Task #') + (currentTaskIdx + 1);
  document.getElementById('tk-rew').innerText = '+' + rewardVal + ' 🪙';
  document.getElementById('tk-desc').innerText = isHi ? task.titleHi : task.titleEn;
  document.getElementById('tk-bar').style.width = pct + '%';

  // टास्क पूरा होने पर इनाम देना और अगला टास्क चालू करना
  if (prog >= targetVal) {
    totalCoins += rewardVal;
    localStorage.setItem('carRaceTotalCoins', totalCoins);
    const cVal = document.getElementById('coin-val');
    if (cVal) cVal.innerText = totalCoins;

    taskPopupText = (isHi ? `🎉 मिशन पूरा! +${rewardVal} कॉइन्स मिले!` : `🎉 Task Complete! +${rewardVal} Coins!`);
    taskPopupTimer = 150;
    playTaskCompleteSound();

    currentTaskIdx++;
    localStorage.setItem('carRaceTaskIdx', currentTaskIdx);
    hornCount = 0;
    nitroUsedFrames = 0;
  }

  // स्क्रीन पर मिशन पूरा होने का सुनहरा बैनर दिखाना
  if (taskPopupTimer > 0) {
    taskPopupTimer--;
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.5;
    const bw = 310, bh = 46, bx = (canvas.width - bw) / 2, by = 115;
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(taskPopupText, canvas.width / 2, by + 29);
    ctx.restore();
  }
}

const loopWithTasks = loop;
loop = function() {
  if (active && isNitro && speed > 0.3) nitroUsedFrames++;
  loopWithTasks();
  if (active) updateAndDrawTasks();
};
// ==========================================
// 1. गैराज डेटा और सेविंग सिस्टम (Garage State)
// ==========================================
let garageData = JSON.parse(localStorage.getItem('carRaceGarageV1') || 'null') || {
  selectedCar: 'bmw',
  unlockedCars: ['bmw'],
  paint: '#f8fafc',
  neon: 'none',       // 'none', '#38bdf8', '#22c55e', '#ef4444', '#e879f9'
  spoiler: true,
  rim: '#94a3b8',     // '#94a3b8', '#facc15', '#38bdf8'
  upgrades: { engine: 1, nitro: 1, handling: 1, brakes: 1 }
};

function saveGarage() {
  localStorage.setItem('carRaceGarageV1', JSON.stringify(garageData));
  pCol = garageData.paint;
}

const GARAGE_CARS = [
  { id: 'bmw', name: 'BMW M4 GT3', price: 0, defCol: '#f8fafc', desc: 'संतुलित रेसिंग कार' },
  { id: 'lambo', name: 'Lamborghini', price: 500, defCol: '#ffdd59', desc: 'तेज़ पिकअप और शार्प लुक' },
  { id: 'ferrari', name: 'Ferrari SF90', price: 1000, defCol: '#d32f2f', desc: 'शानदार कंट्रोल और स्पीड' },
  { id: 'bugatti', name: 'Bugatti Chiron', price: 2000, defCol: '#1565c0', desc: 'सबसे तेज़ हाइपरकार' }
];

const GARAGE_PAINTS = [
  { name: 'सफ़ेद', hex: '#f8fafc' }, { name: 'पीला', hex: '#ffdd59' },
  { name: 'लाल', hex: '#d32f2f' }, { name: 'नीला', hex: '#1565c0' },
  { name: 'मैट ब्लैक', hex: '#1e293b' }, { name: 'नियॉन हरा', hex: '#22c55e' },
  { name: 'पर्पल', hex: '#9333ea' }, { name: 'गोल्ड', hex: '#eab308' }
];

// मुख्य मेन्यू और सेटिंग्स में '🏎️ गैराज' बटन जोड़ना
(function injectGarageButtons() {
  const startBtn = document.getElementById('start');
  if (startBtn && !document.getElementById('open-garage-btn')) {
    const gBtn = document.createElement('button');
    gBtn.id = 'open-garage-btn';
    gBtn.innerText = '🏎️ गैराज (Garage)';
    Object.assign(gBtn.style, {
      padding: '12px 30px', fontSize: '1.1rem', background: 'linear-gradient(135deg, #f59e0b, #d97706)',
      color: '#0f172a', border: '2px solid #fef08a', borderRadius: '8px', fontWeight: 'bold',
      cursor: 'pointer', boxShadow: '0 4px 15px rgba(245, 158, 11, 0.4)'
    });
    gBtn.onclick = openGarageModal;
    startBtn.parentNode.insertBefore(gBtn, startBtn.nextSibling);
  }
})();

// गैराज का पूरा इंटरफ़ेस (Modal UI) बनाना
(function buildGarageUI() {
  if (document.getElementById('garage-modal')) return;
  const modal = document.createElement('div');
  modal.id = 'garage-modal';
  Object.assign(modal.style, {
    position: 'fixed', inset: '0', background: 'rgba(8, 12, 22, 0.96)',
    zIndex: '1000', display: 'none', flexDirection: 'column', color: '#fff',
    fontFamily: 'sans-serif', padding: '14px', overflowY: 'auto'
  });

  modal.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; max-width:820px; width:100%; margin:0 auto 10px auto;">
      <h2 style="color:#facc15; font-size:1.5rem; margin:0;">🏎️ सुपर कार गैराज</h2>
      <div style="display:flex; align-items:center; gap:12px;">
        <div style="background:#1e293b; border:1.5px solid #facc15; padding:6px 14px; border-radius:10px; font-weight:bold;">
          🪙 <span id="g-coins" style="color:#facc15;">0</span>
        </div>
        <button onclick="closeGarageModal()" style="padding:8px 16px; background:#ef4444; color:#fff; border:none; border-radius:8px; font-weight:bold; cursor:pointer;">✖ बंद करें</button>
      </div>
    </div>

    <div style="max-width:820px; width:100%; margin:0 auto; display:flex; flex-direction:column; gap:12px;">
      <!-- लाइव कार प्रिव्यू बॉक्स -->
      <div style="position:relative; background:radial-gradient(circle at center, #1e293b 0%, #090d16 100%); border:2px solid #334155; border-radius:14px; height:175px; display:flex; align-items:center; justify-content:center; overflow:hidden;">
        <canvas id="garageCanvas" width="360" height="170"></canvas>
        <div id="g-car-title" style="position:absolute; top:10px; left:14px; font-weight:bold; color:#38bdf8; font-size:1.05rem;">BMW M4 GT3</div>
        <button onclick="if(typeof triggerCarHorn==='function'){active=true;triggerCarHorn();active=false;}" style="position:absolute; bottom:10px; right:12px; padding:6px 12px; background:#334155; color:#fef08a; border:1px solid #facc15; border-radius:8px; font-size:0.85rem; cursor:pointer;">📢 हॉर्न टेस्ट</button>
      </div>

      <!-- गैराज टैब्स -->
      <div style="display:flex; gap:8px;">
        <button id="gtab-cars" onclick="switchGarageTab('cars')" style="flex:1; padding:10px; border-radius:8px; border:none; background:#facc15; color:#0f172a; font-weight:bold; cursor:pointer;">🚗 नई कारें</button>
        <button id="gtab-mods" onclick="switchGarageTab('mods')" style="flex:1; padding:10px; border-radius:8px; border:none; background:#1e293b; color:#fff; font-weight:bold; cursor:pointer;">🎨 पेंट व मॉडिफाई</button>
        <button id="gtab-tune" onclick="switchGarageTab('tune')" style="flex:1; padding:10px; border-radius:8px; border:none; background:#1e293b; color:#fff; font-weight:bold; cursor:pointer;">⚡ इंजन अपग्रेड</button>
      </div>

      <!-- टैब कंटेंट एरिया -->
      <div id="g-content" style="background:#0f172a; border:1px solid #1e293b; border-radius:12px; padding:14px; min-height:195px;"></div>
    </div>
  `;
  document.body.appendChild(modal);
})();
// ==========================================
// 2. गैराज टैब्स, खरीदारी और मॉडिफिकेशन लॉजिक
// ==========================================
let activeGarageTab = 'cars', garageAnimId = null;

function openGarageModal() {
  document.getElementById('garage-modal').style.display = 'flex';
  document.getElementById('g-coins').innerText = totalCoins;
  switchGarageTab('cars');
  renderGaragePreview();
}

function closeGarageModal() {
  document.getElementById('garage-modal').style.display = 'none';
  if (garageAnimId) cancelAnimationFrame(garageAnimId);
  const sel = document.getElementById('car-col');
  if (sel) {
    const map = { bmw: '#f8fafc', lambo: '#ffdd59', bugatti: '#1565c0', ferrari: '#d32f2f' };
    sel.value = map[garageData.selectedCar] || '#f8fafc';
  }
  pCol = garageData.paint;
}

function switchGarageTab(tab) {
  activeGarageTab = tab;
  ['cars', 'mods', 'tune'].forEach(t => {
    const b = document.getElementById('gtab-' + t);
    if (b) {
      b.style.background = (t === tab) ? '#facc15' : '#1e293b';
      b.style.color = (t === tab) ? '#0f172a' : '#ffffff';
    }
  });
  renderGarageTabContent();
}

function renderGarageTabContent() {
  const box = document.getElementById('g-content');
  document.getElementById('g-coins').innerText = totalCoins;
  const carInfo = GARAGE_CARS.find(c => c.id === garageData.selectedCar);
  document.getElementById('g-car-title').innerText = carInfo ? carInfo.name : 'Super Car';

  // टैब 1: नई कारें खरीदना और चुनना
  if (activeGarageTab === 'cars') {
    box.innerHTML = `<div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:10px;">
      ${GARAGE_CARS.map(c => {
        const owned = garageData.unlockedCars.includes(c.id);
        const isSel = garageData.selectedCar === c.id;
        return `
          <div style="background:#1e293b; border:2px solid ${isSel ? '#22c55e' : '#334155'}; border-radius:10px; padding:12px; text-align:center;">
            <div style="font-weight:bold; font-size:1.05rem; color:#f8fafc; margin-bottom:4px;">${c.name}</div>
            <div style="font-size:0.8rem; color:#94a3b8; margin-bottom:10px;">${c.desc}</div>
            ${owned
              ? `<button onclick="selectGarageCar('${c.id}')" style="width:100%; padding:8px; border:none; border-radius:7px; font-weight:bold; cursor:pointer; background:${isSel ? '#22c55e' : '#38bdf8'}; color:#0f172a;">${isSel ? '✅ चुनी हुई है' : 'चुनें (Select)'}</button>`
              : `<button onclick="buyGarageCar('${c.id}', ${c.price})" style="width:100%; padding:8px; border:none; border-radius:7px; font-weight:bold; cursor:pointer; background:#facc15; color:#0f172a;">🪙 ${c.price} खरीदें</button>`
            }
          </div>`;
      }).join('')}
    </div>`;
  }
  // टैब 2: पेंट कलर, नियॉन लाइट, स्पॉइलर और व्हील रिम्स
  else if (activeGarageTab === 'mods') {
    box.innerHTML = `
      <div style="margin-bottom:12px;">
        <div style="font-size:0.9rem; color:#cbd5e1; margin-bottom:6px; font-weight:bold;">🎨 कार का पेंट कलर (फ्री):</div>
        <div style="display:flex; flex-wrap:wrap; gap:8px;">
          ${GARAGE_PAINTS.map(p => `
            <button onclick="garageData.paint='${p.hex}';saveGarage();renderGarageTabContent();" style="width:34px; height:34px; border-radius:50%; background:${p.hex}; border:3px solid ${garageData.paint === p.hex ? '#facc15' : '#475569'}; cursor:pointer;" title="${p.name}"></button>
          `).join('')}
        </div>
      </div>

      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:10px;">
        <div style="background:#1e293b; padding:10px; border-radius:8px;">
          <div style="font-size:0.85rem; color:#38bdf8; font-weight:bold; margin-bottom:6px;">💡 नियॉन अंडरग्लो लाइट (Neon):</div>
          <div style="display:flex; gap:6px;">
            ${[['none','बंद'],['#38bdf8','नीला'],['#22c55e','हरा'],['#ef4444','लाल'],['#e879f9','पिंक']].map(([val, lbl]) => `
              <button onclick="garageData.neon='${val}';saveGarage();renderGarageTabContent();" style="flex:1; padding:6px 2px; font-size:0.78rem; border-radius:6px; border:1px solid #475569; background:${garageData.neon === val ? '#facc15' : '#0f172a'}; color:${garageData.neon === val ? '#0f172a' : '#fff'}; font-weight:bold; cursor:pointer;">${lbl}</button>
            `).join('')}
          </div>
        </div>

        <div style="background:#1e293b; padding:10px; border-radius:8px;">
          <div style="font-size:0.85rem; color:#facc15; font-weight:bold; margin-bottom:6px;">🪽 GT स्पॉइलर विंग और व्हील रिम्स:</div>
          <div style="display:flex; gap:6px;">
            <button onclick="garageData.spoiler=!garageData.spoiler;saveGarage();renderGarageTabContent();" style="flex:1; padding:6px; font-size:0.8rem; border-radius:6px; border:none; background:${garageData.spoiler ? '#22c55e' : '#475569'}; color:#fff; font-weight:bold; cursor:pointer;">विंग: ${garageData.spoiler ? 'ON' : 'OFF'}</button>
            <button onclick="garageData.rim=(garageData.rim==='#94a3b8'?'#facc15':(garageData.rim==='#facc15'?'#38bdf8':'#94a3b8'));saveGarage();renderGarageTabContent();" style="flex:1; padding:6px; font-size:0.8rem; border-radius:6px; border:none; background:#0284c7; color:#fff; font-weight:bold; cursor:pointer;">रिम बदलें</button>
          </div>
        </div>
      </div>`;
  }
  // टैब 3: इंजन, नाइट्रो, स्टीयरिंग और ब्रेक अपग्रेड
  else {
    const items = [
      { key: 'engine', name: '🚀 इंजन (Top Speed)', cost: 150 },
      { key: 'nitro', name: '🔥 नाइट्रो पावर (Nitro)', cost: 150 },
      { key: 'handling', name: '🛞 स्टीयरिंग (Handling)', cost: 120 },
      { key: 'brakes', name: '🛑 पावर ब्रेक (Brakes)', cost: 120 }
    ];
    box.innerHTML = `<div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px;">
      ${items.map(it => {
        const lvl = garageData.upgrades[it.key] || 1;
        const price = it.cost * lvl;
        return `
          <div style="background:#1e293b; padding:10px 12px; border-radius:8px; display:flex; justify-content:space-between; align-items:center;">
            <div>
              <div style="font-weight:bold; font-size:0.9rem;">${it.name}</div>
              <div style="color:#22c55e; font-size:0.8rem; margin-top:2px;">लेवल: ${'★'.repeat(lvl)}${'☆'.repeat(5 - lvl)} (${lvl}/5)</div>
            </div>
            ${lvl < 5
              ? `<button onclick="upgradeCarPart('${it.key}', ${price})" style="padding:7px 11px; background:#facc15; color:#0f172a; border:none; border-radius:7px; font-weight:bold; font-size:0.82rem; cursor:pointer;">🪙 ${price}</button>`
              : `<span style="color:#22c55e; font-weight:bold; font-size:0.85rem;">MAX</span>`
            }
          </div>`;
      }).join('')}
    </div>`;
  }
}

function selectGarageCar(id) {
  garageData.selectedCar = id;
  const cObj = GARAGE_CARS.find(c => c.id === id);
  if (cObj) garageData.paint = cObj.defCol;
  saveGarage();
  renderGarageTabContent();
}

function buyGarageCar(id, price) {
  if (totalCoins < price) { alert(lang === 'hi' ? 'पर्याप्त कॉइन्स नहीं हैं! मिशन पूरा करके कॉइन्स कमाएं।' : 'Not enough coins! Complete tasks to earn coins.'); return; }
  totalCoins -= price;
  localStorage.setItem('carRaceTotalCoins', totalCoins);
  const cVal = document.getElementById('coin-val'); if (cVal) cVal.innerText = totalCoins;
  garageData.unlockedCars.push(id);
  selectGarageCar(id);
  if (typeof playTaskCompleteSound === 'function') playTaskCompleteSound();
}

function upgradeCarPart(key, price) {
  if (totalCoins < price) { alert(lang === 'hi' ? 'पर्याप्त कॉइन्स नहीं हैं!' : 'Not enough coins!'); return; }
  totalCoins -= price;
  localStorage.setItem('carRaceTotalCoins', totalCoins);
  const cVal = document.getElementById('coin-val'); if (cVal) cVal.innerText = totalCoins;
  garageData.upgrades[key] = (garageData.upgrades[key] || 1) + 1;
  saveGarage();
  renderGarageTabContent();
  if (typeof playTaskCompleteSound === 'function') playTaskCompleteSound();
}
// ==========================================
// 3. गैराज प्रिव्यू और रेस में मॉडिफिकेशन लागू करना
// ==========================================
function drawPlayerCarStyled(targetCtx, cx, cy, cw, ch, turn, wA) {
  const model = garageData.selectedCar || 'bmw';
  const mainC = garageData.paint || '#f8fafc';
  const cs = -turn * (cw * 0.04);

  targetCtx.save();
  targetCtx.translate(cx, cy);
  targetCtx.rotate(turn * 0.08);

  // 1. नियॉन अंडरग्लो लाइट (Neon Underglow)
  if (garageData.neon && garageData.neon !== 'none') {
    targetCtx.save();
    targetCtx.shadowColor = garageData.neon;
    targetCtx.shadowBlur = 22;
    targetCtx.fillStyle = garageData.neon;
    targetCtx.beginPath();
    targetCtx.ellipse(0, 1, cw * 0.54, ch * 0.14, 0, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.restore();
  } else {
    targetCtx.fillStyle = 'rgba(0,0,0,0.6)';
    targetCtx.beginPath();
    targetCtx.ellipse(0, 2, cw * 0.54, ch * 0.12, 0, 0, Math.PI * 2);
    targetCtx.fill();
  }

  // 2. पहिये और कस्टम अलॉय रिम्स
  [-0.41, 0.41].forEach(tx => {
    const wx = tx * cw, wy = -cw * 0.11;
    targetCtx.fillStyle = '#0f172a';
    targetCtx.beginPath(); targetCtx.roundRect(wx - cw * 0.08, wy - cw * 0.11, cw * 0.16, cw * 0.22, 4); targetCtx.fill();
    targetCtx.strokeStyle = garageData.rim || '#94a3b8';
    targetCtx.lineWidth = Math.max(1.5, cw * 0.018);
    targetCtx.beginPath();
    const sy = Math.sin(wA) * (cw * 0.05);
    targetCtx.moveTo(wx - cw * 0.04, wy + sy); targetCtx.lineTo(wx + cw * 0.04, wy + sy);
    targetCtx.stroke();
  });

  // 3. चुनी हुई कार का मॉडल और कस्टम पेंट कलर
  targetCtx.fillStyle = mainC;
  if (model === 'lambo') {
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.50, -ch * 0.15); targetCtx.lineTo(-cw * 0.44, -ch * 0.54); targetCtx.lineTo(cw * 0.44, -ch * 0.54); targetCtx.lineTo(cw * 0.50, -ch * 0.15); targetCtx.fill();
    targetCtx.fillStyle = '#0f172a';
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.36, -ch * 0.54); targetCtx.lineTo(-cw * 0.22 + cs, -ch * 0.88); targetCtx.lineTo(cw * 0.22 + cs, -ch * 0.88); targetCtx.lineTo(cw * 0.36, -ch * 0.54); targetCtx.fill();
    targetCtx.fillStyle = '#1e293b'; targetCtx.fillRect(-cw * 0.08 + cs * 0.5, -ch * 0.88, cw * 0.16, ch * 0.34);
    targetCtx.fillStyle = '#0f172a'; targetCtx.beginPath(); targetCtx.roundRect(-cw * 0.44, -ch * 0.34, cw * 0.88, ch * 0.18, 3); targetCtx.fill();
    targetCtx.fillStyle = keys.d ? '#ff0000' : '#ff1744';
    targetCtx.fillRect(-cw * 0.45, -ch * 0.48, cw * 0.26, ch * 0.05); targetCtx.fillRect(cw * 0.19, -ch * 0.48, cw * 0.26, ch * 0.05);
  } else if (model === 'bugatti') {
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.49, -ch * 0.15); targetCtx.quadraticCurveTo(-cw * 0.55, -ch * 0.48, -cw * 0.40, -ch * 0.60); targetCtx.lineTo(cw * 0.40, -ch * 0.60); targetCtx.quadraticCurveTo(cw * 0.55, -ch * 0.48, cw * 0.49, -ch * 0.15); targetCtx.fill();
    targetCtx.fillStyle = '#0f172a';
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.36, -ch * 0.58); targetCtx.quadraticCurveTo(-cw * 0.26 + cs, -ch * 0.94, 0 + cs, -ch * 0.95); targetCtx.quadraticCurveTo(cw * 0.26 + cs, -ch * 0.94, cw * 0.36, -ch * 0.58); targetCtx.fill();
    targetCtx.fillStyle = '#0f172a'; targetCtx.beginPath(); targetCtx.roundRect(-cw * 0.43, -ch * 0.35, cw * 0.86, ch * 0.19, 5); targetCtx.fill();
    targetCtx.fillStyle = keys.d ? '#ff0000' : '#ff1744';
    targetCtx.beginPath(); targetCtx.roundRect(-cw * 0.44, -ch * 0.47, cw * 0.88, ch * 0.05, 3); targetCtx.fill();
  } else if (model === 'ferrari') {
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.48, -ch * 0.15); targetCtx.quadraticCurveTo(-cw * 0.52, -ch * 0.46, -cw * 0.41, -ch * 0.57); targetCtx.lineTo(cw * 0.41, -ch * 0.57); targetCtx.quadraticCurveTo(cw * 0.52, -ch * 0.46, cw * 0.48, -ch * 0.15); targetCtx.fill();
    targetCtx.fillStyle = '#0f172a';
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.35, -ch * 0.56); targetCtx.quadraticCurveTo(-cw * 0.28 + cs, -ch * 0.92, -cw * 0.18 + cs, -ch * 0.94); targetCtx.lineTo(cw * 0.18 + cs, -ch * 0.94); targetCtx.quadraticCurveTo(cw * 0.28 + cs, -ch * 0.92, cw * 0.35, -ch * 0.56); targetCtx.fill();
    targetCtx.fillStyle = mainC; targetCtx.beginPath(); targetCtx.roundRect(-cw * 0.20 + cs, -ch * 0.96, cw * 0.40, ch * 0.07, 4); targetCtx.fill();
    targetCtx.fillStyle = '#0f172a'; targetCtx.beginPath(); targetCtx.roundRect(-cw * 0.42, -ch * 0.32, cw * 0.84, ch * 0.16, 4); targetCtx.fill();
    targetCtx.fillStyle = keys.d ? '#ff0000' : '#ff5252';
    [-0.36, -0.24, 0.24, 0.36].forEach(lx => { targetCtx.beginPath(); targetCtx.arc(lx * cw, -ch * 0.46, cw * 0.045, 0, Math.PI * 2); targetCtx.fill(); });
  } else {
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.48, -ch * 0.16); targetCtx.quadraticCurveTo(-cw * 0.53, -ch * 0.45, -cw * 0.42, -ch * 0.58); targetCtx.lineTo(cw * 0.42, -ch * 0.58); targetCtx.quadraticCurveTo(cw * 0.53, -ch * 0.45, cw * 0.48, -ch * 0.16); targetCtx.fill();
    targetCtx.fillStyle = '#0f172a';
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.37, -ch * 0.56); targetCtx.quadraticCurveTo(-cw * 0.30 + cs, -ch * 0.94, -cw * 0.20 + cs, -ch * 0.96); targetCtx.lineTo(cw * 0.20 + cs, -ch * 0.96); targetCtx.quadraticCurveTo(cw * 0.30 + cs, -ch * 0.94, cw * 0.37, -ch * 0.56); targetCtx.fill();
    targetCtx.fillStyle = mainC; targetCtx.beginPath(); targetCtx.roundRect(-cw * 0.22 + cs, -ch * 0.98, cw * 0.44, ch * 0.08, 4); targetCtx.fill();
    [[-0.09, '#38bdf8'], [-0.03, '#1e3a8a'], [0.03, '#dc2626']].forEach(([sx, sc]) => { targetCtx.fillStyle = sc; targetCtx.fillRect(sx * cw + cs * 0.5, -ch * 0.98, cw * 0.055, ch * 0.42); });
    targetCtx.fillStyle = '#0f172a'; targetCtx.beginPath(); targetCtx.roundRect(-cw * 0.42, -ch * 0.32, cw * 0.84, ch * 0.17, 4); targetCtx.fill();
    targetCtx.fillStyle = keys.d ? '#ff0000' : '#ff1744'; targetCtx.beginPath(); targetCtx.roundRect(-cw * 0.44, -ch * 0.49, cw * 0.22, ch * 0.08, 3); targetCtx.roundRect(cw * 0.22, -ch * 0.49, cw * 0.22, ch * 0.08, 3); targetCtx.fill();
  }

  // 4. GT स्पॉइलर विंग (अगर ON है)
  if (garageData.spoiler) {
    targetCtx.fillStyle = '#0f172a';
    targetCtx.fillRect(-cw * 0.25, -ch * 0.78, cw * 0.03, ch * 0.22);
    targetCtx.fillRect(cw * 0.22, -ch * 0.78, cw * 0.03, ch * 0.22);
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.48, -ch * 0.82); targetCtx.quadraticCurveTo(0, -ch * 0.76, cw * 0.48, -ch * 0.82); targetCtx.lineTo(cw * 0.46, -ch * 0.75); targetCtx.quadraticCurveTo(0, -ch * 0.70, -cw * 0.46, -ch * 0.75); targetCtx.fill();
  }
  targetCtx.restore();
}

// गैराज कैनवास पर लाइव घूमती कार दिखाना
function renderGaragePreview() {
  if (document.getElementById('garage-modal').style.display !== 'flex') return;
  const gCan = document.getElementById('garageCanvas');
  if (gCan) {
    const gCtx = gCan.getContext('2d');
    gCtx.clearRect(0, 0, gCan.width, gCan.height);
    const t = Date.now() * 0.002;
    drawPlayerCarStyled(gCtx, gCan.width / 2, 138, 175, 105, Math.sin(t) * 0.35, t * 4);
  }
  garageAnimId = requestAnimationFrame(renderGaragePreview);
}

// मुख्य रेस में कस्टम कार व अपग्रेड्स (स्पीड, स्टीयरिंग, ब्रेक, नाइट्रो) लागू करना
const baseVehicleDraw = drawCustomVehicle;
drawCustomVehicle = function(x, z, col, isP) {
  if (isP) {
    spin += speed * 0.45;
    smoothTurn += (((speed > 0.02) ? (keys.l ? -1 : (keys.r ? 1 : 0)) : 0) - smoothTurn) * 0.14;
    const p = proj(x, 0, z), pT = proj(x, 1.35, z);
    const ch = Math.abs(p.y - pT.y), cw = ch * 1.65;
    if (cw >= 4) drawPlayerCarStyled(ctx, p.x, p.y, cw, ch, smoothTurn, spin);
    return;
  }
  baseVehicleDraw(x, z, col, isP);
};
if (typeof drawCar === 'function') drawCar = drawCustomVehicle;
if (typeof drawBMWCar === 'function') drawBMWCar = drawCustomVehicle;

// मुख्य स्टार्ट बटन से चुनी गई कार को गैराज के साथ सिंक करना और अपग्रेड बूस्ट देना
const origStartWithGarage = startGame;
startGame = function() {
  const sel = document.getElementById('car-col');
  if (sel) {
    const revMap = { '#f8fafc': 'bmw', '#ffdd59': 'lambo', '#1565c0': 'bugatti', '#d32f2f': 'ferrari' };
    const chosen = revMap[sel.value];
    if (chosen && garageData.unlockedCars.includes(chosen)) {
      garageData.selectedCar = chosen;
    }
  }
  origStartWithGarage();
  pCol = garageData.paint;
};

const loopWithGarageUpgrades = loop;
loop = function() {
  if (active) {
    const u = garageData.upgrades || { engine: 1, nitro: 1, handling: 1, brakes: 1 };
    if (keys.u) speed = Math.min(speed + (u.engine - 1) * 0.005, 2.0 + (u.engine - 1) * 0.22);
    if (keys.d) speed = Math.max(0, speed - (u.brakes - 1) * 0.015);
    if (speed > 0.02) {
      const extraTurn = (u.handling - 1) * 0.035;
      if (keys.l && px > -7.2) px -= extraTurn;
      if (keys.r && px < 7.2) px += extraTurn;
    }
    if (isNitro && nitroFuel > 0) {
      nitroFuel = Math.min(100, nitroFuel + (u.nitro - 1) * 0.09);
      speed += (u.nitro - 1) * 0.008;
    }
  }
  loopWithGarageUpgrades();
};

window.openGarageModal = openGarageModal;
window.closeGarageModal = closeGarageModal;
window.switchGarageTab = switchGarageTab;
window.selectGarageCar = selectGarageCar;
window.buyGarageCar = buyGarageCar;
window.upgradeCarPart = upgradeCarPart;
// ==========================================
// 1. गैराज में 10 सुपरकारें + पुलिस कार + एम्बुलेंस जोड़ना
// ==========================================
GARAGE_CARS.splice(0, GARAGE_CARS.length,
  { id: 'bmw', name: 'BMW M4 GT3', price: 0, defCol: '#f8fafc', desc: 'संतुलित रेसिंग कार' },
  { id: 'mustang', name: 'Ford Mustang GT', price: 300, defCol: '#2563eb', desc: 'मसल कार पावर' },
  { id: 'lambo', name: 'Lamborghini', price: 500, defCol: '#ffdd59', desc: 'तेज़ पिकअप और शार्प लुक' },
  { id: 'porsche', name: 'Porsche 911 GT3', price: 750, defCol: '#22c55e', desc: 'बेहतरीन कंट्रोल' },
  { id: 'police', name: '🚨 Police Interceptor', price: 900, defCol: '#0f172a', desc: 'सायरन लाइट्स + पुलिस सायरन' },
  { id: 'ferrari', name: 'Ferrari SF90', price: 1100, defCol: '#d32f2f', desc: 'शानदार स्पीड और स्टाइल' },
  { id: 'ambulance', name: '🚑 Rescue Ambulance', price: 1300, defCol: '#ffffff', desc: 'इमरजेंसी लाइट्स + सायरन' },
  { id: 'mclaren', name: 'McLaren P1', price: 1600, defCol: '#f97316', desc: 'एयरोडायनामिक सुपरकार' },
  { id: 'bugatti', name: 'Bugatti Chiron', price: 2000, defCol: '#1565c0', desc: '350+ km/h हाइपरकार' },
  { id: 'koenigsegg', name: 'Koenigsegg Jesko', price: 2800, defCol: '#e2e8f0', desc: 'दुनिया की सबसे तेज़ कार' }
);

// 2. पुलिस कार या एम्बुलेंस होने पर असली सायरन (Wail Siren) बजाना
const hornBeforeSiren = triggerCarHorn;
triggerCarHorn = function() {
  const m = garageData.selectedCar;
  if (m === 'police' || m === 'ambulance') {
    if (!active) return;
    hornTimer = 55;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        const sCtx = new AC(), osc = sCtx.createOscillator(), g = sCtx.createGain();
        osc.type = 'sawtooth';
        const now = sCtx.currentTime;
        // असली पुलिस/एम्बुलेंस 'वी-ऊ-वी-ऊ' सायरन फ़्रीक्वेंसी
        osc.frequency.setValueAtTime(620, now);
        osc.frequency.linearRampToValueAtTime(980, now + 0.18);
        osc.frequency.linearRampToValueAtTime(620, now + 0.36);
        osc.frequency.linearRampToValueAtTime(980, now + 0.54);

        const lp = sCtx.createBiquadFilter();
        lp.type = 'lowpass'; lp.frequency.value = 1600;
        g.gain.setValueAtTime(0.16, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);

        osc.connect(lp); lp.connect(g); g.connect(sCtx.destination);
        osc.start(now); osc.stop(now + 0.6);
        setTimeout(() => { if (sCtx.state !== 'closed') sCtx.close(); }, 700);
      }
    } catch (e) {}

    // सामने वाली ट्रैफिक कारों को तुरंत रास्ता खाली करने का निर्देश
    const mode = document.getElementById('mode').value;
    if (typeof traffic !== 'undefined') {
      traffic.forEach(t => {
        const isOncoming = (mode === 'twoway' && t.x > 0);
        if (!isOncoming && t.z > 10 && t.z < 110 && Math.abs(t.x - px) < 4.2 && t.targetX === undefined) {
          const minX = -7.5, maxX = (mode === 'twoway') ? -1.5 : 7.5;
          if (t.x <= px && t.x - 3.0 >= minX) { t.targetX = t.x - 3.0; t.blinkSide = -1; }
          else if (t.x + 3.0 <= maxX) { t.targetX = t.x + 3.0; t.blinkSide = 1; }
          else if (t.x - 3.0 >= minX) { t.targetX = t.x - 3.0; t.blinkSide = -1; }
        }
      });
    }
    return;
  }
  hornBeforeSiren();
};
// ==========================================
// 3. सभी नई सुपरकारों + पुलिस + एम्बुलेंस के 3D मॉडल बनाना
// ==========================================
const prevStyledCar = drawPlayerCarStyled;
drawPlayerCarStyled = function(targetCtx, cx, cy, cw, ch, turn, wA) {
  const model = garageData.selectedCar || 'bmw';
  const mainC = garageData.paint || '#f8fafc';
  const cs = -turn * (cw * 0.04);
  const flash = Math.floor(Date.now() / 130) % 2 === 0;

  // 1. पुलिस इंटरसेप्टर कार (Police Interceptor with Red/Blue Siren Bar)
  if (model === 'police') {
    targetCtx.save(); targetCtx.translate(cx, cy); targetCtx.rotate(turn * 0.08);
    targetCtx.fillStyle = 'rgba(0,0,0,0.6)'; targetCtx.beginPath(); targetCtx.ellipse(0, 2, cw * 0.54, ch * 0.12, 0, 0, Math.PI * 2); targetCtx.fill();
    [-0.41, 0.41].forEach(tx => {
      const wx = tx * cw, wy = -cw * 0.11;
      targetCtx.fillStyle = '#0f172a'; targetCtx.beginPath(); targetCtx.roundRect(wx - cw * 0.08, wy - cw * 0.11, cw * 0.16, cw * 0.22, 4); targetCtx.fill();
    });
    // काली और सफ़ेद पुलिस बॉडी
    targetCtx.fillStyle = '#0f172a'; targetCtx.beginPath(); targetCtx.roundRect(-cw * 0.48, -ch * 0.56, cw * 0.96, ch * 0.42, 6); targetCtx.fill();
    targetCtx.fillStyle = '#f8fafc'; targetCtx.fillRect(-cw * 0.46, -ch * 0.42, cw * 0.92, ch * 0.14);
    targetCtx.fillStyle = '#1e293b'; targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.36, -ch * 0.56); targetCtx.lineTo(-cw * 0.24 + cs, -ch * 0.92); targetCtx.lineTo(cw * 0.24 + cs, -ch * 0.92); targetCtx.lineTo(cw * 0.36, -ch * 0.56); targetCtx.fill();
    // छत पर चमकती हुई लाल-नीली सायरन लाइट बार
    targetCtx.shadowBlur = 16;
    targetCtx.shadowColor = flash ? '#ef4444' : '#3b82f6';
    targetCtx.fillStyle = flash ? '#ef4444' : '#1e3a8a';
    targetCtx.fillRect(-cw * 0.22 + cs, -ch * 0.99, cw * 0.22, ch * 0.07);
    targetCtx.shadowColor = !flash ? '#3b82f6' : '#ef4444';
    targetCtx.fillStyle = !flash ? '#38bdf8' : '#7f1d1d';
    targetCtx.fillRect(0 + cs, -ch * 0.99, cw * 0.22, ch * 0.07);
    targetCtx.shadowBlur = 0;
    // पीछे लाल टेललाइट्स
    targetCtx.fillStyle = '#ff1744'; targetCtx.fillRect(-cw * 0.44, -ch * 0.48, cw * 0.22, ch * 0.08); targetCtx.fillRect(cw * 0.22, -ch * 0.48, cw * 0.22, ch * 0.08);
    targetCtx.restore();
    return;
  }

  // 2. इमरजेंसी एम्बुलेंस (Ambulance with Red Cross & Roof Beacons)
  if (model === 'ambulance') {
    const ah = ch * 1.48;
    targetCtx.save(); targetCtx.translate(cx, cy); targetCtx.rotate(turn * 0.06);
    targetCtx.fillStyle = 'rgba(0,0,0,0.6)'; targetCtx.beginPath(); targetCtx.ellipse(0, 2, cw * 0.54, ch * 0.12, 0, 0, Math.PI * 2); targetCtx.fill();
    [-0.41, 0.41].forEach(tx => {
      const wx = tx * cw, wy = -cw * 0.11;
      targetCtx.fillStyle = '#0f172a'; targetCtx.beginPath(); targetCtx.roundRect(wx - cw * 0.08, wy - cw * 0.11, cw * 0.16, cw * 0.22, 4); targetCtx.fill();
    });
    // ऊँची सफ़ेद वैन बॉडी + लाल इमरजेंसी पट्टी
    targetCtx.fillStyle = '#ffffff'; targetCtx.beginPath(); targetCtx.roundRect(-cw * 0.48, -ah * 0.94, cw * 0.96, ah * 0.80, 8); targetCtx.fill();
    targetCtx.fillStyle = '#ef4444'; targetCtx.fillRect(-cw * 0.48, -ah * 0.46, cw * 0.96, ah * 0.12);
    // पीछे की दो खिड़कियाँ और लाल मेडिकल '+' निशान
    targetCtx.fillStyle = '#0f172a';
    targetCtx.fillRect(-cw * 0.38, -ah * 0.84, cw * 0.34, ah * 0.26);
    targetCtx.fillRect(cw * 0.04, -ah * 0.84, cw * 0.34, ah * 0.26);
    targetCtx.fillStyle = '#dc2626';
    targetCtx.fillRect(-cw * 0.04, -ah * 0.52, cw * 0.08, ah * 0.24);
    targetCtx.fillRect(-cw * 0.12, -ah * 0.44, cw * 0.24, ah * 0.08);
    // छत पर चमकती लाल-नीली सायरन लाइट्स
    targetCtx.fillStyle = flash ? '#ef4444' : '#38bdf8';
    targetCtx.beginPath(); targetCtx.arc(-cw * 0.28, -ah * 0.97, cw * 0.06, 0, Math.PI * 2); targetCtx.fill();
    targetCtx.fillStyle = !flash ? '#ef4444' : '#38bdf8';
    targetCtx.beginPath(); targetCtx.arc(cw * 0.28, -ah * 0.97, cw * 0.06, 0, Math.PI * 2); targetCtx.fill();
    targetCtx.restore();
    return;
  }

  // 3. बाकी सभी सुपरकारों (McLaren, Koenigsegg, Porsche, Mustang, BMW, Lambo, Ferrari, Bugatti) का बेस स्टाइल
  prevStyledCar(targetCtx, cx, cy, cw, ch, turn, wA);

  // नई सुपरकारों (Mustang, Porsche, McLaren, Koenigsegg) के लिए ख़ास डिटेल्स
  targetCtx.save(); targetCtx.translate(cx, cy); targetCtx.rotate(turn * 0.08);
  if (model === 'mustang') {
    // मस्टैंग की दो सफ़ेद रेसिंग स्ट्रिप्स और 3-बार टेललाइट्स
    targetCtx.fillStyle = '#ffffff';
    targetCtx.fillRect(-cw * 0.10 + cs * 0.5, -ch * 0.96, cw * 0.07, ch * 0.80);
    targetCtx.fillRect(cw * 0.03 + cs * 0.5, -ch * 0.96, cw * 0.07, ch * 0.80);
  } else if (model === 'porsche') {
    // पोर्शे की पूरी चौड़ी चमकती हुई कर्व्ड LED लाइट बार
    targetCtx.fillStyle = '#ff1744';
    targetCtx.beginPath(); targetCtx.roundRect(-cw * 0.45, -ch * 0.46, cw * 0.90, ch * 0.05, 3); targetCtx.fill();
  } else if (model === 'mclaren') {
    // मैकलारेन का सेंटर एग्जॉस्ट और कर्व्ड LED स्ट्रिप्स
    targetCtx.fillStyle = '#f97316';
    targetCtx.beginPath(); targetCtx.arc(0, -ch * 0.36, cw * 0.07, 0, Math.PI * 2); targetCtx.fill();
  } else if (model === 'koenigsegg') {
    // कोएनिगसेग का सेंटर शार्क-फिन और कार्बन स्ट्रिप
    targetCtx.fillStyle = '#0f172a';
    targetCtx.fillRect(-cw * 0.02 + cs, -ch * 1.04, cw * 0.04, ch * 0.48);
  }
  targetCtx.restore();
};
let nearMissCount = 0, overtakeCount = 0, highSpeedFrames = 0;
let nearMissPopupTimer = 0, nearMissPopupText = '';

// 1. नए प्रकार के टास्क (Near Miss, Overtake, High Speed Hold) जोड़ना
gameTasks.push(
  { id: 8,  titleHi: '5 बार कारों के बिल्कुल सटकर निकलें (Near Miss)', titleEn: '5 Close Overtakes (Near Miss)', target: 5, reward: 200, type: 'nearmiss' },
  { id: 9,  titleHi: '15 गाड़ियों को ओवरटेक करें', titleEn: 'Overtake 15 vehicles', target: 15, reward: 250, type: 'overtake' },
  { id: 10, titleHi: '10 सेकंड तक 180+ km/h पर चलाएं', titleEn: 'Hold 180+ km/h for 10s', target: 600, reward: 300, type: 'holdspeed' },
  { id: 11, titleHi: '12 बार कारों के बिल्कुल सटकर निकलें', titleEn: '12 Close Overtakes', target: 12, reward: 450, type: 'nearmiss' },
  { id: 12, titleHi: '40 गाड़ियों को ओवरटेक करें', titleEn: 'Overtake 40 vehicles', target: 40, reward: 650, type: 'overtake' },
  { id: 13, titleHi: '3000 स्कोर पूरा करें', titleEn: 'Reach 3000 score', target: 3000, reward: 800, type: 'score' }
);

// नज़दीकी कट (Near Miss) पर तेज़ हवा (Whoosh) की आवाज़
function playNearMissSound() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const nCtx = new AC(), osc = nCtx.createOscillator(), g = nCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, nCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(760, nCtx.currentTime + 0.16);
    g.gain.setValueAtTime(0.14, nCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, nCtx.currentTime + 0.18);
    osc.connect(g); g.connect(nCtx.destination);
    osc.start(); osc.stop(nCtx.currentTime + 0.19);
    setTimeout(() => { if (nCtx.state !== 'closed') nCtx.close(); }, 300);
  } catch (e) {}
}

// 2. हर कार के पास से सटकर निकलने (Near Miss) और ओवरटेक करने की जाँच
function checkNearMissAndOvertakes() {
  if (!active || typeof traffic === 'undefined') return;
  const kmh = Math.floor(speed * 110);

  traffic.forEach(t => {
    // जब कार प्लेयर के पास (z = 6.2 से 10.5) से बिना टकराए गुज़र जाए
    if (!t.passedFlag && t.z < 6.2 && t.z > 4.0) {
      t.passedFlag = true;
      overtakeCount++;

      const dist = Math.abs(px - t.x);
      // 100+ km/h स्पीड पर और 1.75 से 2.65 की बिल्कुल सटीक नज़दीकी दूरी पर निकलना
      if (kmh >= 100 && dist >= 1.75 && dist <= 2.68) {
        nearMissCount++;
        const bonus = (kmh >= 200) ? 25 : 15;
        totalCoins += bonus;
        score += 30;
        localStorage.setItem('carRaceTotalCoins', totalCoins);
        const cVal = document.getElementById('coin-val');
        if (cVal) cVal.innerText = totalCoins;

        nearMissPopupText = (lang === 'hi')
          ? `⚡ सटकर निकले! +${bonus} 🪙`
          : `⚡ NEAR MISS! +${bonus} 🪙`;
        nearMissPopupTimer = 65;
        playNearMissSound();
      }
    }
  });

  // स्क्रीन पर '⚡ सटकर निकले! +15 🪙' का चमकता अलर्ट दिखाना
  if (nearMissPopupTimer > 0) {
    nearMissPopupTimer--;
    ctx.save();
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#38bdf8';
    ctx.shadowColor = '#0284c7';
    ctx.shadowBlur = 10;
    const pCar = proj(px, 1.8, 7.8);
    ctx.fillText(nearMissPopupText, pCar.x, pCar.y - 25 - (65 - nearMissPopupTimer) * 0.4);
    ctx.restore();
  }
}
// 3. नए टास्क टाइप (nearmiss, overtake, holdspeed) को मुख्य टास्क सिस्टम से जोड़ना
const prevUpdateTasks = updateAndDrawTasks;
updateAndDrawTasks = function() {
  const kmh = Math.floor(speed * 110);
  if (active && kmh >= 180) highSpeedFrames++;

  const task = gameTasks[currentTaskIdx % gameTasks.length];
  const cycleNum = Math.floor(currentTaskIdx / gameTasks.length);
  const targetVal = Math.round(task.target * (1 + cycleNum * 0.5));
  const rewardVal = Math.round(task.reward * (1 + cycleNum * 0.25));

  if (['nearmiss', 'overtake', 'holdspeed'].includes(task.type)) {
    const card = document.getElementById('task-card');
    const isMenu = !document.getElementById('menu').classList.contains('hide');
    if (card) card.style.display = isMenu ? 'none' : 'block';
    if (isMenu) return;

    let prog = 0;
    if (task.type === 'nearmiss') prog = nearMissCount;
    else if (task.type === 'overtake') prog = overtakeCount;
    else if (task.type === 'holdspeed') prog = highSpeedFrames;

    const pct = Math.min(100, (prog / targetVal) * 100);
    const isHi = (lang === 'hi');
    document.getElementById('tk-lbl').innerText = (isHi ? '🎯 मिशन #' : '🎯 Task #') + (currentTaskIdx + 1);
    document.getElementById('tk-rew').innerText = '+' + rewardVal + ' 🪙';
    document.getElementById('tk-desc').innerText = isHi ? task.titleHi : task.titleEn;
    document.getElementById('tk-bar').style.width = pct + '%';

    if (prog >= targetVal) {
      totalCoins += rewardVal;
      localStorage.setItem('carRaceTotalCoins', totalCoins);
      const cVal = document.getElementById('coin-val');
      if (cVal) cVal.innerText = totalCoins;

      taskPopupText = isHi ? `🎉 मिशन पूरा! +${rewardVal} कॉइन्स मिले!` : `🎉 Task Complete! +${rewardVal} Coins!`;
      taskPopupTimer = 150;
      playTaskCompleteSound();

      currentTaskIdx++;
      localStorage.setItem('carRaceTaskIdx', currentTaskIdx);
      nearMissCount = 0;
      overtakeCount = 0;
      highSpeedFrames = 0;
    }

    if (taskPopupTimer > 0) {
      taskPopupTimer--;
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.5;
      const bw = 310, bh = 46, bx = (canvas.width - bw) / 2, by = 115;
      ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(taskPopupText, canvas.width / 2, by + 29);
      ctx.restore();
    }
    return;
  }

  prevUpdateTasks();
};

const loopWithNearMiss = loop;
loop = function() {
  loopWithNearMiss();
  if (active) checkNearMissAndOvertakes();
};
// कार की स्पीड को झटके से बढ़ने के बजाय असली कार की तरह धीरे-धीरे और स्मूथ बढ़ाना
const loopSmoothAccel = loop;
loop = function() {
  const prevSpeed = speed;
  loopSmoothAccel();
  if (!active) return;

  const u = (typeof garageData !== 'undefined' && garageData.upgrades) ? garageData.upgrades : { engine: 1, nitro: 1, brakes: 1 };
  const maxTopSpeed = 2.0 + (u.engine - 1) * 0.22;

  if (keys.u) {
    // 1. धीरे-धीरे और असली कार की तरह पिकअप (Acceleration)
    const accelStep = 0.0065 + (u.engine - 1) * 0.0012;
    let targetSpd = Math.min(prevSpeed + accelStep, maxTopSpeed);

    // नाइट्रो दबाने पर भी स्मूथ तरीके से अतिरिक्त रफ़्तार बढ़ेगी
    if (typeof isNitro !== 'undefined' && isNitro && typeof nitroFuel !== 'undefined' && nitroFuel > 0) {
      targetSpd = Math.min(prevSpeed + accelStep + 0.014, maxTopSpeed + 0.85);
    }
    speed = targetSpd;
  } else if (keys.d) {
    // 2. स्मूथ और नियंत्रित ब्रेक
    const brakeStep = 0.025 + (u.brakes - 1) * 0.005;
    speed = Math.max(0, prevSpeed - brakeStep);
  } else {
    // 3. रेस छोड़ने पर कार धीरे-धीरे अपने आप स्लो होगी
    speed = Math.max(0, prevSpeed - 0.004);
  }
};
// कार की सामान्य टॉप स्पीड को 220 km/h से बढ़ाकर 320 km/h करना (धीरे-धीरे स्मूथ पिकअप के साथ)
const loop320Speed = loop;
loop = function() {
  const prevSpd = speed;
  loop320Speed();
  if (!active) return;

  const u = (typeof garageData !== 'undefined' && garageData.upgrades) ? garageData.upgrades : { engine: 1, nitro: 1, brakes: 1 };
  // 2.91 * 110 = 320 km/h बेस टॉप स्पीड (+ इंजन अपग्रेड बोनस)
  const maxBaseSpeed = 2.91 + (u.engine - 1) * 0.22;

  if (keys.u) {
    const accel = 0.0075 + (u.engine - 1) * 0.0014;
    let nextSpd = Math.min(prevSpd + accel, maxBaseSpeed);

    if (typeof isNitro !== 'undefined' && isNitro && typeof nitroFuel !== 'undefined' && nitroFuel > 0) {
      nextSpd = Math.min(prevSpd + accel + 0.015, maxBaseSpeed + 0.85);
    }
    speed = nextSpd;
  } else if (keys.d) {
    const brake = 0.028 + (u.brakes - 1) * 0.005;
    speed = Math.max(0, prevSpd - brake);
  } else {
    speed = Math.max(0, prevSpd - 0.0045);
  }

  // ऊपर HUD और स्पीडोमीटर पर 320 km/h तक की सटीक स्पीड दिखाना
  const spEl = document.getElementById('sp');
  if (spEl) spEl.innerText = Math.floor(speed * 110);
};
let isSirenActive = false, sirenAudioCtx = null, sirenOsc = null, sirenGain = null, sirenInterval = null;

// 1. लगातार बजने वाला असली पुलिस सायरन साउंड (On/Off Toggle + Horn)
function togglePoliceSiren(forceState) {
  const newState = (forceState !== undefined) ? forceState : !isSirenActive;
  isSirenActive = newState;

  if (!isSirenActive) {
    if (sirenInterval) { clearInterval(sirenInterval); sirenInterval = null; }
    try {
      if (sirenGain && sirenAudioCtx) sirenGain.gain.setValueAtTime(0, sirenAudioCtx.currentTime);
      if (sirenOsc) { sirenOsc.stop(); sirenOsc.disconnect(); }
      if (sirenAudioCtx && sirenAudioCtx.state !== 'closed') sirenAudioCtx.close();
    } catch (e) {}
    sirenAudioCtx = sirenOsc = sirenGain = null;
    return;
  }

  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    sirenAudioCtx = new AC();
    sirenOsc = sirenAudioCtx.createOscillator();
    sirenGain = sirenAudioCtx.createGain();
    const lp = sirenAudioCtx.createBiquadFilter();

    sirenOsc.type = 'sawtooth';
    lp.type = 'lowpass';
    lp.frequency.value = 1650;
    sirenGain.gain.value = 0.14;

    sirenOsc.connect(lp);
    lp.connect(sirenGain);
    sirenGain.connect(sirenAudioCtx.destination);
    sirenOsc.start();

    let high = false;
    const sweep = () => {
      if (!sirenAudioCtx || !sirenOsc) return;
      const now = sirenAudioCtx.currentTime;
      sirenOsc.frequency.cancelScheduledValues(now);
      sirenOsc.frequency.setValueAtTime(high ? 980 : 620, now);
      sirenOsc.frequency.linearRampToValueAtTime(high ? 620 : 980, now + 0.35);
      high = !high;
    };
    sweep();
    sirenInterval = setInterval(sweep, 360);
  } catch (e) {}
}

// 2. पुलिस कार और एम्बुलेंस दोनों में सायरन व आगे वाली गाड़ियों को हटाने का सिस्टम जोड़ना
const origHornSetup = triggerCarHorn;
triggerCarHorn = function() {
  const m = garageData.selectedCar;
  if (m === 'police' || m === 'ambulance') {
    if (!active) return;
    togglePoliceSiren(); // सायरन चालू/बंद करना
    hornTimer = 60;

    // सामने वाली गाड़ियों को तुरंत रास्ता खाली करने का निर्देश
    const mode = document.getElementById('mode').value;
    if (typeof traffic !== 'undefined') {
      traffic.forEach(t => {
        const isOncoming = (mode === 'twoway' && t.x > 0);
        if (!isOncoming && t.z > 10 && t.z < 115 && Math.abs(t.x - px) < 4.5 && t.targetX === undefined) {
          const minX = -7.5, maxX = (mode === 'twoway') ? -1.5 : 7.5;
          if (t.x <= px && t.x - 3.0 >= minX) { t.targetX = t.x - 3.0; t.blinkSide = -1; }
          else if (t.x + 3.0 <= maxX) { t.targetX = t.x + 3.0; t.blinkSide = 1; }
          else if (t.x - 3.0 >= minX) { t.targetX = t.x - 3.0; t.blinkSide = -1; }
        }
      });
    }
    return;
  }
  origHornSetup();
};

// मेन्यू या एक्सीडेंट होने पर सायरन अपने आप बंद करना
const origResetSiren = resetMenu;
resetMenu = function() {
  togglePoliceSiren(false);
  origResetSiren();
};

// 3. पुलिस कार और एम्बुलेंस की छत पर तेज़ चमकती हुई लाल-नीली सायरन लाइट और सड़क पर ग्लो
const carBeforeSirenLights = drawPlayerCarStyled;
drawPlayerCarStyled = function(targetCtx, cx, cy, cw, ch, turn, wA) {
  carBeforeSirenLights(targetCtx, cx, cy, cw, ch, turn, wA);

  const m = garageData.selectedCar;
  if (m === 'police' || m === 'ambulance') {
    const flash = Math.floor(Date.now() / 110) % 2 === 0;
    const cs = -turn * (cw * 0.04);
    const topY = (m === 'ambulance') ? -ch * 1.44 : -ch * 1.01;

    targetCtx.save();
    targetCtx.translate(cx, cy);
    targetCtx.rotate(turn * 0.08);

    // सड़क पर लाल-नीली सायरन लाइट का ग्लो (Reflection)
    const glowGrad = targetCtx.createRadialGradient(0, -ch * 0.5, 4, 0, -ch * 0.5, cw * 0.95);
    glowGrad.addColorStop(0, flash ? 'rgba(239, 68, 68, 0.35)' : 'rgba(56, 189, 248, 0.35)');
    glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    targetCtx.fillStyle = glowGrad;
    targetCtx.beginPath(); targetCtx.arc(0, -ch * 0.5, cw * 0.95, 0, Math.PI * 2); targetCtx.fill();

    // छत पर चमकती हुई लाल और नीली सायरन बार
    targetCtx.shadowBlur = 20;
    targetCtx.shadowColor = flash ? '#ef4444' : '#3b82f6';
    targetCtx.fillStyle = flash ? '#ff1744' : '#1e3a8a';
    targetCtx.beginPath(); targetCtx.roundRect(-cw * 0.25 + cs, topY, cw * 0.24, ch * 0.08, 3); targetCtx.fill();

    targetCtx.shadowColor = !flash ? '#38bdf8' : '#ef4444';
    targetCtx.fillStyle = !flash ? '#00e5ff' : '#7f1d1d';
    targetCtx.beginPath(); targetCtx.roundRect(cw * 0.01 + cs, topY, cw * 0.24, ch * 0.08, 3); targetCtx.fill();

    targetCtx.restore();
  }
};

// हर फ्रेम पर हॉर्न बटन का आइकन अपडेट करना और गेम रुकने पर सायरन बंद करना
const loopSirenCheck = loop;
loop = function() {
  if (!active && isSirenActive) togglePoliceSiren(false);
  const hBtn = document.getElementById('horn-btn');
  const m = garageData.selectedCar;
  if (hBtn) {
    if (m === 'police' || m === 'ambulance') {
      hBtn.innerText = isSirenActive ? '🚨 ON' : '🚨';
      hBtn.style.background = isSirenActive ? 'rgba(239, 68, 68, 0.92)' : 'rgba(56, 189, 248, 0.9)';
      hBtn.style.color = '#ffffff';
    } else {
      hBtn.innerText = '📢';
      hBtn.style.background = 'rgba(250, 204, 21, 0.88)';
      hBtn.style.color = '#0f172a';
    }
  }
  loopSirenCheck();
};
// गैराज से चुनी गई कार (Police, Ambulance, या कोई भी सुपरकार) को रेस में पक्का लॉक रखना
const startGameFixedCar = startGame;
startGame = function() {
  const lockedCar = garageData.selectedCar;
  const lockedPaint = garageData.paint;
  startGameFixedCar();
  garageData.selectedCar = lockedCar;
  garageData.paint = lockedPaint;
  pCol = lockedPaint;
};

// गैराज में कार चुनते ही मुख्य मेन्यू ड्रॉपडाउन को भी अपडेट करना ताकि वह पुरानी कार पर वापस न जाए
const selectCarFixed = selectGarageCar;
selectGarageCar = function(id) {
  selectCarFixed(id);
  const sel = document.getElementById('car-col');
  if (sel) {
    let opt = Array.from(sel.options).find(o => o.value === id);
    if (!opt) {
      const cInfo = GARAGE_CARS.find(c => c.id === id);
      opt = new Option(cInfo ? cInfo.name : id, id);
      sel.add(opt);
    }
    sel.value = id;
  }
};
// सभी पुराने स्पीड लूप्स को ओवरराइट करके असली कार जैसा धीमा और स्मूथ पिकअप (Acceleration) सेट करना
let realSmoothSpeed = 0;

const finalCleanLoop = loop;
loop = function() {
  finalCleanLoop();
  if (!active) { realSmoothSpeed = 0; return; }

  const u = (typeof garageData !== 'undefined' && garageData.upgrades) ? garageData.upgrades : { engine: 1, nitro: 1, brakes: 1 };
  const maxSpd = 2.91 + (u.engine - 1) * 0.22; // 320 km/h बेस टॉप स्पीड

  if (keys.u) {
    // 1. पहले गियर से टॉप स्पीड तक बिल्कुल धीरे-धीरे और स्मूथ बढ़ना
    const step = 0.0045 + (u.engine - 1) * 0.0008;
    if (typeof isNitro !== 'undefined' && isNitro && typeof nitroFuel !== 'undefined' && nitroFuel > 0) {
      realSmoothSpeed = Math.min(realSmoothSpeed + step + 0.011, maxSpd + 0.75);
    } else {
      realSmoothSpeed = Math.min(realSmoothSpeed + step, maxSpd);
    }
  } else if (keys.d) {
    // 2. नियंत्रित और स्मूथ ब्रेक
    const brkStep = 0.022 + (u.brakes - 1) * 0.004;
    realSmoothSpeed = Math.max(0, realSmoothSpeed - brkStep);
  } else {
    // 3. रेस छोड़ने पर धीरे-धीरे अपने आप स्लो होना
    realSmoothSpeed = Math.max(0, realSmoothSpeed - 0.0035);
  }

  // असली स्मूथ स्पीड को ही पूरे गेम पर लागू करना
  speed = realSmoothSpeed;
  const spEl = document.getElementById('sp');
  if (spEl) spEl.innerText = Math.floor(speed * 110);
};

// नई रेस शुरू होते ही स्पीड 0 से शुरू करना
const startResetSpd = startGame;
startGame = function() {
  realSmoothSpeed = 0;
  speed = 0;
  startResetSpd();
};
// 1. हॉर्न बटन (📢) को वापस सामान्य रखना (सायरन की जगह सिर्फ़ हॉर्न ही बजेगा)
triggerCarHorn = origHornSetup;

// 2. सेटिंग्स पैनल (⚙️) के अंदर '🚨 पुलिस / एम्बुलेंस सायरन: ON/OFF' बटन जोड़ना
(function addSirenToSettings() {
  const sModal = document.getElementById('settings-modal');
  if (!sModal || document.getElementById('siren-settings-box')) return;

  const innerCard = sModal.querySelector('div');
  if (innerCard) {
    const sirenDiv = document.createElement('div');
    sirenDiv.id = 'siren-settings-box';
    sirenDiv.style.marginBottom = '18px';
    sirenDiv.innerHTML = `
      <div style="text-align: left; margin-bottom: 8px; color: #cbd5e1; font-size: 0.95rem; font-weight: bold;">🚨 इमरजेंसी सायरन (Police / Ambulance):</div>
      <button id="btn-siren-toggle" onclick="toggleSettingsSiren()" style="width: 100%; padding: 11px; border-radius: 10px; border: 2px solid #ef4444; background: #1e293b; color: #fff; font-size: 1rem; font-weight: bold; cursor: pointer;">
        🚨 सायरन: OFF (बंद)
      </button>
    `;
    // मौसम वाले विकल्प के ठीक नीचे जोड़ना
    const actionBtns = innerCard.lastElementChild;
    innerCard.insertBefore(sirenDiv, actionBtns);
  }
})();

function toggleSettingsSiren() {
  togglePoliceSiren(!isSirenActive);
  updateSirenSettingsUI();
}

function updateSirenSettingsUI() {
  const btn = document.getElementById('btn-siren-toggle');
  if (!btn) return;
  if (isSirenActive) {
    btn.innerText = '🚨 सायरन: ON (चालू)';
    btn.style.background = '#ef4444';
    btn.style.color = '#ffffff';
  } else {
    btn.innerText = '🚨 सायरन: OFF (बंद)';
    btn.style.background = '#1e293b';
    btn.style.color = '#ffffff';
  }
}

// 3. हॉर्न बटन को हमेशा 📢 रखना और सेटिंग्स खुलने पर सायरन बटन की स्थिति अपडेट करना
const origOpenSettings = openSettingsModal;
openSettingsModal = function() {
  origOpenSettings();
  updateSirenSettingsUI();
};

const loopKeepHornNormal = loop;
loop = function() {
  loopKeepHornNormal();
  const hBtn = document.getElementById('horn-btn');
  if (hBtn) {
    hBtn.innerText = '📢';
    hBtn.style.background = 'rgba(250, 204, 21, 0.88)';
    hBtn.style.color = '#0f172a';
  }
};

window.toggleSettingsSiren = toggleSettingsSiren;
// सायरन को सिर्फ़ Police और Ambulance कार तक सीमित रखना
const checkIsEmergencyCar = () => {
  const m = (typeof garageData !== 'undefined') ? garageData.selectedCar : '';
  return (m === 'police' || m === 'ambulance');
};

const origToggleSettingsSiren = toggleSettingsSiren;
toggleSettingsSiren = function() {
  if (!checkIsEmergencyCar()) {
    togglePoliceSiren(false);
    updateSirenSettingsUI();
    return;
  }
  origToggleSettingsSiren();
};

const origUpdateSirenUI = updateSirenSettingsUI;
updateSirenSettingsUI = function() {
  const box = document.getElementById('siren-settings-box');
  if (box) {
    // अगर कार Police या Ambulance नहीं है, तो सायरन बॉक्स छिपा दें और सायरन बंद कर दें
    if (!checkIsEmergencyCar()) {
      box.style.display = 'none';
      if (isSirenActive) togglePoliceSiren(false);
      return;
    }
    box.style.display = 'block';
  }
  origUpdateSirenUI();
};

// हर फ्रेम पर जाँच करना कि सामान्य कार चलने पर सायरन गलती से भी न बजे
const loopRestrictSiren = loop;
loop = function() {
  if (!checkIsEmergencyCar() && isSirenActive) {
    togglePoliceSiren(false);
  }
  loopRestrictSiren();
};
// 1. असली कार एक्सीडेंट और धमाके की आवाज़ (Realistic Crash & Impact Sound)
function playCarCrashSound() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const cCtx = new AC();
    const now = cCtx.currentTime;

    // A. तेज़ धमाका (Low-end Impact Boom)
    const boomOsc = cCtx.createOscillator();
    const boomGain = cCtx.createGain();
    boomOsc.type = 'triangle';
    boomOsc.frequency.setValueAtTime(140, now);
    boomOsc.frequency.exponentialRampToValueAtTime(28, now + 0.55);
    boomGain.gain.setValueAtTime(0.45, now);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    boomOsc.connect(boomGain);
    boomGain.connect(cCtx.destination);
    boomOsc.start(now);
    boomOsc.stop(now + 0.62);

    // B. धातु टकराने और शीशा टूटने की आवाज़ (White Noise Crash)
    const bufferSize = cCtx.sampleRate * 0.7;
    const noiseBuffer = cCtx.createBuffer(1, bufferSize, cCtx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (cCtx.sampleRate * 0.18));
    }
    const whiteNoise = cCtx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;

    const filter = cCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 950;
    filter.Q.value = 0.8;

    const noiseGain = cCtx.createGain();
    noiseGain.gain.setValueAtTime(0.4, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    whiteNoise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(cCtx.destination);
    whiteNoise.start(now);

    setTimeout(() => { if (cCtx.state !== 'closed') cCtx.close(); }, 850);
  } catch (e) {}
}

// 2. एक्सीडेंट पर आने वाले सभी पॉपअप (alert और crash-modal) बंद करना और क्रैश साउंड बजाना
window.alert = function(msg) {
  if (typeof msg === 'string' && (msg.includes('एक्सीडेंट') || msg.includes('Crashed'))) {
    playCarCrashSound();
    return;
  }
  console.log(msg);
};

showCrashModal = function() {
  if (typeof stopEngineAudio === 'function') stopEngineAudio();
  if (typeof togglePoliceSiren === 'function') togglePoliceSiren(false);
  playCarCrashSound();

  // स्क्रीन पर हल्का लाल टक्कर इफ़ेक्ट दिखाकर 0.6 सेकंड में बिना पॉपअप के मेन्यू पर लौटना
  ctx.fillStyle = 'rgba(239, 68, 68, 0.45)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  setTimeout(() => {
    const cm = document.getElementById('crash-modal');
    if (cm) cm.style.display = 'none';
    resetMenu();
  }, 600);
};
// हर गाड़ी के मॉडल के हिसाब से अलग-अलग टॉप स्पीड और पिकअप (Acceleration) सेट करना
const CAR_PERFORMANCE_STATS = {
  ambulance:  { topKmh: 185, accel: 0.0034 },
  police:     { topKmh: 215, accel: 0.0040 },
  bmw:        { topKmh: 250, accel: 0.0045 },
  mustang:    { topKmh: 265, accel: 0.0048 },
  porsche:    { topKmh: 285, accel: 0.0052 },
  lambo:      { topKmh: 305, accel: 0.0056 },
  ferrari:    { topKmh: 325, accel: 0.0060 },
  mclaren:    { topKmh: 345, accel: 0.0064 },
  bugatti:    { topKmh: 375, accel: 0.0069 },
  koenigsegg: { topKmh: 400, accel: 0.0075 }
};

// गैराज कार्ड में हर गाड़ी की टॉप स्पीड (km/h) भी दिखाना
const prevRenderGarageTab = renderGarageTabContent;
renderGarageTabContent = function() {
  prevRenderGarageTab();
  if (activeGarageTab === 'cars') {
    const box = document.getElementById('g-content');
    if (!box) return;
    const cards = box.querySelectorAll('div > div');
    GARAGE_CARS.forEach((c, idx) => {
      const stat = CAR_PERFORMANCE_STATS[c.id];
      if (stat && cards[idx]) {
        const descEl = cards[idx].children[1];
        if (descEl && !descEl.innerText.includes('km/h')) {
          descEl.innerText = `${c.desc} • टॉप स्पीड: ${stat.topKmh} km/h`;
        }
      }
    });
  }
};

// रेस लूप में चुनी गई गाड़ी के अनुसार अलग-अलग स्पीड और पिकअप लागू करना
const loopCustomCarSpeeds = loop;
loop = function() {
  loopCustomCarSpeeds();
  if (!active) return;

  const model = (typeof garageData !== 'undefined' && garageData.selectedCar) ? garageData.selectedCar : 'bmw';
  const stat = CAR_PERFORMANCE_STATS[model] || CAR_PERFORMANCE_STATS.bmw;
  const u = (typeof garageData !== 'undefined' && garageData.upgrades) ? garageData.upgrades : { engine: 1, nitro: 1, brakes: 1 };

  // चुनी हुई गाड़ी की असली टॉप स्पीड + गैराज इंजन अपग्रेड बोनस
  const maxSpd = (stat.topKmh / 110) + (u.engine - 1) * 0.16;

  if (keys.u) {
    const step = stat.accel + (u.engine - 1) * 0.0006;
    if (typeof isNitro !== 'undefined' && isNitro && typeof nitroFuel !== 'undefined' && nitroFuel > 0) {
      realSmoothSpeed = Math.min(realSmoothSpeed + step + 0.011, maxSpd + 0.65);
    } else {
      realSmoothSpeed = Math.min(realSmoothSpeed + step, maxSpd);
    }
  } else if (keys.d) {
    const brkStep = 0.022 + (u.brakes - 1) * 0.004;
    realSmoothSpeed = Math.max(0, realSmoothSpeed - brkStep);
  } else {
    realSmoothSpeed = Math.max(0, realSmoothSpeed - 0.0035);
  }

  speed = realSmoothSpeed;
  const spEl = document.getElementById('sp');
  if (spEl) spEl.innerText = Math.floor(speed * 110);
};
// गोल स्पीडोमीटर डायल (Speedometer Gauge) को हर गाड़ी की अलग-अलग टॉप स्पीड के अनुसार अपडेट करना
drawSportSpeedometer = function() {
  const cx = canvas.width - 75, cy = canvas.height - 235, r = 46;
  const model = (typeof garageData !== 'undefined' && garageData.selectedCar) ? garageData.selectedCar : 'bmw';
  const stat = (typeof CAR_PERFORMANCE_STATS !== 'undefined' && CAR_PERFORMANCE_STATS[model]) ? CAR_PERFORMANCE_STATS[model] : { topKmh: 250 };
  const u = (typeof garageData !== 'undefined' && garageData.upgrades) ? garageData.upgrades : { engine: 1 };

  // चुनी हुई गाड़ी का अधिकतम डायल स्केल (जैसे एम्बुलेंस के लिए ~200, बुगाटी/कोएनिगसेग के लिए ~420)
  const dialMax = Math.round(stat.topKmh + (u.engine - 1) * 18 + 30);
  const kmh = Math.floor(speed * 110);
  const ratio = Math.min(1, kmh / dialMax);

  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = isNitro ? '#38bdf8' : '#f59e0b';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();

  // RPM / स्पीड आर्क
  ctx.strokeStyle = ratio > 0.80 ? '#ef4444' : '#22c55e';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(cx, cy, r - 7, Math.PI * 0.75, Math.PI * 0.75 + ratio * Math.PI * 1.5); ctx.stroke();

  // सुई (Needle)
  const ang = Math.PI * 0.75 + ratio * Math.PI * 1.5;
  ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang) * (r - 10), cy + Math.sin(ang) * (r - 10)); ctx.stroke();

  // बीच में डिजिटल स्पीड और गाड़ी की टॉप स्पीड बैज
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(kmh, cx, cy + 15);
  ctx.fillStyle = '#94a3b8'; ctx.font = '8px sans-serif';
  ctx.fillText('KM/H', cx, cy + 25);
  ctx.fillStyle = '#facc15'; ctx.font = 'bold 8px sans-serif';
  ctx.fillText('MAX ' + stat.topKmh, cx, cy - 16);
  ctx.restore();
};

// हर फ्रेम पर अपडेटेड स्पीडोमीटर डायल को सबसे ऊपर (ताज़ा स्पीड के साथ) बनाना
const loopFixedGauge = loop;
loop = function() {
  loopFixedGauge();
  if (active) drawSportSpeedometer();
};
// 1. हर गाड़ी की कस्टम सेट की गई टॉप स्पीड सेव करना
if (!garageData.customTopSpeeds) garageData.customTopSpeeds = {};

function getActiveCarTopKmh(carId) {
  const id = carId || garageData.selectedCar || 'bmw';
  if (garageData.customTopSpeeds && garageData.customTopSpeeds[id]) {
    return garageData.customTopSpeeds[id];
  }
  return (CAR_PERFORMANCE_STATS[id] || { topKmh: 250 }).topKmh;
}

function changeCarCustomSpeed(newVal) {
  const id = garageData.selectedCar || 'bmw';
  const clamped = Math.max(100, Math.min(450, Number(newVal)));
  if (!garageData.customTopSpeeds) garageData.customTopSpeeds = {};
  garageData.customTopSpeeds[id] = clamped;
  saveGarage();
  renderGarageTabContent();
}

function resetCarCustomSpeed() {
  const id = garageData.selectedCar || 'bmw';
  if (garageData.customTopSpeeds) delete garageData.customTopSpeeds[id];
  saveGarage();
  renderGarageTabContent();
}

// 2. गैराज के '⚡ इंजन अपग्रेड' टैब में स्पीड कम/ज़्यादा करने का स्लाइडर व बटन जोड़ना
const prevRenderTabSpeedSlider = renderGarageTabContent;
renderGarageTabContent = function() {
  prevRenderTabSpeedSlider();
  if (activeGarageTab === 'tune') {
    const box = document.getElementById('g-content');
    if (!box) return;
    const id = garageData.selectedCar || 'bmw';
    const curKmh = getActiveCarTopKmh(id);

    const sliderCard = document.createElement('div');
    Object.assign(sliderCard.style, {
      background: '#1e293b', border: '1.5px solid #38bdf8', borderRadius: '10px',
      padding: '12px', marginBottom: '12px'
    });
    sliderCard.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <span style="font-weight:bold; color:#38bdf8; font-size:0.95rem;">🎛️ इस कार की टॉप स्पीड सेट करें:</span>
        <span style="background:#0f172a; color:#facc15; padding:4px 10px; border-radius:6px; font-weight:bold; font-size:0.95rem;">${curKmh} km/h</span>
      </div>
      <div style="display:flex; align-items:center; gap:8px;">
        <button onclick="changeCarCustomSpeed(${curKmh - 15})" style="padding:6px 12px; background:#ef4444; color:#fff; border:none; border-radius:6px; font-weight:bold; cursor:pointer;">➖ कम</button>
        <input type="range" min="100" max="450" step="5" value="${curKmh}" oninput="changeCarCustomSpeed(this.value)" style="flex:1; cursor:pointer; accent-color:#facc15;">
        <button onclick="changeCarCustomSpeed(${curKmh + 15})" style="padding:6px 12px; background:#22c55e; color:#052e16; border:none; border-radius:6px; font-weight:bold; cursor:pointer;">➕ ज़्यादा</button>
        <button onclick="resetCarCustomSpeed()" style="padding:6px 10px; background:#475569; color:#fff; border:none; border-radius:6px; font-size:0.8rem; cursor:pointer;">रीसेट</button>
      </div>
    `;
    box.insertBefore(sliderCard, box.firstChild);
  }
};

// 3. रेस और स्पीडोमीटर डायल में गैराज से सेट की गई कस्टम टॉप स्पीड लागू करना
const loopWithCustomSliderSpeed = loop;
loop = function() {
  loopWithCustomSliderSpeed();
  if (!active) return;

  const model = (typeof garageData !== 'undefined' && garageData.selectedCar) ? garageData.selectedCar : 'bmw';
  const stat = CAR_PERFORMANCE_STATS[model] || { topKmh: 250, accel: 0.0045 };
  const targetTopKmh = getActiveCarTopKmh(model);
  const u = (typeof garageData !== 'undefined' && garageData.upgrades) ? garageData.upgrades : { engine: 1, brakes: 1 };

  const maxSpd = (targetTopKmh / 110) + (u.engine - 1) * 0.14;
  const accelRatio = targetTopKmh / Math.max(100, stat.topKmh);

  if (keys.u) {
    const step = (stat.accel * accelRatio) + (u.engine - 1) * 0.0005;
    if (typeof isNitro !== 'undefined' && isNitro && typeof nitroFuel !== 'undefined' && nitroFuel > 0) {
      realSmoothSpeed = Math.min(realSmoothSpeed + step + 0.011, maxSpd + 0.65);
    } else {
      realSmoothSpeed = Math.min(realSmoothSpeed + step, maxSpd);
    }
  } else if (keys.d) {
    const brkStep = 0.022 + (u.brakes - 1) * 0.004;
    realSmoothSpeed = Math.max(0, realSmoothSpeed - brkStep);
  } else {
    realSmoothSpeed = Math.max(0, realSmoothSpeed - 0.0035);
  }

  speed = realSmoothSpeed;
  const spEl = document.getElementById('sp');
  if (spEl) spEl.innerText = Math.floor(speed * 110);
};

// गोल स्पीडोमीटर डायल पर भी कस्टम टॉप स्पीड दिखाना
const origGaugeFn = drawSportSpeedometer;
drawSportSpeedometer = function() {
  const model = (typeof garageData !== 'undefined' && garageData.selectedCar) ? garageData.selectedCar : 'bmw';
  const origStat = CAR_PERFORMANCE_STATS[model];
  const savedTop = origStat ? origStat.topKmh : 250;
  if (origStat) origStat.topKmh = getActiveCarTopKmh(model);
  origGaugeFn();
  if (origStat) origStat.topKmh = savedTop;
};

window.changeCarCustomSpeed = changeCarCustomSpeed;
window.resetCarCustomSpeed = resetCarCustomSpeed;
// गैराज में सेट की गई ठीक उतनी ही स्पीड को रेस और स्पीडोमीटर डायल पर सटीक दिखाना
const loopExactSetSpeed = loop;
loop = function() {
  loopExactSetSpeed();
  if (!active) return;

  const model = (typeof garageData !== 'undefined' && garageData.selectedCar) ? garageData.selectedCar : 'bmw';
  const stat = (typeof CAR_PERFORMANCE_STATS !== 'undefined' && CAR_PERFORMANCE_STATS[model]) ? CAR_PERFORMANCE_STATS[model] : { topKmh: 250, accel: 0.0045 };
  const exactTopKmh = (typeof getActiveCarTopKmh === 'function') ? getActiveCarTopKmh(model) : stat.topKmh;
  const u = (typeof garageData !== 'undefined' && garageData.upgrades) ? garageData.upgrades : { engine: 1, brakes: 1 };

  // ठीक वही सेट की गई स्पीड (exactTopKmh) अधिकतम सीमा होगी
  const maxExactSpd = exactTopKmh / 110;
  const accelRatio = exactTopKmh / Math.max(100, stat.topKmh);

  if (keys.u) {
    const step = (stat.accel * accelRatio) + (u.engine - 1) * 0.0005;
    if (typeof isNitro !== 'undefined' && isNitro && typeof nitroFuel !== 'undefined' && nitroFuel > 0) {
      realSmoothSpeed = Math.min(realSmoothSpeed + step + 0.011, maxExactSpd + 0.55);
    } else {
      realSmoothSpeed = Math.min(realSmoothSpeed + step, maxExactSpd);
    }
  } else if (keys.d) {
    const brkStep = 0.022 + (u.brakes - 1) * 0.004;
    realSmoothSpeed = Math.max(0, realSmoothSpeed - brkStep);
  } else {
    realSmoothSpeed = Math.max(0, realSmoothSpeed - 0.0035);
  }

  speed = realSmoothSpeed;
  const exactDisplayKmh = Math.round(speed * 110);

  // 1. ऊपर HUD मीटर पर सटीक स्पीड दिखाना
  const spEl = document.getElementById('sp');
  if (spEl) spEl.innerText = exactDisplayKmh;

  // 2. गोल स्पीडोमीटर डायल को सबसे ऊपर ताज़ा सटीक स्पीड के साथ बनाना
  const cx = canvas.width - 75, cy = canvas.height - 235, r = 46;
  const ratio = Math.min(1, exactDisplayKmh / Math.max(100, exactTopKmh));

  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = (typeof isNitro !== 'undefined' && isNitro) ? '#38bdf8' : '#f59e0b';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();

  ctx.strokeStyle = ratio > 0.85 ? '#ef4444' : '#22c55e';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(cx, cy, r - 7, Math.PI * 0.75, Math.PI * 0.75 + ratio * Math.PI * 1.5); ctx.stroke();

  const ang = Math.PI * 0.75 + ratio * Math.PI * 1.5;
  ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang) * (r - 10), cy + Math.sin(ang) * (r - 10)); ctx.stroke();

  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(exactDisplayKmh, cx, cy + 15);
  ctx.fillStyle = '#94a3b8'; ctx.font = '8px sans-serif';
  ctx.fillText('KM/H', cx, cy + 25);
  ctx.fillStyle = '#facc15'; ctx.font = 'bold 8px sans-serif';
  ctx.fillText('SET ' + exactTopKmh, cx, cy - 16);
  ctx.restore();
};
// ==========================================
// 1. Mustang और Porsche को बिल्कुल अलग असली बॉडी डिज़ाइन देना
// ==========================================
const baseStyledBeforeUnique = drawPlayerCarStyled;
drawPlayerCarStyled = function(targetCtx, cx, cy, cw, ch, turn, wA) {
  const model = garageData.selectedCar || 'bmw';
  const mainC = garageData.paint || '#f8fafc';
  const cs = -turn * (cw * 0.04);

  // यदि मॉडल Mustang, Porsche, McLaren या Koenigsegg है तो उनका अलग विशेष डिज़ाइन बनाना
  if (['mustang', 'porsche', 'mclaren', 'koenigsegg'].includes(model)) {
    targetCtx.save();
    targetCtx.translate(cx, cy);
    targetCtx.rotate(turn * 0.08);

    // परछाई या नियॉन अंडरग्लो
    if (garageData.neon && garageData.neon !== 'none') {
      targetCtx.save();
      targetCtx.shadowColor = garageData.neon;
      targetCtx.shadowBlur = 22;
      targetCtx.fillStyle = garageData.neon;
      targetCtx.beginPath(); targetCtx.ellipse(0, 1, cw * 0.54, ch * 0.14, 0, 0, Math.PI * 2); targetCtx.fill();
      targetCtx.restore();
    } else {
      targetCtx.fillStyle = 'rgba(0,0,0,0.6)';
      targetCtx.beginPath(); targetCtx.ellipse(0, 2, cw * 0.54, ch * 0.12, 0, 0, Math.PI * 2); targetCtx.fill();
    }

    // चौड़े रेसिंग टायर और कस्टम रिम्स
    [-0.42, 0.42].forEach(tx => {
      const wx = tx * cw, wy = -cw * 0.11;
      targetCtx.fillStyle = '#0f172a';
      targetCtx.beginPath(); targetCtx.roundRect(wx - cw * 0.085, wy - cw * 0.11, cw * 0.17, cw * 0.22, 4); targetCtx.fill();
      targetCtx.strokeStyle = garageData.rim || '#94a3b8';
      targetCtx.lineWidth = Math.max(1.5, cw * 0.018);
      targetCtx.beginPath();
      const sy = Math.sin(wA) * (cw * 0.05);
      targetCtx.moveTo(wx - cw * 0.04, wy + sy); targetCtx.lineTo(wx + cw * 0.04, wy + sy);
      targetCtx.stroke();
    });

    // A. FORD MUSTANG GT (चौड़ी मसल बॉडी + 3-3 खड़ी टेललाइट्स + डबल स्ट्रिप्स)
    if (model === 'mustang') {
      targetCtx.fillStyle = mainC;
      targetCtx.beginPath(); targetCtx.roundRect(-cw * 0.49, -ch * 0.60, cw * 0.98, ch * 0.45, 5); targetCtx.fill();
      // मसल कार केबिन
      targetCtx.fillStyle = '#0f172a';
      targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.37, -ch * 0.60); targetCtx.lineTo(-cw * 0.27 + cs, -ch * 0.96); targetCtx.lineTo(cw * 0.27 + cs, -ch * 0.96); targetCtx.lineTo(cw * 0.37, -ch * 0.60); targetCtx.fill();
      targetCtx.fillStyle = mainC;
      targetCtx.beginPath(); targetCtx.roundRect(-cw * 0.28 + cs, -ch * 0.98, cw * 0.56, ch * 0.08, 3); targetCtx.fill();
      // दो मोटी सफ़ेद मसल रेसिंग स्ट्रिप्स
      targetCtx.fillStyle = '#ffffff';
      targetCtx.fillRect(-cw * 0.11 + cs * 0.5, -ch * 0.98, cw * 0.075, ch * 0.82);
      targetCtx.fillRect(cw * 0.035 + cs * 0.5, -ch * 0.98, cw * 0.075, ch * 0.82);
      // काला रियर पैनल और दोनों तरफ़ 3-3 खड़ी लाल टेललाइट बार
      targetCtx.fillStyle = '#0f172a';
      targetCtx.fillRect(-cw * 0.45, -ch * 0.52, cw * 0.90, ch * 0.18);
      targetCtx.fillStyle = keys.d ? '#ff0000' : '#ff1744';
      [-0.41, -0.34, -0.27, 0.27, 0.34, 0.41].forEach(bx => {
        targetCtx.fillRect(bx * cw - cw * 0.02, -ch * 0.50, cw * 0.04, ch * 0.14);
      });
      // निचला डिफ्यूज़र और 4 एग्जॉस्ट
      targetCtx.fillStyle = '#1e293b';
      targetCtx.fillRect(-cw * 0.42, -ch * 0.26, cw * 0.84, ch * 0.12);
    }

    // B. PORSCHE 911 GT3 (गोल ढलवाँ छत + चौड़े फेंडर + पूरी चौड़ी LED लाइट बार)
    else if (model === 'porsche') {
      targetCtx.fillStyle = mainC;
      targetCtx.beginPath();
      targetCtx.moveTo(-cw * 0.50, -ch * 0.15);
      targetCtx.quadraticCurveTo(-cw * 0.54, -ch * 0.50, -cw * 0.38, -ch * 0.62);
      targetCtx.quadraticCurveTo(0 + cs, -ch * 1.02, cw * 0.38, -ch * 0.62);
      targetCtx.quadraticCurveTo(cw * 0.54, -ch * 0.50, cw * 0.50, -ch * 0.15);
      targetCtx.fill();
      // ढलवाँ पिछली खिड़की
      targetCtx.fillStyle = '#0f172a';
      targetCtx.beginPath();
      targetCtx.moveTo(-cw * 0.31, -ch * 0.62);
      targetCtx.quadraticCurveTo(0 + cs, -ch * 0.94, cw * 0.31, -ch * 0.62);
      targetCtx.fill();
      // पूरी चौड़ी चमकती हुई कर्व्ड लाल LED लाइट बार
      targetCtx.fillStyle = keys.d ? '#ff0000' : '#ff1744';
      targetCtx.beginPath();
      targetCtx.roundRect(-cw * 0.46, -ch * 0.47, cw * 0.92, ch * 0.055, 3);
      targetCtx.fill();
      // बीच में दो गोल स्पोर्ट्स एग्जॉस्ट पाइप
      targetCtx.fillStyle = '#0f172a';
      targetCtx.beginPath(); targetCtx.roundRect(-cw * 0.38, -ch * 0.30, cw * 0.76, ch * 0.15, 5); targetCtx.fill();
      targetCtx.fillStyle = '#cbd5e1';
      targetCtx.beginPath(); targetCtx.arc(-cw * 0.06, -ch * 0.22, cw * 0.038, 0, Math.PI * 2); targetCtx.arc(cw * 0.06, -ch * 0.22, cw * 0.038, 0, Math.PI * 2); targetCtx.fill();
    }
    // C. McLAREN P1 (नीची एयरो बॉडी + रूफ स्नॉर्कल + कर्व्ड LED बूमरैंग लाइट्स)
    else if (model === 'mclaren') {
      targetCtx.fillStyle = mainC;
      targetCtx.beginPath();
      targetCtx.moveTo(-cw * 0.51, -ch * 0.14);
      targetCtx.lineTo(-cw * 0.44, -ch * 0.52);
      targetCtx.lineTo(cw * 0.44, -ch * 0.52);
      targetCtx.lineTo(cw * 0.51, -ch * 0.14);
      targetCtx.fill();
      // केबिन और ऊपर एयर-इनटेक रूफ स्नॉर्कल
      targetCtx.fillStyle = '#0f172a';
      targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.34, -ch * 0.52); targetCtx.lineTo(-cw * 0.20 + cs, -ch * 0.86); targetCtx.lineTo(cw * 0.20 + cs, -ch * 0.86); targetCtx.lineTo(cw * 0.34, -ch * 0.52); targetCtx.fill();
      targetCtx.fillStyle = mainC;
      targetCtx.fillRect(-cw * 0.06 + cs, -ch * 0.93, cw * 0.12, ch * 0.08);
      // बड़ा कार्बन रियर ग्रिल और बीच में हेक्सागन एग्जॉस्ट
      targetCtx.fillStyle = '#0f172a';
      targetCtx.beginPath(); targetCtx.roundRect(-cw * 0.44, -ch * 0.46, cw * 0.88, ch * 0.30, 6); targetCtx.fill();
      targetCtx.fillStyle = '#f97316';
      targetCtx.beginPath(); targetCtx.roundRect(-cw * 0.09, -ch * 0.36, cw * 0.18, ch * 0.10, 4); targetCtx.fill();
      // कर्व्ड पतली लाल LED लाइट्स
      targetCtx.strokeStyle = keys.d ? '#ff0000' : '#ff1744';
      targetCtx.lineWidth = Math.max(2, ch * 0.04);
      targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.43, -ch * 0.44); targetCtx.quadraticCurveTo(-cw * 0.30, -ch * 0.34, -cw * 0.18, -ch * 0.44); targetCtx.stroke();
      targetCtx.beginPath(); targetCtx.moveTo(cw * 0.43, -ch * 0.44); targetCtx.quadraticCurveTo(cw * 0.30, -ch * 0.34, cw * 0.18, -ch * 0.44); targetCtx.stroke();
    }

    // D. KOENIGSEGG JESKO (शार्क-फिन + भारी रेसिंग विंग + वर्टिकल लाइट्स)
    else if (model === 'koenigsegg') {
      targetCtx.fillStyle = mainC;
      targetCtx.beginPath();
      targetCtx.moveTo(-cw * 0.52, -ch * 0.14);
      targetCtx.lineTo(-cw * 0.45, -ch * 0.55);
      targetCtx.lineTo(cw * 0.45, -ch * 0.55);
      targetCtx.lineTo(cw * 0.52, -ch * 0.14);
      targetCtx.fill();
      // गोल फाइटर-जेट केबिन और ऊपर ऊँचा शार्क-फिन (Shark Fin)
      targetCtx.fillStyle = '#0f172a';
      targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.34, -ch * 0.55); targetCtx.quadraticCurveTo(0 + cs, -ch * 0.94, cw * 0.34, -ch * 0.55); targetCtx.fill();
      targetCtx.fillStyle = mainC;
      targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.025 + cs, -ch * 0.90); targetCtx.lineTo(0 + cs, -ch * 1.12); targetCtx.lineTo(cw * 0.025 + cs, -ch * 0.90); targetCtx.fill();
      // बड़ा कार्बन डिफ्यूज़र और दोनों किनारों पर खड़ी लाल LED टेललाइट्स
      targetCtx.fillStyle = '#0f172a';
      targetCtx.fillRect(-cw * 0.45, -ch * 0.32, cw * 0.90, ch * 0.18);
      targetCtx.fillStyle = keys.d ? '#ff0000' : '#ff1744';
      targetCtx.fillRect(-cw * 0.45, -ch * 0.51, cw * 0.07, ch * 0.17);
      targetCtx.fillRect(cw * 0.38, -ch * 0.51, cw * 0.07, ch * 0.17);
    }

    // गैराज स्पॉइलर विंग (यदि ON है)
    if (garageData.spoiler) {
      targetCtx.fillStyle = '#0f172a';
      targetCtx.fillRect(-cw * 0.26, -ch * 0.80, cw * 0.03, ch * 0.25);
      targetCtx.fillRect(cw * 0.23, -ch * 0.80, cw * 0.03, ch * 0.25);
      targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.50, -ch * 0.84); targetCtx.quadraticCurveTo(0, -ch * 0.78, cw * 0.50, -ch * 0.84); targetCtx.lineTo(cw * 0.48, -ch * 0.77); targetCtx.quadraticCurveTo(0, -ch * 0.72, -cw * 0.48, -ch * 0.77); targetCtx.fill();
    }

    targetCtx.restore();
    return;
  }

  baseStyledBeforeUnique(targetCtx, cx, cy, cw, ch, turn, wA);
};
// ==========================================
// 1. नए रास्तों का कंट्रोल और 🏜️ रेगिस्तान (Desert) डिज़ाइन
// ==========================================
let selectedMapMode = 'auto'; // 'auto', 'city', 'bridge', 'jungle', 'desert', 'antarctica', 'volcano'
let biomeObjZ = 0;

function getCurrentBiome() {
  if (selectedMapMode !== 'auto') return selectedMapMode;
  const c = Math.floor(score) % 1800;
  if (c < 300) return 'city';
  if (c < 600) return 'bridge';
  if (c < 900) return 'jungle';
  if (c < 1200) return 'desert';
  if (c < 1500) return 'antarctica';
  return 'volcano';
}

// ⚙️ सेटिंग्स पैनल में '🗺️ रास्ता चुनें' बटन जोड़ना
(function addMapSelectorToSettings() {
  const sModal = document.getElementById('settings-modal');
  if (!sModal || document.getElementById('map-settings-box')) return;
  const card = sModal.querySelector('div');
  if (!card) return;

  const mapDiv = document.createElement('div');
  mapDiv.id = 'map-settings-box';
  mapDiv.style.marginBottom = '16px';
  mapDiv.innerHTML = `
    <div style="text-align:left; margin-bottom:6px; color:#cbd5e1; font-size:0.9rem; font-weight:bold;">🗺️ रास्ता / लोकेशन चुनें:</div>
    <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:5px;">
      ${[
        ['auto', '🔄 ऑटो'], ['city', '🏙️ शहर'], ['bridge', '🌉 पुल'], ['jungle', '🌲 जंगल'],
        ['desert', '🏜️ रेगिस्तान'], ['antarctica', '🐧 बर्फ'], ['volcano', '🌋 लावा']
      ].map(([id, lbl]) => `
        <button id="mapbtn-${id}" onclick="setGameMap('${id}')" style="padding:7px 2px; border-radius:7px; border:1.5px solid #475569; background:${id === 'auto' ? '#facc15' : '#1e293b'}; color:${id === 'auto' ? '#0f172a' : '#fff'}; font-size:0.75rem; font-weight:bold; cursor:pointer;">${lbl}</button>
      `).join('')}
    </div>
  `;
  card.insertBefore(mapDiv, card.lastElementChild);
})();

function setGameMap(m) {
  selectedMapMode = m;
  ['auto', 'city', 'bridge', 'jungle', 'desert', 'antarctica', 'volcano'].forEach(id => {
    const b = document.getElementById('mapbtn-' + id);
    if (!b) return;
    b.style.background = (id === m) ? '#facc15' : '#1e293b';
    b.style.color = (id === m) ? '#0f172a' : '#ffffff';
  });
}

// रेत का टीला (Sand Dune)
function drawSandDune(dx, dz, dw, dh) {
  const p = proj(dx, 0, dz), pTop = proj(dx, dh, dz);
  const h = Math.abs(p.y - pTop.y), w = h * (dw / Math.max(1, dh));
  if (w < 8) return;
  ctx.fillStyle = '#eab308';
  ctx.beginPath(); ctx.moveTo(p.x - w, p.y); ctx.quadraticCurveTo(p.x, pTop.y, p.x + w, p.y); ctx.fill();
  ctx.fillStyle = '#ca8a04';
  ctx.beginPath(); ctx.moveTo(p.x, pTop.y); ctx.quadraticCurveTo(p.x + w * 0.4, p.y, p.x + w, p.y); ctx.fill();
}

// नागफनी का पेड़ (Nagphani / Cactus)
function drawNagphaniCactus(cx, cz, sc) {
  const pB = proj(cx, 0, cz), pT = proj(cx, 4.2 * sc, cz);
  const h = Math.abs(pB.y - pT.y);
  if (h < 7) return;
  const w = Math.max(3, h * 0.16);
  ctx.save(); ctx.translate(pB.x, pB.y);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 1, w * 1.4, h * 0.06, 0, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#15803d';
  ctx.beginPath(); ctx.roundRect(-w / 2, -h, w, h, w / 2); ctx.fill();
  // बाईं और दाईं शाखा
  ctx.beginPath(); ctx.roundRect(-w * 1.5, -h * 0.68, w * 1.1, w * 0.7, 3); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-w * 1.5, -h * 0.85, w * 0.75, h * 0.24, w / 2); ctx.fill();
  ctx.beginPath(); ctx.roundRect(w * 0.4, -h * 0.55, w * 1.1, w * 0.7, 3); ctx.fill();
  ctx.beginPath(); ctx.roundRect(w * 0.75, -h * 0.74, w * 0.75, h * 0.26, w / 2); ctx.fill();
  // नागफनी पर छोटे लाल/पीले फूल
  ctx.fillStyle = '#f43f5e';
  ctx.beginPath(); ctx.arc(0, -h, w * 0.28, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// शांत खड़ा ऊँट (Static Camel)
function drawDesertCamel(cx, cz) {
  const pB = proj(cx, 0, cz), pT = proj(cx, 3.2, cz);
  const h = Math.abs(pB.y - pT.y), w = h * 1.25;
  if (w < 8) return;
  const dir = cx < 0 ? 1 : -1;
  ctx.save(); ctx.translate(pB.x, pB.y); ctx.scale(dir, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 1, w * 0.55, h * 0.07, 0, 0, Math.PI * 2); ctx.fill();
  // 4 पैर
  ctx.strokeStyle = '#92400e'; ctx.lineWidth = Math.max(1.5, w * 0.06);
  [-0.3, -0.15, 0.15, 0.3].forEach(lx => {
    ctx.beginPath(); ctx.moveTo(lx * w, -h * 0.45); ctx.lineTo(lx * w, 0); ctx.stroke();
  });
  // शरीर और कूबड़ (Hump)
  ctx.fillStyle = '#b45309';
  ctx.beginPath(); ctx.ellipse(0, -h * 0.52, w * 0.38, h * 0.18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-w * 0.04, -h * 0.66, w * 0.17, Math.PI, 0); ctx.fill();
  // लंबी मुड़ी गर्दन और सिर
  ctx.strokeStyle = '#b45309'; ctx.lineWidth = Math.max(2.5, w * 0.11); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(w * 0.30, -h * 0.52); ctx.quadraticCurveTo(w * 0.45, -h * 0.48, w * 0.46, -h * 0.82); ctx.stroke();
  ctx.fillStyle = '#92400e';
  ctx.beginPath(); ctx.ellipse(w * 0.52, -h * 0.84, w * 0.11, h * 0.07, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
// ==========================================
// 2. 🐧 अंटार्कटिका (Antarctica) और 🌋 ज्वालामुखी (Volcano) डिज़ाइन
// ==========================================
const powderSnow = Array.from({ length: 130 }, () => ({
  x: Math.random() * window.innerWidth,
  y: Math.random() * window.innerHeight,
  r: 1.2 + Math.random() * 2.2,
  vx: (Math.random() - 0.5) * 0.8,
  vy: 0.9 + Math.random() * 1.4
}));

// शांत खड़ा पेंगुइन (Static Penguin)
function drawStaticPenguin(pxPos, pzPos) {
  const pB = proj(pxPos, 0, pzPos), pT = proj(pxPos, 1.85, pzPos);
  const h = Math.abs(pB.y - pT.y), w = h * 0.52;
  if (h < 7) return;
  ctx.save(); ctx.translate(pB.x, pB.y);
  // पैर और काला शरीर
  ctx.fillStyle = '#f97316';
  ctx.fillRect(-w * 0.25, -h * 0.06, w * 0.2, h * 0.06);
  ctx.fillRect(w * 0.05, -h * 0.06, w * 0.2, h * 0.06);
  ctx.fillStyle = '#0f172a';
  ctx.beginPath(); ctx.ellipse(0, -h * 0.48, w * 0.44, h * 0.44, 0, 0, Math.PI * 2); ctx.fill();
  // सफ़ेद पेट
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(0, -h * 0.45, w * 0.28, h * 0.34, 0, 0, Math.PI * 2); ctx.fill();
  // चोंच और आँखें
  ctx.fillStyle = '#f97316';
  ctx.beginPath(); ctx.moveTo(-w * 0.12, -h * 0.78); ctx.lineTo(w * 0.12, -h * 0.78); ctx.lineTo(0, -h * 0.70); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(-w * 0.12, -h * 0.83, w * 0.06, 0, Math.PI * 2); ctx.arc(w * 0.12, -h * 0.83, w * 0.06, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// बर्फ पर आराम करती सील (Static Seal)
function drawStaticSeal(sxPos, szPos) {
  const pB = proj(sxPos, 0, szPos), pT = proj(sxPos, 1.45, szPos);
  const h = Math.abs(pB.y - pT.y), w = h * 1.65;
  if (w < 8) return;
  const dir = sxPos < 0 ? 1 : -1;
  ctx.save(); ctx.translate(pB.x, pB.y); ctx.scale(dir, 1);
  ctx.fillStyle = '#64748b';
  ctx.beginPath(); ctx.ellipse(0, -h * 0.28, w * 0.45, h * 0.26, -0.1, 0, Math.PI * 2); ctx.fill();
  // उठा हुआ सिर और पूँछ
  ctx.beginPath(); ctx.arc(w * 0.36, -h * 0.52, h * 0.24, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-w * 0.40, -h * 0.25); ctx.lineTo(-w * 0.58, -h * 0.42); ctx.lineTo(-w * 0.52, -h * 0.15); ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath(); ctx.arc(w * 0.42, -h * 0.56, Math.max(1.2, h * 0.04), 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// धधकता हुआ ज्वालामुखी पहाड़ (Volcano with Glowing Lava Crater)
function drawVolcanoPeak(vx, vz, vh, vw) {
  const pB = proj(vx, 0, vz), pT = proj(vx, vh, vz);
  const h = Math.abs(pB.y - pT.y), w = h * (vw / Math.max(1, vh));
  if (w < 10) return;
  ctx.save();
  // गहरा काला-भूरा ज्वालामुखी शंकु
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.moveTo(pB.x - w, pB.y);
  ctx.lineTo(pB.x - w * 0.22, pT.y);
  ctx.lineTo(pB.x + w * 0.22, pT.y);
  ctx.lineTo(pB.x + w, pB.y);
  ctx.closePath();
  ctx.fill();

  // ऊपर चमकता हुआ लावा क्रेटर और बहती लावा की धारें
  ctx.fillStyle = '#ea580c';
  ctx.beginPath();
  ctx.moveTo(pB.x - w * 0.22, pT.y);
  ctx.lineTo(pB.x + w * 0.22, pT.y);
  ctx.lineTo(pB.x + w * 0.32, pT.y + h * 0.38);
  ctx.lineTo(pB.x + w * 0.08, pT.y + h * 0.22);
  ctx.lineTo(pB.x - w * 0.05, pT.y + h * 0.48);
  ctx.lineTo(pB.x - w * 0.28, pT.y + h * 0.30);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#facc15';
  ctx.fillRect(pB.x - w * 0.20, pT.y - 2, w * 0.40, Math.max(2, h * 0.05));
  ctx.restore();
}
// ==========================================
// 3. तीनों नए रास्तों को मुख्य गेम और मौसम सिस्टम से जोड़ना
// ==========================================
const envBeforeNewBiomes = drawEnv;
drawEnv = function(w, hor, cycle) {
  const biome = getCurrentBiome();

  // पुराने 3 रास्तों (city, bridge, jungle) के लिए सही cycle पास करना
  if (['city', 'bridge', 'jungle'].includes(biome)) {
    const mappedCycle = (biome === 'city') ? 50 : (biome === 'bridge' ? 400 : 700);
    envBeforeNewBiomes(w, hor, mappedCycle);
    return;
  }

  biomeObjZ = (biomeObjZ + speed) % 30;

  // ------------------------------------------
  // A. 🏜️ रेगिस्तान (Desert + Sunset + Dunes + Cactus + Camels)
  // ------------------------------------------
  if (biome === 'desert') {
    const sky = ctx.createLinearGradient(0, 0, 0, hor);
    sky.addColorStop(0, '#311042');
    sky.addColorStop(0.5, '#be185d');
    sky.addColorStop(0.85, '#f97316');
    sky.addColorStop(1, '#fde047');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, hor);

    // ढलता हुआ बड़ा लाल-सुनहरा सूरज (Sunset Sun)
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(w * 0.5, hor - 12, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(249, 115, 22, 0.35)';
    ctx.beginPath(); ctx.arc(w * 0.5, hor - 12, 72, 0, Math.PI * 2); ctx.fill();

    // सुनहरी रेत की ज़मीन
    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, hor, w, canvas.height - hor);

    for (let z = 150 - biomeObjZ; z >= 8; z -= 30) {
      drawSandDune(-24, z + 12, 16, 5.5);
      drawSandDune(24, z + 6, 16, 5.5);
      drawNagphaniCactus(-12.2, z, 1.0);
      drawNagphaniCactus(12.5, z + 15, 0.95);
      // कुछ जगहों पर शांत खड़े ऊँट (Camels)
      if (Math.round(z + biomeObjZ) % 60 < 30) {
        drawDesertCamel(-16.5, z + 8);
      } else {
        drawDesertCamel(16.8, z + 10);
      }
    }
  }

  // ------------------------------------------
  // B. 🐧 अंटार्कटिका (Frozen River + Penguins + Seals + Powder Snow)
  // ------------------------------------------
  else if (biome === 'antarctica') {
    const sky = ctx.createLinearGradient(0, 0, 0, hor);
    sky.addColorStop(0, '#0284c7');
    sky.addColorStop(1, '#e0f2fe');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, hor);

    // बर्फीली नदी का गहरा नीला पानी
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(0, hor, w, canvas.height - hor);

    // सड़क के दोनों किनारों पर जमी हुई बर्फ की पट्टी और तैरती बर्फ की चट्टानें (Ice Sheets)
    poly([[-22, 0.15, 1], [-9.1, 0.15, 1], [-9.1, 0.15, 160], [-22, 0.15, 160]], '#f0f9ff');
    poly([[9.1, 0.15, 1], [22, 0.15, 1], [22, 0.15, 160], [9.1, 0.15, 160]], '#f0f9ff');

    for (let z = 150 - biomeObjZ; z >= 8; z -= 30) {
      // नदी में बर्फ की चट्टानें
      poly([[-36, 0.25, z], [-25, 0.25, z], [-25, 0.25, z + 14], [-36, 0.25, z + 14]], '#bae6fd');
      poly([[25, 0.25, z + 10], [36, 0.25, z + 10], [36, 0.25, z + 24], [25, 0.25, z + 24]], '#bae6fd');

      // 1-2 शांत खड़े पेंगुइन और आराम करती सील (बिल्कुल रुके हुए)
      if (Math.round(z + biomeObjZ) % 60 < 30) {
        drawStaticPenguin(-11.5, z + 4);
        drawStaticPenguin(-13.2, z + 7);
        drawStaticSeal(12.8, z + 12);
      } else {
        drawStaticSeal(-12.6, z + 10);
        drawStaticPenguin(11.6, z + 5);
      }
    }
  }

  // ------------------------------------------
  // C. 🌋 ज्वालामुखी (Volcanoes + Molten Lava)
  // ------------------------------------------
  else if (biome === 'volcano') {
    const sky = ctx.createLinearGradient(0, 0, 0, hor);
    sky.addColorStop(0, '#090d16');
    sky.addColorStop(0.65, '#450a0a');
    sky.addColorStop(1, '#ea580c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, hor);

    // गहरी काली ज्वालामुखी चट्टान की ज़मीन
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(0, hor, w, canvas.height - hor);

    // सड़क के दोनों ओर बहती हुई चमकदार लावा नदी (Lava Rivers)
    poly([[-17.5, 0.05, 1], [-10.2, 0.05, 1], [-10.2, 0.05, 160], [-17.5, 0.05, 160]], '#ea580c');
    poly([[-15.5, 0.08, 1], [-12.2, 0.08, 1], [-12.2, 0.08, 160], [-15.5, 0.08, 160]], '#facc15');
    poly([[10.2, 0.05, 1], [17.5, 0.05, 1], [17.5, 0.05, 160], [10.2, 0.05, 160]], '#ea580c');
    poly([[12.2, 0.08, 1], [15.5, 0.08, 1], [15.5, 0.08, 160], [12.2, 0.08, 160]], '#facc15');

    // धधकते हुए 1-10 ज्वालामुखी पहाड़
    for (let z = 150 - biomeObjZ; z >= 10; z -= 30) {
      drawVolcanoPeak(-26, z + 8, 11.5, 15);
      drawVolcanoPeak(26, z, 12.5, 16);
    }
  }

  // अगर रात या बारिश का मौसम चुना है तो उसका ओवरले भी लागू रहे
  if (weatherMode === 'night') {
    ctx.fillStyle = 'rgba(5, 10, 22, 0.42)';
    ctx.fillRect(0, hor, w, canvas.height - hor);
  }
};

// नए 3 रास्तों में पुरानी इमारतों/पेड़ों को रोकना
const boxBeforeNewBiomes = rawBox;
rawBox = function(x, y, z, w, h, d, c1, c2, c3) {
  const biome = getCurrentBiome();
  if (['desert', 'antarctica', 'volcano'].includes(biome) && Math.abs(x) > 8.5) {
    return;
  }
  boxBeforeNewBiomes(x, y, z, w, h, d, c1, c2, c3);
};

// अंटार्कटिका में पाउडर की तरह गिरती महीन बर्फ बनाना
const weatherBeforeSnow = renderWeatherEffects;
renderWeatherEffects = function() {
  weatherBeforeSnow();
  if (getCurrentBiome() === 'antarctica') {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    powderSnow.forEach(s => {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      s.x += s.vx + Math.sin(Date.now() * 0.002 + s.y * 0.02) * 0.4;
      s.y += s.vy + speed * 1.2;
      if (s.y > canvas.height) { s.y = -5; s.x = Math.random() * canvas.width; }
      if (s.x < 0) s.x = canvas.width;
      if (s.x > canvas.width) s.x = 0;
    });
    ctx.restore();
  }
};

window.setGameMap = setGameMap;
// 1. पुराने रास्ते (शहर -> पुल -> जंगल) को एक ही साथ रखना और कुल 4 रास्ते (मुख्य रोड + 3 नए रास्ते) सेट करना
getCurrentBiome = function() {
  if (selectedMapMode !== 'auto') return selectedMapMode;
  const c = Math.floor(score) % 1800;
  if (c < 900) return 'classic';      // 0 से 900 तक पूरा पुराना रास्ता (शहर + नदी पुल + जंगल) एक साथ
  if (c < 1200) return 'desert';      // 900 से 1200: रेगिस्तान
  if (c < 1500) return 'antarctica';  // 1200 से 1500: अंटार्कटिका
  return 'volcano';                   // 1500 से 1800: ज्वालामुखी
};

// 2. सेटिंग्स में कुल 4 रास्तों के बटन लगाना (🔄 ऑटो + 1. मुख्य रोड, 2. रेगिस्तान, 3. अंटार्कटिका, 4. ज्वालामुखी)
(function updateFourMapsUI() {
  const mapBox = document.getElementById('map-settings-box');
  if (!mapBox) return;
  mapBox.innerHTML = `
    <div style="text-align:left; margin-bottom:6px; color:#cbd5e1; font-size:0.9rem; font-weight:bold;">🗺️ 4 रास्ते चुनें (Maps):</div>
    <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:6px;">
      ${[
        ['auto', '🔄 ऑटो (सभी 4)'],
        ['classic', '🏙️ 1. मुख्य रोड'],
        ['desert', '🏜️ 2. रेगिस्तान'],
        ['antarctica', '🐧 3. अंटार्कटिका'],
        ['volcano', '🌋 4. ज्वालामुखी']
      ].map(([id, lbl]) => `
        <button id="mapbtn-${id}" onclick="setGameMap('${id}')" style="padding:8px 4px; border-radius:8px; border:1.5px solid #475569; background:${selectedMapMode === id ? '#facc15' : '#1e293b'}; color:${selectedMapMode === id ? '#0f172a' : '#fff'}; font-size:0.78rem; font-weight:bold; cursor:pointer;">${lbl}</button>
      `).join('')}
    </div>
  `;
})();

setGameMap = function(m) {
  selectedMapMode = m;
  ['auto', 'classic', 'desert', 'antarctica', 'volcano'].forEach(id => {
    const b = document.getElementById('mapbtn-' + id);
    if (!b) return;
    b.style.background = (id === m) ? '#facc15' : '#1e293b';
    b.style.color = (id === m) ? '#0f172a' : '#ffffff';
  });
};

// 3. 'classic' (मुख्य रोड) चुने होने पर शहर -> पुल -> जंगल को पुराने क्रम (score % 900) में चलाना
const envFourMaps = drawEnv;
drawEnv = function(w, hor, cycle) {
  const biome = getCurrentBiome();
  if (biome === 'classic') {
    envBeforeNewBiomes(w, hor, Math.floor(score) % 900);
    return;
  }
  envFourMaps(w, hor, cycle);
};
// अंटार्कटिका के पेंगुइन और सील को बिना हिले और बिना आपस में बदले स्थिर रखना
let antarcticaZ = 0;

const envFixedAntarctica = drawEnv;
drawEnv = function(w, hor, cycle) {
  if (getCurrentBiome() === 'antarctica') {
    antarcticaZ = (antarcticaZ + speed) % 60;

    // 1. बर्फीला नीला आसमान
    const sky = ctx.createLinearGradient(0, 0, 0, hor);
    sky.addColorStop(0, '#0284c7');
    sky.addColorStop(1, '#e0f2fe');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, hor);

    // 2. बर्फीली नदी का गहरा नीला पानी
    ctx.fillStyle = '#0369a1';
    ctx.fillRect(0, hor, w, canvas.height - hor);

    // 3. सड़क के दोनों किनारों पर जमी हुई बर्फ की पट्टी
    poly([[-22, 0.15, 1], [-9.1, 0.15, 1], [-9.1, 0.15, 160], [-22, 0.15, 160]], '#f0f9ff');
    poly([[9.1, 0.15, 1], [22, 0.15, 1], [22, 0.15, 160], [9.1, 0.15, 160]], '#f0f9ff');

    // 4. 60-मीटर के स्थिर चक्र में बर्फ की चट्टानें, पेंगुइन और सील (जो कभी आपस में नहीं बदलेंगे)
    for (let z = 150 - antarcticaZ; z >= 5; z -= 60) {
      // तैरती हुई बर्फ की चट्टानें
      poly([[-36, 0.25, z], [-25, 0.25, z], [-25, 0.25, z + 14], [-36, 0.25, z + 14]], '#bae6fd');
      poly([[25, 0.25, z + 30], [36, 0.25, z + 30], [36, 0.25, z + 44], [25, 0.25, z + 44]], '#bae6fd');

      // पहला सेट (z + 6): बाईं ओर 2 पेंगुइन और दाईं ओर 1 सील
      if (z + 6 >= 4) {
        drawStaticPenguin(-11.5, z + 6);
        drawStaticPenguin(-13.2, z + 9);
        drawStaticSeal(12.8, z + 14);
      }

      // दूसरा सेट (z + 36): बाईं ओर 1 सील और दाईं ओर 1 पेंगुइन
      if (z + 36 >= 4) {
        drawStaticSeal(-12.6, z + 36);
        drawStaticPenguin(11.6, z + 40);
      }
    }

    if (weatherMode === 'night') {
      ctx.fillStyle = 'rgba(5, 10, 22, 0.42)';
      ctx.fillRect(0, hor, w, canvas.height - hor);
    }
    return;
  }

  envFixedAntarctica(w, hor, cycle);
};
// सड़क पर दूर आगे दिखने वाले पुराने सिक्कों और मैग्नेट की झलक को हमेशा के लिए बंद करना
if (typeof coins !== 'undefined') {
  coins.length = 0;
  coins.push = function() { return 0; };
}
magnetTimer = 0;
// इमारत के कार को पार करके पीछे जाते समय (z < 7.5) खिड़कियों और साइनबोर्ड की तेज़ चमक/फ्लैश को बंद करना
const origRealCityBldg = drawRealCityBuilding;
drawRealCityBuilding = function(x, z, h, type) {
  if (z < 7.5) return;
  origRealCityBldg(x, z, h, type);
};
// इमारत के कार के बहुत करीब (z < 8.5) आने पर उसकी सभी परतों को एक साथ बंद करना ताकि कोई चमक न दिखे
const boxFixFlash = rawBox;
rawBox = function(x, y, z, w, h, d, c1, c2, c3) {
  const biome = (typeof getCurrentBiome === 'function') ? getCurrentBiome() : 'classic';
  if (biome === 'classic' && Math.abs(x) > 10 && h > 4) {
    if (z < 8.5) return; // कार के पास आते ही पूरी इमारत और उसकी सारी परतें साफ़ बंद
  }
  boxFixFlash(x, y, z, w, h, d, c1, c2, c3);
};

// drawRealCityBuilding को वापस सामान्य z सीमा (z < 5) पर रखना ताकि बीच में खाली जगह न दिखे
drawRealCityBuilding = origRealCityBldg;
// ==========================================
// 1. गैराज में 10 नई और बिल्कुल अलग डिज़ाइन वाली सुपरकारें जोड़ना
// ==========================================
const EXTRA_10_CARS = [
  { id: 'gtr',      name: 'Nissan GT-R R35',       price: 850,  defCol: '#94a3b8', desc: '4 गोल रिंग टेललाइट्स', topKmh: 295, accel: 0.0054 },
  { id: 'supra',    name: 'Toyota Supra MK5',      price: 950,  defCol: '#f97316', desc: 'डकटेल विंग व कर्व्ड LED', topKmh: 280, accel: 0.0051 },
  { id: 'corvette', name: 'Corvette C8 Z06',       price: 1150, defCol: '#ef4444', desc: 'मिड-इंजन व 4 एग्जॉस्ट', topKmh: 315, accel: 0.0058 },
  { id: 'viper',    name: 'Dodge Viper ACR',       price: 1350, defCol: '#dc2626', desc: 'विशाल ट्रैक विंग व स्ट्रिप', topKmh: 320, accel: 0.0059 },
  { id: 'valkyrie', name: 'Aston Martin Valkyrie', price: 1750, defCol: '#10b981', desc: 'F1 एयरो टनल हाइपरकार', topKmh: 360, accel: 0.0067 },
  { id: 'pagani',   name: 'Pagani Huayra R',       price: 2200, defCol: '#e2e8f0', desc: '4 सेंटर टाइटेनियम एग्जॉस्ट', topKmh: 370, accel: 0.0068 },
  { id: 'audir8',   name: 'Audi R8 V10 Plus',      price: 2450, defCol: '#3b82f6', desc: 'जर्मन क्वाट्रो सुपरकार', topKmh: 335, accel: 0.0062 },
  { id: 'amgone',   name: 'Mercedes-AMG One',      price: 2900, defCol: '#cbd5e1', desc: 'F1 शार्क-फिन व रूफ स्कूप', topKmh: 380, accel: 0.0070 },
  { id: 'rimac',    name: 'Rimac Nevera EV',       price: 3300, defCol: '#0284c7', desc: 'इलेक्ट्रिक हाइपरकार बूस्ट', topKmh: 410, accel: 0.0078 },
  { id: 'devel',    name: 'Devel Sixteen Jet',     price: 4000, defCol: '#1e293b', desc: 'ट्विन जेट एग्जॉस्ट बीस्ट', topKmh: 450, accel: 0.0085 }
];

EXTRA_10_CARS.forEach(c => {
  if (typeof GARAGE_CARS !== 'undefined' && !GARAGE_CARS.some(x => x.id === c.id)) {
    GARAGE_CARS.push({ id: c.id, name: c.name, price: c.price, defCol: c.defCol, desc: c.desc });
  }
  if (typeof CAR_PERFORMANCE_STATS !== 'undefined') {
    CAR_PERFORMANCE_STATS[c.id] = { topKmh: c.topKmh, accel: c.accel };
  }
});

// स्लाइडर की अधिकतम सीमा को 450 km/h तक रखना ताकि नई हाइपरकारों की पूरी स्पीड मिल सके
const prevTabSliderExtend = renderGarageTabContent;
renderGarageTabContent = function() {
  prevTabSliderExtend();
  if (activeGarageTab === 'tune') {
    const inp = document.querySelector('#g-content input[type="range"]');
    if (inp) inp.max = 460;
  }
};
// ==========================================
// 2A. पहली 5 सुपरकारों (GT-R, Supra, Corvette, Viper, Valkyrie) के 3D मॉडल
// ==========================================
const prevStyledBefore10 = drawPlayerCarStyled;
drawPlayerCarStyled = function(targetCtx, cx, cy, cw, ch, turn, wA) {
  const model = garageData.selectedCar || 'bmw';
  const newIds = ['gtr', 'supra', 'corvette', 'viper', 'valkyrie', 'pagani', 'audir8', 'amgone', 'rimac', 'devel'];

  if (!newIds.includes(model)) {
    prevStyledBefore10(targetCtx, cx, cy, cw, ch, turn, wA);
    return;
  }

  const mainC = garageData.paint || '#f8fafc';
  const cs = -turn * (cw * 0.04);
  const brkCol = keys.d ? '#ff0000' : '#ff1744';

  targetCtx.save();
  targetCtx.translate(cx, cy);
  targetCtx.rotate(turn * 0.08);

  if (garageData.neon && garageData.neon !== 'none') {
    targetCtx.save();
    targetCtx.shadowColor = garageData.neon; targetCtx.shadowBlur = 22; targetCtx.fillStyle = garageData.neon;
    targetCtx.beginPath(); targetCtx.ellipse(0, 1, cw * 0.54, ch * 0.14, 0, 0, Math.PI * 2); targetCtx.fill();
    targetCtx.restore();
  } else {
    targetCtx.fillStyle = 'rgba(0,0,0,0.6)';
    targetCtx.beginPath(); targetCtx.ellipse(0, 2, cw * 0.54, ch * 0.12, 0, 0, Math.PI * 2); targetCtx.fill();
  }

  [-0.42, 0.42].forEach(tx => {
    const wx = tx * cw, wy = -cw * 0.11;
    targetCtx.fillStyle = '#0f172a';
    targetCtx.beginPath(); targetCtx.roundRect(wx - cw * 0.085, wy - cw * 0.11, cw * 0.17, cw * 0.22, 4); targetCtx.fill();
    targetCtx.strokeStyle = garageData.rim || '#94a3b8';
    targetCtx.lineWidth = Math.max(1.5, cw * 0.018);
    targetCtx.beginPath(); const sy = Math.sin(wA) * (cw * 0.05);
    targetCtx.moveTo(wx - cw * 0.04, wy + sy); targetCtx.lineTo(wx + cw * 0.04, wy + sy); targetCtx.stroke();
  });

  if (model === 'gtr') {
    targetCtx.fillStyle = mainC;
    targetCtx.beginPath(); targetCtx.roundRect(-cw * 0.48, -ch * 0.58, cw * 0.96, ch * 0.43, 4); targetCtx.fill();
    targetCtx.fillStyle = '#0f172a';
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.38, -ch * 0.58); targetCtx.lineTo(-cw * 0.28 + cs, -ch * 0.94); targetCtx.lineTo(cw * 0.28 + cs, -ch * 0.94); targetCtx.lineTo(cw * 0.38, -ch * 0.58); targetCtx.fill();
    targetCtx.fillStyle = mainC; targetCtx.fillRect(-cw * 0.28 + cs, -ch * 0.96, cw * 0.56, ch * 0.07);
    targetCtx.strokeStyle = brkCol; targetCtx.lineWidth = Math.max(2, cw * 0.025);
    [[-0.36, 0.055], [-0.23, 0.042], [0.23, 0.042], [0.36, 0.055]].forEach(([rx, rr]) => {
      targetCtx.beginPath(); targetCtx.arc(rx * cw, -ch * 0.45, cw * rr, 0, Math.PI * 2); targetCtx.stroke();
    });
  } else if (model === 'supra') {
    targetCtx.fillStyle = mainC;
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.49, -ch * 0.15); targetCtx.quadraticCurveTo(-cw * 0.52, -ch * 0.52, -cw * 0.36, -ch * 0.62);
    targetCtx.lineTo(cw * 0.36, -ch * 0.62); targetCtx.quadraticCurveTo(cw * 0.52, -ch * 0.52, cw * 0.49, -ch * 0.15); targetCtx.fill();
    targetCtx.fillStyle = '#0f172a';
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.32, -ch * 0.60); targetCtx.quadraticCurveTo(-cw * 0.15 + cs, -ch * 0.96, 0 + cs, -ch * 0.90);
    targetCtx.quadraticCurveTo(cw * 0.15 + cs, -ch * 0.96, cw * 0.32, -ch * 0.60); targetCtx.fill();
    targetCtx.strokeStyle = brkCol; targetCtx.lineWidth = Math.max(2.2, ch * 0.045);
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.42, -ch * 0.46); targetCtx.quadraticCurveTo(-cw * 0.28, -ch * 0.38, -cw * 0.16, -ch * 0.44); targetCtx.stroke();
    targetCtx.beginPath(); targetCtx.moveTo(cw * 0.42, -ch * 0.46); targetCtx.quadraticCurveTo(cw * 0.28, -ch * 0.38, cw * 0.16, -ch * 0.44); targetCtx.stroke();
  } else if (model === 'corvette') {
    targetCtx.fillStyle = mainC;
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.50, -ch * 0.15); targetCtx.lineTo(-cw * 0.43, -ch * 0.56); targetCtx.lineTo(cw * 0.43, -ch * 0.56); targetCtx.lineTo(cw * 0.50, -ch * 0.15); targetCtx.fill();
    targetCtx.fillStyle = '#0f172a';
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.35, -ch * 0.56); targetCtx.lineTo(-cw * 0.22 + cs, -ch * 0.90); targetCtx.lineTo(cw * 0.22 + cs, -ch * 0.90); targetCtx.lineTo(cw * 0.35, -ch * 0.56); targetCtx.fill();
    targetCtx.fillStyle = '#1e293b'; targetCtx.fillRect(-cw * 0.44, -ch * 0.32, cw * 0.88, ch * 0.16);
    targetCtx.fillStyle = brkCol;
    [-0.41, -0.28, 0.20, 0.33].forEach(lx => { targetCtx.fillRect(lx * cw, -ch * 0.48, cw * 0.09, ch * 0.07); });
  } else if (model === 'viper') {
    targetCtx.fillStyle = mainC;
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.51, -ch * 0.15); targetCtx.quadraticCurveTo(-cw * 0.54, -ch * 0.48, -cw * 0.38, -ch * 0.58);
    targetCtx.lineTo(cw * 0.38, -ch * 0.58); targetCtx.quadraticCurveTo(cw * 0.54, -ch * 0.48, cw * 0.51, -ch * 0.15); targetCtx.fill();
    targetCtx.fillStyle = '#0f172a';
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.33, -ch * 0.58); targetCtx.quadraticCurveTo(0 + cs, -ch * 0.95, cw * 0.33, -ch * 0.58); targetCtx.fill();
    targetCtx.fillStyle = '#0f172a'; targetCtx.fillRect(-cw * 0.08 + cs * 0.5, -ch * 0.90, cw * 0.16, ch * 0.74);
    targetCtx.fillStyle = brkCol; targetCtx.beginPath(); targetCtx.roundRect(-cw * 0.45, -ch * 0.45, cw * 0.90, ch * 0.07, 4); targetCtx.fill();
  } else if (model === 'valkyrie') {
    targetCtx.fillStyle = mainC;
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.52, -ch * 0.22); targetCtx.lineTo(-cw * 0.40, -ch * 0.52); targetCtx.lineTo(cw * 0.40, -ch * 0.52); targetCtx.lineTo(cw * 0.52, -ch * 0.22); targetCtx.fill();
    targetCtx.fillStyle = '#090d16';
    targetCtx.beginPath(); targetCtx.arc(-cw * 0.26, -ch * 0.22, cw * 0.15, Math.PI, 0); targetCtx.fill();
    targetCtx.beginPath(); targetCtx.arc(cw * 0.26, -ch * 0.22, cw * 0.15, Math.PI, 0); targetCtx.fill();
    targetCtx.fillStyle = '#0f172a';
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.26, -ch * 0.52); targetCtx.quadraticCurveTo(0 + cs, -ch * 0.92, cw * 0.26, -ch * 0.52); targetCtx.fill();
    targetCtx.fillStyle = brkCol; targetCtx.fillRect(-cw * 0.44, -ch * 0.48, cw * 0.88, ch * 0.035);
  }
  // ==========================================
  // 2B. अगली 5 सुपरकारों (Pagani, Audi R8, AMG One, Rimac, Devel Sixteen) के 3D मॉडल
  // ==========================================
  else if (model === 'pagani') {
    targetCtx.fillStyle = mainC;
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.49, -ch * 0.15); targetCtx.quadraticCurveTo(-cw * 0.53, -ch * 0.48, -cw * 0.38, -ch * 0.58);
    targetCtx.lineTo(cw * 0.38, -ch * 0.58); targetCtx.quadraticCurveTo(cw * 0.53, -ch * 0.48, cw * 0.49, -ch * 0.15); targetCtx.fill();
    targetCtx.fillStyle = '#0f172a';
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.32, -ch * 0.58); targetCtx.quadraticCurveTo(0 + cs, -ch * 0.94, cw * 0.32, -ch * 0.58); targetCtx.fill();
    targetCtx.fillStyle = '#1e293b'; targetCtx.beginPath(); targetCtx.arc(0, -ch * 0.36, cw * 0.13, 0, Math.PI * 2); targetCtx.fill();
    targetCtx.fillStyle = '#facc15';
    [[-0.05, -0.40], [0.05, -0.40], [-0.05, -0.32], [0.05, -0.32]].forEach(([ex, ey]) => {
      targetCtx.beginPath(); targetCtx.arc(ex * cw, ey * ch, cw * 0.028, 0, Math.PI * 2); targetCtx.fill();
    });
    targetCtx.fillStyle = brkCol;
    [-0.38, -0.28, 0.28, 0.38].forEach(lx => { targetCtx.beginPath(); targetCtx.arc(lx * cw, -ch * 0.45, cw * 0.035, 0, Math.PI * 2); targetCtx.fill(); });
  } else if (model === 'audir8') {
    targetCtx.fillStyle = mainC;
    targetCtx.beginPath(); targetCtx.roundRect(-cw * 0.49, -ch * 0.56, cw * 0.98, ch * 0.41, 6); targetCtx.fill();
    targetCtx.fillStyle = '#0f172a';
    targetCtx.fillRect(-cw * 0.48, -ch * 0.54, cw * 0.08, ch * 0.36); targetCtx.fillRect(cw * 0.40, -ch * 0.54, cw * 0.08, ch * 0.36);
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.35, -ch * 0.56); targetCtx.lineTo(-cw * 0.24 + cs, -ch * 0.90); targetCtx.lineTo(cw * 0.24 + cs, -ch * 0.90); targetCtx.lineTo(cw * 0.35, -ch * 0.56); targetCtx.fill();
    targetCtx.fillStyle = brkCol;
    targetCtx.fillRect(-cw * 0.42, -ch * 0.48, cw * 0.26, ch * 0.06); targetCtx.fillRect(cw * 0.16, -ch * 0.48, cw * 0.26, ch * 0.06);
  } else if (model === 'amgone') {
    targetCtx.fillStyle = mainC;
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.51, -ch * 0.15); targetCtx.lineTo(-cw * 0.42, -ch * 0.54); targetCtx.lineTo(cw * 0.42, -ch * 0.54); targetCtx.lineTo(cw * 0.51, -ch * 0.15); targetCtx.fill();
    targetCtx.fillStyle = '#0f172a';
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.32, -ch * 0.54); targetCtx.quadraticCurveTo(0 + cs, -ch * 0.92, cw * 0.32, -ch * 0.54); targetCtx.fill();
    targetCtx.fillStyle = '#ef4444'; targetCtx.fillRect(-cw * 0.02 + cs, -ch * 1.06, cw * 0.04, ch * 0.52);
    targetCtx.fillStyle = '#1e293b'; targetCtx.beginPath(); targetCtx.arc(0, -ch * 0.32, cw * 0.08, 0, Math.PI * 2); targetCtx.fill();
    targetCtx.fillStyle = brkCol;
    [-0.36, -0.25, 0.25, 0.36].forEach(lx => { targetCtx.fillRect(lx * cw - cw * 0.03, -ch * 0.46, cw * 0.06, ch * 0.05); });
  } else if (model === 'rimac') {
    targetCtx.fillStyle = mainC;
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.50, -ch * 0.15); targetCtx.quadraticCurveTo(-cw * 0.53, -ch * 0.46, -cw * 0.40, -ch * 0.56);
    targetCtx.lineTo(cw * 0.40, -ch * 0.56); targetCtx.quadraticCurveTo(cw * 0.53, -ch * 0.46, cw * 0.50, -ch * 0.15); targetCtx.fill();
    targetCtx.fillStyle = '#0f172a';
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.34, -ch * 0.56); targetCtx.lineTo(-cw * 0.22 + cs, -ch * 0.90); targetCtx.lineTo(cw * 0.22 + cs, -ch * 0.90); targetCtx.lineTo(cw * 0.34, -ch * 0.56); targetCtx.fill();
    targetCtx.fillStyle = '#38bdf8'; targetCtx.fillRect(-cw * 0.44, -ch * 0.24, cw * 0.88, ch * 0.04);
    targetCtx.fillStyle = brkCol;
    targetCtx.fillRect(-cw * 0.44, -ch * 0.47, cw * 0.28, ch * 0.05); targetCtx.fillRect(cw * 0.16, -ch * 0.47, cw * 0.28, ch * 0.05);
  } else if (model === 'devel') {
    targetCtx.fillStyle = mainC;
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.53, -ch * 0.14); targetCtx.lineTo(-cw * 0.44, -ch * 0.54); targetCtx.lineTo(cw * 0.44, -ch * 0.54); targetCtx.lineTo(cw * 0.53, -ch * 0.14); targetCtx.fill();
    targetCtx.fillStyle = '#090d16';
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.32, -ch * 0.54); targetCtx.lineTo(-cw * 0.18 + cs, -ch * 0.88); targetCtx.lineTo(cw * 0.18 + cs, -ch * 0.88); targetCtx.lineTo(cw * 0.32, -ch * 0.54); targetCtx.fill();
    [-0.18, 0.18].forEach(jx => {
      targetCtx.fillStyle = '#334155'; targetCtx.beginPath(); targetCtx.arc(jx * cw, -ch * 0.34, cw * 0.11, 0, Math.PI * 2); targetCtx.fill();
      targetCtx.fillStyle = '#38bdf8'; targetCtx.beginPath(); targetCtx.arc(jx * cw, -ch * 0.34, cw * 0.06, 0, Math.PI * 2); targetCtx.fill();
    });
    targetCtx.fillStyle = '#ef4444';
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.44, -ch * 0.54); targetCtx.lineTo(-cw * 0.50, -ch * 0.82); targetCtx.lineTo(-cw * 0.36, -ch * 0.54); targetCtx.fill();
    targetCtx.beginPath(); targetCtx.moveTo(cw * 0.44, -ch * 0.54); targetCtx.lineTo(cw * 0.50, -ch * 0.82); targetCtx.lineTo(cw * 0.36, -ch * 0.54); targetCtx.fill();
  }

  if (garageData.spoiler && model !== 'devel') {
    targetCtx.fillStyle = '#0f172a';
    targetCtx.fillRect(-cw * 0.26, -ch * 0.80, cw * 0.03, ch * 0.25);
    targetCtx.fillRect(cw * 0.23, -ch * 0.80, cw * 0.03, ch * 0.25);
    targetCtx.beginPath(); targetCtx.moveTo(-cw * 0.50, -ch * 0.84); targetCtx.quadraticCurveTo(0, -ch * 0.78, cw * 0.50, -ch * 0.84); targetCtx.lineTo(cw * 0.48, -ch * 0.77); targetCtx.quadraticCurveTo(0, -ch * 0.72, -cw * 0.48, -ch * 0.77); targetCtx.fill();
  }

  targetCtx.restore();
};
renderWeatherEffects = function() {
  if (weatherMode === 'night') {
    // 1. रात का हल्का अंधेरा फिल्टर
    ctx.fillStyle = 'rgba(4, 8, 20, 0.34)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 2. हेडलाइट की रोशनी को आसमान के बजाय केवल सड़क की सतह पर बिछाना
    const hor = canvas.height * 0.42;
    const pCar = proj(px, 0, 7.8);
    const startY = pCar.y - 12;              // कार के निचले अगले हिस्से से शुरू
    const endY = Math.max(hor + 18, startY - 95); // आसमान (hor) से काफी नीचे सड़क पर ही खत्म

    const beamGrad = ctx.createLinearGradient(pCar.x, startY, pCar.x, endY);
    beamGrad.addColorStop(0, 'rgba(254, 249, 195, 0.65)');
    beamGrad.addColorStop(0.65, 'rgba(254, 249, 195, 0.22)');
    beamGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');

    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(pCar.x - 26, startY);
    ctx.lineTo(pCar.x + 26, startY);
    ctx.lineTo(pCar.x + 115, endY);
    ctx.lineTo(pCar.x - 115, endY);
    ctx.closePath();
    ctx.fill();

    // 3. बीम के ऊपर कार को दोबारा बनाना ताकि रोशनी कार के आगे सड़क पर दिखे
    if (typeof drawCar === 'function') drawCar(px, 7.8, pCol, true);
    else if (typeof drawBMWCar === 'function') drawBMWCar(px, 7.8, pCol, true);
  }

  if (weatherMode === 'rain') {
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    rainDrops.forEach(d => {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 3, d.y + d.l);
      d.x -= 2.2;
      d.y += d.s + speed * 4;
      if (d.y > canvas.height) { d.y = -15; d.x = Math.random() * canvas.width; }
      if (d.x < 0) d.x = canvas.width;
    });
    ctx.stroke();
  }
};
const weatherWithFixedHeadlight = renderWeatherEffects;
renderWeatherEffects = function() {
  weatherWithFixedHeadlight();

  // अंटार्कटिका रास्ते में पाउडर की तरह गिरती महीन बर्फ को वापस चालू करना
  if (typeof getCurrentBiome === 'function' && getCurrentBiome() === 'antarctica' && typeof powderSnow !== 'undefined') {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    powderSnow.forEach(s => {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      s.x += s.vx + Math.sin(Date.now() * 0.002 + s.y * 0.02) * 0.4;
      s.y += s.vy + speed * 1.2;
      if (s.y > canvas.height) { s.y = -5; s.x = Math.random() * canvas.width; }
      if (s.x < 0) s.x = canvas.width;
      if (s.x > canvas.width) s.x = 0;
    });
    ctx.restore();
  }
};
// ==========================================
// 1. शानदार सिंथवेव रेसिंग बैकग्राउंड म्यूज़िक इंजन (Synthwave Racing BGM)
// ==========================================
let bgmEnabled = true, bgmCtx = null, bgmMasterGain = null, bgmTimer = null, bgmStep = 0;

function startRacingMusic() {
  if (!bgmEnabled || bgmTimer) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!bgmCtx) {
      bgmCtx = new AC();
      bgmMasterGain = bgmCtx.createGain();
      bgmMasterGain.gain.value = 0.16; // संतुलित वॉल्यूम ताकि इंजन और हॉर्न भी साफ़ सुनाई दें
      bgmMasterGain.connect(bgmCtx.destination);
    }
    if (bgmCtx.state === 'suspended') bgmCtx.resume();

    // रेसिंग सिंथवेव कॉर्ड प्रोग्रेशन (Am -> F -> C -> G)
    const bassNotes = [110.00, 87.31, 130.81, 98.00]; // A2, F2, C3, G2
    const arpChords = [
      [220.00, 261.63, 329.63, 440.00], // Am
      [174.61, 220.00, 261.63, 349.23], // F
      [261.63, 329.63, 392.00, 523.25], // C
      [196.00, 246.94, 293.66, 392.00]  // G
    ];

    bgmTimer = setInterval(() => {
      if (!bgmEnabled || !bgmCtx || !bgmMasterGain) return;
      if (bgmCtx.state === 'suspended') bgmCtx.resume();

      const now = bgmCtx.currentTime;
      const bar = Math.floor(bgmStep / 16) % 4;
      const stepInBar = bgmStep % 16;

      // A. पंपिंग सिंथ बास (Driving Synth Bass)
      const bOsc = bgmCtx.createOscillator(), bGain = bgmCtx.createGain(), bFilt = bgmCtx.createBiquadFilter();
      bOsc.type = 'sawtooth';
      bOsc.frequency.setValueAtTime(bassNotes[bar] * (stepInBar % 2 === 1 ? 2 : 1), now);
      bFilt.type = 'lowpass';
      bFilt.frequency.setValueAtTime(340, now);
      bGain.gain.setValueAtTime(0.28, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      bOsc.connect(bFilt); bFilt.connect(bGain); bGain.connect(bgmMasterGain);
      bOsc.start(now); bOsc.stop(now + 0.15);

      // B. चमकदार सिंथवेव लीड मेलोडी (Arpeggio Lead)
      const chord = arpChords[bar];
      const noteFreq = chord[stepInBar % 4] * (stepInBar >= 12 ? 2 : 1);
      const lOsc = bgmCtx.createOscillator(), lGain = bgmCtx.createGain();
      lOsc.type = 'triangle';
      lOsc.frequency.setValueAtTime(noteFreq, now);
      lGain.gain.setValueAtTime(0.18, now);
      lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      lOsc.connect(lGain); lGain.connect(bgmMasterGain);
      lOsc.start(now); lOsc.stop(now + 0.17);

      // C. रेसिंग किक ड्रम (हर 4थे स्टेप पर Punchy Kick)
      if (stepInBar % 4 === 0) {
        const kOsc = bgmCtx.createOscillator(), kGain = bgmCtx.createGain();
        kOsc.type = 'sine';
        kOsc.frequency.setValueAtTime(135, now);
        kOsc.frequency.exponentialRampToValueAtTime(36, now + 0.12);
        kGain.gain.setValueAtTime(0.45, now);
        kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        kOsc.connect(kGain); kGain.connect(bgmMasterGain);
        kOsc.start(now); kOsc.stop(now + 0.15);
      }

      bgmStep++;
    }, 145); // 145ms तेज़ रेसिंग टेम्पो
  } catch (e) {}
}

function stopRacingMusic() {
  if (bgmTimer) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
}
// ==========================================
// 2. म्यूज़िक को ऑटो-स्टार्ट करना और सेटिंग्स में '🎵 म्यूज़िक ON/OFF' बटन जोड़ना
// ==========================================
(function addMusicToggleToSettings() {
  const sModal = document.getElementById('settings-modal');
  if (!sModal || document.getElementById('music-settings-box')) return;
  const card = sModal.querySelector('div');
  if (!card) return;

  const mDiv = document.createElement('div');
  mDiv.id = 'music-settings-box';
  mDiv.style.marginBottom = '16px';
  mDiv.innerHTML = `
    <div style="text-align:left; margin-bottom:6px; color:#cbd5e1; font-size:0.9rem; font-weight:bold;">🎵 बैकग्राउंड म्यूज़िक (Music):</div>
    <button id="btn-music-toggle" onclick="toggleGameMusic()" style="width:100%; padding:10px; border-radius:10px; border:2px solid #22c55e; background:#22c55e; color:#052e16; font-size:0.95rem; font-weight:bold; cursor:pointer;">
      🎵 म्यूज़िक: ON (चालू)
    </button>
  `;
  card.insertBefore(mDiv, card.lastElementChild);
})();

function toggleGameMusic() {
  bgmEnabled = !bgmEnabled;
  const btn = document.getElementById('btn-music-toggle');
  if (bgmEnabled) {
    startRacingMusic();
    if (btn) { btn.innerText = '🎵 म्यूज़िक: ON (चालू)'; btn.style.background = '#22c55e'; btn.style.color = '#052e16'; }
  } else {
    stopRacingMusic();
    if (btn) { btn.innerText = '🔇 म्यूज़िक: OFF (बंद)'; btn.style.background = '#1e293b'; btn.style.color = '#ffffff'; }
  }
}

// ब्राउज़र नियम के अनुसार स्क्रीन पर किसी भी पहले क्लिक या रेस शुरू होने पर म्यूज़िक अपने आप चालू करना
window.addEventListener('pointerdown', () => {
  if (bgmEnabled && !bgmTimer) startRacingMusic();
}, { once: false });

const startGameWithMusic = startGame;
startGame = function() {
  startGameWithMusic();
  if (bgmEnabled) startRacingMusic();
};

window.toggleGameMusic = toggleGameMusic;
// ==========================================
// 1. तीन अलग-अलग म्यूज़िक ट्रैक (Synthwave, Cyber Turbo, Night Chill)
// ==========================================
let currentMusicTrack = 1; // 1: Synthwave, 2: Cyber Turbo, 3: Night Chill, 0: OFF

const MUSIC_TRACKS_DATA = {
  1: {
    tempo: 145,
    bassWave: 'sawtooth',
    leadWave: 'triangle',
    bassNotes: [110.00, 87.31, 130.81, 98.00], // Am - F - C - G
    chords: [
      [220.00, 261.63, 329.63, 440.00],
      [174.61, 220.00, 261.63, 349.23],
      [261.63, 329.63, 392.00, 523.25],
      [196.00, 246.94, 293.66, 392.00]
    ]
  },
  2: {
    tempo: 122, // तेज़ एक्शन बीट (Cyber Turbo)
    bassWave: 'square',
    leadWave: 'sawtooth',
    bassNotes: [82.41, 82.41, 98.00, 110.00], // E2 - E2 - G2 - A2
    chords: [
      [164.81, 196.00, 246.94, 329.63],
      [164.81, 220.00, 246.94, 329.63],
      [196.00, 246.94, 293.66, 392.00],
      [220.00, 261.63, 329.63, 440.00]
    ]
  },
  3: {
    tempo: 195, // मधुर और सुकून भरा (Night Chill)
    bassWave: 'sine',
    leadWave: 'sine',
    bassNotes: [130.81, 110.00, 87.31, 98.00], // C3 - A2 - F2 - G2
    chords: [
      [261.63, 329.63, 392.00, 493.88],
      [220.00, 261.63, 329.63, 392.00],
      [174.61, 220.00, 261.63, 329.63],
      [196.00, 246.94, 293.66, 349.23]
    ]
  }
};

startRacingMusic = function() {
  if (!bgmEnabled || currentMusicTrack === 0) return;
  stopRacingMusic();

  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!bgmCtx) {
      bgmCtx = new AC();
      bgmMasterGain = bgmCtx.createGain();
      bgmMasterGain.gain.value = 0.16;
      bgmMasterGain.connect(bgmCtx.destination);
    }
    if (bgmCtx.state === 'suspended') bgmCtx.resume();

    const trk = MUSIC_TRACKS_DATA[currentMusicTrack] || MUSIC_TRACKS_DATA;
    bgmStep = 0;

    bgmTimer = setInterval(() => {
      if (!bgmEnabled || currentMusicTrack === 0 || !bgmCtx || !bgmMasterGain) return;
      if (bgmCtx.state === 'suspended') bgmCtx.resume();

      const now = bgmCtx.currentTime;
      const bar = Math.floor(bgmStep / 16) % 4;
      const stepInBar = bgmStep % 16;

      // A. बासलाइन (Bassline)
      const bOsc = bgmCtx.createOscillator(), bGain = bgmCtx.createGain(), bFilt = bgmCtx.createBiquadFilter();
      bOsc.type = trk.bassWave;
      const oct = (currentMusicTrack === 2 && stepInBar % 4 === 2) ? 2 : (stepInBar % 2 === 1 && currentMusicTrack === 1 ? 2 : 1);
      bOsc.frequency.setValueAtTime(trk.bassNotes[bar] * oct, now);
      bFilt.type = 'lowpass';
      bFilt.frequency.setValueAtTime(currentMusicTrack === 3 ? 260 : 380, now);
      bGain.gain.setValueAtTime(currentMusicTrack === 3 ? 0.32 : 0.25, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + (currentMusicTrack === 3 ? 0.24 : 0.13));
      bOsc.connect(bFilt); bFilt.connect(bGain); bGain.connect(bgmMasterGain);
      bOsc.start(now); bOsc.stop(now + 0.26);

      // B. लीड मेलोडी (Lead Melody)
      const chord = trk.chords[bar];
      const idx = (currentMusicTrack === 2) ? (stepInBar * 3) % 4 : (stepInBar % 4);
      const noteFreq = chord[idx] * (stepInBar >= 12 && currentMusicTrack !== 3 ? 2 : 1);

      if (currentMusicTrack !== 3 || stepInBar % 2 === 0) {
        const lOsc = bgmCtx.createOscillator(), lGain = bgmCtx.createGain();
        lOsc.type = trk.leadWave;
        lOsc.frequency.setValueAtTime(noteFreq, now);
        lGain.gain.setValueAtTime(currentMusicTrack === 3 ? 0.15 : 0.16, now);
        lGain.gain.exponentialRampToValueAtTime(0.001, now + (currentMusicTrack === 3 ? 0.32 : 0.15));
        lOsc.connect(lGain); lGain.connect(bgmMasterGain);
        lOsc.start(now); lOsc.stop(now + 0.34);
      }

      // C. किक ड्रम (Kick Beat)
      const kickMod = (currentMusicTrack === 2) ? 2 : 4;
      if (stepInBar % kickMod === 0) {
        const kOsc = bgmCtx.createOscillator(), kGain = bgmCtx.createGain();
        kOsc.type = 'sine';
        kOsc.frequency.setValueAtTime(currentMusicTrack === 3 ? 105 : 140, now);
        kOsc.frequency.exponentialRampToValueAtTime(36, now + 0.11);
        kGain.gain.setValueAtTime(currentMusicTrack === 3 ? 0.28 : 0.44, now);
        kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        kOsc.connect(kGain); kGain.connect(bgmMasterGain);
        kOsc.start(now); kOsc.stop(now + 0.14);
      }

      bgmStep++;
    }, trk.tempo);
  } catch (e) {}
};
// ==========================================
// 2. सेटिंग्स पैनल में तीनों म्यूज़िक ट्रैक चुनने के बटन लगाना
// ==========================================
(function upgradeMusicSettingsUI() {
  const mBox = document.getElementById('music-settings-box');
  if (!mBox) return;
  mBox.innerHTML = `
    <div style="text-align:left; margin-bottom:6px; color:#cbd5e1; font-size:0.9rem; font-weight:bold;">🎵 बैकग्राउंड म्यूज़िक चुनें:</div>
    <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:6px;">
      <button id="mtrack-1" onclick="selectMusicTrack(1)" style="padding:8px 6px; border-radius:8px; border:1.5px solid #22c55e; background:#22c55e; color:#052e16; font-size:0.8rem; font-weight:bold; cursor:pointer;">🎸 1. सिंथवेव रेस</button>
      <button id="mtrack-2" onclick="selectMusicTrack(2)" style="padding:8px 6px; border-radius:8px; border:1.5px solid #475569; background:#1e293b; color:#fff; font-size:0.8rem; font-weight:bold; cursor:pointer;">⚡ 2. साइबर टर्बो</button>
      <button id="mtrack-3" onclick="selectMusicTrack(3)" style="padding:8px 6px; border-radius:8px; border:1.5px solid #475569; background:#1e293b; color:#fff; font-size:0.8rem; font-weight:bold; cursor:pointer;">🌙 3. नाइट चिल</button>
      <button id="mtrack-0" onclick="selectMusicTrack(0)" style="padding:8px 6px; border-radius:8px; border:1.5px solid #475569; background:#1e293b; color:#fff; font-size:0.8rem; font-weight:bold; cursor:pointer;">🔇 म्यूज़िक बंद</button>
    </div>
  `;
})();

function selectMusicTrack(trackId) {
  currentMusicTrack = trackId;
  bgmEnabled = (trackId !== 0);

  [1, 2, 3, 0].forEach(id => {
    const btn = document.getElementById('mtrack-' + id);
    if (!btn) return;
    if (id === trackId) {
      btn.style.background = (id === 0) ? '#ef4444' : '#22c55e';
      btn.style.color = (id === 0) ? '#ffffff' : '#052e16';
      btn.style.borderColor = (id === 0) ? '#ef4444' : '#22c55e';
    } else {
      btn.style.background = '#1e293b';
      btn.style.color = '#ffffff';
      btn.style.borderColor = '#475569';
    }
  });

  if (trackId === 0) {
    stopRacingMusic();
  } else {
    startRacingMusic();
  }
}

window.selectMusicTrack = selectMusicTrack;
// ==========================================
// 1. कॉकपिट व्यू (Inside Car Driving Mode) टॉगल बटन और सेटिंग्स
// ==========================================
let isCockpitView = false;

(function initCockpitViewUI() {
  // 1. खेलते समय तुरंत बदलने के लिए '🎥 व्यू' बटन जोड़ना
  const ctrl = document.getElementById('ctrl');
  if (ctrl && !document.getElementById('cam-view-btn')) {
    const cBtn = document.createElement('button');
    cBtn.id = 'cam-view-btn';
    cBtn.innerText = '🎥';
    Object.assign(cBtn.style, {
      position: 'fixed', bottom: '20px', left: '285px', width: '75px', height: '75px',
      fontSize: '1.8rem', background: 'rgba(56, 189, 248, 0.88)', color: '#0f172a',
      border: '2px solid #bae6fd', borderRadius: '12px', zIndex: '15', cursor: 'pointer',
      boxShadow: '0 4px 12px rgba(0,0,0,0.4)'
    });
    cBtn.onpointerdown = cBtn.onmousedown = (e) => { e.preventDefault(); toggleCockpitView(); };
    ctrl.appendChild(cBtn);
  }

  // 2. ⚙️ सेटिंग्स पैनल में भी 'कैमरा व्यू' विकल्प जोड़ना
  const sModal = document.getElementById('settings-modal');
  if (sModal && !document.getElementById('cam-settings-box')) {
    const card = sModal.querySelector('div');
    if (card) {
      const camDiv = document.createElement('div');
      camDiv.id = 'cam-settings-box';
      camDiv.style.marginBottom = '16px';
      camDiv.innerHTML = `
        <div style="text-align:left; margin-bottom:6px; color:#cbd5e1; font-size:0.9rem; font-weight:bold;">🎥 कैमरा व्यू (Camera View):</div>
        <button id="btn-cam-toggle" onclick="toggleCockpitView()" style="width:100%; padding:10px; border-radius:10px; border:2px solid #38bdf8; background:#1e293b; color:#fff; font-size:0.95rem; font-weight:bold; cursor:pointer;">
          🚗 बाहर का व्यू (Outside View)
        </button>
      `;
      card.insertBefore(camDiv, card.lastElementChild);
    }
  }
})();

function toggleCockpitView() {
  isCockpitView = !isCockpitView;
  const sBtn = document.getElementById('btn-cam-toggle');
  const cBtn = document.getElementById('cam-view-btn');
  if (isCockpitView) {
    if (sBtn) { sBtn.innerText = '🏎️ अंदर का व्यू (Cockpit View: ON)'; sBtn.style.background = '#38bdf8'; sBtn.style.color = '#0f172a'; }
    if (cBtn) { cBtn.style.background = 'rgba(34, 197, 94, 0.92)'; cBtn.style.borderColor = '#bbf7d0'; }
  } else {
    if (sBtn) { sBtn.innerText = '🚗 बाहर का व्यू (Outside View)'; sBtn.style.background = '#1e293b'; sBtn.style.color = '#ffffff'; }
    if (cBtn) { cBtn.style.background = 'rgba(56, 189, 248, 0.88)'; cBtn.style.borderColor = '#bae6fd'; }
  }
}

window.toggleCockpitView = toggleCockpitView;
// ==========================================
// 2. असली कार का इंटीरियर, बोनट, डैशबोर्ड और घूमता हुआ स्टीयरिंग व्हील
// ==========================================
function drawCarCockpitInterior() {
  const w = canvas.width, h = canvas.height;
  const carColor = (typeof garageData !== 'undefined' && garageData.paint) ? garageData.paint : '#f8fafc';
  const model = (typeof garageData !== 'undefined' && garageData.selectedCar) ? garageData.selectedCar : 'bmw';
  const steerAngle = smoothTurn * 0.65;
  const kmh = Math.round(speed * 110);
  const bumpY = Math.sin(Date.now() * 0.04) * Math.min(2.5, speed * 1.1);

  ctx.save();
  ctx.translate(0, bumpY);

  // 1. आगे दिखने वाला कार का बोनट (Car Hood - आपकी चुनी हुई कार के रंग का)
  const hoodGrad = ctx.createLinearGradient(w * 0.5, h * 0.66, w * 0.5, h * 0.82);
  hoodGrad.addColorStop(0, carColor);
  hoodGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = hoodGrad;
  ctx.beginPath();
  ctx.moveTo(w * 0.24, h * 0.82);
  ctx.lineTo(w * 0.36, h * 0.68);
  ctx.lineTo(w * 0.64, h * 0.68);
  ctx.lineTo(w * 0.76, h * 0.82);
  ctx.closePath();
  ctx.fill();

  // बोनट पर स्पोर्ट्स लाइन्स (Sport Hood Lines)
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(w * 0.40, h * 0.68); ctx.lineTo(w * 0.34, h * 0.80); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w * 0.60, h * 0.68); ctx.lineTo(w * 0.66, h * 0.80); ctx.stroke();

  // 2. विंडशील्ड के बाएँ और दाएँ पिलर (A-Pillars) व छत की किनारी
  ctx.fillStyle = '#090d16';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w * 0.14, 0); ctx.lineTo(w * 0.05, h * 0.85); ctx.lineTo(0, h * 0.85); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w, 0); ctx.lineTo(w * 0.86, 0); ctx.lineTo(w * 0.95, h * 0.85); ctx.lineTo(w, h * 0.85); ctx.fill();
  ctx.fillRect(0, 0, w, 16);

  // ऊपर बीच में रियर-व्यू मिरर (Rear-View Mirror)
  ctx.fillStyle = '#1e293b';
  ctx.beginPath(); ctx.roundRect(w * 0.41, 14, w * 0.18, 28, 6); ctx.fill();
  ctx.fillStyle = '#38bdf8';
  ctx.globalAlpha = 0.35;
  ctx.fillRect(w * 0.42, 17, w * 0.16, 22);
  ctx.globalAlpha = 1;

  // 3. कार का मुख्य डैशबोर्ड (Leather & Carbon Dashboard)
  const dashGrad = ctx.createLinearGradient(0, h * 0.76, 0, h);
  dashGrad.addColorStop(0, '#1e293b');
  dashGrad.addColorStop(0.25, '#0f172a');
  dashGrad.addColorStop(1, '#050811');
  ctx.fillStyle = dashGrad;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.84);
  ctx.quadraticCurveTo(w * 0.32, h * 0.73, w * 0.52, h * 0.79);
  ctx.lineTo(w, h * 0.82);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // डैशबोर्ड पर चमकती नियॉन/स्पोर्ट्स एक्सेंट लाइन
  ctx.strokeStyle = (typeof isNitro !== 'undefined' && isNitro) ? '#38bdf8' : '#ef4444';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(w * 0.04, h * 0.84);
  ctx.quadraticCurveTo(w * 0.32, h * 0.74, w * 0.52, h * 0.80);
  ctx.lineTo(w * 0.96, h * 0.83);
  ctx.stroke();

  // 4. डैशबोर्ड पर डिजिटल मीटर स्क्रीन (Instrument Cluster)
  const meterX = w * 0.32, meterY = h * 0.83;
  ctx.fillStyle = '#020617';
  ctx.beginPath(); ctx.roundRect(meterX - 58, meterY - 26, 116, 46, 10); ctx.fill();
  ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.5; ctx.stroke();

  ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(kmh + ' KM/H', meterX, meterY - 2);
  ctx.fillStyle = '#facc15'; ctx.font = 'bold 10px sans-serif';
  ctx.fillText(model.toUpperCase() + ' • GEAR ' + Math.min(6, Math.max(1, Math.ceil(kmh / 55))), meterX, meterY + 13);

  // 5. घूमता हुआ स्पोर्ट्स स्टीयरिंग व्हील (Steering Wheel)
  const swX = w * 0.32, swY = h * 0.93, swR = Math.min(78, w * 0.13);
  ctx.save();
  ctx.translate(swX, swY);
  ctx.rotate(steerAngle);

  // स्टीयरिंग व्हील की बाहरी रिंग
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 15;
  ctx.beginPath(); ctx.arc(0, 0, swR, 0, Math.PI * 2); ctx.stroke();

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.arc(0, 0, swR, 0, Math.PI * 2); ctx.stroke();

  // स्टीयरिंग के सबसे ऊपर लाल रेसिंग सेंटर मार्क
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.arc(0, 0, swR, -Math.PI / 2 - 0.14, -Math.PI / 2 + 0.14); ctx.stroke();

  // स्टीयरिंग की तीन स्पोक्स और बीच का एयरबैग हब
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-swR + 6, -6, (swR - 6) * 2, 12);
  ctx.fillRect(-7, 0, 14, swR - 6);

  ctx.fillStyle = '#0f172a';
  ctx.beginPath(); ctx.arc(0, 0, swR * 0.34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.stroke();

  ctx.fillStyle = '#facc15'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('GT', 0, 3);

  ctx.restore();
  ctx.restore();
}

// 3. कॉकपिट मोड ON होने पर बाहर वाली कार छिपाना और अंदर का इंटीरियर दिखाना
const carBeforeCockpit = drawPlayerCarStyled;
drawPlayerCarStyled = function(targetCtx, cx, cy, cw, ch, turn, wA) {
  if (isCockpitView && targetCtx === ctx && active) return; // अंदर बैठने पर बाहर की कार नहीं दिखेगी
  carBeforeCockpit(targetCtx, cx, cy, cw, ch, turn, wA);
};

const loopWithCockpit = loop;
loop = function() {
  loopWithCockpit();
  if (active && isCockpitView) {
    drawCarCockpitInterior();
  }
};
// ==========================================
// 1. कॉकपिट मोड में कैमरा और सड़क का नज़रिया (First-Person Camera) ठीक करना
// ==========================================
const origProjFn = proj;
proj = function(x, y, z) {
  if (typeof isCockpitView !== 'undefined' && isCockpitView && active) {
    // ड्राइविंग सीट से देखने पर कैमरा कार (px) के साथ चलेगा और आँख की ऊँचाई (y - 0.55) पर रहेगा
    return origProjFn(x - px * 0.88, y - 0.55, z);
  }
  return origProjFn(x, y, z);
};

// कॉकपिट मोड में कार को सड़क की सीमा (-7.0 से +7.0) के अंदर रखना और बाहर वाली कार छिपाना
const loopCockpitBounds = loop;
loop = function() {
  if (active && typeof isCockpitView !== 'undefined' && isCockpitView) {
    if (px < -7.0) px = -7.0;
    if (px > 7.0) px = 7.0;
  }
  loopCockpitBounds();
};
// ==========================================
// 2. नया साफ़, चौड़ा और असली कॉकपिट इंटीरियर (Hood, Dashboard & Steering)
// ==========================================
drawCarCockpitInterior = function() {
  const w = canvas.width, h = canvas.height;
  const carColor = (typeof garageData !== 'undefined' && garageData.paint) ? garageData.paint : '#f8fafc';
  const model = (typeof garageData !== 'undefined' && garageData.selectedCar) ? garageData.selectedCar : 'bmw';
  const steerAngle = smoothTurn * 0.72;
  const kmh = Math.round(speed * 110);
  const bumpY = Math.sin(Date.now() * 0.045) * Math.min(2.2, speed * 0.9);

  ctx.save();
  ctx.translate(0, bumpY);

  // 1. विंडशील्ड के बाएँ और दाएँ पतले पिलर (A-Pillars) ताकि रास्ता पूरा खुला दिखे
  ctx.fillStyle = '#090d16';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w * 0.07, 0); ctx.lineTo(w * 0.02, h * 0.76); ctx.lineTo(0, h * 0.76); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w, 0); ctx.lineTo(w * 0.93, 0); ctx.lineTo(w * 0.98, h * 0.76); ctx.lineTo(w, h * 0.76); ctx.fill();

  // ऊपर रियर-व्यू मिरर (Rear-View Mirror)
  ctx.fillStyle = '#1e293b';
  ctx.beginPath(); ctx.roundRect(w * 0.42, 12, w * 0.16, 24, 6); ctx.fill();
  ctx.fillStyle = '#38bdf8';
  ctx.globalAlpha = 0.28;
  ctx.fillRect(w * 0.43, 15, w * 0.14, 18);
  ctx.globalAlpha = 1;

  // 2. कार का अगला बोनट (आपकी चुनी हुई कार के रंग का, बीच में केंद्रित)
  const hoodGrad = ctx.createLinearGradient(w * 0.5, h * 0.62, w * 0.5, h * 0.76);
  hoodGrad.addColorStop(0, carColor);
  hoodGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = hoodGrad;
  ctx.beginPath();
  ctx.moveTo(w * 0.26, h * 0.76);
  ctx.lineTo(w * 0.37, h * 0.63);
  ctx.lineTo(w * 0.63, h * 0.63);
  ctx.lineTo(w * 0.74, h * 0.76);
  ctx.closePath();
  ctx.fill();

  // बोनट की स्पोर्ट्स लाइन्स
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(w * 0.41, h * 0.63); ctx.lineTo(w * 0.36, h * 0.75); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w * 0.59, h * 0.63); ctx.lineTo(w * 0.64, h * 0.75); ctx.stroke();

  // 3. मुख्य डैशबोर्ड (निचले हिस्से में ताकि बटन ऊपर साफ़ दिखें)
  const dashGrad = ctx.createLinearGradient(0, h * 0.72, 0, h);
  dashGrad.addColorStop(0, '#1e293b');
  dashGrad.addColorStop(0.3, '#0f172a');
  dashGrad.addColorStop(1, '#050811');
  ctx.fillStyle = dashGrad;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.78);
  ctx.quadraticCurveTo(w * 0.5, h * 0.69, w, h * 0.78);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  // डैशबोर्ड की चमकती नियॉन पट्टी
  ctx.strokeStyle = (typeof isNitro !== 'undefined' && isNitro) ? '#38bdf8' : '#ef4444';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.78);
  ctx.quadraticCurveTo(w * 0.5, h * 0.695, w, h * 0.78);
  ctx.stroke();

  // 4. बीच में डिजिटल स्पीड और गियर डिस्प्ले (Instrument Cluster)
  const cx = w * 0.5, meterY = h * 0.77;
  ctx.fillStyle = '#020617';
  ctx.beginPath(); ctx.roundRect(cx - 56, meterY - 22, 112, 40, 9); ctx.fill();
  ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.5; ctx.stroke();

  ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(kmh + ' KM/H', cx, meterY - 2);
  ctx.fillStyle = '#facc15'; ctx.font = 'bold 9px sans-serif';
  ctx.fillText(model.toUpperCase() + ' • G' + Math.min(6, Math.max(1, Math.ceil(kmh / 55))), cx, meterY + 12);

  // 5. बीच में घूमता हुआ स्पोर्ट्स स्टीयरिंग व्हील (Center Steering Wheel)
  const swY = h * 0.89, swR = Math.min(68, w * 0.11);
  ctx.save();
  ctx.translate(cx, swY);
  ctx.rotate(steerAngle);

  ctx.strokeStyle = '#090d16'; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.arc(0, 0, swR, 0, Math.PI * 2); ctx.stroke();

  ctx.strokeStyle = '#334155'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(0, 0, swR, 0, Math.PI * 2); ctx.stroke();

  // लाल रेसिंग टॉप स्ट्रिप
  ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(0, 0, swR, -Math.PI / 2 - 0.15, -Math.PI / 2 + 0.15); ctx.stroke();

  // स्टीयरिंग स्पोक्स और हब
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-swR + 5, -5, (swR - 5) * 2, 10);
  ctx.fillRect(-6, 0, 12, swR - 5);

  ctx.fillStyle = '#0f172a';
  ctx.beginPath(); ctx.arc(0, 0, swR * 0.34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.stroke();

  ctx.fillStyle = '#facc15'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('GT', 0, 3);

  ctx.restore();
  ctx.restore();
};
// बाहर की स्क्रीन से '🎥' कैमरा बटन हटाना (यह अब सिर्फ़ ⚙️ सेटिंग्स के अंदर ही रहेगा)
const outerCamBtn = document.getElementById('cam-view-btn');
if (outerCamBtn) outerCamBtn.remove();
// सेटिंग्स पैनल को छोटा (Compact) और पारदर्शी बनाना ताकि पीछे का गेम साफ़ दिखे
(function makeSettingsCompactAndClear() {
  const sModal = document.getElementById('settings-modal');
  if (!sModal) return;

  // पीछे का अंधेरा कम करना ताकि गेम साफ़ दिखता रहे
  sModal.style.background = 'rgba(10, 15, 25, 0.35)';
  sModal.style.backdropFilter = 'blur(2px)';

  const card = sModal.querySelector('div');
  if (!card) return;

  Object.assign(card.style, {
    maxWidth: '305px',
    padding: '14px 16px',
    borderRadius: '14px',
    background: 'rgba(15, 23, 42, 0.88)',
    maxHeight: '86vh',
    overflowY: 'auto'
  });

  const h2 = card.querySelector('h2');
  if (h2) {
    h2.style.fontSize = '1.2rem';
    h2.style.marginBottom = '10px';
  }

  // अंदर के सभी सेक्शन और बटनों को कॉम्पैक्ट करना
  ['map-settings-box', 'music-settings-box', 'cam-settings-box', 'siren-settings-box'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.marginBottom = '9px';
  });

  card.querySelectorAll('button').forEach(btn => {
    btn.style.padding = '6px 6px';
    btn.style.fontSize = '0.78rem';
    btn.style.borderRadius = '7px';
  });
})();
// पुल के ऊपर लगे सस्पेंशन तारों (Wires) और टावरों को पूरा (बिना आधे कटे) दिखाना
const envFixBridgeWiresFull = drawEnv;
drawEnv = function(w, hor, cycle) {
  envFixBridgeWiresFull(w, hor, cycle);

  const biome = (typeof getCurrentBiome === 'function') ? getCurrentBiome() : ((cycle >= 300 && cycle < 600) ? 'bridge' : 'other');
  const isBridgeActive = (biome === 'bridge') || (biome === 'classic' && (Math.floor(score) % 900) >= 300 && (Math.floor(score) % 900) < 600);

  if (isBridgeActive) {
    [-9.45, 9.45].forEach(rx => {
      for (let z1 = -bridgeZ - 30; z1 < 155; z1 += 30) {
        if (z1 >= 1) {
          poly([[rx - 0.35, 0, z1], [rx + 0.35, 0, z1], [rx + 0.25, 11.5, z1], [rx - 0.25, 11.5, z1]], '#ea580c');
          poly([[rx - 0.42, 11.2, z1 - 0.3], [rx + 0.42, 11.2, z1 - 0.3], [rx + 0.42, 11.8, z1 + 0.3], [rx - 0.42, 11.8, z1 + 0.3]], '#facc15');
        }
        // तार को कार के बिल्कुल पास (z = 0.5) से लेकर अगले टावर तक पूरा खींचना ताकि कहीं से न कटे
        ctx.save();
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        let started = false;
        for (let step = 0; step <= 16; step++) {
          const t = step / 16, cz = z1 + t * 30;
          if (cz < 0.5) continue;
          const cy = 1.6 + 9.6 * Math.pow(2 * t - 1, 2);
          const pt = proj(rx, cy, cz);
          if (!started) { ctx.moveTo(pt.x, pt.y); started = true; }
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
        ctx.restore();
      }
    });
  }
};
// रात (Night) और बारिश (Rain) के आसमान के ऊपर भी पुल के पूरे टावर और तार दिखाना (ताकि बीच से न कटें)
const loopBridgeOverSky = loop;
loop = function() {
  loopBridgeOverSky();
  if (!active) return;

  const biome = (typeof getCurrentBiome === 'function') ? getCurrentBiome() : 'classic';
  const cVal = Math.floor(score) % 900;
  const isBridgeActive = (biome === 'bridge') || (biome === 'classic' && cVal >= 300 && cVal < 600);

  if (isBridgeActive) {
    [-9.45, 9.45].forEach(rx => {
      for (let z1 = -bridgeZ - 30; z1 < 155; z1 += 30) {
        if (z1 >= 1) {
          poly([[rx - 0.35, 0, z1], [rx + 0.35, 0, z1], [rx + 0.25, 11.5, z1], [rx - 0.25, 11.5, z1]], '#ea580c');
          poly([[rx - 0.42, 11.2, z1 - 0.3], [rx + 0.42, 11.2, z1 - 0.3], [rx + 0.42, 11.8, z1 + 0.3], [rx - 0.42, 11.8, z1 + 0.3]], '#facc15');
        }
        ctx.save();
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        let started = false;
        for (let step = 0; step <= 16; step++) {
          const t = step / 16, cz = z1 + t * 30;
          if (cz < 0.5) continue;
          const cy = 1.6 + 9.6 * Math.pow(2 * t - 1, 2);
          const pt = proj(rx, cy, cz);
          if (!started) { ctx.moveTo(pt.x, pt.y); started = true; }
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
        ctx.restore();
      }
    });
  }
};
// ==========================================
// 1. ट्रैफिक 1-vs-1 रेस मोड (4 प्रकार की रेस + प्रतिद्वंद्वी कार सिस्टम)
// ==========================================
let isTrafficRaceMode = false, selectedRaceType = 0;
let raceDistTotal = 1000, playerRaceDist = 0, rivalRaceDist = 0;
let rivalCarX = 3.0, rivalCarZ = 14, rivalCarModel = 'lambo', rivalCarColor = '#ef4444';
let raceFinishedFlag = false, raceResultBannerTimer = 0, raceResultText = '', raceResultWin = false;

const RACE_MODES_LIST = [
  { id: 0, name: '⚡ 1. स्प्रिंट रेस (1000m)', dist: 1000, rivalBaseKmh: 215, reward: 300, model: 'mustang', col: '#3b82f6' },
  { id: 1, name: '🛣️ 2. हाईवे चैलेंज (2500m)', dist: 2500, rivalBaseKmh: 255, reward: 650, model: 'lambo', col: '#eab308' },
  { id: 2, name: '👑 3. चैंपियनशिप (4500m)', dist: 4500, rivalBaseKmh: 295, reward: 1200, model: 'ferrari', col: '#ef4444' },
  { id: 3, name: '🔥 4. टर्बो बॉस रेस (3000m)', dist: 3000, rivalBaseKmh: 345, reward: 1800, model: 'bugatti', col: '#9333ea' }
];

// मुख्य मेन्यू और ⚙️ सेटिंग्स में '🏁 1v1 रेस मोड' बटन जोड़ना
(function initRaceModeUI() {
  const startBtn = document.getElementById('start');
  if (startBtn && !document.getElementById('open-race-modal-btn')) {
    const rBtn = document.createElement('button');
    rBtn.id = 'open-race-modal-btn';
    rBtn.innerText = '🏁 1v1 ट्रैफिक रेस (Race Mode)';
    Object.assign(rBtn.style, {
      padding: '12px 24px', fontSize: '1.05rem', background: 'linear-gradient(135deg, #ef4444, #b91c1c)',
      color: '#fff', border: '2px solid #fca5a5', borderRadius: '8px', fontWeight: 'bold',
      cursor: 'pointer', boxShadow: '0 4px 15px rgba(239, 68, 68, 0.45)'
    });
    rBtn.onclick = openRaceModeSelector;
    startBtn.parentNode.insertBefore(rBtn, startBtn.nextSibling);
  }

  // ⚙️ सेटिंग्स में भी '🏁 1v1 रेस मोड' खोलने का बटन जोड़ना
  const sModal = document.getElementById('settings-modal');
  if (sModal && !document.getElementById('race-settings-btn')) {
    const card = sModal.querySelector('div');
    if (card) {
      const rb = document.createElement('button');
      rb.id = 'race-settings-btn';
      rb.innerText = '🏁 1v1 ट्रैफिक रेस चुनें (Win Coins)';
      Object.assign(rb.style, {
        width: '100%', padding: '7px', marginBottom: '9px', borderRadius: '7px',
        border: '1.5px solid #ef4444', background: '#7f1d1d', color: '#fff',
        fontSize: '0.8rem', fontWeight: 'bold', cursor: 'pointer'
      });
      rb.onclick = () => { closeSettingsModal(); openRaceModeSelector(); };
      card.insertBefore(rb, card.lastElementChild);
    }
  }

  // रेस टाइप चुनने का पॉपअप कार्ड बनाना
  if (!document.getElementById('race-select-modal')) {
    const rm = document.createElement('div');
    rm.id = 'race-select-modal';
    Object.assign(rm.style, {
      position: 'fixed', inset: '0', background: 'rgba(8, 12, 22, 0.88)',
      zIndex: '999', display: 'none', alignItems: 'center', justifyContent: 'center',
      fontFamily: 'sans-serif', color: '#fff', padding: '14px'
    });
    rm.innerHTML = `
      <div style="background:#0f172a; border:2px solid #ef4444; border-radius:16px; padding:18px; max-width:360px; width:100%; text-align:center;">
        <h2 style="color:#facc15; font-size:1.35rem; margin:0 0 6px 0;">🏁 1-vs-1 ट्रैफिक रेस चुनें</h2>
        <p style="color:#94a3b8; font-size:0.82rem; margin:0 0 12px 0;">ट्रैफिक में दूसरी कार को हराएं और कॉइन्स जीतें!</p>
        <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:14px;">
          ${RACE_MODES_LIST.map(r => `
            <button onclick="launchTrafficRace(${r.id})" style="display:flex; justify-content:space-between; align-items:center; padding:10px 12px; background:#1e293b; border:1.5px solid #38bdf8; border-radius:10px; color:#fff; cursor:pointer; text-align:left;">
              <div>
                <div style="font-weight:bold; font-size:0.9rem; color:#f8fafc;">${r.name}</div>
                <div style="font-size:0.75rem; color:#94a3b8;">प्रतिद्वंद्वी स्पीड: ~${r.rivalBaseKmh} km/h</div>
              </div>
              <span style="background:#facc15; color:#0f172a; font-weight:bold; font-size:0.82rem; padding:4px 8px; border-radius:6px;">+${r.reward} 🪙</span>
            </button>
          `).join('')}
        </div>
        <button onclick="document.getElementById('race-select-modal').style.display='none';" style="width:100%; padding:9px; background:#475569; color:#fff; border:none; border-radius:8px; font-weight:bold; cursor:pointer;">✖ वापस जाएं</button>
      </div>
    `;
    document.body.appendChild(rm);
  }
})();

function openRaceModeSelector() {
  document.getElementById('race-select-modal').style.display = 'flex';
}

function launchTrafficRace(typeId) {
  document.getElementById('race-select-modal').style.display = 'none';
  const rInfo = RACE_MODES_LIST[typeId] || RACE_MODES_LIST.at(0);
  selectedRaceType = typeId;
  isTrafficRaceMode = true;
  raceDistTotal = rInfo.dist;
  playerRaceDist = 0;
  rivalRaceDist = 8; // प्रतिद्वंद्वी कार थोड़ा आगे से शुरू होगी
  rivalCarX = (px < 0) ? 2.8 : -2.8;
  rivalCarZ = 15.8;
  rivalCarModel = rInfo.model;
  rivalCarColor = rInfo.col;
  raceFinishedFlag = false;
  raceResultBannerTimer = 0;

  // वन-वे ट्रैफिक मोड सेट करना ताकि दोनों रेसिंग कारें एक ही दिशा में दौड़ें
  const modeSel = document.getElementById('mode');
  if (modeSel && modeSel.value === 'free') modeSel.value = 'oneway';

  startGame();
}
// ==========================================
// 2. प्रतिद्वंद्वी कार की AI ड्राइविंग, लाइव रेस बार और जीत का इनाम
// ==========================================
function updateAndDrawRivalRace() {
  if (!active || !isTrafficRaceMode) return;

  const rInfo = RACE_MODES_LIST[selectedRaceType] || RACE_MODES_LIST.at(0);
  const kmh = speed * 110;

  if (!raceFinishedFlag) {
    // 1. दूरी अपडेट करना
    playerRaceDist += (kmh / 180);

    // प्रतिद्वंद्वी कार की रबर-बैंड AI स्पीड (ताकि रेस हमेशा रोमांचक बनी रहे)
    let rivalTargetKmh = rInfo.rivalBaseKmh;
    const gap = playerRaceDist - rivalRaceDist;
    if (gap > 60) rivalTargetKmh += 28;       // अगर आप बहुत आगे हैं तो प्रतिद्वंद्वी नाइट्रो लगाएगा
    else if (gap < -60) rivalTargetKmh -= 22; // अगर प्रतिद्वंद्वी बहुत आगे है तो थोड़ा धीमा होगा

    rivalRaceDist += (rivalTargetKmh / 180);

    // 2. प्रतिद्वंद्वी कार का ट्रैफिक से बचना (Smart Lane Switching)
    const mode = document.getElementById('mode')?.value || 'oneway';
    const minLane = -6.8, maxLane = (mode === 'twoway') ? -1.6 : 6.8;
    let desiredX = rivalCarX;

    if (typeof traffic !== 'undefined') {
      const ahead = traffic.find(t => Math.abs(t.x - rivalCarX) < 2.2 && t.z > rivalCarZ && t.z < rivalCarZ + 38);
      if (ahead) {
        if (rivalCarX + 3.2 <= maxLane && Math.abs((rivalCarX + 3.2) - px) > 2.2) desiredX = rivalCarX + 3.2;
        else if (rivalCarX - 3.2 >= minLane && Math.abs((rivalCarX - 3.2) - px) > 2.2) desiredX = rivalCarX - 3.2;
      }
    }
    rivalCarX += (desiredX - rivalCarX) * 0.06;

    // 3. स्क्रीन पर प्रतिद्वंद्वी कार की Z-पोज़िशन निकालना और उसे बनाना
    rivalCarZ = 7.8 + (rivalRaceDist - playerRaceDist) * 1.15;

    if (rivalCarZ >= 4 && rivalCarZ <= 155) {
      const p = proj(rivalCarX, 0, rivalCarZ), pT = proj(rivalCarX, 1.35, rivalCarZ);
      const ch = Math.abs(p.y - pT.y), cw = ch * 1.65;

      if (cw >= 5 && typeof drawPlayerCarStyled === 'function') {
        const savedM = garageData.selectedCar, savedP = garageData.paint, savedS = garageData.spoiler;
        garageData.selectedCar = rivalCarModel;
        garageData.paint = rivalCarColor;
        garageData.spoiler = true;
        drawPlayerCarStyled(ctx, p.x, p.y, cw, ch, 0, Date.now() * 0.02);
        garageData.selectedCar = savedM;
        garageData.paint = savedP;
        garageData.spoiler = savedS;

        // प्रतिद्वंद्वी कार के ऊपर '🏁 RIVAL' टैग दिखाना
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.beginPath(); ctx.roundRect(p.x - 28, pT.y - 22, 56, 16, 5); ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🏁 RIVAL', p.x, pT.y - 10);
        ctx.restore();
      }
    }

    // 4. फिनिश लाइन पार करने की जाँच (जीत या हार)
    if (playerRaceDist >= raceDistTotal || rivalRaceDist >= raceDistTotal) {
      raceFinishedFlag = true;
      raceResultWin = (playerRaceDist >= rivalRaceDist);
      raceResultBannerTimer = 180;

      if (raceResultWin) {
        totalCoins += rInfo.reward;
        localStorage.setItem('carRaceTotalCoins', totalCoins);
        const cVal = document.getElementById('coin-val');
        if (cVal) cVal.innerText = totalCoins;
        raceResultText = `🏆 आप रेस जीत गए! +${rInfo.reward} 🪙 मिले!`;
        if (typeof playTaskCompleteSound === 'function') playTaskCompleteSound();
      } else {
        raceResultText = `❌ प्रतिद्वंद्वी आगे निकल गया! फिर से कोशिश करें`;
      }
    }
  }

  // 5. स्क्रीन पर ऊपर लाइव रेस प्रोग्रेस बार और रैंक (1st / 2nd) दिखाना
  const barW = Math.min(340, canvas.width - 40), barX = (canvas.width - barW) / 2, barY = 58;
  const pPct = Math.min(1, Math.max(0, playerRaceDist / raceDistTotal));
  const rPct = Math.min(1, Math.max(0, rivalRaceDist / raceDistTotal));
  const isFirst = (playerRaceDist >= rivalRaceDist);

  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(barX, barY, barW, 34, 10); ctx.fill(); ctx.stroke();

  // ट्रैक लाइन
  const trackX = barX + 14, trackW = barW - 28, trackY = barY + 22;
  ctx.fillStyle = '#334155';
  ctx.fillRect(trackX, trackY, trackW, 5);

  // प्रतिद्वंद्वी बिंदु (लाल) और प्लेयर बिंदु (हरा)
  ctx.fillStyle = '#ef4444';
  ctx.beginPath(); ctx.arc(trackX + rPct * trackW, trackY + 2.5, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#22c55e';
  ctx.beginPath(); ctx.arc(trackX + pPct * trackW, trackY + 2.5, 6, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = isFirst ? '#22c55e' : '#ef4444';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(isFirst ? '🥇 1st (YOU)' : '🥈 2nd (YOU)', barX + 12, barY + 14);

  ctx.fillStyle = '#facc15';
  ctx.textAlign = 'right';
  ctx.fillText(`🏁 ${Math.max(0, Math.round(raceDistTotal - playerRaceDist))}m बाकी`, barX + barW - 12, barY + 14);
  ctx.restore();

  // 6. जीत/हार का बड़ा बैनर दिखाना
  if (raceResultBannerTimer > 0) {
    raceResultBannerTimer--;
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.strokeStyle = raceResultWin ? '#22c55e' : '#ef4444';
    ctx.lineWidth = 3;
    const bw = 340, bh = 62, bx = (canvas.width - bw) / 2, by = canvas.height * 0.32;
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 14); ctx.fill(); ctx.stroke();

    ctx.fillStyle = raceResultWin ? '#facc15' : '#fca5a5';
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(raceResultText, canvas.width / 2, by + 37);
    ctx.restore();

    if (raceResultBannerTimer === 1) {
      isTrafficRaceMode = false;
      resetMenu();
    }
  }
}

// सामान्य 'रेस शुरू करें' दबाने पर रेस मोड को सामान्य रखना
const origStartNormalRace = startGame;
startGame = function() {
  if (!isTrafficRaceMode) {
    raceFinishedFlag = false;
  }
  origStartNormalRace();
};

const origResetRaceMode = resetMenu;
resetMenu = function() {
  isTrafficRaceMode = false;
  origResetRaceMode();
};

const loopWith1v1Race = loop;
loop = function() {
  loopWith1v1Race();
  if (active && isTrafficRaceMode) {
    updateAndDrawRivalRace();
  }
};

window.openRaceModeSelector = openRaceModeSelector;
window.launchTrafficRace = launchTrafficRace;
// ==========================================
// 1. 🏅 ड्राइवर रैंक बैज और ⛈️ आंधी-तूफ़ान (Thunderstorm & Lightning)
// ==========================================
let lightningFlashAlpha = 0, lightningBoltX = 0, stormWindForce = 0;

function getDriverRankBadge() {
  const pts = (typeof highScore !== 'undefined' ? highScore : 0) + (typeof totalCoins !== 'undefined' ? totalCoins : 0);
  if (pts >= 10000) return { title: '👑 हाईवे किंग', col: '#facc15' };
  if (pts >= 5000)  return { title: '🔥 स्पीड मास्टर', col: '#f97316' };
  if (pts >= 2000)  return { title: '🏎️ प्रो रेसर', col: '#38bdf8' };
  return { title: '🔰 स्टार्टर', col: '#4ade80' };
}

// ऊपर HUD में ड्राइवर रैंक बैज और ⚙️ सेटिंग्स में '⛈️ तूफ़ान' मौसम जोड़ना
(function initRankAndStormUI() {
  const pill = document.querySelector('#hud .pill');
  if (pill && !document.getElementById('rank-badge-box')) {
    const rSpan = document.createElement('span');
    rSpan.id = 'rank-badge-box';
    const rk = getDriverRankBadge();
    rSpan.innerHTML = ` &nbsp;|&nbsp; <b id="rank-badge-val" style="color:${rk.col};">${rk.title}</b>`;
    pill.appendChild(rSpan);
  }

  // ⚙️ सेटिंग्स में '⛈️ तूफ़ान' बटन जोड़ना
  const wDayBtn = document.getElementById('w-day');
  if (wDayBtn && wDayBtn.parentNode && !document.getElementById('w-storm')) {
    const stBtn = document.createElement('button');
    stBtn.id = 'w-storm';
    stBtn.innerText = '⛈️ तूफ़ान';
    Object.assign(stBtn.style, {
      flex: '1', padding: '6px 4px', borderRadius: '7px', border: '2px solid #a855f7',
      background: '#1e293b', color: '#fff', fontSize: '0.78rem', fontWeight: 'bold', cursor: 'pointer'
    });
    stBtn.onclick = () => setWeather('storm');
    wDayBtn.parentNode.appendChild(stBtn);
  }
})();

// setWeather को अपडेट करना ताकि 'storm' बटन भी हाइलाइट हो
const origSetWeatherForStorm = setWeather;
setWeather = function(mode) {
  origSetWeatherForStorm(mode);
  const stBtn = document.getElementById('w-storm');
  if (stBtn) {
    stBtn.style.background = (mode === 'storm') ? '#a855f7' : '#1e293b';
    stBtn.style.color = '#ffffff';
  }
};

// बादलों की असली गड़गड़ाहट (Thunder Sound)
function playThunderSound() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const tCtx = new AC(), now = tCtx.currentTime;
    const bufSize = tCtx.sampleRate * 1.1;
    const buf = tCtx.createBuffer(1, bufSize, tCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (tCtx.sampleRate * 0.35));
    }
    const src = tCtx.createBufferSource();
    src.buffer = buf;
    const lp = tCtx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 190;
    const g = tCtx.createGain();
    g.gain.setValueAtTime(0.45, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
    src.connect(lp); lp.connect(g); g.connect(tCtx.destination);
    src.start(now);
    setTimeout(() => { if (tCtx.state !== 'closed') tCtx.close(); }, 1250);
  } catch (e) {}
}

// तूफ़ान का आसमान और बिजली चमकना
const envWithStorm = drawEnv;
drawEnv = function(w, hor, cycle) {
  envWithStorm(w, hor, cycle);
  if (weatherMode === 'storm') {
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(0, 0, w, hor);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.fillRect(0, hor, w, canvas.height - hor);

    // अचानक बिजली कड़कना (Lightning Bolt)
    if (Math.random() < 0.008 && lightningFlashAlpha <= 0) {
      lightningFlashAlpha = 0.65;
      lightningBoltX = w * (0.15 + Math.random() * 0.7);
      playThunderSound();
    }
    if (lightningFlashAlpha > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(254, 249, 195, ${Math.min(1, lightningFlashAlpha * 1.6)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      let lx = lightningBoltX, ly = 0;
      ctx.moveTo(lx, ly);
      while (ly < hor) {
        lx += (Math.random() - 0.5) * 32;
        ly += 18;
        ctx.lineTo(lx, ly);
      }
      ctx.stroke();
      ctx.restore();
    }
  }
};
// ==========================================
// 2. 🔥 हाईवे स्टंट जंप रैंप (Jump Ramps & Air Stunt Bonus)
// ==========================================
let stuntRamps = [], playerJumpY = 0, playerJumpVy = 0, isAirborne = false;
let stuntBannerTimer = 0, stuntBannerText = '';

function updateAndDrawJumpRamps() {
  if (!active) return;

  // रैंप बनाना (अधिक से अधिक 1 रैंप एक समय में)
  if (speed > 0.5 && stuntRamps.length === 0 && Math.random() < 0.008) {
    const lanes = [-5.5, -2.0, 2.0, 5.5];
    stuntRamps.push({ x: lanes[Math.floor(Math.random() * lanes.length)], z: 155, jumped: false });
  }

  for (let i = stuntRamps.length - 1; i >= 0; i--) {
    const r = stuntRamps[i];
    r.z -= speed;
    if (r.z < 2) { stuntRamps.splice(i, 1); continue; }

    // 3D पीला-नीला चमकता हुआ स्टंट रैंप बनाना
    const hw = 1.45, len = 6.5, rh = 1.15;
    poly([[r.x - hw, 0.02, r.z], [r.x + hw, 0.02, r.z], [r.x + hw, rh, r.z + len], [r.x - hw, rh, r.z + len]], '#facc15');
    poly([[r.x - hw * 0.7, 0.04, r.z + 0.5], [r.x + hw * 0.7, 0.04, r.z + 0.5], [r.x + hw * 0.7, rh + 0.02, r.z + len], [r.x - hw * 0.7, rh + 0.02, r.z + len]], '#0284c7');

    // रैंप पर कार चढ़ने की जाँच
    if (!r.jumped && !isAirborne && r.z < 9.5 && r.z > 5.5 && Math.abs(px - r.x) < 1.75 && speed > 0.85) {
      r.jumped = true;
      isAirborne = true;
      playerJumpVy = 0.24 + Math.min(0.14, speed * 0.06); // कार हवा में उछलेगी!
    }
  }

  // हवा में उछलने और सुरक्षित उतरने की फिजिक्स
  if (isAirborne) {
    playerJumpY += playerJumpVy;
    playerJumpVy -= 0.011; // गुरुत्वाकर्षण (Gravity)

    if (playerJumpY <= 0) {
      playerJumpY = 0;
      playerJumpVy = 0;
      isAirborne = false;

      // सुरक्षित उतरने पर +100 कॉइन्स स्टंट इनाम!
      totalCoins += 100;
      score += 50;
      localStorage.setItem('carRaceTotalCoins', totalCoins);
      const cVal = document.getElementById('coin-val');
      if (cVal) cVal.innerText = totalCoins;

      stuntBannerText = (lang === 'hi') ? '🔥 एयर स्टंट पूरा! +100 🪙' : '🔥 AIR STUNT! +100 🪙';
      stuntBannerTimer = 85;
      if (typeof playTaskCompleteSound === 'function') playTaskCompleteSound();
    }
  }

  if (stuntBannerTimer > 0) {
    stuntBannerTimer--;
    ctx.save();
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#facc15';
    ctx.shadowColor = '#ea580c';
    ctx.shadowBlur = 12;
    ctx.fillText(stuntBannerText, canvas.width / 2, canvas.height * 0.28);
    ctx.restore();
  }
}

// हवा में उछलने पर कार को ऊपर उठाना और नीचे की गाड़ियों से टक्कर बचाना
const carWithJumpSupport = drawPlayerCarStyled;
drawPlayerCarStyled = function(targetCtx, cx, cy, cw, ch, turn, wA) {
  if (targetCtx === ctx && active && playerJumpY > 0) {
    // ज़मीन पर परछाई
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 2, cw * 0.45, ch * 0.10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // कार को हवा में ऊपर उठाना
    carWithJumpSupport(targetCtx, cx, cy - playerJumpY * 42, cw * (1 + playerJumpY * 0.05), ch * (1 + playerJumpY * 0.05), turn, wA);
    return;
  }
  carWithJumpSupport(targetCtx, cx, cy, cw, ch, turn, wA);
};
// ==========================================
// 3. 🧭 लाइव ट्रैफिक रडार और सभी नए फीचर्स को मुख्य लूप से जोड़ना
// ==========================================
function drawMiniTrafficRadar() {
  const rx = canvas.width - 75, ry = canvas.height - 340, rw = 56, rh = 86;
  ctx.save();

  // रडार स्क्रीन बैकग्राउंड
  ctx.fillStyle = 'rgba(9, 13, 22, 0.85)';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(rx - rw / 2, ry - rh / 2, rw, rh, 10); ctx.fill(); ctx.stroke();

  // रडार ग्रिड लाइनें
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(rx, ry - rh / 2 + 4); ctx.lineTo(rx, ry + rh / 2 - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(rx - rw / 2 + 4, ry + 14); ctx.lineTo(rx + rw / 2 - 4, ry + 14); ctx.stroke();

  // अन्य ट्रैफिक गाड़ियों को रडार पर लाल/पीली बिंदियों के रूप में दिखाना
  if (typeof traffic !== 'undefined') {
    traffic.forEach(t => {
      if (t.z > 2 && t.z < 120) {
        const dotX = rx + (t.x / 8.5) * (rw * 0.42);
        const dotY = (ry + 18) - ((t.z - 7.8) / 115) * (rh * 0.72);
        if (dotY >= ry - rh / 2 + 5 && dotY <= ry + rh / 2 - 5) {
          ctx.fillStyle = (t.z < 35 && Math.abs(t.x - px) < 2.5) ? '#ef4444' : '#facc15';
          ctx.beginPath(); ctx.arc(dotX, dotY, 3, 0, Math.PI * 2); ctx.fill();
        }
      }
    });
  }

  // आपकी कार का हरा त्रिभुज (Player Marker)
  const pDotX = rx + (px / 8.5) * (rw * 0.42);
  const pDotY = ry + 18;
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.moveTo(pDotX, pDotY - 5);
  ctx.lineTo(pDotX - 4, pDotY + 4);
  ctx.lineTo(pDotX + 4, pDotY + 4);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#94a3b8'; ctx.font = 'bold 7px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('RADAR', rx, ry - rh / 2 + 9);
  ctx.restore();
}

// तूफ़ान की बारिश, बिजली फ्लैश और हवा का असर
const weatherWithStormRain = renderWeatherEffects;
renderWeatherEffects = function() {
  weatherWithStormRain();
  if (weatherMode === 'storm') {
    // तेज़ तूफ़ानी बारिश
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.8)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    rainDrops.forEach(d => {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 6, d.y + d.l + 4);
      d.x -= 4.5;
      d.y += d.s + speed * 5;
      if (d.y > canvas.height) { d.y = -15; d.x = Math.random() * canvas.width; }
      if (d.x < 0) d.x = canvas.width;
    });
    ctx.stroke();

    // आसमान में बिजली चमकने पर पूरी स्क्रीन पर तेज़ फ्लैश
    if (lightningFlashAlpha > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${lightningFlashAlpha})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      lightningFlashAlpha = Math.max(0, lightningFlashAlpha - 0.045);
    }
  }
};

// मुख्य लूप में रैंप, रडार, रैंक अपडेट और तूफ़ान की हल्की हवा जोड़ना
const loopUltimateAll4 = loop;
loop = function() {
  // यदि कार हवा में ऊँची उछली हुई है (playerJumpY > 0.6), तो नीचे की गाड़ियों से टक्कर अस्थायी रूप से टालना
  let savedTraffic = null;
  if (active && isAirborne && playerJumpY > 0.55 && typeof traffic !== 'undefined') {
    savedTraffic = traffic.map(t => t.z);
    traffic.forEach(t => { if (t.z < 12 && t.z > 4) t.z = 999; });
  }

  loopUltimateAll4();

  if (savedTraffic && typeof traffic !== 'undefined') {
    traffic.forEach((t, i) => { if (t.z === 999) t.z = savedTraffic[i]; });
  }

  if (!active) return;

  // 1. जंप रैंप और एयर स्टंट चलाना
  updateAndDrawJumpRamps();

  // 2. लाइव ट्रैफिक रडार बनाना
  drawMiniTrafficRadar();

  // 3. तूफ़ान में हल्की साइड हवा का असर
  if (weatherMode === 'storm' && speed > 0.5) {
    px += Math.sin(Date.now() * 0.003) * 0.018;
    if (px < -7.2) px = -7.2;
    if (px > 7.2) px = 7.2;
  }

  // 4. ऊपर HUD में ड्राइवर रैंक बैज अपडेट करना
  const rkEl = document.getElementById('rank-badge-val');
  if (rkEl) {
    const rk = getDriverRankBadge();
    rkEl.innerText = rk.title;
    rkEl.style.color = rk.col;
  }
};
// ==========================================
// ट्रैफिक रडार को Right से हटाकर Left Side में सेट करना
// ==========================================
drawMiniTrafficRadar = function() {
  // बाईं तरफ़ (Left Side) की नई पोज़िशन (मिशन कार्ड के ठीक नीचे, ताकि स्क्रीन पर कुछ भी न ढके)
  const rx = 43, ry = 195, rw = 56, rh = 86;
  ctx.save();

  // रडार स्क्रीन बैकग्राउंड
  ctx.fillStyle = 'rgba(9, 13, 22, 0.85)';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(rx - rw / 2, ry - rh / 2, rw, rh, 10);
  ctx.fill();
  ctx.stroke();

  // रडार ग्रिड लाइनें
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(rx, ry - rh / 2 + 4); ctx.lineTo(rx, ry + rh / 2 - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(rx - rw / 2 + 4, ry + 14); ctx.lineTo(rx + rw / 2 - 4, ry + 14); ctx.stroke();

  // अन्य ट्रैफिक गाड़ियों को रडार पर लाल/पीली बिंदियों के रूप में दिखाना
  if (typeof traffic !== 'undefined') {
    traffic.forEach(t => {
      if (t.z > 2 && t.z < 120) {
        const dotX = rx + (t.x / 8.5) * (rw * 0.42);
        const dotY = (ry + 18) - ((t.z - 7.8) / 115) * (rh * 0.72);
        if (dotY >= ry - rh / 2 + 5 && dotY <= ry + rh / 2 - 5) {
          ctx.fillStyle = (t.z < 35 && Math.abs(t.x - px) < 2.5) ? '#ef4444' : '#facc15';
          ctx.beginPath();
          ctx.arc(dotX, dotY, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });
  }

  // आपकी कार का हरा त्रिभुज (Player Marker)
  const pDotX = rx + (px / 8.5) * (rw * 0.42);
  const pDotY = ry + 18;
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.moveTo(pDotX, pDotY - 5);
  ctx.lineTo(pDotX - 4, pDotY + 4);
  ctx.lineTo(pDotX + 4, pDotY + 4);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 7px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RADAR', rx, ry - rh / 2 + 9);
  ctx.restore();
};
// ==========================================
// 1. सटकर निकलने (Near Miss) का पॉपअप कार से हटाकर ऊपर फिक्स करना
// ==========================================
checkNearMissAndOvertakes = function() {
  if (!active || typeof traffic === 'undefined') return;
  const kmh = Math.floor(speed * 110);

  traffic.forEach(t => {
    if (!t.passedFlag && t.z < 6.2 && t.z > 4.0) {
      t.passedFlag = true;
      overtakeCount++;

      const dist = Math.abs(px - t.x);
      if (kmh >= 100 && dist >= 1.75 && dist <= 2.68) {
        nearMissCount++;
        const bonus = (kmh >= 200) ? 25 : 15;
        totalCoins += bonus;
        score += 30;
        localStorage.setItem('carRaceTotalCoins', totalCoins);
        const cVal = document.getElementById('coin-val');
        if (cVal) cVal.innerText = totalCoins;

        nearMissPopupText = (lang === 'hi')
          ? `⚡ सटकर निकले! +${bonus} 🪙`
          : `⚡ NEAR MISS! +${bonus} 🪙`;
        nearMissPopupTimer = 65;
        if (typeof playNearMissSound === 'function') playNearMissSound();
      }
    }
  });

  // कार के ऊपर से हटाकर स्क्रीन के ऊपरी हिस्से (y = 96) में एक जगह फिक्स छोटा बैज
  if (nearMissPopupTimer > 0) {
    nearMissPopupTimer--;
    ctx.save();
    const bw = 185, bh = 28;
    const bx = (canvas.width - bw) / 2;
    const by = 96; // ऊपर फिक्स पोज़िशन (कार के रास्ते से बिल्कुल दूर)

    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(nearMissPopupText, canvas.width / 2, by + 18);
    ctx.restore();
  }
};

// ==========================================
// 2. टास्क पूरा होने का पॉपअप नए छोटे और प्रीमियम डिज़ाइन में बनाना
// ==========================================
updateAndDrawTasks = function() {
  const kmh = Math.floor(speed * 110);
  if (active && kmh >= 180) highSpeedFrames++;

  const task = gameTasks[currentTaskIdx % gameTasks.length];
  const cycleNum = Math.floor(currentTaskIdx / gameTasks.length);
  const targetVal = Math.round(task.target * (1 + cycleNum * 0.5));
  const rewardVal = Math.round(task.reward * (1 + cycleNum * 0.25));

  const card = document.getElementById('task-card');
  const isMenu = !document.getElementById('menu').classList.contains('hide');
  if (card) card.style.display = isMenu ? 'none' : 'block';
  if (isMenu) return;

  let prog = 0;
  if (task.type === 'speed') prog = kmh;
  else if (task.type === 'horn') prog = hornCount;
  else if (task.type === 'nitro') prog = nitroUsedFrames;
  else if (task.type === 'score') prog = Math.floor(score);
  else if (task.type === 'weather') prog = (weatherMode === 'night' || weatherMode === 'rain' || weatherMode === 'storm') ? 1 : 0;
  else if (task.type === 'nearmiss') prog = nearMissCount;
  else if (task.type === 'overtake') prog = overtakeCount;
  else if (task.type === 'holdspeed') prog = highSpeedFrames;

  const pct = Math.min(100, (prog / targetVal) * 100);
  const isHi = (lang === 'hi');
  document.getElementById('tk-lbl').innerText = (isHi ? '🎯 मिशन #' : '🎯 Task #') + (currentTaskIdx + 1);
  document.getElementById('tk-rew').innerText = '+' + rewardVal + ' 🪙';
  document.getElementById('tk-desc').innerText = isHi ? task.titleHi : task.titleEn;
  document.getElementById('tk-bar').style.width = pct + '%';

  if (prog >= targetVal) {
    totalCoins += rewardVal;
    localStorage.setItem('carRaceTotalCoins', totalCoins);
    const cVal = document.getElementById('coin-val');
    if (cVal) cVal.innerText = totalCoins;

    taskPopupText = isHi ? `🏆 मिशन पूरा! +${rewardVal} 🪙` : `🏆 Task Done! +${rewardVal} 🪙`;
    taskPopupTimer = 130;
    if (typeof playTaskCompleteSound === 'function') playTaskCompleteSound();

    currentTaskIdx++;
    localStorage.setItem('carRaceTaskIdx', currentTaskIdx);
    hornCount = 0;
    nitroUsedFrames = 0;
    nearMissCount = 0;
    overtakeCount = 0;
    highSpeedFrames = 0;
  }

  // नया छोटा, स्लीक और प्रीमियम पॉपअप डिज़ाइन (ऊपर फिक्स)
  if (taskPopupTimer > 0) {
    taskPopupTimer--;
    ctx.save();
    const bw = 225, bh = 32;
    const bx = (canvas.width - bw) / 2;
    const by = 58; // सबसे ऊपर HUD के ठीक नीचे, कार के ऊपर से बिल्कुल दूर

    // ग्रेडिएंट बैकग्राउंड और गोल्डन बॉर्डर
    const grad = ctx.createLinearGradient(bx, by, bx + bw, by);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.94)');
    grad.addColorStop(0.5, 'rgba(30, 41, 59, 0.96)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0.94)');

    ctx.fillStyle = grad;
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 16);
    ctx.fill();
    ctx.stroke();

    // बाईं तरफ़ छोटा हरा टिक बैज
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(bx + 16, by + bh / 2, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#052e16';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✓', bx + 16, by + bh / 2 + 4);

    // छोटा और साफ़ टेक्स्ट
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(taskPopupText, canvas.width / 2 + 8, by + 20);
    ctx.restore();
  }
};
// ==========================================
// सटकर निकलने (Near Miss) पर लिखा हुआ टेक्स्ट हटाकर सिर्फ़ सिक्का (+15 / +25) दिखाना
// ==========================================
checkNearMissAndOvertakes = function() {
  if (!active || typeof traffic === 'undefined') return;
  const kmh = Math.floor(speed * 110);

  traffic.forEach(t => {
    if (!t.passedFlag && t.z < 6.2 && t.z > 4.0) {
      t.passedFlag = true;
      overtakeCount++;

      const dist = Math.abs(px - t.x);
      if (kmh >= 100 && dist >= 1.75 && dist <= 2.68) {
        nearMissCount++;
        const bonus = (kmh >= 200) ? 25 : 15;
        totalCoins += bonus;
        score += 30;
        localStorage.setItem('carRaceTotalCoins', totalCoins);
        const cVal = document.getElementById('coin-val');
        if (cVal) cVal.innerText = totalCoins;

        // सिर्फ़ कॉइन की संख्या सेव करना (कोई टेक्स्ट नहीं)
        nearMissPopupText = `+${bonus}`;
        nearMissPopupTimer = 65;
        if (typeof playNearMissSound === 'function') playNearMissSound();
      }
    }
  });

  // बिना किसी लिखावट के सिर्फ़ छोटा गोल्डन कॉइन और +15 / +25 बैज (ऊपर फिक्स)
  if (nearMissPopupTimer > 0) {
    nearMissPopupTimer--;
    ctx.save();
    const bw = 78, bh = 28;
    const bx = (canvas.width - bw) / 2;
    const by = 96;

    // छोटा डार्क-गोल्डन कैप्सूल
    ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 14);
    ctx.fill();
    ctx.stroke();

    // चमकता हुआ 3D सोने का सिक्का (Coin Icon)
    const cx = bx + 18, cy = by + bh / 2;
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#854d0e';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('₹', cx, cy + 3.5);

    // सिर्फ़ +15 या +25 (कोई शब्द नहीं)
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(nearMissPopupText, bx + 32, by + 19);
    ctx.restore();
  }
};
// ==========================================
// 1. एयर स्टंट (Jump Ramp) पॉपअप को बीच से हटाकर ऊपर छोटा कॉइन बैज बनाना
// ==========================================
updateAndDrawJumpRamps = function() {
  if (!active) return;

  if (speed > 0.5 && stuntRamps.length === 0 && Math.random() < 0.008) {
    const lanes = [-5.5, -2.0, 2.0, 5.5];
    stuntRamps.push({ x: lanes[Math.floor(Math.random() * lanes.length)], z: 155, jumped: false });
  }

  for (let i = stuntRamps.length - 1; i >= 0; i--) {
    const r = stuntRamps[i];
    r.z -= speed;
    if (r.z < 2) { stuntRamps.splice(i, 1); continue; }

    const hw = 1.45, len = 6.5, rh = 1.15;
    poly([[r.x - hw, 0.02, r.z], [r.x + hw, 0.02, r.z], [r.x + hw, rh, r.z + len], [r.x - hw, rh, r.z + len]], '#facc15');
    poly([[r.x - hw * 0.7, 0.04, r.z + 0.5], [r.x + hw * 0.7, 0.04, r.z + 0.5], [r.x + hw * 0.7, rh + 0.02, r.z + len], [r.x - hw * 0.7, rh + 0.02, r.z + len]], '#0284c7');

    if (!r.jumped && !isAirborne && r.z < 9.5 && r.z > 5.5 && Math.abs(px - r.x) < 1.75 && speed > 0.85) {
      r.jumped = true;
      isAirborne = true;
      playerJumpVy = 0.24 + Math.min(0.14, speed * 0.06);
    }
  }

  if (isAirborne) {
    playerJumpY += playerJumpVy;
    playerJumpVy -= 0.011;

    if (playerJumpY <= 0) {
      playerJumpY = 0;
      playerJumpVy = 0;
      isAirborne = false;

      totalCoins += 100;
      score += 50;
      localStorage.setItem('carRaceTotalCoins', totalCoins);
      const cVal = document.getElementById('coin-val');
      if (cVal) cVal.innerText = totalCoins;

      stuntBannerText = '+100';
      stuntBannerTimer = 85;
      if (typeof playTaskCompleteSound === 'function') playTaskCompleteSound();
    }
  }

  // बीच स्क्रीन से हटाकर ऊपर (y = 96) छोटा स्टंट कॉइन बैज
  if (stuntBannerTimer > 0) {
    stuntBannerTimer--;
    ctx.save();
    const bw = 96, bh = 28;
    const bx = (canvas.width - bw) / 2;
    const by = 96;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 14);
    ctx.fill();
    ctx.stroke();

    // छोटा सिक्का आइकन
    const cx = bx + 20, cy = by + bh / 2;
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#854d0e';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🔥', cx, cy + 3.5);

    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(stuntBannerText, bx + 34, by + 19);
    ctx.restore();
  }
};

// ==========================================
// 2. 1v1 रेस जीत/हार बैनर को बीच सड़क से हटाकर ऊपर छोटा कैप्सूल बनाना
// ==========================================
updateAndDrawRivalRace = function() {
  if (!active || !isTrafficRaceMode) return;

  const rInfo = RACE_MODES_LIST[selectedRaceType] || RACE_MODES_LIST[0];
  const kmh = speed * 110;

  if (!raceFinishedFlag) {
    playerRaceDist += (kmh / 180);

    let rivalTargetKmh = rInfo.rivalBaseKmh;
    const gap = playerRaceDist - rivalRaceDist;
    if (gap > 60) rivalTargetKmh += 28;
    else if (gap < -60) rivalTargetKmh -= 22;

    rivalRaceDist += (rivalTargetKmh / 180);

    const mode = document.getElementById('mode')?.value || 'oneway';
    const minLane = -6.8, maxLane = (mode === 'twoway') ? -1.6 : 6.8;
    let desiredX = rivalCarX;

    if (typeof traffic !== 'undefined') {
      const ahead = traffic.find(t => Math.abs(t.x - rivalCarX) < 2.2 && t.z > rivalCarZ && t.z < rivalCarZ + 38);
      if (ahead) {
        if (rivalCarX + 3.2 <= maxLane && Math.abs((rivalCarX + 3.2) - px) > 2.2) desiredX = rivalCarX + 3.2;
        else if (rivalCarX - 3.2 >= minLane && Math.abs((rivalCarX - 3.2) - px) > 2.2) desiredX = rivalCarX - 3.2;
      }
    }
    rivalCarX += (desiredX - rivalCarX) * 0.06;
    rivalCarZ = 7.8 + (rivalRaceDist - playerRaceDist) * 1.15;

    if (rivalCarZ >= 4 && rivalCarZ <= 155) {
      const p = proj(rivalCarX, 0, rivalCarZ), pT = proj(rivalCarX, 1.35, rivalCarZ);
      const ch = Math.abs(p.y - pT.y), cw = ch * 1.65;

      if (cw >= 5 && typeof drawPlayerCarStyled === 'function') {
        const savedM = garageData.selectedCar, savedP = garageData.paint, savedS = garageData.spoiler;
        garageData.selectedCar = rivalCarModel;
        garageData.paint = rivalCarColor;
        garageData.spoiler = true;
        drawPlayerCarStyled(ctx, p.x, p.y, cw, ch, 0, Date.now() * 0.02);
        garageData.selectedCar = savedM;
        garageData.paint = savedP;
        garageData.spoiler = savedS;

        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.beginPath(); ctx.roundRect(p.x - 24, pT.y - 20, 48, 14, 5); ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('RIVAL', p.x, pT.y - 10);
        ctx.restore();
      }
    }

    if (playerRaceDist >= raceDistTotal || rivalRaceDist >= raceDistTotal) {
      raceFinishedFlag = true;
      raceResultWin = (playerRaceDist >= rivalRaceDist);
      raceResultBannerTimer = 150;

      if (raceResultWin) {
        totalCoins += rInfo.reward;
        localStorage.setItem('carRaceTotalCoins', totalCoins);
        const cVal = document.getElementById('coin-val');
        if (cVal) cVal.innerText = totalCoins;
        raceResultText = (lang === 'hi') ? `🏆 जीत! +${rInfo.reward} 🪙` : `🏆 WIN! +${rInfo.reward} 🪙`;
        if (typeof playTaskCompleteSound === 'function') playTaskCompleteSound();
      } else {
        raceResultText = (lang === 'hi') ? `❌ हार गए! फिर कोशिश करें` : `❌ LOST! Try Again`;
      }
    }
  }

  // ऊपर लाइव रेस बार
  const barW = Math.min(300, canvas.width - 40), barX = (canvas.width - barW) / 2, barY = 58;
  const pPct = Math.min(1, Math.max(0, playerRaceDist / raceDistTotal));
  const rPct = Math.min(1, Math.max(0, rivalRaceDist / raceDistTotal));
  const isFirst = (playerRaceDist >= rivalRaceDist);

  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(barX, barY, barW, 30, 9); ctx.fill(); ctx.stroke();

  const trackX = barX + 12, trackW = barW - 24, trackY = barY + 20;
  ctx.fillStyle = '#334155';
  ctx.fillRect(trackX, trackY, trackW, 4);

  ctx.fillStyle = '#ef4444';
  ctx.beginPath(); ctx.arc(trackX + rPct * trackW, trackY + 2, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#22c55e';
  ctx.beginPath(); ctx.arc(trackX + pPct * trackW, trackY + 2, 5.5, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = isFirst ? '#22c55e' : '#ef4444';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(isFirst ? '🥇 1st' : '🥈 2nd', barX + 12, barY + 13);

  ctx.fillStyle = '#facc15';
  ctx.textAlign = 'right';
  ctx.fillText(`🏁 ${Math.max(0, Math.round(raceDistTotal - playerRaceDist))}m`, barX + barW - 12, barY + 13);
  ctx.restore();

  // जीत/हार का छोटा पॉपअप (ऊपर रेस बार के ठीक नीचे, सड़क के बीच से हटाकर)
  if (raceResultBannerTimer > 0) {
    raceResultBannerTimer--;
    ctx.save();
    const bw = 195, bh = 30;
    const bx = (canvas.width - bw) / 2, by = 96;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.strokeStyle = raceResultWin ? '#22c55e' : '#ef4444';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 15); ctx.fill(); ctx.stroke();

    ctx.fillStyle = raceResultWin ? '#facc15' : '#fca5a5';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(raceResultText, canvas.width / 2, by + 19);
    ctx.restore();

    if (raceResultBannerTimer === 1) {
      isTrafficRaceMode = false;
      resetMenu();
    }
  }
};

// ==========================================
// 3. गैराज में ब्राउज़र के सफेद alert() बॉक्स की जगह छोटा स्लीक टोस्ट मैसेज
// ==========================================
function showGarageMiniToast(msg) {
  let toast = document.getElementById('garage-mini-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'garage-mini-toast';
    Object.assign(toast.style, {
      position: 'fixed', top: '16px', left: '50%', transform: 'translateX(-50%)',
      background: 'rgba(15, 23, 42, 0.95)', color: '#facc15', border: '1.5px solid #ef4444',
      padding: '7px 16px', borderRadius: '20px', fontSize: '0.85rem', fontWeight: 'bold',
      zIndex: '1100', boxShadow: '0 4px 12px rgba(0,0,0,0.5)', transition: 'opacity 0.2s'
    });
    document.body.appendChild(toast);
  }
  toast.innerText = msg;
  toast.style.opacity = '1';
  toast.style.display = 'block';
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { toast.style.opacity = '0'; setTimeout(() => toast.style.display = 'none', 200); }, 1800);
}

buyGarageCar = function(id, price) {
  if (totalCoins < price) {
    showGarageMiniToast(lang === 'hi' ? '⚠️ कॉइन्स कम हैं! मिशन से कमाएं' : '⚠️ Not enough coins!');
    return;
  }
  totalCoins -= price;
  localStorage.setItem('carRaceTotalCoins', totalCoins);
  const cVal = document.getElementById('coin-val'); if (cVal) cVal.innerText = totalCoins;
  garageData.unlockedCars.push(id);
  selectGarageCar(id);
  if (typeof playTaskCompleteSound === 'function') playTaskCompleteSound();
};

upgradeCarPart = function(key, price) {
  if (totalCoins < price) {
    showGarageMiniToast(lang === 'hi' ? '⚠️ कॉइन्स कम हैं!' : '⚠️ Not enough coins!');
    return;
  }
  totalCoins -= price;
  localStorage.setItem('carRaceTotalCoins', totalCoins);
  const cVal = document.getElementById('coin-val'); if (cVal) cVal.innerText = totalCoins;
  garageData.upgrades[key] = (garageData.upgrades[key] || 1) + 1;
  saveGarage();
  renderGarageTabContent();
  if (typeof playTaskCompleteSound === 'function') playTaskCompleteSound();
};
// ==========================================
// 100% Error-Free: Real Race Pedal, Brake Pedal, Steer Buttons & NOS Bottle
// ==========================================
function setupRealButtons() {
  var lBtn = document.getElementById('l-btn');
  var rBtn = document.getElementById('r-btn');
  var brk = document.getElementById('brk');
  var gas = document.getElementById('gas');
  var nBtn = document.getElementById('nitro-btn');
  var pedals = document.querySelector('.pedals');

  if (pedals) {
    pedals.style.alignItems = 'flex-end';
    pedals.style.gap = '14px';
  }

  // 1. बाएँ-दाएँ स्टीयरिंग बटन (3D Carbon Look)
  [lBtn, rBtn].forEach(function(btn) {
    if (!btn) return;
    Object.assign(btn.style, {
      background: 'linear-gradient(145deg, #1e293b, #090d16)',
      border: '2px solid #38bdf8',
      borderRadius: '16px',
      color: '#38bdf8',
      fontSize: '1.6rem',
      fontWeight: 'bold',
      boxShadow: '0 6px 14px rgba(0,0,0,0.7), inset 0 2px 3px rgba(255,255,255,0.2)',
      transition: 'transform 0.08s ease'
    });
  });

  // 2. असली चौड़ा ब्रेक पैडल (Metallic & Red Grip Brake Pedal)
  if (brk) {
    brk.textContent = 'BRAKE';
    Object.assign(brk.style, {
      width: '72px',
      height: '76px',
      padding: '0',
      borderRadius: '12px',
      border: '2.5px solid #cbd5e1',
      color: '#ffffff',
      fontSize: '0.78rem',
      fontWeight: '900',
      textShadow: '0 1px 3px #000',
      background: 'repeating-linear-gradient(0deg, #ef4444 0px, #ef4444 8px, #334155 8px, #334155 15px)',
      boxShadow: '0 -6px 0 #475569, 0 6px 12px rgba(0,0,0,0.85)',
      transition: 'transform 0.08s ease'
    });
  }

  // 3. असली लंबा रेस पैडल (Tall Aluminum Racing Gas Pedal)
  if (gas) {
    gas.textContent = 'RACE';
    Object.assign(gas.style, {
      width: '56px',
      height: '98px',
      padding: '0',
      borderRadius: '10px 10px 14px 14px',
      border: '2.5px solid #e2e8f0',
      color: '#ffffff',
      fontSize: '0.78rem',
      fontWeight: '900',
      textShadow: '0 1px 3px #000',
      background: 'repeating-linear-gradient(0deg, #22c55e 0px, #22c55e 7px, #475569 7px, #475569 14px)',
      boxShadow: '0 -6px 0 #64748b, 0 6px 12px rgba(0,0,0,0.85)',
      transition: 'transform 0.08s ease'
    });
  }

  // 4. असली नीली NOS नाइट्रो सिलेंडर बोतल (Cylinder Bottle + Red Valve)
  if (nBtn) {
    var oldBar = document.getElementById('nitro-fill');
    if (oldBar && oldBar.parentElement) {
      oldBar.parentElement.style.display = 'none';
    }

    Object.assign(nBtn.style, {
      width: '48px',
      height: '96px',
      bottom: '132px',
      right: '26px',
      padding: '0',
      borderRadius: '22px 22px 10px 10px',
      border: '2.5px solid #bae6fd',
      background: '#090d16',
      color: '#ffffff',
      fontWeight: '900',
      fontSize: '0.85rem',
      overflow: 'hidden',
      boxShadow: '0 -8px 0 -2px #ef4444, 0 6px 14px rgba(0,0,0,0.85)',
      transition: 'transform 0.08s ease'
    });

    nBtn.textContent = '';
    var fill = document.createElement('div');
    fill.id = 'nos-bottle-level';
    Object.assign(fill.style, {
      position: 'absolute',
      bottom: '0',
      left: '0',
      right: '0',
      height: '100%',
      background: 'linear-gradient(180deg, #38bdf8, #0284c7)',
      zIndex: '1'
    });

    var lbl = document.createElement('span');
    lbl.textContent = 'NOS';
    Object.assign(lbl.style, {
      position: 'relative',
      zIndex: '2',
      letterSpacing: '1px',
      textShadow: '0 1px 4px #000'
    });

    nBtn.appendChild(fill);
    nBtn.appendChild(lbl);
  }
}

setupRealButtons();

// हर फ्रेम पर बटनों के दबने का एनिमेशन और NOS बोतल का गैस लेवल अपडेट करना
var prevLoopRealBtns = loop;
loop = function() {
  prevLoopRealBtns();

  var lvl = document.getElementById('nos-bottle-level');
  if (lvl && typeof nitroFuel !== 'undefined') {
    lvl.style.height = Math.max(0, Math.min(100, nitroFuel)) + '%';
  }

  var lBtn = document.getElementById('l-btn');
  var rBtn = document.getElementById('r-btn');
  var gas = document.getElementById('gas');
  var brk = document.getElementById('brk');
  var nBtn = document.getElementById('nitro-btn');

  if (lBtn) lBtn.style.transform = keys.l ? 'scale(0.92) translateY(3px)' : 'scale(1)';
  if (rBtn) rBtn.style.transform = keys.r ? 'scale(0.92) translateY(3px)' : 'scale(1)';
  if (gas) gas.style.transform = keys.u ? 'scale(0.92) translateY(4px)' : 'scale(1)';
  if (brk) brk.style.transform = keys.d ? 'scale(0.92) translateY(4px)' : 'scale(1)';
  if (nBtn) {
    var activeN = (typeof isNitro !== 'undefined' && isNitro);
    nBtn.style.transform = activeN ? 'scale(0.92)' : 'scale(1)';
  }
};
// ==========================================
// 1. NOS बोतल की सही पोज़िशन (बिना ओवरलैप) और असली मेटैलिक कार पैडल्स
// ==========================================
function setupProRacingControls() {
  var lBtn = document.getElementById('l-btn');
  var rBtn = document.getElementById('r-btn');
  var hBtn = document.getElementById('horn-btn');
  var brk = document.getElementById('brk');
  var gas = document.getElementById('gas');
  var nBtn = document.getElementById('nitro-btn');
  var pedals = document.querySelector('.pedals');

  if (pedals) {
    pedals.style.alignItems = 'flex-end';
    pedals.style.gap = '14px';
    pedals.style.bottom = '18px';
    pedals.style.right = '18px';
  }

  // 1. लेफ्ट-राइट स्टीयरिंग बटन (स्लीक कार्बन-स्टील लुक)
  [lBtn, rBtn].forEach(function(btn) {
    if (!btn) return;
    Object.assign(btn.style, {
      bottom: '18px',
      width: '68px',
      height: '68px',
      background: 'linear-gradient(180deg, #1e293b 0%, #090d16 100%)',
      border: '2px solid #475569',
      borderRadius: '16px',
      color: '#38bdf8',
      fontSize: '1.5rem',
      fontWeight: 'bold',
      boxShadow: '0 6px 14px rgba(0,0,0,0.75), inset 0 1px 2px rgba(255,255,255,0.2)',
      transition: 'transform 0.08s ease, border-color 0.1s ease'
    });
  });

  // हॉर्न बटन को भी बराबर लाइन में रखना
  if (hBtn) {
    Object.assign(hBtn.style, {
      bottom: '18px',
      left: '188px',
      width: '64px',
      height: '68px',
      borderRadius: '16px'
    });
  }

  // 2. असली कार का चौड़ा ब्रश्ड-मेटल ब्रेक पैडल (Realistic Wide Brake Pedal)
  if (brk) {
    brk.innerHTML = '';
    Object.assign(brk.style, {
      width: '68px',
      height: '72px',
      padding: '6px',
      borderRadius: '12px',
      border: '2px solid #ef4444',
      background: 'linear-gradient(145deg, #cbd5e1 0%, #64748b 50%, #334155 100%)',
      boxShadow: '0 6px 12px rgba(0,0,0,0.85), inset 0 2px 3px rgba(255,255,255,0.6)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'space-between',
      transition: 'transform 0.08s ease, box-shadow 0.1s ease'
    });

    // रबर ग्रिप पट्टियाँ + BRAKE बैज
    for (var i = 0; i < 3; i++) {
      var grip = document.createElement('div');
      Object.assign(grip.style, {
        width: '82%',
        height: '7px',
        borderRadius: '4px',
        background: '#0f172a',
        boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.9)'
      });
      brk.appendChild(grip);
    }
    var bLbl = document.createElement('span');
    bLbl.textContent = 'BRAKE';
    Object.assign(bLbl.style, {
      fontSize: '0.68rem',
      fontWeight: '900',
      color: '#ffffff',
      background: '#dc2626',
      padding: '1px 6px',
      borderRadius: '4px',
      letterSpacing: '0.5px'
    });
    brk.appendChild(bLbl);
  }

  // 3. असली स्पोर्ट्स कार का लंबा एल्युमिनियम रेस पैडल (Realistic Tall Gas Pedal)
  if (gas) {
    gas.innerHTML = '';
    Object.assign(gas.style, {
      width: '54px',
      height: '96px',
      padding: '7px 5px',
      borderRadius: '10px 10px 14px 14px',
      border: '2px solid #22c55e',
      background: 'linear-gradient(145deg, #e2e8f0 0%, #94a3b8 50%, #475569 100%)',
      boxShadow: '0 6px 12px rgba(0,0,0,0.85), inset 0 2px 3px rgba(255,255,255,0.7)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'space-between',
      transition: 'transform 0.08s ease, box-shadow 0.1s ease'
    });

    // 4 स्पोर्ट्स रबर ग्रिप स्लॉट्स + RACE बैज
    for (var j = 0; j < 4; j++) {
      var slot = document.createElement('div');
      Object.assign(slot.style, {
        width: '76%',
        height: '7px',
        borderRadius: '4px',
        background: '#0f172a',
        boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.9)'
      });
      gas.appendChild(slot);
    }
    var gLbl = document.createElement('span');
    gLbl.textContent = 'RACE';
    Object.assign(gLbl.style, {
      fontSize: '0.68rem',
      fontWeight: '900',
      color: '#ffffff',
      background: '#16a34a',
      padding: '1px 6px',
      borderRadius: '4px',
      letterSpacing: '0.5px'
    });
    gas.appendChild(gLbl);
  }

  // 4. असली NOS नाइट्रो सिलेंडर बोतल — BRAKE पैडल के ठीक ऊपर खाली जगह में (स्पीडोमीटर से बिल्कुल दूर)
  if (nBtn) {
    var oldBar = document.getElementById('nitro-fill');
    if (oldBar && oldBar.parentElement) oldBar.parentElement.style.display = 'none';

    nBtn.innerHTML = '';
    Object.assign(nBtn.style, {
      position: 'fixed',
      bottom: '106px',
      right: '102px', // BRAKE पैडल के ठीक ऊपर (स्पीडोमीटर के बाईं तरफ़ साफ़ खाली जगह में)
      width: '44px',
      height: '86px',
      padding: '0',
      borderRadius: '18px 18px 9px 9px',
      border: '2px solid #bae6fd',
      background: '#090d16',
      overflow: 'visible',
      boxShadow: '0 6px 14px rgba(0,0,0,0.85)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      transition: 'transform 0.08s ease'
    });

    // बोतल के ऊपर का स्टील वॉल्व और लाल रेगुलेटर नॉब
    var valve = document.createElement('div');
    Object.assign(valve.style, {
      position: 'absolute',
      top: '-11px',
      left: '50%',
      transform: 'translateX(-50%)',
      width: '14px',
      height: '10px',
      background: '#94a3b8',
      borderRadius: '3px 3px 0 0',
      borderTop: '4px solid #ef4444'
    });
    nBtn.appendChild(valve);

    // अंदर की नीली गैस भरने वाला कंटेनर
    var innerWrap = document.createElement('div');
    Object.assign(innerWrap.style, {
      position: 'absolute',
      inset: '0',
      borderRadius: '16px 16px 7px 7px',
      overflow: 'hidden'
    });

    var fill = document.createElement('div');
    fill.id = 'nos-bottle-level';
    Object.assign(fill.style, {
      position: 'absolute',
      bottom: '0',
      left: '0',
      right: '0',
      height: '100%',
      background: 'linear-gradient(90deg, #0284c7 0%, #38bdf8 45%, #0369a1 100%)'
    });
    innerWrap.appendChild(fill);
    nBtn.appendChild(innerWrap);

    // बोतल के बीच में काली NOS पट्टी
    var badge = document.createElement('div');
    badge.textContent = 'NOS';
    Object.assign(badge.style, {
      position: 'relative',
      zIndex: '2',
      width: '100%',
      background: 'rgba(9, 13, 22, 0.85)',
      color: '#ffffff',
      fontSize: '0.72rem',
      fontWeight: '900',
      letterSpacing: '1px',
      padding: '3px 0',
      textAlign: 'center',
      borderTop: '1px solid #38bdf8',
      borderBottom: '1px solid #38bdf8'
    });
    nBtn.appendChild(badge);
  }
}

setupProRacingControls();

// दबाने पर पैडल्स का असली मूवमेंट और NOS बोतल की गैस अपडेट करना
var loopProControls = loop;
loop = function() {
  loopProControls();

  var lvl = document.getElementById('nos-bottle-level');
  if (lvl && typeof nitroFuel !== 'undefined') {
    lvl.style.height = Math.max(0, Math.min(100, nitroFuel)) + '%';
  }

  var lBtn = document.getElementById('l-btn');
  var rBtn = document.getElementById('r-btn');
  var gas = document.getElementById('gas');
  var brk = document.getElementById('brk');
  var nBtn = document.getElementById('nitro-btn');

  if (lBtn) {
    lBtn.style.transform = keys.l ? 'scale(0.92) translateY(3px)' : 'scale(1)';
    lBtn.style.borderColor = keys.l ? '#38bdf8' : '#475569';
  }
  if (rBtn) {
    rBtn.style.transform = keys.r ? 'scale(0.92) translateY(3px)' : 'scale(1)';
    rBtn.style.borderColor = keys.r ? '#38bdf8' : '#475569';
  }
  if (gas) {
    gas.style.transform = keys.u ? 'scale(0.92) translateY(4px)' : 'scale(1)';
    gas.style.boxShadow = keys.u ? '0 0 16px #22c55e' : '0 6px 12px rgba(0,0,0,0.85)';
  }
  if (brk) {
    brk.style.transform = keys.d ? 'scale(0.92) translateY(4px)' : 'scale(1)';
    brk.style.boxShadow = keys.d ? '0 0 16px #ef4444' : '0 6px 12px rgba(0,0,0,0.85)';
  }
  if (nBtn) {
    var activeN = (typeof isNitro !== 'undefined' && isNitro);
    nBtn.style.transform = activeN ? 'scale(0.92)' : 'scale(1)';
    nBtn.style.boxShadow = activeN ? '0 0 18px #38bdf8' : '0 6px 14px rgba(0,0,0,0.85)';
  }
};
// ==========================================
// फोटो जैसा तिरछा सफ़ेद नाइट्रो सिलेंडर (⚡ बिजली के निशान के साथ - 100% Error-Free)
// ==========================================
function setImageStyleNitroBottle() {
  var nBtn = document.getElementById('nitro-btn');
  if (!nBtn) return;

  nBtn.innerHTML = '';
  Object.assign(nBtn.style, {
    position: 'fixed',
    bottom: '108px',
    right: '104px',
    width: '62px',
    height: '66px',
    borderRadius: '16px',
    background: 'rgba(15, 23, 42, 0.72)',
    border: '2px solid rgba(56, 189, 248, 0.75)',
    boxShadow: '0 6px 14px rgba(0,0,0,0.75)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '0',
    overflow: 'hidden',
    transition: 'transform 0.08s ease, box-shadow 0.1s ease'
  });

  // लाइव गैस लेवल बैकग्राउंड (नीचे से ऊपर भरने वाला नीला ग्लो)
  var gasBg = document.createElement('div');
  gasBg.id = 'nos-bottle-level';
  Object.assign(gasBg.style, {
    position: 'absolute',
    bottom: '0',
    left: '0',
    right: '0',
    height: '100%',
    background: 'linear-gradient(180deg, rgba(56,189,248,0.45), rgba(2,132,199,0.75))',
    zIndex: '1'
  });
  nBtn.appendChild(gasBg);

  // फोटो जैसा हल्का तिरछा (Tilted 16deg) सफ़ेद नाइट्रो सिलेंडर
  var bottle = document.createElement('div');
  Object.assign(bottle.style, {
    position: 'relative',
    zIndex: '2',
    width: '24px',
    height: '40px',
    marginTop: '8px',
    background: '#f8fafc',
    borderRadius: '10px 10px 4px 4px',
    transform: 'rotate(16deg)',
    boxShadow: '0 2px 6px rgba(0,0,0,0.6)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  });

  // सिलेंडर के ऊपर की गर्दन (Neck)
  var neck = document.createElement('div');
  Object.assign(neck.style, {
    position: 'absolute',
    top: '-5px',
    left: '8px',
    width: '8px',
    height: '6px',
    background: '#f8fafc'
  });
  bottle.appendChild(neck);

  // ऊपर का T-आकार का वॉल्व (T-Valve Cap)
  var cap = document.createElement('div');
  Object.assign(cap.style, {
    position: 'absolute',
    top: '-8px',
    left: '4px',
    width: '16px',
    height: '3.5px',
    borderRadius: '2px',
    background: '#f8fafc'
  });
  bottle.appendChild(cap);

  // बोतल के बीच में बिजली (⚡) का निशान
  var bolt = document.createElement('span');
  bolt.textContent = '⚡';
  Object.assign(bolt.style, {
    fontSize: '15px',
    lineHeight: '1',
    color: '#0284c7',
    filter: 'drop-shadow(0 0 1px #0f172a)'
  });
  bottle.appendChild(bolt);

  nBtn.appendChild(bottle);
}

setImageStyleNitroBottle();
// ==========================================
// 3 प्रोफेशनल स्टूडियो-क्वालिटी रिलैक्सिंग गाने (Chords + Echo + Lo-Fi Beat)
// ==========================================
stopRacingMusic();

var PRO_SONGS = {
  1: {
    // 1. Cloud 9 Lo-Fi (मखमली कॉर्ड्स + लो-फ़ाई बीट + मीठा पियानो)
    tempo: 260,
    chords: [
      [174.61, 220.00, 261.63, 329.63], // Fmaj7
      [164.81, 196.00, 246.94, 293.66], // Em7
      [146.83, 174.61, 220.00, 261.63], // Dm7
      [130.81, 164.81, 196.00, 246.94]  // Cmaj7
    ],
    melody: [
      [523.25, 0, 493.88, 440.00, 392.00, 0, 329.63, 0],
      [493.88, 0, 440.00, 392.00, 329.63, 0, 293.66, 0],
      [440.00, 0, 392.00, 349.23, 329.63, 0, 261.63, 0],
      [392.00, 0, 440.00, 493.88, 523.25, 0, 392.00, 0]
    ]
  },
  2: {
    // 2. Night Rain Piano (असली ग्रैंड पियानो + इको गूँज)
    tempo: 310,
    chords: [
      [220.00, 261.63, 329.63], // Am
      [174.61, 220.00, 261.63], // F
      [130.81, 196.00, 261.63], // C
      [196.00, 246.94, 293.66]  // G
    ],
    melody: [
      [329.63, 440.00, 523.25, 493.88, 440.00, 329.63, 392.00, 329.63],
      [261.63, 349.23, 440.00, 523.25, 440.00, 349.23, 329.63, 261.63],
      [261.63, 329.63, 392.00, 523.25, 493.88, 392.00, 329.63, 293.66],
      [246.94, 293.66, 392.00, 493.88, 440.00, 392.00, 329.63, 293.66]
    ]
  },
  3: {
    // 3. Tropical Sunset (फ्रेश और सुकून भरी हाईवे ड्राइव धुन)
    tempo: 235,
    chords: [
      [130.81, 164.81, 196.00], // C
      [196.00, 246.94, 293.66], // G
      [220.00, 261.63, 329.63], // Am
      [174.61, 220.00, 261.63]  // F
    ],
    melody: [
      [523.25, 392.00, 329.63, 523.25, 587.33, 523.25, 392.00, 0],
      [493.88, 392.00, 293.66, 493.88, 523.25, 493.88, 392.00, 0],
      [440.00, 329.63, 261.63, 440.00, 493.88, 523.25, 440.00, 0],
      [440.00, 349.23, 261.63, 392.00, 440.00, 392.00, 329.63, 0]
    ]
  }
};

function playStudioNote(ctxAudio, dest, freq, time, dur, vol, wave) {
  var osc = ctxAudio.createOscillator();
  var osc2 = ctxAudio.createOscillator();
  var filt = ctxAudio.createBiquadFilter();
  var gain = ctxAudio.createGain();

  osc.type = wave || 'triangle';
  osc2.type = 'sine';
  osc.frequency.setValueAtTime(freq, time);
  osc2.frequency.setValueAtTime(freq * 1.003, time); // हल्का कोरस/स्टीरियो इफ़ेक्ट

  filt.type = 'lowpass';
  filt.frequency.setValueAtTime(1200, time);
  filt.frequency.exponentialRampToValueAtTime(420, time + dur);

  gain.gain.setValueAtTime(0.001, time);
  gain.gain.linearRampToValueAtTime(vol, time + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

  osc.connect(filt);
  osc2.connect(filt);
  filt.connect(gain);
  gain.connect(dest);

  osc.start(time);
  osc2.start(time);
  osc.stop(time + dur + 0.03);
  osc2.stop(time + dur + 0.03);
}

startRacingMusic = function() {
  if (!bgmEnabled || currentMusicTrack === 0) return;
  stopRacingMusic();

  try {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!bgmCtx) {
      bgmCtx = new AC();
      bgmMasterGain = bgmCtx.createGain();
      bgmMasterGain.gain.value = 0.25;
      bgmMasterGain.connect(bgmCtx.destination);
    }
    if (bgmCtx.state === 'suspended') bgmCtx.resume();

    var song = PRO_SONGS[currentMusicTrack] || PRO_SONGS;
    bgmStep = 0;

    bgmTimer = setInterval(function() {
      if (!bgmEnabled || currentMusicTrack === 0 || !bgmCtx || !bgmMasterGain) return;
      if (bgmCtx.state === 'suspended') bgmCtx.resume();

      var now = bgmCtx.currentTime;
      var bar = Math.floor(bgmStep / 8) % 4;
      var step = bgmStep % 8;

      // परत 1: मखमली कॉर्ड्स (हर बार के शुरू में एक साथ 3-4 सुरों की गहरी गूँज)
      if (step === 0) {
        var chordNotes = song.chords[bar];
        for (var i = 0; i < chordNotes.length; i++) {
          playStudioNote(bgmCtx, bgmMasterGain, chordNotes[i], now, 1.9, 0.075, 'sine');
        }
      }

      // परत 2: मुख्य पियानो मेलोडी + हल्का इको (Echo Delay)
      var noteFreq = song.melody[bar][step];
      if (noteFreq > 0) {
        playStudioNote(bgmCtx, bgmMasterGain, noteFreq, now, 0.65, 0.16, 'triangle');
        // 0.22 सेकंड बाद हल्की मीठी गूँज (Echo)
        playStudioNote(bgmCtx, bgmMasterGain, noteFreq, now + 0.22, 0.55, 0.055, 'sine');
      }

      // परत 3: मुलायम लो-फ़ाई बीट (Soft Kick + Rimshot)
      if (currentMusicTrack !== 2) {
        if (step === 0 || step === 4 || (currentMusicTrack === 1 && step === 5)) {
          var kOsc = bgmCtx.createOscillator();
          var kGain = bgmCtx.createGain();
          kOsc.type = 'sine';
          kOsc.frequency.setValueAtTime(95, now);
          kOsc.frequency.exponentialRampToValueAtTime(38, now + 0.12);
          kGain.gain.setValueAtTime(0.18, now);
          kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
          kOsc.connect(kGain);
          kGain.connect(bgmMasterGain);
          kOsc.start(now);
          kOsc.stop(now + 0.15);
        }
        if (step === 2 || step === 6) {
          var sOsc = bgmCtx.createOscillator();
          var sGain = bgmCtx.createGain();
          sOsc.type = 'triangle';
          sOsc.frequency.setValueAtTime(320, now);
          sOsc.frequency.exponentialRampToValueAtTime(140, now + 0.06);
          sGain.gain.setValueAtTime(0.06, now);
          sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
          sOsc.connect(sGain);
          sGain.connect(bgmMasterGain);
          sOsc.start(now);
          sOsc.stop(now + 0.08);
        }
      }

      bgmStep++;
    }, song.tempo);
  } catch (e) {}
};

// सेटिंग्स के बटनों पर नए नाम अपडेट करना
function updateProSongNames() {
  var labels = {
    1: '🎧 1. क्लाउड 9 लो-फ़ाई',
    2: '🎹 2. नाइट रेन पियानो',
    3: '🌴 3. ट्रॉपिकल सनसेट',
    0: '🔇 म्यूज़िक बंद'
  };
  [1, 2, 3, 0].forEach(function(id) {
    var b = document.getElementById('mtrack-' + id);
    if (b) b.textContent = labels[id];
  });
}

updateProSongNames();
if (bgmEnabled && currentMusicTrack !== 0) {
  startRacingMusic();
}
// ==========================================
// PART 1: Home Lobby Car Preview & Step 2 Setup Card
// ==========================================
function initStep2AndLobby() {
  var menuEl = document.getElementById('menu');
  if (!menuEl) return;

  Object.assign(menuEl.style, {
    background: 'radial-gradient(circle at center, #1e293b 0%, #060913 100%)',
    gap: '12px',
    padding: '16px'
  });

  if (!document.getElementById('home-car-preview')) {
    var titleEl = document.getElementById('title');
    var carStage = document.createElement('div');
    carStage.id = 'home-car-preview';
    Object.assign(carStage.style, {
      position: 'relative',
      width: '270px',
      height: '120px',
      borderRadius: '16px',
      background: 'radial-gradient(circle, rgba(56,189,248,0.18) 0%, rgba(9,13,22,0.85) 75%)',
      border: '1.5px solid rgba(56,189,248,0.45)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    });

    var homeCan = document.createElement('canvas');
    homeCan.width = 270;
    homeCan.height = 120;
    carStage.appendChild(homeCan);

    var carBadge = document.createElement('div');
    carBadge.textContent = 'BMW M4 GT3';
    Object.assign(carBadge.style, {
      position: 'absolute',
      top: '8px',
      left: '12px',
      fontSize: '0.78rem',
      fontWeight: 'bold',
      color: '#facc15'
    });
    carStage.appendChild(carBadge);

    if (titleEl && titleEl.parentNode) {
      titleEl.parentNode.insertBefore(carStage, titleEl.nextSibling);
    }

    function spinLobbyCar() {
      if (!menuEl.classList.contains('hide') && typeof drawPlayerCarStyled === 'function') {
        var hCtx = homeCan.getContext('2d');
        hCtx.clearRect(0, 0, 270, 120);
        var t = Date.now() * 0.002;
        drawPlayerCarStyled(hCtx, 135, 98, 130, 78, Math.sin(t) * 0.3, t * 3.5);
        if (typeof GARAGE_CARS !== 'undefined' && typeof garageData !== 'undefined') {
          var info = GARAGE_CARS.find(function(c) { return c.id === garageData.selectedCar; });
          if (info) carBadge.textContent = info.name;
        }
      }
      requestAnimationFrame(spinLobbyCar);
    }
    spinLobbyCar();
  }

  var step2 = document.getElementById('step2-setup-screen');
  if (!step2) {
    step2 = document.createElement('div');
    step2.id = 'step2-setup-screen';
    Object.assign(step2.style, {
      position: 'fixed',
      inset: '0',
      background: 'radial-gradient(circle at top, #1e293b 0%, #060913 100%)',
      zIndex: '2000',
      display: 'none',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px',
      fontFamily: 'sans-serif',
      color: '#ffffff'
    });

    var card = document.createElement('div');
    Object.assign(card.style, {
      background: 'rgba(15, 23, 42, 0.95)',
      border: '2px solid #38bdf8',
      borderRadius: '18px',
      padding: '18px',
      maxWidth: '360px',
      width: '100%',
      display: 'flex',
      flexDirection: 'column',
      gap: '12px'
    });

    var head = document.createElement('div');
    head.id = 's2-head';
    head.textContent = '⚙️ गेम सेटअप (Step 2 / 3)';
    Object.assign(head.style, {
      fontSize: '1.15rem',
      fontWeight: 'bold',
      color: '#facc15',
      textAlign: 'center',
      borderBottom: '1px solid #334155',
      paddingBottom: '8px'
    });
    card.appendChild(head);

    var lRow = document.createElement('div');
    Object.assign(lRow.style, { display: 'flex', gap: '8px' });
    var langs = [
      { id: 'hi', txt: '🇮🇳 हिंदी' },
      { id: 'en', txt: '🇬🇧 English' }
    ];
    langs.forEach(function(item) {
      var b = document.createElement('button');
      b.id = 's2-lang-' + item.id;
      b.textContent = item.txt;
      Object.assign(b.style, {
        flex: '1', padding: '8px', borderRadius: '8px', border: '1.5px solid #475569',
        background: (lang === item.id) ? '#ef4444' : '#1e293b',
        color: '#ffffff', fontWeight: 'bold', cursor: 'pointer'
      });
      b.onclick = function() {
        setLang(item.id);
        refreshStep2UI();
      };
      lRow.appendChild(b);
    });
    card.appendChild(lRow);

    var mGrid = document.createElement('div');
    Object.assign(mGrid.style, { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' });
    var maps = [
      { id: 'auto', hi: '🔄 ऑटो', en: '🔄 Auto' },
      { id: 'classic', hi: '🏙️ मुख्य रोड', en: '🏙️ City' },
      { id: 'desert', hi: '🏜️ रेगिस्तान', en: '🏜️ Desert' },
      { id: 'antarctica', hi: '🐧 बर्फ', en: '🐧 Snow' },
      { id: 'volcano', hi: '🌋 ज्वालामुखी', en: '🌋 Volcano' }
    ];
    maps.forEach(function(m) {
      var mb = document.createElement('button');
      mb.id = 's2-map-' + m.id;
      mb.dataset.hi = m.hi;
      mb.dataset.en = m.en;
      mb.textContent = (lang === 'hi') ? m.hi : m.en;
      Object.assign(mb.style, {
        padding: '7px 4px', borderRadius: '8px', border: '1.5px solid #475569',
        background: '#1e293b', color: '#ffffff', fontWeight: 'bold', cursor: 'pointer', fontSize: '0.76rem'
      });
      mb.onclick = function() {
        if (typeof setGameMap === 'function') setGameMap(m.id);
        refreshStep2UI();
      };
      mGrid.appendChild(mb);
    });
    card.appendChild(mGrid);

    var mdRow = document.createElement('div');
    Object.assign(mdRow.style, { display: 'flex', gap: '6px' });
    var modes = [
      { id: 'oneway', hi: '⬆️ वन-वे', en: '⬆️ One-Way' },
      { id: 'twoway', hi: '⇅ टू-वे', en: '⇅ Two-Way' },
      { id: 'free', hi: '🛣️ फ्री ड्राइव', en: '🛣️ Free' }
    ];
    modes.forEach(function(md) {
      var mdb = document.createElement('button');
      mdb.id = 's2-mode-' + md.id;
      mdb.dataset.hi = md.hi;
      mdb.dataset.en = md.en;
      mdb.textContent = (lang === 'hi') ? md.hi : md.en;
      Object.assign(mdb.style, {
        flex: '1', padding: '8px 4px', borderRadius: '8px', border: '1.5px solid #475569',
        background: '#1e293b', color: '#ffffff', fontWeight: 'bold', cursor: 'pointer', fontSize: '0.78rem'
      });
      mdb.onclick = function() {
        var sel = document.getElementById('mode');
        if (sel) sel.value = md.id;
        refreshStep2UI();
      };
      mdRow.appendChild(mdb);
    });
    card.appendChild(mdRow);

    var goBtn = document.createElement('button');
    goBtn.id = 's2-go-home';
    goBtn.textContent = '🏠 होम स्क्रीन पर जाएं ➔';
    Object.assign(goBtn.style, {
      padding: '12px', borderRadius: '10px', border: 'none',
      background: '#22c55e', color: '#052e16', fontSize: '1rem', fontWeight: 'bold', cursor: 'pointer'
    });
    goBtn.onclick = function() {
      step2.style.display = 'none';
      if (typeof startRacingMusic === 'function' && bgmEnabled) startRacingMusic();
    };
    card.appendChild(goBtn);

    step2.appendChild(card);
    document.body.appendChild(step2);
  }
}
// ==========================================
// PART 2: Step 1 Splash Loading Screen & UI Sync
// ==========================================
function refreshStep2UI() {
  var isHi = (lang === 'hi');
  var h = document.getElementById('s2-head');
  if (h) h.textContent = isHi ? '⚙️ गेम सेटअप (Step 2 / 3)' : '⚙️ Game Setup (Step 2 / 3)';
  var gh = document.getElementById('s2-go-home');
  if (gh) gh.textContent = isHi ? '🏠 होम स्क्रीन पर जाएं ➔' : '🏠 Go to Home Screen ➔';

  ['hi', 'en'].forEach(function(l) {
    var b = document.getElementById('s2-lang-' + l);
    if (b) b.style.background = (lang === l) ? '#ef4444' : '#1e293b';
  });

  ['auto', 'classic', 'desert', 'antarctica', 'volcano'].forEach(function(id) {
    var b = document.getElementById('s2-map-' + id);
    if (b) {
      b.textContent = isHi ? b.dataset.hi : b.dataset.en;
      var act = (typeof selectedMapMode !== 'undefined' && selectedMapMode === id);
      b.style.background = act ? '#facc15' : '#1e293b';
      b.style.color = act ? '#0f172a' : '#ffffff';
    }
  });

  var curM = document.getElementById('mode') ? document.getElementById('mode').value : 'oneway';
  ['oneway', 'twoway', 'free'].forEach(function(id) {
    var b = document.getElementById('s2-mode-' + id);
    if (b) {
      b.textContent = isHi ? b.dataset.hi : b.dataset.en;
      var act = (curM === id);
      b.style.background = act ? '#38bdf8' : '#1e293b';
      b.style.color = act ? '#0f172a' : '#ffffff';
    }
  });
}

function initStep1Splash() {
  initStep2AndLobby();
  if (document.getElementById('step1-splash-screen')) return;

  var step1 = document.createElement('div');
  step1.id = 'step1-splash-screen';
  Object.assign(step1.style, {
    position: 'fixed',
    inset: '0',
    background: 'radial-gradient(circle at center, #1e293b 0%, #050811 100%)',
    zIndex: '2100',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
    fontFamily: 'sans-serif',
    color: '#ffffff',
    textAlign: 'center'
  });

  var title = document.createElement('h1');
  title.textContent = '🏎️ 3D सुपर कार रेसिंग';
  Object.assign(title.style, {
    fontSize: '2.1rem',
    fontWeight: 'bold',
    color: '#facc15',
    margin: '0 0 18px 0'
  });
  step1.appendChild(title);

  var barWrap = document.createElement('div');
  Object.assign(barWrap.style, {
    width: '250px',
    height: '12px',
    background: '#0f172a',
    border: '1.5px solid #38bdf8',
    borderRadius: '10px',
    overflow: 'hidden',
    marginBottom: '10px'
  });

  var barFill = document.createElement('div');
  Object.assign(barFill.style, {
    width: '0%',
    height: '100%',
    background: 'linear-gradient(90deg, #38bdf8, #facc15)'
  });
  barWrap.appendChild(barFill);
  step1.appendChild(barWrap);

  var loadTxt = document.createElement('div');
  loadTxt.textContent = 'लोड हो रहा है... 0%';
  Object.assign(loadTxt.style, {
    fontSize: '0.85rem',
    color: '#94a3b8',
    marginBottom: '18px'
  });
  step1.appendChild(loadTxt);

  var nextBtn = document.createElement('button');
  nextBtn.textContent = '▶️ आगे बढ़ें (CONTINUE)';
  Object.assign(nextBtn.style, {
    display: 'none',
    padding: '12px 28px',
    borderRadius: '10px',
    border: 'none',
    background: '#facc15',
    color: '#0f172a',
    fontSize: '1rem',
    fontWeight: 'bold',
    cursor: 'pointer'
  });
  nextBtn.onclick = function() {
    step1.style.display = 'none';
    var s2 = document.getElementById('step2-setup-screen');
    if (s2) s2.style.display = 'flex';
    refreshStep2UI();
    if (typeof startRacingMusic === 'function' && bgmEnabled) startRacingMusic();
  };
  step1.appendChild(nextBtn);

  document.body.appendChild(step1);

  var pct = 0;
  var timer = setInterval(function() {
    pct += 5;
    if (pct > 100) pct = 100;
    barFill.style.width = pct + '%';
    loadTxt.textContent = (pct < 100) ? ('लोड हो रहा है... ' + pct + '%') : '✅ तैयार है! (Ready)';
    if (pct >= 100) {
      clearInterval(timer);
      loadTxt.style.color = '#22c55e';
      nextBtn.style.display = 'inline-block';
    }
  }, 60);
}

initStep1Splash();
// ==========================================
// PART 1: एक्सीडेंट स्कोर कार्ड और Retry / Home UI
// ==========================================
function openCrashSummaryCard() {
  var oldCard = document.getElementById('crash-summary-overlay');
  if (oldCard) oldCard.remove();

  var isHi = (typeof lang !== 'undefined' && lang === 'hi');
  var finalSc = Math.floor(typeof score !== 'undefined' ? score : 0);
  var bestSc = Math.max(finalSc, Number(localStorage.getItem('carRaceHighScore') || 0));

  var wrap = document.createElement('div');
  wrap.id = 'crash-summary-overlay';
  Object.assign(wrap.style, {
    position: 'fixed',
    inset: '0',
    background: 'rgba(6, 9, 19, 0.78)',
    backdropFilter: 'blur(4px)',
    zIndex: '1500',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '16px',
    fontFamily: 'sans-serif',
    color: '#ffffff'
  });

  var box = document.createElement('div');
  Object.assign(box.style, {
    background: 'linear-gradient(145deg, #1e293b, #0f172a)',
    border: '2px solid #ef4444',
    borderRadius: '18px',
    padding: '20px 22px',
    maxWidth: '310px',
    width: '100%',
    textAlign: 'center',
    boxShadow: '0 16px 40px rgba(0,0,0,0.85)'
  });

  var title = document.createElement('div');
  title.textContent = isHi ? '💥 कार एक्सीडेंट!' : '💥 CAR CRASHED!';
  Object.assign(title.style, {
    fontSize: '1.35rem',
    fontWeight: '900',
    color: '#ef4444',
    marginBottom: '12px'
  });
  box.appendChild(title);

  var scBox = document.createElement('div');
  Object.assign(scBox.style, {
    background: '#090d16',
    border: '1px solid #334155',
    borderRadius: '12px',
    padding: '10px',
    marginBottom: '14px'
  });

  var scRow = document.createElement('div');
  scRow.textContent = (isHi ? 'आपका स्कोर: ' : 'Your Score: ') + finalSc;
  Object.assign(scRow.style, {
    fontSize: '1.15rem',
    fontWeight: 'bold',
    color: '#38bdf8',
    marginBottom: '4px'
  });
  scBox.appendChild(scRow);

  var bestRow = document.createElement('div');
  bestRow.textContent = (isHi ? '🏆 बेस्ट स्कोर: ' : '🏆 Best Score: ') + bestSc;
  Object.assign(bestRow.style, {
    fontSize: '0.9rem',
    fontWeight: 'bold',
    color: '#facc15'
  });
  scBox.appendChild(bestRow);
  box.appendChild(scBox);

  var btnRow = document.createElement('div');
  Object.assign(btnRow.style, {
    display: 'flex',
    gap: '10px'
  });

  var retryBtn = document.createElement('button');
  retryBtn.id = 'crash-retry-btn';
  retryBtn.textContent = isHi ? '🔄 फिर से खेलें' : '🔄 Retry';
  Object.assign(retryBtn.style, {
    flex: '1',
    padding: '11px 8px',
    borderRadius: '10px',
    border: 'none',
    background: '#22c55e',
    color: '#052e16',
    fontSize: '0.95rem',
    fontWeight: '900',
    cursor: 'pointer'
  });
  btnRow.appendChild(retryBtn);

  var homeBtn = document.createElement('button');
  homeBtn.id = 'crash-home-btn';
  homeBtn.textContent = isHi ? '🏠 होम स्क्रीन' : '🏠 Home';
  Object.assign(homeBtn.style, {
    flex: '1',
    padding: '11px 8px',
    borderRadius: '10px',
    border: '1.5px solid #64748b',
    background: '#1e293b',
    color: '#ffffff',
    fontSize: '0.95rem',
    fontWeight: 'bold',
    cursor: 'pointer'
  });
  btnRow.appendChild(homeBtn);

  box.appendChild(btnRow);
  wrap.appendChild(box);
  document.body.appendChild(wrap);
}
// ==========================================
// PART 2: एक्सीडेंट पर स्कोर कार्ड दिखाना और Retry / Home बटन जोड़ना
// ==========================================
function handleCarCrashWithScore() {
  if (typeof togglePoliceSiren === 'function') togglePoliceSiren(false);
  if (typeof playCarCrashSound === 'function') playCarCrashSound();

  var finalSc = Math.floor(typeof score !== 'undefined' ? score : 0);
  var prevBest = Number(localStorage.getItem('carRaceHighScore') || 0);
  if (finalSc > prevBest) {
    localStorage.setItem('carRaceHighScore', finalSc);
  }

  openCrashSummaryCard();

  var rBtn = document.getElementById('crash-retry-btn');
  if (rBtn) {
    rBtn.onclick = function() {
      var ov = document.getElementById('crash-summary-overlay');
      if (ov) ov.remove();
      if (typeof isTrafficRaceMode !== 'undefined' && isTrafficRaceMode && typeof launchTrafficRace === 'function') {
        launchTrafficRace(selectedRaceType);
      } else {
        startGame();
      }
    };
  }

  var hBtn = document.getElementById('crash-home-btn');
  if (hBtn) {
    hBtn.onclick = function() {
      var ov = document.getElementById('crash-summary-overlay');
      if (ov) ov.remove();
      resetMenu();
    };
  }
}

window.alert = function(msg) {
  if (typeof msg === 'string' && (msg.indexOf('एक्सीडेंट') !== -1 || msg.indexOf('Crashed') !== -1)) {
    handleCarCrashWithScore();
    return;
  }
  console.log(msg);
};

showCrashModal = function() {
  handleCarCrashWithScore();
};
// ==========================================
// 2 नंबर की कार (Ford Mustang GT) वापस लाना और सभी कारों की डिटेल सही करना
// ==========================================
var origGarageTabForCars = renderGarageTabContent;
renderGarageTabContent = function() {
  if (activeGarageTab !== 'cars') {
    origGarageTabForCars();
    return;
  }

  var box = document.getElementById('g-content');
  var coinEl = document.getElementById('g-coins');
  var titleEl = document.getElementById('g-car-title');
  if (!box) return;

  if (coinEl) coinEl.textContent = totalCoins;
  var curCar = GARAGE_CARS.find(function(c) { return c.id === garageData.selectedCar; });
  if (titleEl) titleEl.textContent = curCar ? curCar.name : 'Super Car';

  box.innerHTML = '';
  var grid = document.createElement('div');
  Object.assign(grid.style, {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
    gap: '10px'
  });

  GARAGE_CARS.forEach(function(c) {
    var owned = garageData.unlockedCars.indexOf(c.id) !== -1;
    var isSel = (garageData.selectedCar === c.id);
    var topKmh = (typeof getActiveCarTopKmh === 'function')
      ? getActiveCarTopKmh(c.id)
      : ((typeof CAR_PERFORMANCE_STATS !== 'undefined' && CAR_PERFORMANCE_STATS[c.id]) ? CAR_PERFORMANCE_STATS[c.id].topKmh : 250);

    var card = document.createElement('div');
    Object.assign(card.style, {
      background: '#1e293b',
      border: '2px solid ' + (isSel ? '#22c55e' : '#334155'),
      borderRadius: '10px',
      padding: '12px',
      textAlign: 'center'
    });

    var nameDiv = document.createElement('div');
    nameDiv.textContent = c.name;
    Object.assign(nameDiv.style, {
      fontWeight: 'bold',
      fontSize: '1.02rem',
      color: '#f8fafc',
      marginBottom: '4px'
    });
    card.appendChild(nameDiv);

    var descDiv = document.createElement('div');
    descDiv.textContent = c.desc + ' • टॉप स्पीड: ' + topKmh + ' km/h';
    Object.assign(descDiv.style, {
      fontSize: '0.78rem',
      color: '#94a3b8',
      marginBottom: '10px'
    });
    card.appendChild(descDiv);

    var btn = document.createElement('button');
    Object.assign(btn.style, {
      width: '100%',
      padding: '8px',
      border: 'none',
      borderRadius: '7px',
      fontWeight: 'bold',
      cursor: 'pointer'
    });

    if (owned) {
      btn.textContent = isSel ? '✅ चुनी हुई है' : 'चुनें (Select)';
      btn.style.background = isSel ? '#22c55e' : '#38bdf8';
      btn.style.color = '#0f172a';
      btn.onclick = function() { selectGarageCar(c.id); };
    } else {
      btn.textContent = '🪙 ' + c.price + ' खरीदें';
      btn.style.background = '#facc15';
      btn.style.color = '#0f172a';
      btn.onclick = function() { buyGarageCar(c.id, c.price); };
    }

    card.appendChild(btn);
    grid.appendChild(card);
  });

  box.appendChild(grid);
};
// ==========================================
// PART 1: पुलिस और एम्बुलेंस का साफ़ लगातार बजने वाला सायरन (No Tui-Tui Noise)
// ==========================================
togglePoliceSiren = function(forceState) {
  var newState = (forceState !== undefined) ? forceState : !isSirenActive;
  isSirenActive = newState;

  if (sirenInterval) {
    clearInterval(sirenInterval);
    sirenInterval = null;
  }
  try {
    if (sirenAudioCtx && sirenAudioCtx.state !== 'closed') {
      sirenAudioCtx.close();
    }
  } catch (e) {}
  sirenAudioCtx = sirenOsc = sirenGain = null;

  if (!isSirenActive) return;

  try {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    sirenAudioCtx = new AC();

    var playSmoothWail = function() {
      if (!isSirenActive || !sirenAudioCtx) return;
      if (sirenAudioCtx.state === 'suspended') sirenAudioCtx.resume();

      var now = sirenAudioCtx.currentTime;
      var osc1 = sirenAudioCtx.createOscillator();
      var osc2 = sirenAudioCtx.createOscillator();
      var lp = sirenAudioCtx.createBiquadFilter();
      var g = sirenAudioCtx.createGain();

      osc1.type = 'triangle';
      osc2.type = 'sine';
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1100, now);

      osc1.frequency.setValueAtTime(620, now);
      osc1.frequency.linearRampToValueAtTime(920, now + 0.32);
      osc1.frequency.linearRampToValueAtTime(620, now + 0.65);

      osc2.frequency.setValueAtTime(310, now);
      osc2.frequency.linearRampToValueAtTime(460, now + 0.32);
      osc2.frequency.linearRampToValueAtTime(310, now + 0.65);

      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.05);
      g.gain.setValueAtTime(0.16, now + 0.58);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.66);

      osc1.connect(lp);
      osc2.connect(lp);
      lp.connect(g);
      g.connect(sirenAudioCtx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.68);
      osc2.stop(now + 0.68);
    };

    playSmoothWail();
    sirenInterval = setInterval(playSmoothWail, 680);
  } catch (e) {}
};
// ==========================================
// PART 2: सभी कारों (Police और Ambulance सहित) में सामान्य ड्यूल-टोन हॉर्न
// ==========================================
triggerCarHorn = function() {
  if (!active) return;
  hornTimer = 45;
  if (typeof hornCount !== 'undefined') hornCount++;

  // बाकी सभी कारों जैसा ही असली डबल 'पों-पों' सामान्य हॉर्न
  try {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      var hCtx = new AC();
      var playNormalBlast = function(startTime, duration) {
        var o1 = hCtx.createOscillator();
        var o2 = hCtx.createOscillator();
        var oSub = hCtx.createOscillator();
        o1.type = 'sawtooth';
        o2.type = 'triangle';
        oSub.type = 'sine';

        o1.frequency.setValueAtTime(412, startTime);
        o1.frequency.exponentialRampToValueAtTime(398, startTime + 0.04);
        o2.frequency.setValueAtTime(516, startTime);
        o2.frequency.exponentialRampToValueAtTime(498, startTime + 0.04);
        oSub.frequency.setValueAtTime(200, startTime);

        var bp = hCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 650;
        bp.Q.value = 1.1;

        var lp = hCtx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 1350;

        var gain = hCtx.createGain();
        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.linearRampToValueAtTime(0.24, startTime + 0.02);
        gain.gain.setValueAtTime(0.22, startTime + duration - 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

        o1.connect(bp);
        o2.connect(bp);
        oSub.connect(lp);
        bp.connect(lp);
        lp.connect(gain);
        gain.connect(hCtx.destination);

        o1.start(startTime);
        o2.start(startTime);
        oSub.start(startTime);
        o1.stop(startTime + duration + 0.02);
        o2.stop(startTime + duration + 0.02);
        oSub.stop(startTime + duration + 0.02);
      };

      var now = hCtx.currentTime;
      playNormalBlast(now, 0.13);
      playNormalBlast(now + 0.17, 0.26);
      setTimeout(function() {
        if (hCtx.state !== 'closed') hCtx.close();
      }, 650);
    }
  } catch (e) {}

  // सामने वाली ट्रैफिक कारों को इंडिकेटर देकर साइड हटाना
  var modeEl = document.getElementById('mode');
  var mode = modeEl ? modeEl.value : 'oneway';
  if (typeof traffic !== 'undefined') {
    traffic.forEach(function(t) {
      var isOncoming = (mode === 'twoway' && t.x > 0);
      if (!isOncoming && t.z > 12 && t.z < 95 && Math.abs(t.x - px) < 3.6 && t.targetX === undefined) {
        var minX = -7.5;
        var maxX = (mode === 'twoway') ? -1.5 : 7.5;
        if (t.x <= px && t.x - 3.0 >= minX) {
          t.targetX = t.x - 3.0;
          t.blinkSide = -1;
        } else if (t.x + 3.0 <= maxX) {
          t.targetX = t.x + 3.0;
          t.blinkSide = 1;
        } else if (t.x - 3.0 >= minX) {
          t.targetX = t.x - 3.0;
          t.blinkSide = -1;
        }
      }
    });
  }
};
// ==========================================
// PART 1: कॉइन्स खर्च करने के लिए नया शॉप और बूस्टर सिस्टम
// ==========================================
var shopData = JSON.parse(localStorage.getItem('carRaceShopV1') || 'null') || {
  shields: 0,
  infNitro: 0,
  doubleCoins: 0,
  goldEdition: false
};

function saveShopData() {
  localStorage.setItem('carRaceShopV1', JSON.stringify(shopData));
}

(function addShopTabToGarage() {
  var tuneBtn = document.getElementById('gtab-tune');
  if (tuneBtn && tuneBtn.parentNode && !document.getElementById('gtab-shop')) {
    var sBtn = document.createElement('button');
    sBtn.id = 'gtab-shop';
    sBtn.textContent = '🛍️ शॉप (Shop)';
    Object.assign(sBtn.style, {
      flex: '1',
      padding: '10px',
      borderRadius: '8px',
      border: 'none',
      background: '#1e293b',
      color: '#ffffff',
      fontWeight: 'bold',
      cursor: 'pointer'
    });
    sBtn.onclick = function() {
      switchGarageTab('shop');
    };
    tuneBtn.parentNode.appendChild(sBtn);
  }
})();

var prevSwitchTabForShop = switchGarageTab;
switchGarageTab = function(tab) {
  prevSwitchTabForShop(tab);
  var sBtn = document.getElementById('gtab-shop');
  if (sBtn) {
    sBtn.style.background = (tab === 'shop') ? '#facc15' : '#1e293b';
    sBtn.style.color = (tab === 'shop') ? '#0f172a' : '#ffffff';
  }
};

function buyShopBooster(itemKey, cost) {
  if (totalCoins < cost) {
    if (typeof showGarageMiniToast === 'function') {
      showGarageMiniToast('⚠️ पर्याप्त कॉइन्स नहीं हैं!');
    }
    return;
  }

  if (itemKey === 'goldEdition' && shopData.goldEdition) {
    garageData.paint = '#eab308';
    garageData.neon = '#facc15';
    garageData.rim = '#facc15';
    saveGarage();
    renderGarageTabContent();
    return;
  }

  totalCoins -= cost;
  localStorage.setItem('carRaceTotalCoins', totalCoins);
  var cVal = document.getElementById('coin-val');
  if (cVal) cVal.textContent = totalCoins;

  if (itemKey === 'shields') shopData.shields += 1;
  else if (itemKey === 'infNitro') shopData.infNitro += 1;
  else if (itemKey === 'doubleCoins') shopData.doubleCoins += 1;
  else if (itemKey === 'goldEdition') {
    shopData.goldEdition = true;
    garageData.paint = '#eab308';
    garageData.neon = '#facc15';
    garageData.rim = '#facc15';
    saveGarage();
  }

  saveShopData();
  if (typeof playTaskCompleteSound === 'function') playTaskCompleteSound();
  renderGarageTabContent();
}

var prevRenderForShop = renderGarageTabContent;
renderGarageTabContent = function() {
  if (activeGarageTab !== 'shop') {
    prevRenderForShop();
    return;
  }

  var box = document.getElementById('g-content');
  var coinEl = document.getElementById('g-coins');
  if (!box) return;
  if (coinEl) coinEl.textContent = totalCoins;

  box.innerHTML = '';
  var grid = document.createElement('div');
  Object.assign(grid.style, {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
    gap: '10px'
  });

  var shopItems = [
    {
      key: 'shields',
      title: '🛡️ एक्सीडेंट सुरक्षा शील्ड',
      desc: 'टक्कर होने पर कार बचेगी! स्टॉक: ' + shopData.shields,
      price: 300,
      ownedGold: false
    },
    {
      key: 'infNitro',
      title: '🔥 अनलिमिटेड नाइट्रो (30s)',
      desc: 'रेस में 30s तक फुल नाइट्रो! स्टॉक: ' + shopData.infNitro,
      price: 250,
      ownedGold: false
    },
    {
      key: 'doubleCoins',
      title: '💰 2X डबल कॉइन बूस्टर',
      desc: 'अगली रेस में दोगुने कॉइन्स! स्टॉक: ' + shopData.doubleCoins,
      price: 400,
      ownedGold: false
    },
    {
      key: 'goldEdition',
      title: '👑 रॉयल गोल्ड एडिशन',
      desc: shopData.goldEdition ? '✅ अनलॉक हो चुका है (लगाने के लिए दबाएं)' : 'कार पर शाही गोल्ड पेंट और गोल्डन ग्लो',
      price: 1500,
      ownedGold: shopData.goldEdition
    }
  ];

  shopItems.forEach(function(it) {
    var card = document.createElement('div');
    Object.assign(card.style, {
      background: '#1e293b',
      border: '1.5px solid ' + (it.ownedGold ? '#facc15' : '#334155'),
      borderRadius: '10px',
      padding: '10px 12px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: '8px'
    });

    var info = document.createElement('div');
    var tDiv = document.createElement('div');
    tDiv.textContent = it.title;
    Object.assign(tDiv.style, { fontWeight: 'bold', fontSize: '0.88rem', color: '#f8fafc' });
    info.appendChild(tDiv);

    var dDiv = document.createElement('div');
    dDiv.textContent = it.desc;
    Object.assign(dDiv.style, { fontSize: '0.75rem', color: '#94a3b8', marginTop: '3px' });
    info.appendChild(dDiv);
    card.appendChild(info);

    var btn = document.createElement('button');
    btn.textContent = it.ownedGold ? 'लगाएं' : ('🪙 ' + it.price);
    Object.assign(btn.style, {
      padding: '7px 11px',
      background: it.ownedGold ? '#22c55e' : '#facc15',
      color: '#0f172a',
      border: 'none',
      borderRadius: '7px',
      fontWeight: 'bold',
      fontSize: '0.82rem',
      cursor: 'pointer',
      whiteSpace: 'nowrap'
    });
    btn.onclick = function() {
      buyShopBooster(it.key, it.price);
    };
    card.appendChild(btn);

    grid.appendChild(card);
  });

  box.appendChild(grid);
};
// ==========================================
// PART 2: रेस के दौरान Shield, Unlimited Nitro और 2X Coins लागू करना
// ==========================================
var activeShield = false;
var activeInfNitroFrames = 0;
var activeDoubleCoins = false;
var lastRaceCoinsTrack = 0;

var startWithBoosters = startGame;
startGame = function() {
  activeShield = false;
  activeInfNitroFrames = 0;
  activeDoubleCoins = false;

  if (shopData.shields > 0) {
    shopData.shields -= 1;
    activeShield = true;
  }
  if (shopData.infNitro > 0) {
    shopData.infNitro -= 1;
    activeInfNitroFrames = 1800; // 30 सेकंड तक अनलिमिटेड नाइट्रो
  }
  if (shopData.doubleCoins > 0) {
    shopData.doubleCoins -= 1;
    activeDoubleCoins = true;
  }
  saveShopData();
  lastRaceCoinsTrack = totalCoins;

  startWithBoosters();
};

var loopWithShopBoosters = loop;
loop = function() {
  // 1. शील्ड सक्रिय होने पर सामने टकराने वाली गाड़ी को दूर हटा देना (एक्सीडेंट से बचाव)
  if (active && activeShield && typeof traffic !== 'undefined') {
    for (var i = traffic.length - 1; i >= 0; i--) {
      var t = traffic[i];
      if (t.z < 11.2 && t.z > 5.8 && Math.abs(px - t.x) < 1.85) {
        traffic.splice(i, 1);
        activeShield = false;
        if (typeof playNearMissSound === 'function') playNearMissSound();
        break;
      }
    }
  }

  // 2. अनलिमिटेड नाइट्रो बूस्टर चालू रहने तक नाइट्रो गैस 100% रखना
  if (active && activeInfNitroFrames > 0) {
    activeInfNitroFrames--;
    nitroFuel = 100;
  }

  loopWithShopBoosters();
  if (!active) return;

  // 3. 2X डबल कॉइन बूस्टर चालू होने पर बढ़े हुए कॉइन्स को दोगुना करना
  if (activeDoubleCoins && totalCoins > lastRaceCoinsTrack) {
    var diff = totalCoins - lastRaceCoinsTrack;
    totalCoins += diff;
    localStorage.setItem('carRaceTotalCoins', totalCoins);
    var cVal = document.getElementById('coin-val');
    if (cVal) cVal.textContent = totalCoins;
  }
  lastRaceCoinsTrack = totalCoins;

  // 4. कार के चारों ओर चमकती नीली सुरक्षा शील्ड रिंग बनाना
  if (activeShield) {
    var pCar = proj(px, 0.5, 7.8);
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(pCar.x, pCar.y - 12, 46, 24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
};
// ==========================================
// PART 1: गैराज में 12 कार स्किन्स (Skins Tab & Coin Unlock System)
// ==========================================
if (typeof garageData !== 'undefined') {
  if (!garageData.skin) garageData.skin = 'none';
  if (!garageData.unlockedSkins) garageData.unlockedSkins = ['none'];
}

var CAR_SKINS_LIST = [
  { id: 'none',      name: 'सादा पेंट (Default)',     price: 0,    badge: '#64748b' },
  { id: 'stripes',   name: 'डबल रेसिंग स्ट्रिप्स',     price: 200,  badge: '#ffffff' },
  { id: 'flames',    name: 'फायर फ्लेम्स (Flames)',   price: 350,  badge: '#f97316' },
  { id: 'cyber',     name: 'साइबर निऑन ग्रिड',        price: 450,  badge: '#38bdf8' },
  { id: 'camo',      name: 'आर्मी कैमो (Camo)',       price: 550,  badge: '#4d7c0f' },
  { id: 'racer01',   name: 'प्रो रेसर #01 एडिशन्',    price: 700,  badge: '#ef4444' },
  { id: 'lightning', name: 'थंडर लाइटनिंग (Bolt)',   price: 850,  badge: '#facc15' },
  { id: 'galaxy',    name: 'गैलेक्सी स्टार्स (Space)', price: 1000, badge: '#a855f7' },
  { id: 'carbon',    name: 'ब्लैक कार्बन फाइबर',      price: 1200, badge: '#334155' },
  { id: 'tiger',     name: 'टाइगर स्ट्रिप्स (Tiger)',  price: 1400, badge: '#ea580c' },
  { id: 'royal',     name: 'रॉयल गोल्ड ट्रिम (Gold)', price: 1700, badge: '#eab308' },
  { id: 'rainbow',   name: 'RGB रेनबो ग्लो (VIP)',     price: 2000, badge: '#ec4899' }
];

(function addSkinsTabToGarage() {
  var modsBtn = document.getElementById('gtab-mods');
  if (modsBtn && modsBtn.parentNode && !document.getElementById('gtab-skins')) {
    var skBtn = document.createElement('button');
    skBtn.id = 'gtab-skins';
    skBtn.textContent = '🎭 स्किन्स';
    Object.assign(skBtn.style, {
      flex: '1',
      padding: '10px 6px',
      borderRadius: '8px',
      border: 'none',
      background: '#1e293b',
      color: '#ffffff',
      fontWeight: 'bold',
      cursor: 'pointer'
    });
    skBtn.onclick = function() {
      switchGarageTab('skins');
    };
    modsBtn.parentNode.insertBefore(skBtn, modsBtn.nextSibling);
  }
})();

var prevSwitchTabSkins = switchGarageTab;
switchGarageTab = function(tab) {
  prevSwitchTabSkins(tab);
  var skBtn = document.getElementById('gtab-skins');
  if (skBtn) {
    skBtn.style.background = (tab === 'skins') ? '#facc15' : '#1e293b';
    skBtn.style.color = (tab === 'skins') ? '#0f172a' : '#ffffff';
  }
};

function selectOrBuyCarSkin(skinId, price) {
  if (!garageData.unlockedSkins) garageData.unlockedSkins = ['none'];
  var owned = garageData.unlockedSkins.indexOf(skinId) !== -1;

  if (!owned) {
    if (totalCoins < price) {
      if (typeof showGarageMiniToast === 'function') {
        showGarageMiniToast('⚠️ कॉइन्स कम हैं! मिशन से कमाएं');
      }
      return;
    }
    totalCoins -= price;
    localStorage.setItem('carRaceTotalCoins', totalCoins);
    var cVal = document.getElementById('coin-val');
    if (cVal) cVal.textContent = totalCoins;
    garageData.unlockedSkins.push(skinId);
    if (typeof playTaskCompleteSound === 'function') playTaskCompleteSound();
  }

  garageData.skin = skinId;
  saveGarage();
  renderGarageTabContent();
}

var prevRenderTabSkins = renderGarageTabContent;
renderGarageTabContent = function() {
  if (activeGarageTab !== 'skins') {
    prevRenderTabSkins();
    return;
  }

  var box = document.getElementById('g-content');
  var coinEl = document.getElementById('g-coins');
  if (!box) return;
  if (coinEl) coinEl.textContent = totalCoins;

  box.innerHTML = '';
  var grid = document.createElement('div');
  Object.assign(grid.style, {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))',
    gap: '8px'
  });

  CAR_SKINS_LIST.forEach(function(sk) {
    var owned = garageData.unlockedSkins && garageData.unlockedSkins.indexOf(sk.id) !== -1;
    var isEquipped = (garageData.skin === sk.id);

    var card = document.createElement('div');
    Object.assign(card.style, {
      background: '#1e293b',
      border: '2px solid ' + (isEquipped ? '#22c55e' : '#334155'),
      borderRadius: '10px',
      padding: '10px',
      textAlign: 'center'
    });

    var dot = document.createElement('div');
    Object.assign(dot.style, {
      width: '28px',
      height: '8px',
      borderRadius: '4px',
      background: sk.badge,
      margin: '0 auto 6px auto'
    });
    card.appendChild(dot);

    var title = document.createElement('div');
    title.textContent = sk.name;
    Object.assign(title.style, {
      fontSize: '0.84rem',
      fontWeight: 'bold',
      color: '#f8fafc',
      marginBottom: '8px'
    });
    card.appendChild(title);

    var btn = document.createElement('button');
    Object.assign(btn.style, {
      width: '100%',
      padding: '7px',
      border: 'none',
      borderRadius: '7px',
      fontWeight: 'bold',
      fontSize: '0.8rem',
      cursor: 'pointer'
    });

    if (owned) {
      btn.textContent = isEquipped ? '✅ लगी हुई है' : 'लगाएं (Equip)';
      btn.style.background = isEquipped ? '#22c55e' : '#38bdf8';
      btn.style.color = '#0f172a';
    } else {
      btn.textContent = '🪙 ' + sk.price + ' खरीदें';
      btn.style.background = '#facc15';
      btn.style.color = '#0f172a';
    }
    btn.onclick = function() {
      selectOrBuyCarSkin(sk.id, sk.price);
    };
    card.appendChild(btn);

    grid.appendChild(card);
  });

  box.appendChild(grid);
};
// ==========================================
// PART 2: कार की बॉडी पर चुनी हुई स्किन का 3D डिज़ाइन बनाना
// ==========================================
var baseCarBeforeSkins = drawPlayerCarStyled;
drawPlayerCarStyled = function(targetCtx, cx, cy, cw, ch, turn, wA) {
  baseCarBeforeSkins(targetCtx, cx, cy, cw, ch, turn, wA);

  var sk = (typeof garageData !== 'undefined' && garageData.skin) ? garageData.skin : 'none';
  if (sk === 'none') return;

  var cs = -turn * (cw * 0.04);
  targetCtx.save();
  targetCtx.translate(cx, cy);
  targetCtx.rotate(turn * 0.08);

  if (sk === 'stripes') {
    targetCtx.fillStyle = '#ffffff';
    targetCtx.fillRect(-cw * 0.12 + cs * 0.5, -ch * 0.94, cw * 0.07, ch * 0.76);
    targetCtx.fillRect(cw * 0.05 + cs * 0.5, -ch * 0.94, cw * 0.07, ch * 0.76);
  } else if (sk === 'flames') {
    targetCtx.fillStyle = '#f97316';
    [-0.36, -0.18, 0.18, 0.36].forEach(function(fx) {
      targetCtx.beginPath();
      targetCtx.moveTo(fx * cw - cw * 0.06, -ch * 0.20);
      targetCtx.lineTo(fx * cw, -ch * 0.56);
      targetCtx.lineTo(fx * cw + cw * 0.06, -ch * 0.20);
      targetCtx.fill();
    });
    targetCtx.fillStyle = '#facc15';
    [-0.36, 0.36].forEach(function(fx) {
      targetCtx.beginPath();
      targetCtx.moveTo(fx * cw - cw * 0.03, -ch * 0.20);
      targetCtx.lineTo(fx * cw, -ch * 0.44);
      targetCtx.lineTo(fx * cw + cw * 0.03, -ch * 0.20);
      targetCtx.fill();
    });
  } else if (sk === 'cyber') {
    targetCtx.strokeStyle = '#38bdf8';
    targetCtx.lineWidth = Math.max(1.5, cw * 0.016);
    targetCtx.strokeRect(-cw * 0.44, -ch * 0.54, cw * 0.88, ch * 0.34);
    targetCtx.beginPath();
    targetCtx.moveTo(-cw * 0.28, -ch * 0.54);
    targetCtx.lineTo(-cw * 0.18 + cs, -ch * 0.90);
    targetCtx.lineTo(cw * 0.18 + cs, -ch * 0.90);
    targetCtx.lineTo(cw * 0.28, -ch * 0.54);
    targetCtx.stroke();
  } else if (sk === 'camo') {
    var camoCols = ['#365314', '#4d7c0f', '#1a2e05'];
    [[-0.28, -0.40], [0.22, -0.36], [0, -0.46], [-0.15, -0.26], [0.26, -0.25]].forEach(function(pt, i) {
      targetCtx.fillStyle = camoCols[i % 3];
      targetCtx.beginPath();
      targetCtx.ellipse(pt * cw, pt * ch, cw * 0.11, ch * 0.07, 0.3, 0, Math.PI * 2);
      targetCtx.fill();
    });
  } else if (sk === 'racer01') {
    targetCtx.fillStyle = '#ffffff';
    targetCtx.beginPath();
    targetCtx.arc(0, -ch * 0.38, cw * 0.13, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.fillStyle = '#dc2626';
    targetCtx.font = 'bold ' + Math.max(9, Math.round(ch * 0.16)) + 'px sans-serif';
    targetCtx.textAlign = 'center';
    targetCtx.fillText('01', 0, -ch * 0.33);
  } else if (sk === 'lightning') {
    targetCtx.strokeStyle = '#facc15';
    targetCtx.lineWidth = Math.max(2, cw * 0.022);
    [-0.32, 0.32].forEach(function(lx) {
      targetCtx.beginPath();
      targetCtx.moveTo(lx * cw, -ch * 0.54);
      targetCtx.lineTo(lx * cw - cw * 0.05, -ch * 0.38);
      targetCtx.lineTo(lx * cw + cw * 0.04, -ch * 0.36);
      targetCtx.lineTo(lx * cw - cw * 0.03, -ch * 0.20);
      targetCtx.stroke();
    });
  } else if (sk === 'galaxy') {
    targetCtx.fillStyle = '#e879f9';
    [[-0.32, -0.46], [-0.12, -0.32], [0.15, -0.48], [0.34, -0.34], [0, -0.75], [-0.14, -0.70]].forEach(function(st) {
      targetCtx.beginPath();
      targetCtx.arc(st * cw, st * ch, Math.max(1.5, cw * 0.022), 0, Math.PI * 2);
      targetCtx.fill();
    });
  } else if (sk === 'carbon') {
    targetCtx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    for (var cxPos = -0.38; cxPos <= 0.38; cxPos += 0.12) {
      targetCtx.fillRect(cxPos * cw, -ch * 0.52, cw * 0.06, ch * 0.32);
    }
  } else if (sk === 'tiger') {
    targetCtx.fillStyle = '#090d16';
    [-0.42, -0.26, 0.26, 0.42].forEach(function(tx) {
      targetCtx.beginPath();
      targetCtx.moveTo(tx * cw - cw * 0.04, -ch * 0.52);
      targetCtx.lineTo(tx * cw + cw * 0.04, -ch * 0.52);
      targetCtx.lineTo(tx * cw, -ch * 0.24);
      targetCtx.fill();
    });
  } else if (sk === 'royal') {
    targetCtx.strokeStyle = '#facc15';
    targetCtx.lineWidth = Math.max(2, cw * 0.02);
    targetCtx.strokeRect(-cw * 0.45, -ch * 0.54, cw * 0.90, ch * 0.35);
    targetCtx.fillStyle = '#facc15';
    targetCtx.fillRect(-cw * 0.04 + cs * 0.5, -ch * 0.95, cw * 0.08, ch * 0.78);
  } else if (sk === 'rainbow') {
    var hue = Math.floor((Date.now() / 12) % 360);
    targetCtx.strokeStyle = 'hsl(' + hue + ', 95%, 60%)';
    targetCtx.lineWidth = Math.max(2.5, cw * 0.025);
    targetCtx.strokeRect(-cw * 0.46, -ch * 0.55, cw * 0.92, ch * 0.37);
  }

  targetCtx.restore();
};
// ==========================================
// सेटिंग्स से बाहर निकलने के लिए ऊपर ✖ बटन और बाहर टैप करके बंद करने का विकल्प
// ==========================================
(function addCloseOptionToSettings() {
  var sModal = document.getElementById('settings-modal');
  if (!sModal) return;

  var card = sModal.querySelector('div');
  if (!card) return;

  card.style.position = 'relative';

  // 1. सेटिंग्स कार्ड के ऊपर दाएँ कोने में ✖ (बाहर निकलें) बटन जोड़ना
  if (!document.getElementById('settings-top-close-btn')) {
    var xBtn = document.createElement('button');
    xBtn.id = 'settings-top-close-btn';
    xBtn.textContent = '✖';
    Object.assign(xBtn.style, {
      position: 'absolute',
      top: '10px',
      right: '10px',
      width: '30px',
      height: '30px',
      borderRadius: '50%',
      border: '1.5px solid #fca5a5',
      background: '#ef4444',
      color: '#ffffff',
      fontSize: '0.95rem',
      fontWeight: 'bold',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '0',
      zIndex: '10'
    });
    xBtn.onclick = function() {
      if (typeof closeSettingsModal === 'function') {
        closeSettingsModal();
      } else {
        sModal.style.display = 'none';
      }
    };
    card.appendChild(xBtn);
  }

  // 2. सेटिंग्स बॉक्स के बाहर (बैकग्राउंड पर) टैप करने से भी सेटिंग्स बंद होना
  sModal.onclick = function(e) {
    if (e.target === sModal) {
      if (typeof closeSettingsModal === 'function') {
        closeSettingsModal();
      } else {
        sModal.style.display = 'none';
      }
    }
  };
})();
// ==========================================
// PART 1: सेटिंग्स से म्यूज़िक हटाकर ऊपर गोल म्यूज़िक लोगो बटन बनाना
// ==========================================
function initFloatingMusicIcon() {
  // 1. सेटिंग्स विंडो के अंदर से पुराना म्यूज़िक बॉक्स हटाना
  var oldMBox = document.getElementById('music-settings-box');
  if (oldMBox) oldMBox.remove();

  var hud = document.getElementById('hud');
  var exitBtn = document.getElementById('exit');
  if (!hud || !exitBtn) return;

  // दाईं तरफ़ सेटिंग्स और म्यूज़िक आइकन को एक साथ रखने वाला कंटेनर
  var rightWrap = document.getElementById('hud-right-tools');
  if (!rightWrap) {
    rightWrap = document.createElement('div');
    rightWrap.id = 'hud-right-tools';
    Object.assign(rightWrap.style, {
      display: 'flex',
      alignItems: 'center',
      gap: '8px'
    });
    exitBtn.parentNode.insertBefore(rightWrap, exitBtn);
    rightWrap.appendChild(exitBtn);
  }

  // 2. गोल चमकता हुआ म्यूज़िक लोगो बटन (Floating Music Logo Button)
  if (!document.getElementById('floating-music-btn')) {
    var mBtn = document.createElement('button');
    mBtn.id = 'floating-music-btn';
    Object.assign(mBtn.style, {
      position: 'relative',
      width: '38px',
      height: '38px',
      borderRadius: '50%',
      border: '2px solid #38bdf8',
      background: 'linear-gradient(145deg, #1e293b, #090d16)',
      color: '#38bdf8',
      fontSize: '1.15rem',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '0',
      boxShadow: '0 4px 12px rgba(0,0,0,0.65)'
    });

    var iconSpan = document.createElement('span');
    iconSpan.id = 'floating-music-symbol';
    iconSpan.textContent = '🎵';
    mBtn.appendChild(iconSpan);

    // कोने में छोटा नंबर बैज (1, 2, 3 या OFF)
    var numBadge = document.createElement('span');
    numBadge.id = 'floating-music-badge';
    numBadge.textContent = (typeof currentMusicTrack !== 'undefined' && currentMusicTrack > 0) ? String(currentMusicTrack) : '×';
    Object.assign(numBadge.style, {
      position: 'absolute',
      bottom: '-3px',
      right: '-3px',
      width: '15px',
      height: '15px',
      borderRadius: '50%',
      background: '#22c55e',
      color: '#052e16',
      fontSize: '0.65rem',
      fontWeight: '900',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      border: '1px solid #090d16'
    });
    mBtn.appendChild(numBadge);

    mBtn.onclick = function(e) {
      e.stopPropagation();
      toggleFloatingMusicMenu();
    };

    rightWrap.insertBefore(mBtn, exitBtn);
  }
}
// ==========================================
// PART 2: म्यूज़िक आइकन दबाने पर खुलने वाला छोटा फ्लोटिंग सॉन्ग कार्ड
// ==========================================
function buildFloatingMusicPopover() {
  initFloatingMusicIcon();
  if (document.getElementById('floating-music-popover')) return;

  var pop = document.createElement('div');
  pop.id = 'floating-music-popover';
  Object.assign(pop.style, {
    position: 'fixed',
    top: '60px',
    right: '16px',
    width: '205px',
    background: 'rgba(15, 23, 42, 0.95)',
    border: '1.5px solid #38bdf8',
    borderRadius: '14px',
    padding: '10px',
    zIndex: '1200',
    display: 'none',
    flexDirection: 'column',
    gap: '6px',
    boxShadow: '0 12px 28px rgba(0,0,0,0.8)',
    fontFamily: 'sans-serif'
  });

  var songs = [
    { id: 1, name: '🎧 1. क्लाउड 9 लो-फ़ाई' },
    { id: 2, name: '🎹 2. नाइट रेन पियानो' },
    { id: 3, name: '🌴 3. ट्रॉपिकल सनसेट' },
    { id: 0, name: '🔇 म्यूज़िक बंद (OFF)' }
  ];

  songs.forEach(function(s) {
    var b = document.createElement('button');
    b.id = 'fpop-song-' + s.id;
    b.textContent = s.name;
    Object.assign(b.style, {
      width: '100%',
      padding: '7px 9px',
      borderRadius: '8px',
      border: '1px solid #334155',
      background: '#1e293b',
      color: '#ffffff',
      fontSize: '0.78rem',
      fontWeight: 'bold',
      textAlign: 'left',
      cursor: 'pointer'
    });
    b.onclick = function(e) {
      e.stopPropagation();
      selectMusicTrack(s.id);
      syncFloatingMusicUI();
      pop.style.display = 'none';
    };
    pop.appendChild(b);
  });

  document.body.appendChild(pop);

  // बाहर कहीं भी टैप करने पर मिनी कार्ड अपने आप बंद हो जाए
  window.addEventListener('pointerdown', function(e) {
    var btn = document.getElementById('floating-music-btn');
    if (pop.style.display === 'flex' && !pop.contains(e.target) && e.target !== btn && (!btn || !btn.contains(e.target))) {
      pop.style.display = 'none';
    }
  });

  syncFloatingMusicUI();
}

function toggleFloatingMusicMenu() {
  var pop = document.getElementById('floating-music-popover');
  if (!pop) return;
  syncFloatingMusicUI();
  pop.style.display = (pop.style.display === 'flex') ? 'none' : 'flex';
}

function syncFloatingMusicUI() {
  var trk = (typeof currentMusicTrack !== 'undefined') ? currentMusicTrack : 1;
  var badge = document.getElementById('floating-music-badge');
  var sym = document.getElementById('floating-music-symbol');
  var mBtn = document.getElementById('floating-music-btn');

  if (badge) {
    badge.textContent = (trk > 0) ? String(trk) : '×';
    badge.style.background = (trk > 0) ? '#22c55e' : '#ef4444';
    badge.style.color = (trk > 0) ? '#052e16' : '#ffffff';
  }
  if (sym) sym.textContent = (trk > 0) ? '🎵' : '🔇';
  if (mBtn) mBtn.style.borderColor = (trk > 0) ? '#38bdf8' : '#ef4444';

  [1, 2, 3, 0].forEach(function(id) {
    var item = document.getElementById('fpop-song-' + id);
    if (!item) return;
    var act = (id === trk);
    item.style.background = act ? (id === 0 ? '#ef4444' : '#22c55e') : '#1e293b';
    item.style.color = act ? (id === 0 ? '#ffffff' : '#052e16') : '#ffffff';
  });
}

buildFloatingMusicPopover();
// ==========================================
// PART 1: पूरे गेम के लिए हिंदी-अंग्रेजी डिक्शनरी (Universal Translator)
// ==========================================
var FULL_EN_DICT = [
  ['3D सुपर कार रेसिंग', '3D Super Car Racing'],
  ['रेस शुरू करें', 'Start Race'],
  ['गेम सेटअप', 'Game Setup'],
  ['होम स्क्रीन पर जाएं', 'Go to Home Screen'],
  ['आगे बढ़ें', 'CONTINUE'],
  ['लोड हो रहा है...', 'Loading...'],
  ['तैयार है!', 'Ready!'],
  ['गैराज (Garage)', 'Garage'],
  ['सुपर कार गैराज', 'Super Car Garage'],
  ['बंद करें', 'Close'],
  ['हॉर्न टेस्ट', 'Horn Test'],
  ['नई कारें', 'New Cars'],
  ['पेंट व मॉडिफाई', 'Paint & Mods'],
  ['स्किन्स', 'Skins'],
  ['इंजन अपग्रेड', 'Upgrades'],
  ['चुनी हुई है', 'Selected'],
  ['चुनें (Select)', 'Select'],
  ['खरीदें', 'Buy'],
  ['लगी हुई है', 'Equipped'],
  ['लगाएं (Equip)', 'Equip'],
  ['टॉप स्पीड:', 'Top Speed:'],
  ['1v1 ट्रैफिक रेस (Race Mode)', '1v1 Traffic Race'],
  ['1-vs-1 ट्रैफिक रेस चुनें', 'Select 1-vs-1 Race'],
  ['ट्रैफिक में दूसरी कार को हराएं और कॉइन्स जीतें!', 'Beat your rival in traffic and win coins!'],
  ['प्रतिद्वंद्वी स्पीड:', 'Rival Speed:'],
  ['वापस जाएं', 'Go Back'],
  ['गेम सेटिंग्स', 'Game Settings'],
  ['सेटिंग्स', 'Settings'],
  ['मौसम और समय चुनें:', 'Select Weather & Time:'],
  ['दिन', 'Day'],
  ['रात', 'Night'],
  ['बारिश', 'Rain'],
  ['तूफ़ान', 'Storm'],
  ['रास्ता / लोकेशन चुनें:', 'Select Route / Map:'],
  ['4 रास्ते चुनें (Maps):', 'Select Map (4 Routes):'],
  ['ऑटो (सभी 4)', 'Auto (All 4)'],
  ['ऑटो', 'Auto'],
  ['मुख्य रोड', 'City Road'],
  ['रेगिस्तान', 'Desert'],
  ['अंटार्कटिका', 'Antarctica'],
  ['ज्वालामुखी', 'Volcano'],
  ['बर्फ', 'Snow'],
  ['कैमरा व्यू (Camera View):', 'Camera View:'],
  ['बाहर का व्यू (Outside View)', 'Outside View'],
  ['अंदर का व्यू (Cockpit View: ON)', 'Cockpit View: ON'],
  ['इमरजेंसी सायरन (Police / Ambulance):', 'Emergency Siren:'],
  ['सायरन: OFF (बंद)', 'Siren: OFF'],
  ['सायरन: ON (चालू)', 'Siren: ON'],
  ['1v1 ट्रैफिक रेस चुनें (Win Coins)', 'Play 1v1 Traffic Race'],
  ['खेल जारी रखें', 'Resume Game'],
  ['मुख्य मेन्यू', 'Main Menu'],
  ['कार एक्सीडेंट!', 'CAR CRASHED!'],
  ['आपका स्कोर:', 'Your Score:'],
  ['बेस्ट स्कोर:', 'Best Score:'],
  ['फिर से खेलें', 'Retry'],
  ['होम स्क्रीन', 'Home'],
  ['बेस्ट:', 'Best:'],
  ['स्टार्टर', 'Starter'],
  ['प्रो रेसर', 'Pro Racer'],
  ['स्पीड मास्टर', 'Speed Master'],
  ['हाईवे किंग', 'Highway King'],
  ['क्लाउड 9 लो-फ़ाई', 'Cloud 9 Lo-Fi'],
  ['नाइट रेन पियानो', 'Night Rain Piano'],
  ['ट्रॉपिकल सनसेट', 'Tropical Sunset'],
  ['म्यूज़िक बंद (OFF)', 'Music OFF'],
  ['म्यूज़िक बंद', 'Music OFF'],
  ['सादा पेंट (Default)', 'Default Paint'],
  ['डबल रेसिंग स्ट्रिप्स', 'Double Racing Stripes'],
  ['फायर फ्लेम्स (Flames)', 'Fire Flames'],
  ['साइबर निऑन ग्रिड', 'Cyber Neon Grid'],
  ['आर्मी कैमो (Camo)', 'Army Camo'],
  ['प्रो रेसर #01 एडिशन्', 'Pro Racer #01'],
  ['थंडर लाइटनिंग (Bolt)', 'Thunder Lightning'],
  ['गैलेक्सी स्टार्स (Space)', 'Galaxy Stars'],
  ['ब्लैक कार्बन फाइबर', 'Carbon Fiber'],
  ['टाइगर स्ट्रिप्स (Tiger)', 'Tiger Stripes'],
  ['रॉयल गोल्ड ट्रिम (Gold)', 'Royal Gold Trim'],
  ['RGB रेनबो ग्लो (VIP)', 'RGB Rainbow VIP'],
  ['इस कार की टॉप स्पीड सेट करें:', 'Set Car Top Speed:'],
  ['कम', 'Less'],
  ['ज़्यादा', 'More'],
  ['रीसेट', 'Reset'],
  ['इंजन (Top Speed)', 'Engine (Top Speed)'],
  ['नाइट्रो पावर (Nitro)', 'Nitro Power'],
  ['स्टीयरिंग (Handling)', 'Steering (Handling)'],
  ['पावर ब्रेक (Brakes)', 'Power Brakes'],
  ['लेवल:', 'Level:'],
  ['कार का पेंट कलर (फ्री):', 'Car Paint Color (Free):'],
  ['नियॉन अंडरग्लो लाइट (Neon):', 'Neon Underglow:'],
  ['GT स्पॉइलर विंग और व्हील रिम्स:', 'GT Wing & Wheel Rims:'],
  ['रिम बदलें', 'Change Rim'],
  ['विंग:', 'Wing:'],
  ['बंद', 'OFF'],
  ['नीला', 'Blue'],
  ['हरा', 'Green'],
  ['लाल', 'Red'],
  ['पिंक', 'Pink'],
  ['स्प्रिंट रेस', 'Sprint Race'],
  ['हाईवे चैलेंज', 'Highway Challenge'],
  ['चैंपियनशिप', 'Championship'],
  ['टर्बो बॉस रेस', 'Turbo Boss Race'],
  ['वन-वे', 'One-Way'],
  ['टू-वे', 'Two-Way'],
  ['फ्री ट्रेनिंग', 'Free Training'],
  ['फ्री ड्राइव', 'Free Drive']
];

function applyLanguageToEntireGame() {
  var isEn = (typeof lang !== 'undefined' && lang === 'en');
  var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
  var node;

  while ((node = walker.nextNode())) {
    var val = node.nodeValue;
    if (!val || !val.trim()) continue;

    for (var i = 0; i < FULL_EN_DICT.length; i++) {
      var hiStr = FULL_EN_DICT[i][0];
      var enStr = FULL_EN_DICT[i][1];
      if (isEn && val.indexOf(hiStr) !== -1) {
        val = val.split(hiStr).join(enStr);
      } else if (!isEn && val.indexOf(enStr) !== -1) {
        val = val.split(enStr).join(hiStr);
      }
    }
    if (node.nodeValue !== val) {
      node.nodeValue = val;
    }
  }
}
// ==========================================
// PART 2: हर मेन्यू और बटन क्लिक पर भाषा सिंक रखना
// ==========================================
var origSetLangAll = setLang;
setLang = function(l) {
  origSetLangAll(l);
  applyLanguageToEntireGame();
};

var origOpenGarageLang = openGarageModal;
openGarageModal = function() {
  origOpenGarageLang();
  applyLanguageToEntireGame();
};

var origRenderGarageLang = renderGarageTabContent;
renderGarageTabContent = function() {
  origRenderGarageLang();
  applyLanguageToEntireGame();
};

var origOpenSettingsLang = openSettingsModal;
openSettingsModal = function() {
  origOpenSettingsLang();
  applyLanguageToEntireGame();
};

var origOpenRaceLang = openRaceModeSelector;
openRaceModeSelector = function() {
  origOpenRaceLang();
  applyLanguageToEntireGame();
};

var origCrashCardLang = openCrashSummaryCard;
openCrashSummaryCard = function() {
  origCrashCardLang();
  applyLanguageToEntireGame();
};

var loopKeepLanguageSync = loop;
loop = function() {
  loopKeepLanguageSync();
  if (typeof lang !== 'undefined' && lang === 'en') {
    var rkEl = document.getElementById('rank-badge-val');
    if (rkEl && rkEl.textContent) {
      applyLanguageToEntireGame();
    }
  }
};

applyLanguageToEntireGame();
// ==========================================
// PART 1: कार की स्पीड को स्मूथ और नियंत्रित करने वाला मास्टर इंजन
// ==========================================
var masterControlledSpeed = 0;

function computeTrueCarSpeed(prevSpd) {
  var model = (typeof garageData !== 'undefined' && garageData.selectedCar) ? garageData.selectedCar : 'bmw';
  var stat = (typeof CAR_PERFORMANCE_STATS !== 'undefined' && CAR_PERFORMANCE_STATS[model])
    ? CAR_PERFORMANCE_STATS[model]
    : { topKmh: 250, accel: 0.0045 };

  var targetTopKmh = (typeof getActiveCarTopKmh === 'function') ? getActiveCarTopKmh(model) : stat.topKmh;
  var u = (typeof garageData !== 'undefined' && garageData.upgrades) ? garageData.upgrades : { engine: 1, nitro: 1, brakes: 1 };

  var maxSpd = targetTopKmh / 110;
  var accelRatio = targetTopKmh / Math.max(100, stat.topKmh);

  // 1. रेस (Gas) दबाने पर 0 से टॉप स्पीड तक बिल्कुल धीरे-धीरे और स्मूथ बढ़ना
  if (keys.u) {
    // 0.0028 प्रति फ्रेम = लगभग 8 से 10 सेकंड में आराम से टॉप स्पीड पर पहुँचेगी
    var baseStep = (0.0026 + (u.engine - 1) * 0.00035) * Math.max(0.75, Math.min(1.3, accelRatio));

    // शुरुआत (0 से 60 km/h) में थोड़ा अच्छा पिकअप और ऊपर जाकर धीरे-धीरे बढ़ना
    if (prevSpd < 0.6) baseStep *= 1.25;

    var nitroActive = (typeof isNitro !== 'undefined' && isNitro && typeof nitroFuel !== 'undefined' && nitroFuel > 0);
    if (nitroActive) {
      var nStep = baseStep + 0.0055 + (u.nitro - 1) * 0.0008;
      return Math.min(prevSpd + nStep, maxSpd + 0.50);
    }

    // अगर नाइट्रो छोड़ने के बाद स्पीड सामान्य टॉप स्पीड से ऊपर है, तो धीरे-धीरे वापस सामान्य पर आएगी
    if (prevSpd > maxSpd) {
      return Math.max(maxSpd, prevSpd - 0.008);
    }
    return Math.min(prevSpd + baseStep, maxSpd);
  }

  // 2. ब्रेक दबाने पर स्मूथ और नियंत्रित ब्रेकिंग
  if (keys.d) {
    var brkStep = 0.018 + (u.brakes - 1) * 0.003;
    return Math.max(0, prevSpd - brkStep);
  }

  // 3. रेस छोड़ने पर कार का धीरे-धीरे अपने आप धीमा होना (Engine Braking)
  return Math.max(0, prevSpd - 0.0032);
}
// ==========================================
// PART 2: पुराने सभी डबल-स्पीड लूप्स को लॉक करके एक स्मूथ स्पीड लागू करना
// ==========================================
var startWithZeroMasterSpd = startGame;
startGame = function() {
  masterControlledSpeed = 0;
  realSmoothSpeed = 0;
  speed = 0;
  startWithZeroMasterSpd();
};

var loopSingleSmoothSpeed = loop;
loop = function() {
  if (!active) {
    masterControlledSpeed = 0;
    loopSingleSmoothSpeed();
    return;
  }

  // अगले फ्रेम की सही सटीक स्पीड पहले से तय करना
  var nextControlledSpd = computeTrueCarSpeed(masterControlledSpeed);
  masterControlledSpeed = nextControlledSpd;
  realSmoothSpeed = nextControlledSpd;
  speed = nextControlledSpd;

  loopSingleSmoothSpeed();

  // पुराने किसी भी लूप द्वारा बढ़ाई गई अतिरिक्त स्पीड को वापस सही मान पर लॉक करना
  speed = masterControlledSpeed;
  realSmoothSpeed = masterControlledSpeed;

  var displayKmh = Math.round(masterControlledSpeed * 110);
  var spEl = document.getElementById('sp');
  if (spEl) spEl.textContent = displayKmh;
};
// ==========================================
// PART 1: सेटिंग्स में Steering Wheel और Phone Tilt कंट्रोल UI जोड़ना
// ==========================================
var steerControlType = localStorage.getItem('carRaceSteerType') || 'buttons';
var wheelSteerVal = 0;
var tiltSteerVal = 0;
var isDraggingWheel = false;
var wheelCurrentAngle = 0;

function initSteeringOptionsUI() {
  var sModal = document.getElementById('settings-modal');
  if (sModal && !document.getElementById('steer-settings-box')) {
    var card = sModal.querySelector('div');
    if (card) {
      var stDiv = document.createElement('div');
      stDiv.id = 'steer-settings-box';
      stDiv.style.marginBottom = '9px';

      var lbl = document.createElement('div');
      lbl.textContent = '🎮 कंट्रोल चुनें (Controls):';
      Object.assign(lbl.style, {
        textAlign: 'left',
        marginBottom: '5px',
        color: '#cbd5e1',
        fontSize: '0.85rem',
        fontWeight: 'bold'
      });
      stDiv.appendChild(lbl);

      var row = document.createElement('div');
      Object.assign(row.style, { display: 'flex', gap: '5px' });

      var opts = [
        { id: 'buttons', txt: '◀ ▶ बटन' },
        { id: 'wheel', txt: '🎡 स्टीयरिंग' },
        { id: 'tilt', txt: '📱 फ़ोन टिल्ट' }
      ];

      opts.forEach(function(o) {
        var b = document.createElement('button');
        b.id = 'stbtn-' + o.id;
        b.textContent = o.txt;
        Object.assign(b.style, {
          flex: '1',
          padding: '6px 4px',
          borderRadius: '7px',
          border: '1.5px solid #38bdf8',
          background: (steerControlType === o.id) ? '#38bdf8' : '#1e293b',
          color: (steerControlType === o.id) ? '#0f172a' : '#ffffff',
          fontSize: '0.75rem',
          fontWeight: 'bold',
          cursor: 'pointer'
        });
        b.onclick = function() {
          setSteerControlType(o.id);
        };
        row.appendChild(b);
      });

      stDiv.appendChild(row);
      card.insertBefore(stDiv, card.lastElementChild);
    }
  }

  // बाएँ कोने में टच से घूमने वाला असली स्टीयरिंग व्हील बनाना
  var ctrl = document.getElementById('ctrl');
  if (ctrl && !document.getElementById('touch-steering-wheel')) {
    var wheel = document.createElement('div');
    wheel.id = 'touch-steering-wheel';
    Object.assign(wheel.style, {
      position: 'fixed',
      bottom: '18px',
      left: '20px',
      width: '124px',
      height: '124px',
      borderRadius: '50%',
      border: '12px solid #1e293b',
      outline: '3px solid #38bdf8',
      background: 'rgba(9, 13, 22, 0.35)',
      boxShadow: '0 8px 20px rgba(0,0,0,0.8), inset 0 0 12px rgba(56,189,248,0.35)',
      display: 'none',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: '16',
      touchAction: 'none',
      cursor: 'grab'
    });

    // स्टीयरिंग व्हील के ऊपर का लाल सेंटर निशान
    var topMark = document.createElement('div');
    Object.assign(topMark.style, {
      position: 'absolute',
      top: '-12px',
      left: '50%',
      transform: 'translateX(-50%)',
      width: '12px',
      height: '12px',
      background: '#ef4444',
      borderRadius: '2px'
    });
    wheel.appendChild(topMark);

    // बीच की हॉरिजॉन्टल और वर्टिकल स्पोक्स
    var hSpoke = document.createElement('div');
    Object.assign(hSpoke.style, {
      position: 'absolute',
      width: '100%',
      height: '10px',
      background: '#334155'
    });
    wheel.appendChild(hSpoke);

    var vSpoke = document.createElement('div');
    Object.assign(vSpoke.style, {
      position: 'absolute',
      bottom: '0',
      width: '11px',
      height: '50%',
      background: '#334155'
    });
    wheel.appendChild(vSpoke);

    // बीच का GT हब
    var hub = document.createElement('div');
    hub.textContent = 'GT';
    Object.assign(hub.style, {
      position: 'relative',
      zIndex: '2',
      width: '36px',
      height: '36px',
      borderRadius: '50%',
      background: '#0f172a',
      border: '2px solid #facc15',
      color: '#facc15',
      fontSize: '0.75rem',
      fontWeight: '900',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    });
    wheel.appendChild(hub);

    ctrl.appendChild(wheel);
  }
}
// ==========================================
// PART 2: स्टीयरिंग व्हील और फ़ोन टिल्ट (Gyroscope) से कार मोड़ने का लॉजिक
// ==========================================
function setSteerControlType(type) {
  steerControlType = type;
  localStorage.setItem('carRaceSteerType', type);
  wheelSteerVal = 0;
  tiltSteerVal = 0;
  wheelCurrentAngle = 0;

  ['buttons', 'wheel', 'tilt'].forEach(function(id) {
    var b = document.getElementById('stbtn-' + id);
    if (!b) return;
    b.style.background = (id === type) ? '#38bdf8' : '#1e293b';
    b.style.color = (id === type) ? '#0f172a' : '#ffffff';
  });

  var lBtn = document.getElementById('l-btn');
  var rBtn = document.getElementById('r-btn');
  var hBtn = document.getElementById('horn-btn');
  var wheel = document.getElementById('touch-steering-wheel');

  if (type === 'buttons') {
    if (lBtn) lBtn.style.display = 'block';
    if (rBtn) rBtn.style.display = 'block';
    if (wheel) wheel.style.display = 'none';
    if (hBtn) hBtn.style.left = '188px';
  } else if (type === 'wheel') {
    if (lBtn) lBtn.style.display = 'none';
    if (rBtn) rBtn.style.display = 'none';
    if (wheel) wheel.style.display = 'flex';
    if (hBtn) hBtn.style.left = '158px';
  } else if (type === 'tilt') {
    if (lBtn) lBtn.style.display = 'none';
    if (rBtn) rBtn.style.display = 'none';
    if (wheel) wheel.style.display = 'none';
    if (hBtn) hBtn.style.left = '20px';

    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission().catch(function() {});
    }
  }
}

initSteeringOptionsUI();
setSteerControlType(steerControlType);

// 1. स्टीयरिंग व्हील टच और माउस रोटेशन इवेंट्स
(function bindSteeringWheelDrag() {
  var wheel = document.getElementById('touch-steering-wheel');
  if (!wheel) return;

  function updateWheelFromPointer(clientX, clientY) {
    var rect = wheel.getBoundingClientRect();
    var cx = rect.left + rect.width / 2;
    var cy = rect.top + rect.height / 2;
    var ang = Math.atan2(clientY - cy, clientX - cx) * (180 / Math.PI) + 90;
    if (ang > 180) ang -= 360;
    if (ang < -110) ang = -110;
    if (ang > 110) ang = 110;
    wheelCurrentAngle = ang;
    wheelSteerVal = ang / 95;
    wheel.style.transform = 'rotate(' + ang + 'deg)';
  }

  wheel.addEventListener('pointerdown', function(e) {
    e.preventDefault();
    e.stopPropagation();
    isDraggingWheel = true;
    updateWheelFromPointer(e.clientX, e.clientY);
  });

  window.addEventListener('pointermove', function(e) {
    if (!isDraggingWheel) return;
    updateWheelFromPointer(e.clientX, e.clientY);
  });

  window.addEventListener('pointerup', function() {
    if (!isDraggingWheel) return;
    isDraggingWheel = false;
    wheelCurrentAngle = 0;
    wheelSteerVal = 0;
    wheel.style.transform = 'rotate(0deg)';
  });
})();

// 2. मोबाइल फ़ोन को बाएँ-दाएँ झुकाने (Tilt Sensor) से कार मोड़ना
window.addEventListener('deviceorientation', function(e) {
  if (steerControlType !== 'tilt' || !active) return;
  var gamma = e.gamma;
  if (gamma === null || gamma === undefined) return;

  if (Math.abs(gamma) < 3) {
    tiltSteerVal = 0;
  } else {
    var clamped = Math.max(-28, Math.min(28, gamma));
    tiltSteerVal = clamped / 24;
  }
});

// 3. मुख्य लूप में स्टीयरिंग व्हील और फ़ोन टिल्ट की गति लागू करना
var loopWithCustomSteering = loop;
loop = function() {
  loopWithCustomSteering();
  if (!active || speed <= 0.02) return;

  var u = (typeof garageData !== 'undefined' && garageData.upgrades) ? garageData.upgrades : { handling: 1 };
  var steerPower = 0.22 + (u.handling - 1) * 0.035;

  if (steerControlType === 'wheel' && Math.abs(wheelSteerVal) > 0.04) {
    px += wheelSteerVal * steerPower;
    smoothTurn += (wheelSteerVal - smoothTurn) * 0.18;
  } else if (steerControlType === 'tilt' && Math.abs(tiltSteerVal) > 0.04) {
    px += tiltSteerVal * steerPower;
    smoothTurn += (tiltSteerVal - smoothTurn) * 0.18;
  }

  if (px < -7.2) px = -7.2;
  if (px > 7.2) px = 7.2;
};

// भाषा बदलने पर नए कंट्रोल बटनों का अनुवाद भी जोड़ना
if (typeof FULL_EN_DICT !== 'undefined') {
  FULL_EN_DICT.push(['🎮 कंट्रोल चुनें (Controls):', '🎮 Select Controls:']);
  FULL_EN_DICT.push(['◀ ▶ बटन', '◀ ▶ Buttons']);
  FULL_EN_DICT.push(['🎡 स्टीयरिंग', '🎡 Steering']);
  FULL_EN_DICT.push(['📱 फ़ोन टिल्ट', '📱 Phone Tilt']);
}
// ==========================================
// PART 1: मक्खन जैसा स्मूथ स्टीयरिंग मोमेंटम (No Jerk / Lag Fix)
// ==========================================
var smoothSteerVel = 0;
var smoothTiltFiltered = 0;

function computeSmoothSteeringDelta() {
  if (!active || speed <= 0.02) {
    smoothSteerVel = 0;
    return 0;
  }

  var u = (typeof garageData !== 'undefined' && garageData.upgrades) ? garageData.upgrades : { handling: 1 };
  var maxLatSpeed = 0.16 + (u.handling - 1) * 0.022;

  // टारगेट स्टीयरिंग इनपुट (-1 से +1 के बीच) निकालना
  var targetInput = 0;
  var mode = (typeof steerControlType !== 'undefined') ? steerControlType : 'buttons';

  if (mode === 'buttons') {
    if (keys.l && !keys.r) targetInput = -1;
    else if (keys.r && !keys.l) targetInput = 1;
  } else if (mode === 'wheel') {
    targetInput = (typeof wheelSteerVal !== 'undefined') ? Math.max(-1, Math.min(1, wheelSteerVal)) : 0;
  } else if (mode === 'tilt') {
    targetInput = (typeof tiltSteerVal !== 'undefined') ? Math.max(-1, Math.min(1, tiltSteerVal)) : 0;
  }

  // स्मूथ एक्सेलरेशन और डैम्पिंग (झटके की जगह धीरे-धीरे मुड़ना और धीरे-धीरे सीधा होना)
  var responseRate = (targetInput !== 0) ? 0.11 : 0.15;
  var targetVel = targetInput * maxLatSpeed;
  smoothSteerVel += (targetVel - smoothSteerVel) * responseRate;

  if (Math.abs(smoothSteerVel) < 0.0005) smoothSteerVel = 0;
  return smoothSteerVel;
}

// फ़ोन टिल्ट सेंसर के झटकों को फ़िल्टर (Low-Pass Filter) करना
window.addEventListener('deviceorientation', function(e) {
  if (typeof steerControlType === 'undefined' || steerControlType !== 'tilt' || !active) return;
  var gamma = e.gamma;
  if (gamma === null || gamma === undefined) return;

  var rawTilt = 0;
  if (Math.abs(gamma) >= 2.5) {
    var clamped = Math.max(-26, Math.min(26, gamma));
    rawTilt = clamped / 24;
  }
  // सेंसर के कंपन (jitter) को शांत करना
  smoothTiltFiltered += (rawTilt - smoothTiltFiltered) * 0.22;
  tiltSteerVal = smoothTiltFiltered;
});
// ==========================================
// PART 2: डबल-जर्क रोककर सिंगल स्मूथ स्टीयरिंग लागू करना
// ==========================================
var startResetSteerVel = startGame;
startGame = function() {
  smoothSteerVel = 0;
  smoothTiltFiltered = 0;
  startResetSteerVel();
};

var loopMasterSmoothSteer = loop;
loop = function() {
  var prevFramePx = px;
  loopMasterSmoothSteer();

  if (!active) {
    smoothSteerVel = 0;
    return;
  }

  // पुराने लूप्स के झटकेदार बदलाव को हटाकर पिछली सही पोज़िशन से स्मूथ मोड़ना
  var deltaX = computeSmoothSteeringDelta();
  var nextPx = prevFramePx + deltaX;

  var limitX = (typeof isCockpitView !== 'undefined' && isCockpitView) ? 7.0 : 7.2;
  if (nextPx < -limitX) {
    nextPx = -limitX;
    smoothSteerVel = 0;
  } else if (nextPx > limitX) {
    nextPx = limitX;
    smoothSteerVel = 0;
  }

  px = nextPx;

  // कार की बॉडी और कॉकपिट स्टीयरिंग व्हील का झुकाव भी बिल्कुल स्मूथ रखना
  var targetTiltVisual = deltaX * 5.2;
  smoothTurn += (targetTiltVisual - smoothTurn) * 0.14;
};

// स्टीयरिंग व्हील के लिए touchcancel सुरक्षा (ताकि उँगली फिसलने पर व्हील अटके नहीं)
(function fixWheelTouchCancel() {
  var wheel = document.getElementById('touch-steering-wheel');
  if (!wheel) return;
  window.addEventListener('pointercancel', function() {
    if (typeof isDraggingWheel !== 'undefined' && isDraggingWheel) {
      isDraggingWheel = false;
      wheelCurrentAngle = 0;
      wheelSteerVal = 0;
      wheel.style.transform = 'rotate(0deg)';
    }
  });
})();
// ==========================================
// स्टीयरिंग को पानी में तैरने (Floaty) से रोककर असली रोड-ग्रिप देना
// ==========================================
computeSmoothSteeringDelta = function() {
  if (!active || speed <= 0.02) {
    smoothSteerVel = 0;
    return 0;
  }

  var u = (typeof garageData !== 'undefined' && garageData.upgrades) ? garageData.upgrades : { handling: 1 };
  // तेज़ और सटीक मोड़ने के लिए परफेक्ट टर्निंग पावर
  var maxLatSpeed = 0.24 + (u.handling - 1) * 0.025;

  var targetInput = 0;
  var mode = (typeof steerControlType !== 'undefined') ? steerControlType : 'buttons';

  if (mode === 'buttons') {
    if (keys.l && !keys.r) targetInput = -1;
    else if (keys.r && !keys.l) targetInput = 1;
  } else if (mode === 'wheel') {
    targetInput = (typeof wheelSteerVal !== 'undefined') ? Math.max(-1, Math.min(1, wheelSteerVal)) : 0;
  } else if (mode === 'tilt') {
    targetInput = (typeof tiltSteerVal !== 'undefined') ? Math.max(-1, Math.min(1, tiltSteerVal)) : 0;
  }

  // दबाने पर तेज़ प्रतिक्रिया (0.28) और छोड़ते ही तुरंत रोड-ग्रिप के साथ सीधा होना (0.42)
  var responseRate = (targetInput !== 0) ? 0.28 : 0.42;
  var targetVel = targetInput * maxLatSpeed;
  smoothSteerVel += (targetVel - smoothSteerVel) * responseRate;

  if (Math.abs(smoothSteerVel) < 0.002) smoothSteerVel = 0;
  return smoothSteerVel;
};
// ==========================================
// PART 1: मोबाइल मल्टी-टच (Race + Left/Right एक साथ) और छोटी स्क्रीन फिट
// ==========================================
(function initMobileMultiTouchAndFit() {
  // 1. मोबाइल स्क्रीन पर ज़ूम, बाउंस और टेक्स्ट सिलेक्शन पूरी तरह बंद करना
  var metaVp = document.querySelector('meta[name="viewport"]');
  if (!metaVp) {
    metaVp = document.createElement('meta');
    metaVp.name = 'viewport';
    document.head.appendChild(metaVp);
  }
  metaVp.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no';

  document.documentElement.style.touchAction = 'none';
  document.body.style.touchAction = 'none';
  document.body.style.overscrollBehavior = 'none';

  // 2. मल्टी-टच ट्रैकिंग (हर उँगली की अलग पहचान ताकि एक साथ Race + Steer + Nitro चले)
  var activeTouches = {};

  function syncKeysFromTouches() {
    var hasU = false, hasD = false, hasL = false, hasR = false, hasN = false;
    for (var pid in activeTouches) {
      var act = activeTouches[pid];
      if (act === 'u') hasU = true;
      else if (act === 'd') hasD = true;
      else if (act === 'l') hasL = true;
      else if (act === 'r') hasR = true;
      else if (act === 'n') hasN = true;
    }
    keys.u = hasU;
    keys.d = hasD;
    keys.l = hasL;
    keys.r = hasR;
    if (typeof isNitro !== 'undefined') {
      isNitro = hasN && (typeof nitroFuel !== 'undefined' && nitroFuel > 2);
    }
  }

  function bindIndependentTouch(elId, actionCode, extraFn) {
    var el = document.getElementById(elId);
    if (!el) return;

    // पुराने सिंगल-टच इवेंट्स हटाकर मल्टी-टच से बदलना
    el.onpointerdown = el.onmousedown = el.ontouchstart = null;
    el.onpointerup = el.onpointerleave = el.onmouseup = el.ontouchend = null;
    el.style.touchAction = 'none';

    el.addEventListener('pointerdown', function(e) {
      e.preventDefault();
      e.stopPropagation();
      if (el.setPointerCapture) {
        try { el.setPointerCapture(e.pointerId); } catch (err) {}
      }
      activeTouches[e.pointerId] = actionCode;
      syncKeysFromTouches();
      if (extraFn) extraFn();
    });

    var releaseFn = function(e) {
      if (activeTouches[e.pointerId] !== undefined) {
        delete activeTouches[e.pointerId];
        syncKeysFromTouches();
      }
    };

    el.addEventListener('pointerup', releaseFn);
    el.addEventListener('pointercancel', releaseFn);
  }

  bindIndependentTouch('gas', 'u');
  bindIndependentTouch('brk', 'd');
  bindIndependentTouch('l-btn', 'l');
  bindIndependentTouch('r-btn', 'r');
  bindIndependentTouch('nitro-btn', 'n');

  var hBtn = document.getElementById('horn-btn');
  if (hBtn) {
    hBtn.style.touchAction = 'none';
    hBtn.onpointerdown = hBtn.onmousedown = null;
    hBtn.addEventListener('pointerdown', function(e) {
      e.preventDefault();
      e.stopPropagation();
      if (typeof triggerCarHorn === 'function') triggerCarHorn();
    });
  }

  // पुराने ग्लोबल pointerup को ओवरराइट करना जो एक उँगली उठने पर सारे बटन बंद कर देता था
  window.addEventListener('pointerup', function(e) {
    if (activeTouches[e.pointerId] !== undefined) {
      delete activeTouches[e.pointerId];
      syncKeysFromTouches();
    }
  }, true);
})();
// ==========================================
// PART 2: फ़ोन प्रोसेसर लैग-फ्री ऑप्टिमाइज़ेशन और छोटी स्क्रीन रिस्पॉन्सिव लेआउट
// ==========================================
function fitGameToPhoneScreen() {
  var w = window.innerWidth;
  var h = window.innerHeight;
  var isSmallPhone = (w < 680 || h < 440);

  // 1. ऊपर HUD बार को छोटी स्क्रीन पर कॉम्पैक्ट और साफ़ रखना
  var hud = document.getElementById('hud');
  if (hud) {
    hud.style.top = isSmallPhone ? '8px' : '15px';
    hud.style.left = isSmallPhone ? '8px' : '15px';
    hud.style.right = isSmallPhone ? '8px' : '15px';
  }

  var pill = document.querySelector('#hud .pill');
  if (pill) {
    pill.style.padding = isSmallPhone ? '6px 10px' : '10px 18px';
    pill.style.fontSize = isSmallPhone ? '0.74rem' : '0.95rem';
  }

  // 2. बाईं तरफ़ के मिशन कार्ड और रडार को छोटी स्क्रीन पर फिट करना
  var tCard = document.getElementById('task-card');
  if (tCard) {
    tCard.style.top = isSmallPhone ? '44px' : '65px';
    tCard.style.left = isSmallPhone ? '8px' : '15px';
    tCard.style.minWidth = isSmallPhone ? '160px' : '215px';
    tCard.style.padding = isSmallPhone ? '6px 9px' : '10px 14px';
    var tkDesc = document.getElementById('tk-desc');
    if (tkDesc) tkDesc.style.fontSize = isSmallPhone ? '0.76rem' : '0.9rem';
  }

  // 3. मोबाइल स्क्रीन पर पैडल्स, स्टीयरिंग और नाइट्रो बोतल की परफेक्ट पोज़िशन
  var lBtn = document.getElementById('l-btn');
  var rBtn = document.getElementById('r-btn');
  var hBtn = document.getElementById('horn-btn');
  var brk = document.getElementById('brk');
  var gas = document.getElementById('gas');
  var nBtn = document.getElementById('nitro-btn');
  var wheel = document.getElementById('touch-steering-wheel');
  var pedals = document.querySelector('.pedals');

  if (isSmallPhone) {
    if (lBtn) { lBtn.style.left = '10px'; lBtn.style.bottom = '12px'; lBtn.style.width = '58px'; lBtn.style.height = '58px'; }
    if (rBtn) { rBtn.style.left = '76px'; rBtn.style.bottom = '12px'; rBtn.style.width = '58px'; rBtn.style.height = '58px'; }
    if (wheel) { wheel.style.left = '12px'; wheel.style.bottom = '12px'; wheel.style.width = '104px'; wheel.style.height = '104px'; }
    if (hBtn) {
      hBtn.style.bottom = '12px';
      hBtn.style.width = '52px';
      hBtn.style.height = '58px';
      var stType = (typeof steerControlType !== 'undefined') ? steerControlType : 'buttons';
      hBtn.style.left = (stType === 'buttons') ? '142px' : (stType === 'wheel' ? '124px' : '12px');
    }
    if (pedals) { pedals.style.right = '10px'; pedals.style.bottom = '12px'; pedals.style.gap = '10px'; }
    if (brk) { brk.style.width = '58px'; brk.style.height = '64px'; }
    if (gas) { gas.style.width = '48px'; gas.style.height = '82px'; }
    if (nBtn) { nBtn.style.right = '84px'; nBtn.style.bottom = '86px'; nBtn.style.width = '52px'; nBtn.style.height = '56px'; }
  }

  // 4. मोबाइल प्रोसेसर पर 60 FPS स्मूथ चलाने के लिए कैनवास DPR को 1 पर लॉक करना
  if (typeof canvas !== 'undefined') {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
}

window.addEventListener('resize', fitGameToPhoneScreen);
fitGameToPhoneScreen();

// फ़ोन प्रोसेसर पर लैग रोकने के लिए भारी shadowBlur को हल्का करना
(function optimizePhoneGPU() {
  if (typeof ctx === 'undefined') return;
  var origShadowBlurDesc = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'shadowBlur');
  if (origShadowBlurDesc && origShadowBlurDesc.set) {
    Object.defineProperty(ctx, 'shadowBlur', {
      set: function(val) {
        // मोबाइल प्रोसेसर पर भारी ब्लर को अधिकतम 6 तक सीमित रखना ताकि FPS कभी न गिरे
        origShadowBlurDesc.set.call(this, Math.min(6, val));
      },
      get: function() {
        return origShadowBlurDesc.get.call(this);
      }
    });
  }
})();

// बाएँ रडार की पोज़िशन भी छोटी स्क्रीन के अनुसार ऑटो-फिट रखना
var origRadarForPhone = drawMiniTrafficRadar;
drawMiniTrafficRadar = function() {
  var isSmall = (window.innerWidth < 680 || window.innerHeight < 440);
  if (!isSmall) {
    origRadarForPhone();
    return;
  }

  var rx = 32, ry = 148, rw = 44, rh = 68;
  ctx.save();
  ctx.fillStyle = 'rgba(9, 13, 22, 0.85)';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(rx - rw / 2, ry - rh / 2, rw, rh, 8);
  ctx.fill();
  ctx.stroke();

  if (typeof traffic !== 'undefined') {
    for (var i = 0; i < traffic.length; i++) {
      var t = traffic[i];
      if (t.z > 2 && t.z < 120) {
        var dotX = rx + (t.x / 8.5) * (rw * 0.42);
        var dotY = (ry + 14) - ((t.z - 7.8) / 115) * (rh * 0.72);
        if (dotY >= ry - rh / 2 + 4 && dotY <= ry + rh / 2 - 4) {
          ctx.fillStyle = (t.z < 35 && Math.abs(t.x - px) < 2.5) ? '#ef4444' : '#facc15';
          ctx.beginPath();
          ctx.arc(dotX, dotY, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  var pDotX = rx + (px / 8.5) * (rw * 0.42);
  var pDotY = ry + 14;
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.moveTo(pDotX, pDotY - 4);
  ctx.lineTo(pDotX - 3.5, pDotY + 3.5);
  ctx.lineTo(pDotX + 3.5, pDotY + 3.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
};
// ==========================================
// PART 1: Android True Multi-Touch Scanner (e.touches Based)
// ==========================================
(function initTrueAndroidMultiTouch() {
  var btnIds = ['gas', 'brk', 'l-btn', 'r-btn', 'nitro-btn', 'horn-btn', 'touch-steering-wheel'];

  // 1. पुराने सिंगल-टच और बग वाले इवेंट्स को साफ़ करना
  btnIds.forEach(function(id) {
    var oldEl = document.getElementById(id);
    if (!oldEl || !oldEl.parentNode) return;
    var cleanEl = oldEl.cloneNode(true);
    cleanEl.style.touchAction = 'none';
    cleanEl.style.userSelect = 'none';
    oldEl.parentNode.replaceChild(cleanEl, oldEl);
  });

  // 2. स्क्रीन पर मौजूद सभी उँगलियों (touches) की स्थिति एक साथ जाँचना
  function evaluateAllTouches(touchList) {
    if (!active) return;

    var gasEl = document.getElementById('gas');
    var brkEl = document.getElementById('brk');
    var lEl = document.getElementById('l-btn');
    var rEl = document.getElementById('r-btn');
    var nEl = document.getElementById('nitro-btn');
    var wEl = document.getElementById('touch-steering-wheel');

    var hitU = false, hitD = false, hitL = false, hitR = false, hitN = false, hitWheel = false;

    function isInsideRect(tx, ty, el, pad) {
      if (!el || el.style.display === 'none') return false;
      var rc = el.getBoundingClientRect();
      if (rc.width === 0 || rc.height === 0) return false;
      return (tx >= rc.left - pad && tx <= rc.right + pad && ty >= rc.top - pad && ty <= rc.bottom + pad);
    }

    for (var i = 0; i < touchList.length; i++) {
      var t = touchList[i];
      var tx = t.clientX;
      var ty = t.clientY;

      if (isInsideRect(tx, ty, gasEl, 12)) hitU = true;
      if (isInsideRect(tx, ty, brkEl, 12)) hitD = true;
      if (isInsideRect(tx, ty, lEl, 12)) hitL = true;
      if (isInsideRect(tx, ty, rEl, 12)) hitR = true;
      if (isInsideRect(tx, ty, nEl, 12)) hitN = true;

      // अगर स्टीयरिंग व्हील मोड चालू है तो उसी उँगली से व्हील घुमाना
      if (wEl && wEl.style.display !== 'none' && isInsideRect(tx, ty, wEl, 24)) {
        hitWheel = true;
        var wRect = wEl.getBoundingClientRect();
        var cx = wRect.left + wRect.width / 2;
        var cy = wRect.top + wRect.height / 2;
        var ang = Math.atan2(ty - cy, tx - cx) * (180 / Math.PI) + 90;
        if (ang > 180) ang -= 360;
        if (ang < -110) ang = -110;
        if (ang > 110) ang = 110;
        if (typeof wheelCurrentAngle !== 'undefined') wheelCurrentAngle = ang;
        if (typeof wheelSteerVal !== 'undefined') wheelSteerVal = ang / 95;
        wEl.style.transform = 'rotate(' + ang + 'deg)';
      }
    }

    if (!hitWheel && wEl && wEl.style.display !== 'none') {
      if (typeof wheelCurrentAngle !== 'undefined') wheelCurrentAngle = 0;
      if (typeof wheelSteerVal !== 'undefined') wheelSteerVal = 0;
      wEl.style.transform = 'rotate(0deg)';
    }

    keys.u = hitU;
    keys.d = hitD;
    keys.l = hitL;
    keys.r = hitR;
    if (typeof isNitro !== 'undefined') {
      isNitro = hitN && (typeof nitroFuel !== 'undefined' && nitroFuel > 2);
    }
  }

  window._evalAndroidMultiTouch = evaluateAllTouches;
})();
// ==========================================
// PART 2: Touch Events और Horn Button को Multi-Touch से जोड़ना
// ==========================================
(function bindAndroidTouchListeners() {
  var ctrlLayer = document.getElementById('ctrl');
  if (ctrlLayer) {
    ctrlLayer.style.touchAction = 'none';

    var onTouchUpdate = function(e) {
      if (!active) return;
      // अगर ऊपर के HUD या सेटिंग्स पर टच नहीं है तो डिफ़ॉल्ट ब्राउज़र एक्शन रोकें
      if (e.target && e.target.tagName !== 'SELECT' && e.target.tagName !== 'INPUT') {
        e.preventDefault();
      }
      if (window._evalAndroidMultiTouch) {
        window._evalAndroidMultiTouch(e.touches);
      }
    };

    ctrlLayer.addEventListener('touchstart', onTouchUpdate, { passive: false });
    ctrlLayer.addEventListener('touchmove', onTouchUpdate, { passive: false });
    ctrlLayer.addEventListener('touchend', onTouchUpdate, { passive: false });
    ctrlLayer.addEventListener('touchcancel', onTouchUpdate, { passive: false });
  }

  // हॉर्न बटन (📢) को भी स्वतंत्र टच देना ताकि रेस/मोड़ते समय हॉर्न भी बज सके
  var hBtn = document.getElementById('horn-btn');
  if (hBtn) {
    hBtn.addEventListener('touchstart', function(e) {
      e.preventDefault();
      e.stopPropagation();
      if (typeof triggerCarHorn === 'function') triggerCarHorn();
    }, { passive: false });

    hBtn.addEventListener('mousedown', function(e) {
      e.preventDefault();
      if (typeof triggerCarHorn === 'function') triggerCarHorn();
    });
  }

  // Chromebook / PC कीबोर्ड और माउस के लिए भी सपोर्ट बनाए रखना
  var desktopIds = [
    { id: 'gas', k: 'u' },
    { id: 'brk', k: 'd' },
    { id: 'l-btn', k: 'l' },
    { id: 'r-btn', k: 'r' }
  ];
  desktopIds.forEach(function(item) {
    var el = document.getElementById(item.id);
    if (!el) return;
    el.addEventListener('mousedown', function(e) { e.preventDefault(); keys[item.k] = true; });
    el.addEventListener('mouseup', function() { keys[item.k] = false; });
    el.addEventListener('mouseleave', function() { keys[item.k] = false; });
  });

  var nBtn = document.getElementById('nitro-btn');
  if (nBtn) {
    nBtn.addEventListener('mousedown', function(e) {
      e.preventDefault();
      if (typeof nitroFuel !== 'undefined' && nitroFuel > 2) isNitro = true;
    });
    nBtn.addEventListener('mouseup', function() { isNitro = false; });
    nBtn.addEventListener('mouseleave', function() { isNitro = false; });
  }
})();
// ==========================================
// कार को स्क्रीन के निचले किनारे से हटाकर थोड़ा आगे (z = 11.2) शिफ्ट करना
// ==========================================
var PLAYER_CAR_Z = 11.2;

// 1. आपकी कार को नई आगे वाली पोज़िशन (z = 11.2) पर बनाना
var origDrawCustomForZ = drawCustomVehicle;
drawCustomVehicle = function(x, z, col, isP) {
  if (isP) {
    origDrawCustomForZ(x, PLAYER_CAR_Z, col, true);
    return;
  }
  origDrawCustomForZ(x, z, col, false);
};
if (typeof drawCar === 'function') drawCar = drawCustomVehicle;
if (typeof drawBMWCar === 'function') drawBMWCar = drawCustomVehicle;

// 2. एक्सीडेंट, शील्ड, नाइट्रो आग और रात की हेडलाइट को भी नई पोज़िशन (z = 11.2) पर सिंक करना
var loopWithShiftedCarZ = loop;
loop = function() {
  // पुराना लूप z = 7.8 पर टक्कर जाँचता है, इसलिए ट्रैफिक की Z को अस्थायी रूप से समायोजित करना
  var shiftOffset = PLAYER_CAR_Z - 7.8; // +3.4
  if (active && typeof traffic !== 'undefined') {
    for (var i = 0; i < traffic.length; i++) {
      traffic[i].z -= shiftOffset;
    }
  }

  loopWithShiftedCarZ();

  if (typeof traffic !== 'undefined') {
    for (var j = 0; j < traffic.length; j++) {
      traffic[j].z += shiftOffset;
    }
  }

  if (!active) return;

  // नाइट्रो की आग (Flame) को नई कार पोज़िशन के ठीक पीछे दिखाना
  if (typeof isNitro !== 'undefined' && isNitro && speed > 0.5 && !(typeof isCockpitView !== 'undefined' && isCockpitView)) {
    var pCarNew = proj(px, 0, PLAYER_CAR_Z);
    var fLen = 18 + Math.random() * 14;
    [-13, 13].forEach(function(ox) {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(pCarNew.x + ox - 5, pCarNew.y - 6);
      ctx.lineTo(pCarNew.x + ox, pCarNew.y + fLen);
      ctx.lineTo(pCarNew.x + ox + 5, pCarNew.y - 6);
      ctx.fill();
    });
  }

  // सुरक्षा शील्ड रिंग को भी नई कार पोज़िशन पर दिखाना
  if (typeof activeShield !== 'undefined' && activeShield && !(typeof isCockpitView !== 'undefined' && isCockpitView)) {
    var pSh = proj(px, 0.5, PLAYER_CAR_Z);
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(pSh.x, pSh.y - 10, 38, 20, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
};
// ==========================================
// PART 1: होम स्क्रीन पर Garage बटन को हमेशा साफ़ दिखाना (No Cut / Fit All)
// ==========================================
function fixHomeMenuCompactLayout() {
  var menu = document.getElementById('menu');
  if (!menu) return;

  var isLowHeight = (window.innerHeight < 500);

  Object.assign(menu.style, {
    justifyContent: 'center',
    gap: isLowHeight ? '7px' : '12px',
    padding: isLowHeight ? '8px 14px' : '16px',
    overflowY: 'auto'
  });

  // 1. ऊपर भाषा और सेटअप बटन को छोटा रखना
  var langRow = menu.querySelector('.lang');
  if (langRow && isLowHeight) {
    langRow.style.marginTop = '2px';
    langRow.querySelectorAll('button').forEach(function(b) {
      b.style.padding = '5px 10px';
      b.style.fontSize = '0.78rem';
    });
  }

  // 2. टाइटल को कॉम्पैक्ट करना ताकि ऊपर से न कटे
  var titleEl = document.getElementById('title');
  if (titleEl && isLowHeight) {
    titleEl.style.fontSize = '1.35rem';
    titleEl.style.margin = '0';
  }

  // 3. होम कार प्रिव्यू बॉक्स को छोटा और स्लीक करना
  var carStage = document.getElementById('home-car-preview');
  if (carStage && isLowHeight) {
    carStage.style.width = '220px';
    carStage.style.height = '84px';
    var can = carStage.querySelector('canvas');
    if (can) {
      can.style.width = '220px';
      can.style.height = '84px';
    }
  }

  // 4. कार व मोड ड्रॉपडाउन को कॉम्पैक्ट करना
  var rowEl = menu.querySelector('.row');
  if (rowEl && isLowHeight) {
    rowEl.style.gap = '8px';
    rowEl.querySelectorAll('select').forEach(function(s) {
      s.style.padding = '6px 10px';
      s.style.fontSize = '0.82rem';
    });
  }

  // 5. Start Race, Garage और 1v1 Race तीनों बटनों को एक ही हॉरिजॉन्टल लाइन में लाना!
  var startBtn = document.getElementById('start');
  var garageBtn = document.getElementById('open-garage-btn');
  var raceBtn = document.getElementById('open-race-modal-btn');

  if (startBtn && garageBtn && startBtn.parentNode) {
    var actionWrap = document.getElementById('home-main-buttons-row');
    if (!actionWrap) {
      actionWrap = document.createElement('div');
      actionWrap.id = 'home-main-buttons-row';
      Object.assign(actionWrap.style, {
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        gap: '10px',
        marginTop: '2px'
      });
      startBtn.parentNode.insertBefore(actionWrap, startBtn);
      actionWrap.appendChild(startBtn);
      actionWrap.appendChild(garageBtn);
      if (raceBtn) actionWrap.appendChild(raceBtn);
    }

    if (isLowHeight) {
      [startBtn, garageBtn, raceBtn].forEach(function(btn) {
        if (!btn) return;
        btn.style.padding = '9px 16px';
        btn.style.fontSize = '0.88rem';
      });
    }
  }
}

window.addEventListener('resize', fixHomeMenuCompactLayout);
fixHomeMenuCompactLayout();
// ==========================================
// PART 2: स्क्रीन रोटेटर बंद होने पर भी गेम को सिर्फ़ बड़ी (Landscape) स्क्रीन पर चलाना
// ==========================================
function lockAlwaysLargeLandscapeScreen() {
  // 1. Android / Browser Orientation API से Landscape लॉक करने की कोशिश
  if (screen.orientation && screen.orientation.lock) {
    screen.orientation.lock('landscape').catch(function() {});
  }

  // 2. यदि फ़ोन का रोटेटर बंद है और स्क्रीन सीधी (Portrait) खुली है, तो पूरे गेम को 90° घुमाकर बड़ी स्क्रीन बनाना
  var isPortrait = (window.innerHeight > window.innerWidth);
  var bodyEl = document.body;
  var htmlEl = document.documentElement;

  if (isPortrait) {
    var w = window.innerWidth;
    var h = window.innerHeight;
    Object.assign(bodyEl.style, {
      position: 'fixed',
      top: '0',
      left: '0',
      width: h + 'px',
      height: w + 'px',
      transform: 'rotate(90deg) translateY(-' + w + 'px)',
      transformOrigin: 'top left',
      overflow: 'hidden'
    });
    if (typeof canvas !== 'undefined') {
      canvas.width = h;
      canvas.height = w;
    }
  } else {
    Object.assign(bodyEl.style, {
      position: 'static',
      width: '100%',
      height: '100%',
      transform: 'none'
    });
    if (typeof canvas !== 'undefined') {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
  }

  if (typeof fixHomeMenuCompactLayout === 'function') {
    fixHomeMenuCompactLayout();
  }
}

// पहली बार स्क्रीन छूते ही या लोड होते ही Landscape मोड लॉक करना
window.addEventListener('load', lockAlwaysLargeLandscapeScreen);
window.addEventListener('resize', lockAlwaysLargeLandscapeScreen);
window.addEventListener('pointerdown', function() {
  if (screen.orientation && screen.orientation.lock) {
    screen.orientation.lock('landscape').catch(function() {});
  }
}, { once: false });

lockAlwaysLargeLandscapeScreen();
// ==========================================
// स्क्रीन पर दिखने वाले "Powered by Netlify" बैज को हमेशा के लिए हटाना
// ==========================================
function hideNetlifyBadge() {
  var allLinks = document.querySelectorAll('a, div, iframe');
  for (var i = 0; i < allLinks.length; i++) {
    var el = allLinks[i];
    var txt = (el.textContent || '').toLowerCase();
    var href = (el.getAttribute('href') || '').toLowerCase();
    var idStr = (el.id || '').toLowerCase();

    if (
      txt.indexOf('powered by netlify') !== -1 ||
      href.indexOf('netlify.com') !== -1 ||
      idStr.indexOf('netlify') !== -1
    ) {
      el.style.setProperty('display', 'none', 'important');
      el.style.setProperty('visibility', 'hidden', 'important');
      el.style.setProperty('opacity', '0', 'important');
      el.style.setProperty('pointer-events', 'none', 'important');
    }
  }
}

hideNetlifyBadge();
setInterval(hideNetlifyBadge, 800);
// ==========================================
// नाइट्रो थ्रस्ट (Flame) को एक जगह फिक्स करना और कार के उछलने पर साथ ऊपर उठाना
// ==========================================
var drawCarWithAttachedNitro = drawPlayerCarStyled;
drawPlayerCarStyled = function(targetCtx, cx, cy, cw, ch, turn, wA) {
  // 1. पहले कार को बनाना
  drawCarWithAttachedNitro(targetCtx, cx, cy, cw, ch, turn, wA);

  // 2. केवल लाइव रेस में प्लेयर कार पर ही नाइट्रो की आग बनाना
  if (targetCtx !== ctx || !active) return;
  if (typeof isCockpitView !== 'undefined' && isCockpitView) return;

  var nitroOn = (typeof isNitro !== 'undefined' && isNitro && speed > 0.35);
  if (!nitroOn) return;

  // ध्यान दें: drawCarWithAttachedNitro पहले से ही जंप के समय cy को ऊपर उठा देता है,
  // इसलिए यहाँ cx और cy से सीधे जोड़ने पर आग हमेशा कार के एग्जॉस्ट से ही चिपकी रहेगी!
  targetCtx.save();
  targetCtx.translate(cx, cy);
  targetCtx.rotate(turn * 0.08);

  var fLen = ch * (0.28 + Math.random() * 0.22);
  var pipeY = -ch * 0.16;

  [-0.22, 0.22].forEach(function(pxRatio) {
    var exX = pxRatio * cw;

    // बाहरी चमकती नीली लपट (Outer Blue Flame)
    targetCtx.fillStyle = '#38bdf8';
    targetCtx.beginPath();
    targetCtx.moveTo(exX - cw * 0.055, pipeY);
    targetCtx.lineTo(exX, pipeY + fLen);
    targetCtx.lineTo(exX + cw * 0.055, pipeY);
    targetCtx.closePath();
    targetCtx.fill();

    // अंदरूनी सुनहरी-सफ़ेद लपट (Inner Hot Core)
    targetCtx.fillStyle = '#fef08a';
    targetCtx.beginPath();
    targetCtx.moveTo(exX - cw * 0.028, pipeY);
    targetCtx.lineTo(exX, pipeY + fLen * 0.58);
    targetCtx.lineTo(exX + cw * 0.028, pipeY);
    targetCtx.closePath();
    targetCtx.fill();
  });

  targetCtx.restore();
};

// पुराने लूप्स द्वारा ज़मीन पर या दो जगह बनने वाली अतिरिक्त आग को साफ करना
var loopCleanSingleNitro = loop;
loop = function() {
  var savedNitro = (typeof isNitro !== 'undefined') ? isNitro : false;
  // पुराने लूप्स को अतिरिक्त आग बनाने से रोकने के लिए अस्थायी रूप से false रखना
  if (typeof isNitro !== 'undefined') isNitro = false;

  loopCleanSingleNitro();

  // असली नाइट्रो स्थिति वापस बहाल करना ताकि स्पीड और साउंड सामान्य रहें
  if (typeof isNitro !== 'undefined') isNitro = savedNitro;
};
// ==========================================
// नाइट्रो बूस्ट (Full Power) + कार से जुड़ा सिंगल थ्रस्टर (Jump Sync)
// ==========================================
var activeNitroThrustVisual = false;

var loopFixNitroPower = loop;
loop = function() {
  // 1. असली नाइट्रो बूस्ट स्थिति सुरक्षित रखना
  activeNitroThrustVisual = (typeof isNitro !== 'undefined' && isNitro && typeof nitroFuel !== 'undefined' && nitroFuel > 1 && speed > 0.25);

  // 2. पुराने लूप्स को ज़मीन पर अलग से आग बनाने से रोकने के लिए केवल उनका ड्रॉइंग फ्लैग रोकना,
  // लेकिन मुख्य लूप से पहले असली स्पीड और गैस अपडेट करना
  if (active && typeof isNitro !== 'undefined') {
    if (isNitro && nitroFuel > 0 && speed > 0.1) {
      nitroFuel = Math.max(0, nitroFuel - 0.65);
      if (nitroFuel <= 0) {
        isNitro = false;
        activeNitroThrustVisual = false;
      }
    } else {
      nitroFuel = Math.min(100, nitroFuel + 0.18);
    }
  }

  var savedNitroState = (typeof isNitro !== 'undefined') ? isNitro : false;
  if (typeof isNitro !== 'undefined') isNitro = false;

  loopFixNitroPower();

  if (typeof isNitro !== 'undefined') isNitro = savedNitroState;
};

// कार के एग्जॉस्ट से जुड़ी एक ही नीली-सुनहरी आग (जो कार उछलने पर साथ ऊपर उठेगी)
var carBeforeSingleFlame = drawPlayerCarStyled;
drawPlayerCarStyled = function(targetCtx, cx, cy, cw, ch, turn, wA) {
  carBeforeSingleFlame(targetCtx, cx, cy, cw, ch, turn, wA);

  if (targetCtx !== ctx || !active || !activeNitroThrustVisual) return;
  if (typeof isCockpitView !== 'undefined' && isCockpitView) return;

  targetCtx.save();
  targetCtx.translate(cx, cy);
  targetCtx.rotate(turn * 0.08);

  var fLen = ch * (0.30 + Math.random() * 0.22);
  var pipeY = -ch * 0.15;

  [-0.22, 0.22].forEach(function(pxRatio) {
    var exX = pxRatio * cw;

    targetCtx.fillStyle = '#38bdf8';
    targetCtx.beginPath();
    targetCtx.moveTo(exX - cw * 0.055, pipeY);
    targetCtx.lineTo(exX, pipeY + fLen);
    targetCtx.lineTo(exX + cw * 0.055, pipeY);
    targetCtx.closePath();
    targetCtx.fill();

    targetCtx.fillStyle = '#fef08a';
    targetCtx.beginPath();
    targetCtx.moveTo(exX - cw * 0.028, pipeY);
    targetCtx.lineTo(exX, pipeY + fLen * 0.58);
    targetCtx.lineTo(exX + cw * 0.028, pipeY);
    targetCtx.closePath();
    targetCtx.fill();
  });

  targetCtx.restore();
};
// ==========================================
// कार के हवा में उछलने (Jump) पर नाइट्रो थ्रस्ट को भी साथ ऊपर उठाना
// ==========================================
drawPlayerCarStyled = function(targetCtx, cx, cy, cw, ch, turn, wA) {
  // 1. पहले कार (और जंप के समय ऊपर उठी हुई कार) को बनाना
  carBeforeSingleFlame(targetCtx, cx, cy, cw, ch, turn, wA);

  // 2. केवल लाइव रेस और बाहर के व्यू में ही नाइट्रो थ्रस्ट दिखाना
  if (targetCtx !== ctx || !active || !activeNitroThrustVisual) return;
  if (typeof isCockpitView !== 'undefined' && isCockpitView) return;

  // 3. कार जितनी ऊँचाई (playerJumpY * 42) पर उछली है, आग को भी ठीक उतनी ही ऊँचाई पर ले जाना!
  var jumpLiftY = (typeof playerJumpY !== 'undefined' && playerJumpY > 0) ? (playerJumpY * 42) : 0;
  var realCarY = cy - jumpLiftY;

  targetCtx.save();
  targetCtx.translate(cx, realCarY);
  targetCtx.rotate(turn * 0.08);

  var fLen = ch * (0.34 + Math.random() * 0.24);
  var pipeY = -ch * 0.14;

  [-0.22, 0.22].forEach(function(pxRatio) {
    var exX = pxRatio * cw;

    // बाहरी चमकती नीली जेट लपट
    targetCtx.fillStyle = '#38bdf8';
    targetCtx.beginPath();
    targetCtx.moveTo(exX - cw * 0.06, pipeY);
    targetCtx.lineTo(exX, pipeY + fLen);
    targetCtx.lineTo(exX + cw * 0.06, pipeY);
    targetCtx.closePath();
    targetCtx.fill();

    // अंदरूनी सुनहरी-सफ़ेद लपट
    targetCtx.fillStyle = '#fef08a';
    targetCtx.beginPath();
    targetCtx.moveTo(exX - cw * 0.03, pipeY);
    targetCtx.lineTo(exX, pipeY + fLen * 0.58);
    targetCtx.lineTo(exX + cw * 0.03, pipeY);
    targetCtx.closePath();
    targetCtx.fill();
  });

  targetCtx.restore();
};
// ==========================================
// PART 1: 5 सबसे महंगी अल्ट्रा-लग्ज़री कारें और VIP कॉइन अपग्रेड्स
// ==========================================
var ULTRA_LUXURY_5_CARS = [
  { id: 'rollsroyce', name: '👑 Rolls-Royce Spectre',   price: 5000,  defCol: '#1e293b', desc: 'शाही अल्ट्रा-लग्ज़री कूपे', topKmh: 310, accel: 0.0056 },
  { id: 'bentley',    name: '💎 Bentley GT Speed',      price: 6500,  defCol: '#047857', desc: 'ब्रिटिश रॉयल स्पोर्ट्स',     topKmh: 345, accel: 0.0063 },
  { id: 'maserati',   name: '🔱 Maserati MC20 Cielo',   price: 8000,  defCol: '#0284c7', desc: 'इटैलियन लक्ज़री स्पाइडर',  topKmh: 365, accel: 0.0068 },
  { id: 'lavoiture',  name: '⚜️ Bugatti Voiture Noire', price: 11000, defCol: '#090d16', desc: '6-एग्जॉस्ट ब्लैक हाइपरकार', topKmh: 425, accel: 0.0079 },
  { id: 'zondahp',    name: '🏆 Pagani Zonda Barchetta',price: 15000, defCol: '#1d4ed8', desc: 'सबसे महंगी कलेक्टर कार',   topKmh: 460, accel: 0.0088 }
];

ULTRA_LUXURY_5_CARS.forEach(function(c) {
  if (typeof GARAGE_CARS !== 'undefined' && !GARAGE_CARS.some(function(x) { return x.id === c.id; })) {
    GARAGE_CARS.push({ id: c.id, name: c.name, price: c.price, defCol: c.defCol, desc: c.desc });
  }
  if (typeof CAR_PERFORMANCE_STATS !== 'undefined') {
    CAR_PERFORMANCE_STATS[c.id] = { topKmh: c.topKmh, accel: c.accel };
  }
});

// कॉइन्स खर्च करने के लिए '⚡ इंजन अपग्रेड' टैब में 3 महंगे VIP लक्ज़री अपग्रेड्स जोड़ना
if (typeof garageData !== 'undefined') {
  if (!garageData.vipPerks) {
    garageData.vipPerks = { royalHorn: false, turboOverdrive: false, diamondAura: false };
  }
}

function buyVipLuxuryPerk(perkKey, cost) {
  if (totalCoins < cost) {
    if (typeof showGarageMiniToast === 'function') {
      showGarageMiniToast('⚠️ कॉइन्स कम हैं! और रेस जीतें');
    }
    return;
  }
  if (!garageData.vipPerks) garageData.vipPerks = {};
  if (garageData.vipPerks[perkKey]) return;

  totalCoins -= cost;
  localStorage.setItem('carRaceTotalCoins', totalCoins);
  var cVal = document.getElementById('coin-val');
  if (cVal) cVal.textContent = totalCoins;

  garageData.vipPerks[perkKey] = true;
  saveGarage();
  if (typeof playTaskCompleteSound === 'function') playTaskCompleteSound();
  renderGarageTabContent();
}

var prevTuneTabForVip = renderGarageTabContent;
renderGarageTabContent = function() {
  prevTuneTabForVip();
  if (activeGarageTab === 'tune') {
    var box = document.getElementById('g-content');
    if (!box || document.getElementById('vip-coin-spend-box')) return;

    var perks = garageData.vipPerks || {};
    var vipWrap = document.createElement('div');
    vipWrap.id = 'vip-coin-spend-box';
    Object.assign(vipWrap.style, {
      marginTop: '12px',
      padding: '10px',
      background: '#1e293b',
      border: '1.5px solid #facc15',
      borderRadius: '10px'
    });

    var head = document.createElement('div');
    head.textContent = '💎 VIP लक्ज़री अपग्रेड्स (कॉइन्स खर्च करें):';
    Object.assign(head.style, { fontWeight: 'bold', color: '#facc15', fontSize: '0.88rem', marginBottom: '8px' });
    vipWrap.appendChild(head);

    var list = [
      { key: 'royalHorn',      name: '🎺 शाही VIP हॉर्न (सब गाड़ियाँ तुरंत हटेंगी)', cost: 2500 },
      { key: 'turboOverdrive', name: '🚀 अल्ट्रा ओवरड्राइव (+40 km/h एक्स्ट्रा स्पीड)', cost: 4000 },
      { key: 'diamondAura',    name: '✨ डायमंड गोल्डन ऑरा (कार के चारों ओर चमक)', cost: 3500 }
    ];

    list.forEach(function(it) {
      var row = document.createElement('div');
      Object.assign(row.style, {
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '6px 0', borderTop: '1px solid #334155', gap: '8px'
      });
      var lbl = document.createElement('span');
      lbl.textContent = it.name;
      Object.assign(lbl.style, { fontSize: '0.78rem', color: '#f8fafc' });
      row.appendChild(lbl);

      var btn = document.createElement('button');
      var owned = !!perks[it.key];
      btn.textContent = owned ? '✅ सक्रिय' : ('🪙 ' + it.cost);
      Object.assign(btn.style, {
        padding: '5px 10px', borderRadius: '6px', border: 'none',
        background: owned ? '#22c55e' : '#facc15', color: '#0f172a',
        fontWeight: 'bold', fontSize: '0.78rem', cursor: 'pointer', whiteSpace: 'nowrap'
      });
      btn.onclick = function() { buyVipLuxuryPerk(it.key, it.cost); };
      row.appendChild(btn);
      vipWrap.appendChild(row);
    });

    box.appendChild(vipWrap);
  }
};
// ==========================================
// PART 2: 5 अल्ट्रा-लग्ज़री कारों के 3D मॉडल और VIP पावर लागू करना
// ==========================================
var prevCarDrawBefore5Lux = drawPlayerCarStyled;
drawPlayerCarStyled = function(targetCtx, cx, cy, cw, ch, turn, wA) {
  var model = (typeof garageData !== 'undefined' && garageData.selectedCar) ? garageData.selectedCar : 'bmw';
  var luxIds = ['rollsroyce', 'bentley', 'maserati', 'lavoiture', 'zondahp'];

  if (luxIds.indexOf(model) === -1) {
    prevCarDrawBefore5Lux(targetCtx, cx, cy, cw, ch, turn, wA);
    return;
  }

  var mainC = garageData.paint || '#1e293b';
  var cs = -turn * (cw * 0.04);
  var brkCol = keys.d ? '#ff0000' : '#ff1744';
  var liftY = (targetCtx === ctx && active && typeof playerJumpY !== 'undefined' && playerJumpY > 0) ? (playerJumpY * 42) : 0;

  targetCtx.save();
  targetCtx.translate(cx, cy - liftY);
  targetCtx.rotate(turn * 0.08);

  // डायमंड VIP ऑरा या नियॉन अंडरग्लो
  var hasDiamond = (garageData.vipPerks && garageData.vipPerks.diamondAura);
  if (hasDiamond || (garageData.neon && garageData.neon !== 'none')) {
    targetCtx.save();
    var glowCol = hasDiamond ? '#facc15' : garageData.neon;
    targetCtx.shadowColor = glowCol;
    targetCtx.shadowBlur = 14;
    targetCtx.fillStyle = glowCol;
    targetCtx.beginPath();
    targetCtx.ellipse(0, 1, cw * 0.55, ch * 0.14, 0, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.restore();
  } else {
    targetCtx.fillStyle = 'rgba(0,0,0,0.6)';
    targetCtx.beginPath();
    targetCtx.ellipse(0, 2, cw * 0.54, ch * 0.12, 0, 0, Math.PI * 2);
    targetCtx.fill();
  }

  // पहिये और अलॉय रिम्स
  [-0.42, 0.42].forEach(function(tx) {
    var wx = tx * cw, wy = -cw * 0.11;
    targetCtx.fillStyle = '#0f172a';
    targetCtx.beginPath();
    targetCtx.roundRect(wx - cw * 0.085, wy - cw * 0.11, cw * 0.17, cw * 0.22, 4);
    targetCtx.fill();
    targetCtx.strokeStyle = hasDiamond ? '#facc15' : (garageData.rim || '#94a3b8');
    targetCtx.lineWidth = Math.max(1.5, cw * 0.018);
    targetCtx.beginPath();
    var sy = Math.sin(wA) * (cw * 0.05);
    targetCtx.moveTo(wx - cw * 0.04, wy + sy);
    targetCtx.lineTo(wx + cw * 0.04, wy + sy);
    targetCtx.stroke();
  });

  // 1. ROLLS-ROYCE SPECTRE (शाही चौड़ी बॉडी + सिल्वर छत + गोल्डन पिनस्ट्रिप)
  if (model === 'rollsroyce') {
    targetCtx.fillStyle = mainC;
    targetCtx.beginPath();
    targetCtx.roundRect(-cw * 0.50, -ch * 0.62, cw * 1.0, ch * 0.47, 5);
    targetCtx.fill();
    targetCtx.fillStyle = '#cbd5e1'; // शाही सिल्वर केबिन
    targetCtx.beginPath();
    targetCtx.moveTo(-cw * 0.38, -ch * 0.62);
    targetCtx.lineTo(-cw * 0.28 + cs, -ch * 1.02);
    targetCtx.lineTo(cw * 0.28 + cs, -ch * 1.02);
    targetCtx.lineTo(cw * 0.38, -ch * 0.62);
    targetCtx.fill();
    targetCtx.fillStyle = '#0f172a';
    targetCtx.fillRect(-cw * 0.26 + cs, -ch * 0.96, cw * 0.52, ch * 0.28);
    targetCtx.fillStyle = '#facc15'; // गोल्डन रॉयल स्ट्रिप
    targetCtx.fillRect(-cw * 0.48, -ch * 0.54, cw * 0.96, ch * 0.03);
    targetCtx.fillStyle = brkCol;
    targetCtx.fillRect(-cw * 0.45, -ch * 0.48, cw * 0.14, ch * 0.16);
    targetCtx.fillRect(cw * 0.31, -ch * 0.48, cw * 0.14, ch * 0.16);
  }
  // 2. BENTLEY CONTINENTAL GT SPEED (मस्कुलर लक्ज़री कूपे + 4 ओवल एग्जॉस्ट)
  else if (model === 'bentley') {
    targetCtx.fillStyle = mainC;
    targetCtx.beginPath();
    targetCtx.moveTo(-cw * 0.50, -ch * 0.15);
    targetCtx.quadraticCurveTo(-cw * 0.54, -ch * 0.52, -cw * 0.38, -ch * 0.62);
    targetCtx.lineTo(cw * 0.38, -ch * 0.62);
    targetCtx.quadraticCurveTo(cw * 0.54, -ch * 0.52, cw * 0.50, -ch * 0.15);
    targetCtx.fill();
    targetCtx.fillStyle = '#0f172a';
    targetCtx.beginPath();
    targetCtx.moveTo(-cw * 0.34, -ch * 0.62);
    targetCtx.quadraticCurveTo(0 + cs, -ch * 0.98, cw * 0.34, -ch * 0.62);
    targetCtx.fill();
    targetCtx.strokeStyle = brkCol;
    targetCtx.lineWidth = Math.max(2, cw * 0.025);
    targetCtx.beginPath(); targetCtx.ellipse(-cw * 0.34, -ch * 0.45, cw * 0.09, ch * 0.04, 0, 0, Math.PI * 2); targetCtx.stroke();
    targetCtx.beginPath(); targetCtx.ellipse(cw * 0.34, -ch * 0.45, cw * 0.09, ch * 0.04, 0, 0, Math.PI * 2); targetCtx.stroke();
  }
  // 3. MASERATI MC20 CIELO (स्लीक इटैलियन स्पाइडर + ट्राइडेंट टेललाइट्स)
  else if (model === 'maserati') {
    targetCtx.fillStyle = mainC;
    targetCtx.beginPath();
    targetCtx.moveTo(-cw * 0.51, -ch * 0.15);
    targetCtx.lineTo(-cw * 0.43, -ch * 0.55);
    targetCtx.lineTo(cw * 0.43, -ch * 0.55);
    targetCtx.lineTo(cw * 0.51, -ch * 0.15);
    targetCtx.fill();
    targetCtx.fillStyle = '#0f172a';
    targetCtx.beginPath();
    targetCtx.moveTo(-cw * 0.34, -ch * 0.55);
    targetCtx.lineTo(-cw * 0.21 + cs, -ch * 0.90);
    targetCtx.lineTo(cw * 0.21 + cs, -ch * 0.90);
    targetCtx.lineTo(cw * 0.34, -ch * 0.55);
    targetCtx.fill();
    targetCtx.fillStyle = brkCol;
    targetCtx.fillRect(-cw * 0.44, -ch * 0.46, cw * 0.26, ch * 0.05);
    targetCtx.fillRect(cw * 0.18, -ch * 0.46, cw * 0.26, ch * 0.05);
  }
  // 4. BUGATTI LA VOITURE NOIRE (6 एग्जॉस्ट + पूरी चौड़ी कर्व्ड LED लाइट बार)
  else if (model === 'lavoiture') {
    targetCtx.fillStyle = mainC;
    targetCtx.beginPath();
    targetCtx.moveTo(-cw * 0.52, -ch * 0.14);
    targetCtx.quadraticCurveTo(-cw * 0.56, -ch * 0.50, -cw * 0.40, -ch * 0.60);
    targetCtx.lineTo(cw * 0.40, -ch * 0.60);
    targetCtx.quadraticCurveTo(cw * 0.56, -ch * 0.50, cw * 0.52, -ch * 0.14);
    targetCtx.fill();
    targetCtx.fillStyle = '#020617';
    targetCtx.beginPath();
    targetCtx.moveTo(-cw * 0.36, -ch * 0.58);
    targetCtx.quadraticCurveTo(0 + cs, -ch * 0.96, cw * 0.36, -ch * 0.58);
    targetCtx.fill();
    targetCtx.strokeStyle = brkCol;
    targetCtx.lineWidth = Math.max(2.5, ch * 0.05);
    targetCtx.beginPath();
    targetCtx.moveTo(-cw * 0.45, -ch * 0.46);
    targetCtx.quadraticCurveTo(0, -ch * 0.52, cw * 0.45, -ch * 0.46);
    targetCtx.stroke();
    // 6 एग्जॉस्ट पाइप
    targetCtx.fillStyle = '#facc15';
    [-0.15, -0.09, -0.03, 0.03, 0.09, 0.15].forEach(function(ex) {
      targetCtx.beginPath(); targetCtx.arc(ex * cw, -ch * 0.24, cw * 0.018, 0, Math.PI * 2); targetCtx.fill();
    });
  }
  // 5. PAGANI ZONDA HP BARCHETTA (ब्लू-कार्बन + 4 टाइटेनियम रिंग एग्जॉस्ट + हाई विंग)
  else if (model === 'zondahp') {
    targetCtx.fillStyle = mainC;
    targetCtx.beginPath();
    targetCtx.moveTo(-cw * 0.51, -ch * 0.15);
    targetCtx.lineTo(-cw * 0.42, -ch * 0.56);
    targetCtx.lineTo(cw * 0.42, -ch * 0.56);
    targetCtx.lineTo(cw * 0.51, -ch * 0.15);
    targetCtx.fill();
    targetCtx.fillStyle = '#0f172a';
    targetCtx.beginPath();
    targetCtx.moveTo(-cw * 0.32, -ch * 0.56);
    targetCtx.quadraticCurveTo(0 + cs, -ch * 0.92, cw * 0.32, -ch * 0.56);
    targetCtx.fill();
    targetCtx.fillStyle = '#1e293b';
    targetCtx.beginPath(); targetCtx.arc(0, -ch * 0.36, cw * 0.14, 0, Math.PI * 2); targetCtx.fill();
    targetCtx.fillStyle = '#38bdf8';
    [[-0.05, -0.40], [0.05, -0.40], [-0.05, -0.32], [0.05, -0.32]].forEach(function(ep) {
      targetCtx.beginPath(); targetCtx.arc(ep * cw, ep * ch, cw * 0.028, 0, Math.PI * 2); targetCtx.fill();
    });
    targetCtx.fillStyle = brkCol;
    [-0.38, -0.28, 0.28, 0.38].forEach(function(lx) {
      targetCtx.beginPath(); targetCtx.arc(lx * cw, -ch * 0.45, cw * 0.036, 0, Math.PI * 2); targetCtx.fill();
    });
  }

  targetCtx.restore();

  // नाइट्रो थ्रस्ट भी इन नई कारों पर साथ दिखाना
  if (targetCtx === ctx && active && typeof activeNitroThrustVisual !== 'undefined' && activeNitroThrustVisual) {
    targetCtx.save();
    targetCtx.translate(cx, cy - liftY);
    targetCtx.rotate(turn * 0.08);
    var fLen = ch * (0.34 + Math.random() * 0.24);
    var pipeY = -ch * 0.14;
    [-0.22, 0.22].forEach(function(pxRatio) {
      var exX = pxRatio * cw;
      targetCtx.fillStyle = '#38bdf8';
      targetCtx.beginPath();
      targetCtx.moveTo(exX - cw * 0.06, pipeY);
      targetCtx.lineTo(exX, pipeY + fLen);
      targetCtx.lineTo(exX + cw * 0.06, pipeY);
      targetCtx.fill();
    });
    targetCtx.restore();
  }
};

// VIP Overdrive और शाही हॉर्न की शक्ति लागू करना
var origHornForVip = triggerCarHorn;
triggerCarHorn = function() {
  origHornForVip();
  if (active && garageData.vipPerks && garageData.vipPerks.royalHorn && typeof traffic !== 'undefined') {
    var mode = document.getElementById('mode') ? document.getElementById('mode').value : 'oneway';
    traffic.forEach(function(t) {
      var isOncoming = (mode === 'twoway' && t.x > 0);
      if (!isOncoming && t.z > 10 && t.z < 140 && t.targetX === undefined) {
        var minX = -7.5, maxX = (mode === 'twoway') ? -1.5 : 7.5;
        if (t.x <= px && t.x - 3.0 >= minX) { t.targetX = t.x - 3.0; t.blinkSide = -1; }
        else if (t.x + 3.0 <= maxX) { t.targetX = t.x + 3.0; t.blinkSide = 1; }
      }
    });
  }
};

var origSpeedCalcForVip = computeTrueCarSpeed;
computeTrueCarSpeed = function(prevSpd) {
  var spd = origSpeedCalcForVip(prevSpd);
  if (keys.u && garageData.vipPerks && garageData.vipPerks.turboOverdrive) {
    return Math.min(spd + 0.0008, 4.6);
  }
  return spd;
};
// ==========================================
// कार के हवा में उछलने (Jump) पर सभी 12 स्किन्स को भी कार के साथ ऊपर उठाना
// ==========================================
var drawCarBeforeJumpSkinFix = drawPlayerCarStyled;
drawPlayerCarStyled = function(targetCtx, cx, cy, cw, ch, turn, wA) {
  // 1. पहले कार (और जंप के समय ऊपर उठी हुई कार) को बनाना
  // ध्यान दें: पुरानी स्किन्स नीचे न बनें इसलिए अस्थायी रूप से skin को 'none' रखकर कार बनाएंगे
  var activeSkinId = (typeof garageData !== 'undefined' && garageData.skin) ? garageData.skin : 'none';
  if (typeof garageData !== 'undefined') garageData.skin = 'none';

  drawCarBeforeJumpSkinFix(targetCtx, cx, cy, cw, ch, turn, wA);

  if (typeof garageData !== 'undefined') garageData.skin = activeSkinId;

  // 2. यदि कोई स्किन लगी है तो उसे कार की सटीक ऊँचाई (cy - jumpLiftY) और सही साइज़ पर बनाना
  if (activeSkinId === 'none') return;
  if (targetCtx === ctx && active && typeof isCockpitView !== 'undefined' && isCockpitView) return;

  var isJumpingNow = (targetCtx === ctx && active && typeof playerJumpY !== 'undefined' && playerJumpY > 0);
  var jumpLiftY = isJumpingNow ? (playerJumpY * 42) : 0;
  var scaleBoost = isJumpingNow ? (1 + playerJumpY * 0.05) : 1;

  var realCy = cy - jumpLiftY;
  var realCw = cw * scaleBoost;
  var realCh = ch * scaleBoost;
  var cs = -turn * (realCw * 0.04);

  targetCtx.save();
  targetCtx.translate(cx, realCy);
  targetCtx.rotate(turn * 0.08);

  if (activeSkinId === 'stripes') {
    targetCtx.fillStyle = '#ffffff';
    targetCtx.fillRect(-realCw * 0.12 + cs * 0.5, -realCh * 0.94, realCw * 0.07, realCh * 0.76);
    targetCtx.fillRect(realCw * 0.05 + cs * 0.5, -realCh * 0.94, realCw * 0.07, realCh * 0.76);
  } else if (activeSkinId === 'flames') {
    targetCtx.fillStyle = '#f97316';
    [-0.36, -0.18, 0.18, 0.36].forEach(function(fx) {
      targetCtx.beginPath();
      targetCtx.moveTo(fx * realCw - realCw * 0.06, -realCh * 0.20);
      targetCtx.lineTo(fx * realCw, -realCh * 0.56);
      targetCtx.lineTo(fx * realCw + realCw * 0.06, -realCh * 0.20);
      targetCtx.fill();
    });
    targetCtx.fillStyle = '#facc15';
    [-0.36, 0.36].forEach(function(fx) {
      targetCtx.beginPath();
      targetCtx.moveTo(fx * realCw - realCw * 0.03, -realCh * 0.20);
      targetCtx.lineTo(fx * realCw, -realCh * 0.44);
      targetCtx.lineTo(fx * realCw + realCw * 0.03, -realCh * 0.20);
      targetCtx.fill();
    });
  } else if (activeSkinId === 'cyber') {
    targetCtx.strokeStyle = '#38bdf8';
    targetCtx.lineWidth = Math.max(1.5, realCw * 0.016);
    targetCtx.strokeRect(-realCw * 0.44, -realCh * 0.54, realCw * 0.88, realCh * 0.34);
    targetCtx.beginPath();
    targetCtx.moveTo(-realCw * 0.28, -realCh * 0.54);
    targetCtx.lineTo(-realCw * 0.18 + cs, -realCh * 0.90);
    targetCtx.lineTo(realCw * 0.18 + cs, -realCh * 0.90);
    targetCtx.lineTo(realCw * 0.28, -realCh * 0.54);
    targetCtx.stroke();
  } else if (activeSkinId === 'camo') {
    var camoCols = ['#365314', '#4d7c0f', '#1a2e05'];
    var spots = [[-0.28, -0.40], [0.22, -0.36], [0, -0.46], [-0.15, -0.26], [0.26, -0.25]];
    spots.forEach(function(pt, i) {
      targetCtx.fillStyle = camoCols[i % 3];
      targetCtx.beginPath();
      targetCtx.ellipse(pt[0] * realCw, pt[1] * realCh, realCw * 0.11, realCh * 0.07, 0.3, 0, Math.PI * 2);
      targetCtx.fill();
    });
  } else if (activeSkinId === 'racer01') {
    targetCtx.fillStyle = '#ffffff';
    targetCtx.beginPath();
    targetCtx.arc(0, -realCh * 0.38, realCw * 0.13, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.fillStyle = '#dc2626';
    targetCtx.font = 'bold ' + Math.max(9, Math.round(realCh * 0.16)) + 'px sans-serif';
    targetCtx.textAlign = 'center';
    targetCtx.fillText('01', 0, -realCh * 0.33);
  } else if (activeSkinId === 'lightning') {
    targetCtx.strokeStyle = '#facc15';
    targetCtx.lineWidth = Math.max(2, realCw * 0.022);
    [-0.32, 0.32].forEach(function(lx) {
      targetCtx.beginPath();
      targetCtx.moveTo(lx * realCw, -realCh * 0.54);
      targetCtx.lineTo(lx * realCw - realCw * 0.05, -realCh * 0.38);
      targetCtx.lineTo(lx * realCw + realCw * 0.04, -realCh * 0.36);
      targetCtx.lineTo(lx * realCw - realCw * 0.03, -realCh * 0.20);
      targetCtx.stroke();
    });
  } else if (activeSkinId === 'galaxy') {
    targetCtx.fillStyle = '#e879f9';
    var stars = [[-0.32, -0.46], [-0.12, -0.32], [0.15, -0.48], [0.34, -0.34], [0, -0.75], [-0.14, -0.70]];
    stars.forEach(function(st) {
      targetCtx.beginPath();
      targetCtx.arc(st[0] * realCw, st[1] * realCh, Math.max(1.5, realCw * 0.022), 0, Math.PI * 2);
      targetCtx.fill();
    });
  } else if (activeSkinId === 'carbon') {
    targetCtx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    for (var cxPos = -0.38; cxPos <= 0.38; cxPos += 0.12) {
      targetCtx.fillRect(cxPos * realCw, -realCh * 0.52, realCw * 0.06, realCh * 0.32);
    }
  } else if (activeSkinId === 'tiger') {
    targetCtx.fillStyle = '#090d16';
    [-0.42, -0.26, 0.26, 0.42].forEach(function(tx) {
      targetCtx.beginPath();
      targetCtx.moveTo(tx * realCw - realCw * 0.04, -realCh * 0.52);
      targetCtx.lineTo(tx * realCw + realCw * 0.04, -realCh * 0.52);
      targetCtx.lineTo(tx * realCw, -realCh * 0.24);
      targetCtx.fill();
    });
  } else if (activeSkinId === 'royal') {
    targetCtx.strokeStyle = '#facc15';
    targetCtx.lineWidth = Math.max(2, realCw * 0.02);
    targetCtx.strokeRect(-realCw * 0.45, -realCh * 0.54, realCw * 0.90, realCh * 0.35);
    targetCtx.fillStyle = '#facc15';
    targetCtx.fillRect(-realCw * 0.04 + cs * 0.5, -realCh * 0.95, realCw * 0.08, realCh * 0.78);
  } else if (activeSkinId === 'rainbow') {
    var hue = Math.floor((Date.now() / 12) % 360);
    targetCtx.strokeStyle = 'hsl(' + hue + ', 95%, 60%)';
    targetCtx.lineWidth = Math.max(2.5, realCw * 0.025);
    targetCtx.strokeRect(-realCw * 0.46, -realCh * 0.55, realCw * 0.92, realCh * 0.37);
  }

  targetCtx.restore();
};
// ==========================================
// 100% ऑफलाइन मोड सपोर्ट (Offline Cache & No-Internet Ready)
// ==========================================
(function enableFullOfflineSupport() {
  try {
    // 1. यदि इंटरनेट बंद है तो कोई भी ऑनलाइन त्रुटि या पॉपअप न आने देना
    window.addEventListener('offline', function(e) {
      e.preventDefault();
    });

    // 2. गेम की सभी सेटिंग्स, कॉइन्स, स्किन्स और स्कोर को फ़ोन की मेमोरी में सुरक्षित रखना
    var backupSave = function() {
      if (typeof totalCoins !== 'undefined') localStorage.setItem('carRaceTotalCoins', totalCoins);
      if (typeof highScore !== 'undefined') localStorage.setItem('carRaceHighScore', highScore);
      if (typeof saveGarage === 'function') saveGarage();
    };
    setInterval(backupSave, 4000);
  } catch (err) {}
})();
// ==========================================
// फ़ोन की ऊपर वाली स्टेटस बार और नेविगेशन बटन छिपाने के लिए Auto Full-Screen
// ==========================================
function requestGameFullScreen() {
  var docEl = document.documentElement;
  if (!document.fullscreenElement && !document.webkitFullscreenElement) {
    if (docEl.requestFullscreen) {
      docEl.requestFullscreen({ navigationUI: 'hide' }).catch(function() {});
    } else if (docEl.webkitRequestFullscreen) {
      docEl.webkitRequestFullscreen();
    }
  }
}

window.addEventListener('pointerdown', requestGameFullScreen);
window.addEventListener('touchstart', requestGameFullScreen, { passive: true });
// ==========================================
// तीनों फोटो जैसी असली कार हेडलाइट (Left, Center, Right हर जगह परफेक्ट)
// ==========================================
(function setExactImageStyleHeadlights() {
  if (typeof ctx === 'undefined') return;

  // 1. पुराने ग्रेडिएंट वाली गलत रोशनी को बंद रखना
  var origCreateGrad = ctx.createLinearGradient;
  ctx.createLinearGradient = function(x0, y0, x1, y1) {
    var g = origCreateGrad.apply(this, arguments);
    var origStop = g.addColorStop;
    g.addColorStop = function(off, col) {
      var s = String(col || '').toLowerCase();
      if (s.indexOf('255, 250') !== -1 || s.indexOf('255,250') !== -1 || s.indexOf('255, 255, 200') !== -1) {
        g._blockOldHeadlight = true;
      }
      return origStop.call(this, off, col);
    };
    return g;
  };

  var origFill = ctx.fill;
  ctx.fill = function() {
    if (this.fillStyle && this.fillStyle._blockOldHeadlight) return;
    return origFill.apply(this, arguments);
  };

  // 2. हेडलाइट को कार बनने से ठीक पहले सड़क पर बनाना, ताकि वह कार की छत/बॉडी के ऊपर न चढ़े!
  var carDrawWithUnderBeam = drawCustomVehicle;
  drawCustomVehicle = function(x, z, col, isP) {
    if (
      isP &&
      active &&
      typeof weatherMode !== 'undefined' &&
      (weatherMode === 'night' || weatherMode === 'storm') &&
      !(typeof isCockpitView !== 'undefined' && isCockpitView)
    ) {
      var carZ = (typeof PLAYER_CAR_Z !== 'undefined') ? PLAYER_CAR_Z : 11.2;
      var jumpY = (typeof playerJumpY !== 'undefined' && playerJumpY > 0) ? (playerJumpY * 0.35) : 0;

      // कार के मुड़ने के साथ हल्का घुमाव
      var turnShift = 0;
      if (keys.l) turnShift = -0.85;
      else if (keys.r) turnShift = 0.85;
      else if (typeof wheelSteerVal !== 'undefined' && Math.abs(wheelSteerVal) > 0.05) turnShift = wheelSteerVal * 0.85;
      else if (typeof tiltSteerVal !== 'undefined' && Math.abs(tiltSteerVal) > 0.05) turnShift = tiltSteerVal * 0.85;

      // बाईं और दाईं दोनों हेडलाइट से चौड़ी फैलती हुई रोशनी (फोटो जैसी)
      [-0.68, 0.68].forEach(function(side) {
        var pNearL = proj(px + side - 0.35, jumpY, carZ + 0.8);
        var pNearR = proj(px + side + 0.35, jumpY, carZ + 0.8);
        var pFarL  = proj(px + side * 1.4 - 1.55 + turnShift, 0, carZ + 26);
        var pFarR  = proj(px + side * 1.4 + 1.55 + turnShift, 0, carZ + 26);

        ctx.save();
        var beam = origCreateGrad.call(ctx, pNearL.x, pNearL.y, pFarL.x, pFarL.y);
        beam.addColorStop(0, 'rgba(255, 252, 215, 0.56)');
        beam.addColorStop(0.5, 'rgba(254, 240, 138, 0.22)');
        beam.addColorStop(1, 'rgba(254, 240, 138, 0)');

        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(pNearL.x, pNearL.y);
        ctx.lineTo(pFarL.x, pFarL.y);
        ctx.lineTo(pFarR.x, pFarR.y);
        ctx.lineTo(pNearR.x, pNearR.y);
        ctx.closePath();
        origFill.call(ctx);
        ctx.restore();
      });
    }

    // अब रोशनी के ऊपर कार को बनाना, ताकि हेडलाइट हमेशा कार के ठीक आगे से निकलती हुई दिखे!
    carDrawWithUnderBeam(x, z, col, isP);
  };

  if (typeof drawCar === 'function') drawCar = drawCustomVehicle;
  if (typeof drawBMWCar === 'function') drawBMWCar = drawCustomVehicle;
})();