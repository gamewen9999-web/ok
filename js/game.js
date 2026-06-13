// Main game controller

const CANVAS_W = 900;
const CANVAS_H = 600;

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

// UI elements
const menu        = document.getElementById('menu');
const results     = document.getElementById('results');
const countdown   = document.getElementById('countdown');
const countdownNum= document.getElementById('countdown-num');
const codriver    = document.getElementById('codriver');
const codriverNote= document.getElementById('codriver-note');
const speedDisp   = document.getElementById('speed-display');
const gearDisp    = document.getElementById('gear-display');
const timerDisp   = document.getElementById('timer-display');
const lapDisp     = document.getElementById('lap-display');
const resultTime  = document.getElementById('result-time');
const resultBest  = document.getElementById('result-best');
const resultPenalty=document.getElementById('result-penalty');
const bestTimesEl = document.getElementById('best-times');

// State
let state = 'menu'; // menu | countdown | racing | finished
let selectedStage = 0;
let selectedCar = 0;
let bestTimes = [Infinity, Infinity, Infinity];

let car = null;
let spline = null;
let track = null;
let stageScroll = { x: 0, y: 0 };
let stageLength = 0;

let raceTime = 0;
let penaltyTime = 0;

let codriverQueue = [];
let codriverTimer = 0;

// Skid marks
let skidMarks = [];

// Input
const input = { up: false, down: false, left: false, right: false };
document.addEventListener('keydown', e => {
  if (e.key === 'ArrowUp'    || e.key === 'w') input.up    = true;
  if (e.key === 'ArrowDown'  || e.key === 's') input.down  = true;
  if (e.key === 'ArrowLeft'  || e.key === 'a') input.left  = true;
  if (e.key === 'ArrowRight' || e.key === 'd') input.right = true;
  if (e.key === 'r' && state === 'racing') startRace();
});
document.addEventListener('keyup', e => {
  if (e.key === 'ArrowUp'    || e.key === 'w') input.up    = false;
  if (e.key === 'ArrowDown'  || e.key === 's') input.down  = false;
  if (e.key === 'ArrowLeft'  || e.key === 'a') input.left  = false;
  if (e.key === 'ArrowRight' || e.key === 'd') input.right = false;
});

// Mobile / touch directional pad (optional on small screens — build overlay)
buildTouchControls();

// Menu buttons
document.querySelectorAll('.stage-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.stage-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedStage = parseInt(btn.dataset.stage);
    updateBestTimes();
  });
});
document.querySelectorAll('.car-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.car-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedCar = parseInt(btn.dataset.car);
  });
});
document.getElementById('startBtn').addEventListener('click', () => {
  prepareStage();
  beginCountdown();
});
document.getElementById('retryBtn').addEventListener('click', () => {
  results.classList.add('hidden');
  prepareStage();
  beginCountdown();
});
document.getElementById('menuBtn').addEventListener('click', () => {
  results.classList.add('hidden');
  menu.classList.remove('hidden');
  state = 'menu';
});

updateBestTimes();

// Prepare stage data
function prepareStage() {
  track = TRACKS[selectedStage];
  const waypoints = track.waypoints;
  spline = buildSpline(waypoints, 10);
  stageLength = splineLength(spline);

  const startPt = spline[0];
  const startAngle = spline[1] ? Math.atan2(spline[1].y - spline[0].y, spline[1].x - spline[0].x) : 0;

  car = new Car(CAR_DEFS[selectedCar], track.surface);
  car.reset(startPt.x, startPt.y, startAngle);

  // Camera start
  stageScroll.x = startPt.x - CANVAS_W/2;
  stageScroll.y = startPt.y - CANVAS_H/2;

  raceTime = 0;
  penaltyTime = 0;
  skidMarks = [];
  codriverQueue = [...track.codriver];
  codriverTimer = 0;
  codriver.classList.add('hidden');

  lapDisp.textContent = track.name;
}

