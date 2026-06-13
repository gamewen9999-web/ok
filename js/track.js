// Track definitions — each track is a series of waypoints + codriver calls
// Points are in world space; the car follows the centre line

const TRACK_WIDTH = 80;

const TRACKS = [
  {
    name: 'Monte Carlo',
    surface: 'tarmac',
    bg: '#1a1a2e',
    roadColor: '#2d2d2d',
    lineColor: '#ffffff',
    edgeColor: '#555',
    sceneryColor: '#0d3320',
    // Waypoints defining track centre (closed loop is NOT used — start to finish)
    waypoints: generateMonteCarlo(),
    codriver: generateCodriverNotes('monte')
  },
  {
    name: 'Finland',
    surface: 'gravel',
    bg: '#0d1a0d',
    roadColor: '#8B7355',
    lineColor: '#c8a870',
    edgeColor: '#5c4a28',
    sceneryColor: '#1a3d1a',
    waypoints: generateFinland(),
    codriver: generateCodriverNotes('finland')
  },
  {
    name: 'Wales',
    surface: 'mud',
    bg: '#0d1a0d',
    roadColor: '#5c4a28',
    lineColor: '#8B7355',
    edgeColor: '#3d2e14',
    sceneryColor: '#0a1a0a',
    waypoints: generateWales(),
    codriver: generateCodriverNotes('wales')
  }
];

function generateMonteCarlo() {
  // Winding mountain road feel — tight hairpins and flowing sections
  const pts = [];
  const stages = [
    { x: 100, y: 300 }, { x: 250, y: 280 }, { x: 400, y: 250 },
    { x: 520, y: 200 }, { x: 600, y: 160 }, { x: 700, y: 180 },
    { x: 780, y: 240 }, { x: 820, y: 320 }, { x: 780, y: 400 },
    { x: 700, y: 440 }, { x: 620, y: 420 }, { x: 540, y: 380 },
    { x: 460, y: 420 }, { x: 380, y: 480 }, { x: 300, y: 520 },
    { x: 220, y: 500 }, { x: 160, y: 450 }, { x: 120, y: 400 },
    { x: 140, y: 340 }, { x: 200, y: 310 }, { x: 280, y: 330 },
    { x: 360, y: 340 }, { x: 440, y: 310 }, { x: 520, y: 280 },
    { x: 600, y: 300 }, { x: 680, y: 340 }, { x: 720, y: 400 },
    { x: 760, y: 460 }, { x: 820, y: 500 }, { x: 880, y: 520 },
    { x: 940, y: 540 }, { x: 1020, y: 520 }, { x: 1080, y: 480 },
    { x: 1120, y: 420 }, { x: 1100, y: 360 }, { x: 1040, y: 320 },
    { x: 980, y: 300 }, { x: 920, y: 280 }, { x: 860, y: 240 },
    { x: 820, y: 180 }, { x: 800, y: 120 }, { x: 840, y: 80 },
    { x: 900, y: 60 },  { x: 980, y: 80 },  { x: 1040, y: 120 },
    { x: 1080, y: 180 }, { x: 1120, y: 240 }, { x: 1160, y: 300 },
    { x: 1200, y: 360 }, { x: 1240, y: 420 }, { x: 1280, y: 480 },
    { x: 1300, y: 540 }, { x: 1340, y: 560 }
  ];
  return stages.map((p, i) => ({ ...p, id: i }));
}

function generateFinland() {
  // Fast flowing gravel roads — long straights, open sweepers
  return [
    { x: 80, y: 300 }, { x: 200, y: 290 }, { x: 350, y: 260 },
    { x: 500, y: 240 }, { x: 660, y: 260 }, { x: 800, y: 300 },
    { x: 920, y: 340 }, { x: 1040, y: 310 }, { x: 1160, y: 270 },
    { x: 1280, y: 250 }, { x: 1380, y: 280 }, { x: 1460, y: 340 },
    { x: 1500, y: 420 }, { x: 1460, y: 500 }, { x: 1380, y: 540 },
    { x: 1280, y: 520 }, { x: 1160, y: 480 }, { x: 1040, y: 440 },
    { x: 920, y: 420 }, { x: 800, y: 440 }, { x: 680, y: 480 },
    { x: 560, y: 500 }, { x: 440, y: 480 }, { x: 320, y: 440 },
    { x: 220, y: 400 }, { x: 140, y: 360 }, { x: 80, y: 300 },
    { x: 100, y: 240 }, { x: 180, y: 200 }, { x: 300, y: 180 },
    { x: 440, y: 160 }, { x: 580, y: 140 }, { x: 720, y: 160 },
    { x: 860, y: 180 }, { x: 980, y: 160 }, { x: 1100, y: 140 },
    { x: 1220, y: 160 }, { x: 1340, y: 180 }, { x: 1420, y: 220 }
  ].map((p, i) => ({ ...p, id: i }));
}