function beginCountdown() {
  menu.classList.add('hidden');
  countdown.classList.remove('hidden');
  state = 'countdown';

  let n = 3;
  countdownNum.textContent = n;
  countdownNum.style.animation = 'none';
  countdownNum.offsetHeight; // reflow
  countdownNum.style.animation = 'pop 0.5s ease-out';

  const tick = setInterval(() => {
    n--;
    if (n === 0) {
      countdownNum.textContent = 'GO!';
      countdownNum.style.animation = 'none';
      countdownNum.offsetHeight;
      countdownNum.style.animation = 'pop 0.5s ease-out';
      setTimeout(() => {
        countdown.classList.add('hidden');
        state = 'racing';
      }, 600);
      clearInterval(tick);
    } else {
      countdownNum.textContent = n;
      countdownNum.style.animation = 'none';
      countdownNum.offsetHeight;
      countdownNum.style.animation = 'pop 0.5s ease-out';
    }
  }, 1000);
}

function startRace() {
  prepareStage();
  beginCountdown();
}

// Format time mm:ss.mmm
function formatTime(ms) {
  const totalMs = Math.floor(ms);
  const mins = Math.floor(totalMs / 60000);
  const secs = Math.floor((totalMs % 60000) / 1000);
  const mil  = totalMs % 1000;
  return `${mins}:${String(secs).padStart(2,'0')}.${String(mil).padStart(3,'0')}`;
}

function updateBestTimes() {
  const lines = TRACKS.map((t, i) => {
    const bt = bestTimes[i];
    return `${t.name}: ${bt === Infinity ? '--:--.---' : formatTime(bt)}`;
  });
  bestTimesEl.innerHTML = lines.join('<br>');
}

// Main loop
let lastTime = null;
function loop(ts) {
  const dt = lastTime ? Math.min(ts - lastTime, 50) : 16;
  lastTime = ts;

  if (state === 'racing') {
    update(dt);
  }
  render();
  requestAnimationFrame(loop);
}

function update(dt) {
  raceTime += dt;

  car.update(input, dt, spline);

  // Camera follows car with smooth lerp
  const targetX = car.x - CANVAS_W/2;
  const targetY = car.y - CANVAS_H/2;
  stageScroll.x += (targetX - stageScroll.x) * 0.12;
  stageScroll.y += (targetY - stageScroll.y) * 0.12;

  // Skid marks when drifting or braking hard
  if (car.isDrifting || (input.down && car.speed > 80)) {
    const bx = car.x - Math.cos(car.angle) * car.def.height/2;
    const by = car.y - Math.sin(car.angle) * car.def.height/2;
    const lx = Math.cos(car.angle + Math.PI/2) * car.def.width/2;
    const ly = Math.sin(car.angle + Math.PI/2) * car.def.width/2;
    skidMarks.push({ x1: bx-lx, y1: by-ly, x2: bx+lx, y2: by+ly, life: 4000, maxLife: 4000 });
    if (skidMarks.length > 500) skidMarks.shift();
  }
  skidMarks.forEach(s => s.life -= dt);
  skidMarks = skidMarks.filter(s => s.life > 0);

  // Codriver notes — trigger based on waypoint proximity
  updateCodriver();

  // HUD
  speedDisp.textContent = car.getSpeedKMH() + ' km/h';
  gearDisp.textContent = car.speed < 20 ? 'N' : car.gear;
  timerDisp.textContent = formatTime(raceTime);

  // Finish detection — reached last 2% of spline
  if (car.splineProgress >= 0.98) {
    finishStage();
  }
}

function updateCodriver() {
  if (codriverTimer > 0) {
    codriverTimer -= 16;
    if (codriverTimer <= 0) codriver.classList.add('hidden');
  }

  if (codriverQueue.length === 0) return;
  const next = codriverQueue[0];
  const triggerIdx = next.wi * 10; // steps per waypoint
  if (car.closestSplineIdx >= triggerIdx - 20) {
    codriverQueue.shift();
    codriverNote.textContent = next.note;
    codriver.classList.remove('hidden');
    codriverTimer = 2200;
  }
}