function generateWales() {
  // Tight muddy forest roads — lots of turns, technical
  return [
    { x: 100, y: 280 }, { x: 200, y: 260 }, { x: 300, y: 300 },
    { x: 380, y: 360 }, { x: 420, y: 440 }, { x: 400, y: 520 },
    { x: 360, y: 560 }, { x: 280, y: 540 }, { x: 220, y: 500 },
    { x: 200, y: 420 }, { x: 240, y: 360 }, { x: 320, y: 340 },
    { x: 400, y: 300 }, { x: 480, y: 260 }, { x: 560, y: 240 },
    { x: 640, y: 260 }, { x: 700, y: 320 }, { x: 720, y: 400 },
    { x: 700, y: 480 }, { x: 660, y: 540 }, { x: 600, y: 560 },
    { x: 540, y: 540 }, { x: 500, y: 480 }, { x: 520, y: 400 },
    { x: 580, y: 360 }, { x: 660, y: 340 }, { x: 740, y: 300 },
    { x: 820, y: 260 }, { x: 900, y: 240 }, { x: 980, y: 260 },
    { x: 1040, y: 320 }, { x: 1060, y: 400 }, { x: 1020, y: 480 },
    { x: 960, y: 540 }, { x: 880, y: 560 }, { x: 800, y: 540 },
    { x: 760, y: 480 }, { x: 780, y: 400 }, { x: 840, y: 340 },
    { x: 920, y: 300 }, { x: 1000, y: 280 }, { x: 1080, y: 240 },
    { x: 1160, y: 220 }, { x: 1240, y: 240 }, { x: 1300, y: 300 }
  ].map((p, i) => ({ ...p, id: i }));
}

function generateCodriverNotes(type) {
  // Returns array of { waypointIndex, note } — called out as car approaches
  if (type === 'monte') return [
    { wi: 2, note: 'Right 4' }, { wi: 4, note: 'Left 6, long' }, { wi: 6, note: 'Right 3' },
    { wi: 8, note: 'Hairpin left' }, { wi: 10, note: 'Right 4' }, { wi: 13, note: 'Left 5' },
    { wi: 16, note: 'Tight right' }, { wi: 19, note: 'Right 3 over crest' },
    { wi: 22, note: 'Left 4' }, { wi: 25, note: 'Right 6' }, { wi: 28, note: 'Caution jump' },
    { wi: 32, note: 'Hairpin right' }, { wi: 36, note: 'Left 4' }, { wi: 39, note: 'Right 3' },
    { wi: 43, note: 'Hairpin left' }, { wi: 47, note: 'Right 5, long' }, { wi: 51, note: 'FINISH' }
  ];
  if (type === 'finland') return [
    { wi: 2, note: 'Right 5' }, { wi: 5, note: 'Left 6' }, { wi: 8, note: 'Right 4, long' },
    { wi: 11, note: 'Hairpin right' }, { wi: 14, note: 'Left 4' }, { wi: 17, note: 'Right 5' },
    { wi: 20, note: 'Left 6, long' }, { wi: 23, note: 'Right 4' }, { wi: 27, note: 'Crest, left 3' },
    { wi: 31, note: 'Right 6' }, { wi: 35, note: 'Left 4' }, { wi: 37, note: 'FINISH' }
  ];
  return [
    { wi: 2, note: 'Right 3' }, { wi: 5, note: 'Hairpin left' }, { wi: 8, note: 'Right 4' },
    { wi: 11, note: 'Left 3, tight' }, { wi: 14, note: 'Right 5' }, { wi: 17, note: 'Hairpin right' },
    { wi: 20, note: 'Left 4' }, { wi: 23, note: 'Right 3' }, { wi: 26, note: 'Left 6' },
    { wi: 29, note: 'Right 4, long' }, { wi: 33, note: 'Hairpin left' }, { wi: 37, note: 'Right 3' },
    { wi: 41, note: 'Left 4' }, { wi: 43, note: 'FINISH' }
  ];
}

// Catmull-Rom spline through waypoints — returns dense array of {x,y,angle,curvature}
function buildSpline(waypoints, steps = 8) {
  const pts = waypoints;
  const result = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let t = 0; t < steps; t++) {
      const u = t / steps;
      const x = catmullRom(p0.x, p1.x, p2.x, p3.x, u);
      const y = catmullRom(p0.y, p1.y, p2.y, p3.y, u);
      // Angle from forward difference
      const dx = catmullRom(p0.x, p1.x, p2.x, p3.x, u + 0.01) - x;
      const dy = catmullRom(p0.y, p1.y, p2.y, p3.y, u + 0.01) - y;
      const angle = Math.atan2(dy, dx);
      result.push({ x, y, angle, wi: i });
    }
  }
  // last point
  const last = pts[pts.length - 1];
  result.push({ x: last.x, y: last.y, angle: result[result.length - 1]?.angle || 0, wi: pts.length - 1 });
  return result;
}

function catmullRom(p0, p1, p2, p3, t) {
  return 0.5 * (
    (2 * p1) +
    (-p0 + p2) * t +
    (2*p0 - 5*p1 + 4*p2 - p3) * t*t +
    (-p0 + 3*p1 - 3*p2 + p3) * t*t*t
  );
}

// Compute total arc length of spline points
function splineLength(spline) {
  let len = 0;
  for (let i = 1; i < spline.length; i++) {
    const dx = spline[i].x - spline[i-1].x;
    const dy = spline[i].y - spline[i-1].y;
    len += Math.sqrt(dx*dx + dy*dy);
  }
  return len;
}