function finishStage() {
  state = 'finished';
  const totalTime = raceTime;
  const penalty = car.totalPenalty * 1000;
  const finalTime = totalTime + penalty;

  if (finalTime < bestTimes[selectedStage]) {
    bestTimes[selectedStage] = finalTime;
    updateBestTimes();
  }

  resultTime.textContent = formatTime(finalTime);
  resultBest.textContent = 'Best: ' + formatTime(bestTimes[selectedStage]);
  if (penalty > 500) {
    resultPenalty.textContent = `+${(penalty/1000).toFixed(1)}s penalty (off-track)`;
  } else {
    resultPenalty.textContent = '';
  }

  codriver.classList.add('hidden');
  results.classList.remove('hidden');
}

// ── Rendering ─────────────────────────────────────────────────────────────────

function render() {
  const camX = stageScroll.x;
  const camY = stageScroll.y;

  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  if (state === 'menu') {
    // Just show black — menu overlay is HTML
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    return;
  }

  if (!track) return;

  // Background (grass/trees)
  ctx.fillStyle = track.bg;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Draw scenery tiles
  drawScenery(ctx, camX, camY, track);

  // Draw road
  if (spline && spline.length > 1) {
    drawRoad(ctx, camX, camY, track);
  }

  // Skid marks
  ctx.save();
  skidMarks.forEach(s => {
    const alpha = (s.life / s.maxLife) * 0.55;
    ctx.strokeStyle = `rgba(0,0,0,${alpha})`;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s.x1 - camX, s.y1 - camY);
    ctx.lineTo(s.x2 - camX, s.y2 - camY);
    ctx.stroke();
  });
  ctx.restore();

  // Start/finish markers
  drawStartFinish(ctx, camX, camY);

  // Car
  if (car) car.draw(ctx, camX, camY);

  // Mini-map
  drawMinimap(ctx);

  // Off-track warning overlay
  if (car && car.offTrack) {
    ctx.save();
    ctx.globalAlpha = 0.15 + 0.1 * Math.sin(Date.now() / 100);
    ctx.fillStyle = '#ff4400';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.restore();
  }
}

function drawScenery(ctx, camX, camY, track) {
  // Draw simple tree circles in a grid pattern outside of track
  ctx.fillStyle = track.sceneryColor;
  const spacing = 120;
  const offX = ((-camX) % spacing + spacing) % spacing;
  const offY = ((-camY) % spacing + spacing) % spacing;
  for (let x = -spacing + offX; x < CANVAS_W + spacing; x += spacing) {
    for (let y = -spacing + offY; y < CANVAS_H + spacing; y += spacing) {
      const wx = x + camX;
      const wy = y + camY;
      // Vary size with hash
      const h = (Math.sin(wx * 0.017) * Math.cos(wy * 0.013) + 1) * 0.5;
      const r = 12 + h * 18;
      ctx.beginPath();
      ctx.arc(x + Math.sin(wx*0.3)*8, y + Math.cos(wy*0.3)*8, r, 0, Math.PI*2);
      ctx.fill();
    }
  }
}

function drawRoad(ctx, camX, camY, track) {
  const pts = spline;

  // Road surface
  ctx.save();
  ctx.lineWidth = TRACK_WIDTH;
  ctx.strokeStyle = track.roadColor;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0].x - camX, pts[0].y - camY);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x - camX, pts[i].y - camY);
  }
  ctx.stroke();

  // Edge lines
  ctx.lineWidth = TRACK_WIDTH + 8;
  ctx.strokeStyle = track.edgeColor;
  ctx.globalCompositeOperation = 'destination-over';
  ctx.beginPath();
  ctx.moveTo(pts[0].x - camX, pts[0].y - camY);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x - camX, pts[i].y - camY);
  }
  ctx.stroke();
  ctx.globalCompositeOperation = 'source-over';

  // Centre dashes
  ctx.setLineDash([20, 20]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = track.lineColor;
  ctx.globalAlpha = 0.4;
  ctx.beginPath();
  ctx.moveTo(pts[0].x - camX, pts[0].y - camY);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x - camX, pts[i].y - camY);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawStartFinish(ctx, camX, camY) {
  if (!spline || spline.length < 2) return;
  // Start
  const s = spline[0];
  const angle = spline[1].angle + Math.PI/2;
  drawFinishLine(ctx, s.x - camX, s.y - camY, angle, '#0f0', 'START');
  // Finish
  const f = spline[spline.length - 1];
  const fa = f.angle + Math.PI/2;
  drawFinishLine(ctx, f.x - camX, f.y - camY, fa, '#f00', 'FINISH');
}

function drawFinishLine(ctx, x, y, angle, color, label) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const hw = TRACK_WIDTH / 2 + 4;
  // Chequered pattern
  const sq = 8;
  const cols = Math.floor(hw * 2 / sq);
  for (let i = 0; i < cols; i++) {
    ctx.fillStyle = ((i % 2) === 0) ? color : '#fff';
    ctx.globalAlpha = 0.9;
    ctx.fillRect(-hw + i*sq, -sq/2, sq, sq);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = color;
  ctx.font = 'bold 11px Courier New';
  ctx.textAlign = 'center';
  ctx.fillText(label, 0, -sq);
  ctx.restore();
}

function drawMinimap(ctx) {
  if (!spline) return;
  const mx = CANVAS_W - 130, my = CANVAS_H - 110;
  const mw = 120, mh = 100;

  // Background
  ctx.save();
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = '#111';
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(mx, my, mw, mh, 4);
  ctx.fill();
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Compute bounding box of spline
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  spline.forEach(p => {
    if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y;
  });
  const sw = maxX - minX || 1;
  const sh = maxY - minY || 1;
  const pad = 8;
  const scaleX = (mw - pad*2) / sw;
  const scaleY = (mh - pad*2) / sh;
  const scale = Math.min(scaleX, scaleY);

  const toMX = wx => mx + pad + (wx - minX) * scale + (mw - pad*2 - sw*scale) / 2;
  const toMY = wy => my + pad + (wy - minY) * scale + (mh - pad*2 - sh*scale) / 2;

  // Track line
  ctx.strokeStyle = '#555';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(toMX(spline[0].x), toMY(spline[0].y));
  for (let i = 1; i < spline.length; i++) {
    ctx.lineTo(toMX(spline[i].x), toMY(spline[i].y));
  }
  ctx.stroke();

  // Progress overlay
  const upToIdx = car ? Math.floor(car.closestSplineIdx) : 0;
  ctx.strokeStyle = '#f60';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(toMX(spline[0].x), toMY(spline[0].y));
  for (let i = 1; i <= Math.min(upToIdx, spline.length-1); i++) {
    ctx.lineTo(toMX(spline[i].x), toMY(spline[i].y));
  }
  ctx.stroke();

  // Car dot
  if (car) {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(toMX(car.x), toMY(car.y), 3, 0, Math.PI*2);
    ctx.fill();
  }

  ctx.restore();
}

function buildTouchControls() {
  // Simple on-screen D-pad for touch devices
  const pad = document.createElement('div');
  pad.id = 'touch-pad';
  pad.style.cssText = `
    position:absolute; bottom:16px; left:16px;
    display:grid; grid-template-columns:44px 44px 44px;
    grid-template-rows:44px 44px 44px;
    gap:4px; pointer-events:none;
  `;

  const btns = [
    { row:1,col:2, key:'up',    label:'▲' },
    { row:2,col:1, key:'left',  label:'◀' },
    { row:2,col:3, key:'right', label:'▶' },
    { row:3,col:2, key:'down',  label:'▼' },
  ];

  btns.forEach(b => {
    const el = document.createElement('button');
    el.textContent = b.label;
    el.style.cssText = `
      grid-column:${b.col}; grid-row:${b.row};
      background:rgba(255,255,255,0.1); border:1px solid rgba(255,255,255,0.2);
      color:#fff; font-size:18px; border-radius:6px;
      pointer-events:all; cursor:pointer; user-select:none;
      -webkit-user-select:none; touch-action:none;
    `;
    el.addEventListener('touchstart', e => { e.preventDefault(); input[b.key] = true; }, { passive: false });
    el.addEventListener('touchend',   e => { e.preventDefault(); input[b.key] = false; }, { passive: false });
    el.addEventListener('mousedown',  e => { e.preventDefault(); input[b.key] = true; });
    el.addEventListener('mouseup',    e => { e.preventDefault(); input[b.key] = false; });
    pad.appendChild(el);
  });

  document.getElementById('screen').appendChild(pad);
}

requestAnimationFrame(loop);
