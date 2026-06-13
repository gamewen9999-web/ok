// Car physics — arcade-sim hybrid with drift simulation

const CAR_DEFS = [
  {
    name: 'WRC Car',
    color: '#e8002d',
    accentColor: '#fff',
    maxSpeed: 220,     // km/h display max
    accel: 1800,       // px/s²
    brakeForce: 4000,
    grip: 0.85,
    driftFactor: 0.15,
    width: 18,
    height: 30,
  },
  {
    name: 'Classic Evo',
    color: '#0050ff',
    accentColor: '#fff',
    maxSpeed: 190,
    accel: 1400,
    brakeForce: 3200,
    grip: 0.80,
    driftFactor: 0.22,
    width: 16,
    height: 28,
  },
  {
    name: 'Group B',
    color: '#ff8800',
    accentColor: '#000',
    maxSpeed: 250,
    accel: 2600,
    brakeForce: 3000,
    grip: 0.65,
    driftFactor: 0.38,
    width: 18,
    height: 32,
  }
];

class Car {
  constructor(def, surface) {
    this.def = def;
    this.surface = surface; // 'tarmac' | 'gravel' | 'mud'

    // World position
    this.x = 0;
    this.y = 0;
    this.angle = 0;    // heading in radians

    // Physics state
    this.vx = 0;
    this.vy = 0;
    this.speed = 0;    // magnitude px/s
    this.steerAngle = 0;

    // Wheel slip
    this.slipAngle = 0;
    this.isDrifting = false;
    this.driftSmokeTimer = 0;

    // Surface grip modifier
    this.surfaceGrip = surface === 'tarmac' ? 1.0 : surface === 'gravel' ? 0.72 : 0.55;

    // Gear simulation (cosmetic)
    this.gear = 0;
    this.gearTimer = 0;
    this.rpm = 0;

    // Off-track penalty
    this.offTrack = false;
    this.offTrackTime = 0;
    this.totalPenalty = 0;

    // Exhaust / smoke particles
    this.particles = [];

    // Tracks distance along spline (for finish detection)
    this.splineProgress = 0;
    this.closestSplineIdx = 0;
  }

  reset(x, y, angle) {
    this.x = x; this.y = y; this.angle = angle;
    this.vx = 0; this.vy = 0; this.speed = 0;
    this.steerAngle = 0; this.slipAngle = 0;
    this.isDrifting = false; this.gear = 1; this.gearTimer = 0;
    this.offTrack = false; this.offTrackTime = 0; this.totalPenalty = 0;
    this.splineProgress = 0; this.closestSplineIdx = 0;
    this.particles = [];
  }

  update(input, dt, spline) {
    const def = this.def;
    const grip = def.grip * this.surfaceGrip;
    const dt_s = dt / 1000;

    // Throttle / brake
    let throttle = 0;
    let braking = false;
    if (input.up)    throttle = 1;
    if (input.down)  { braking = true; throttle = -0.4; }

    // Steering
    const maxSteer = 2.2; // radians/s turn rate at low speed
    const steerSpeed = 2.8;
    const targetSteer = (input.left ? -1 : 0) + (input.right ? 1 : 0);
    this.steerAngle += (targetSteer * maxSteer - this.steerAngle) * Math.min(1, steerSpeed * dt_s);

    // Speed-sensitive steering limit
    const speedFactor = Math.max(0.15, 1 - this.speed / 1400);
    const effectiveSteer = this.steerAngle * speedFactor;

    // Acceleration forces
    const forwardX = Math.cos(this.angle);
    const forwardY = Math.sin(this.angle);

    let accelForce = throttle * def.accel * dt_s;
    if (braking && this.speed > 10) accelForce = -def.brakeForce * dt_s;

    // Drive force
    this.vx += forwardX * accelForce;
    this.vy += forwardY * accelForce;

    // Lateral grip — blend between pure grip and drift
    const lateralX = -Math.sin(this.angle);
    const lateralY =  Math.cos(this.angle);
    const lateralSpeed = this.vx * lateralX + this.vy * lateralY;
    const driftF = def.driftFactor * (1 - this.surfaceGrip * 0.6);
    const correctionFactor = grip * (1 - driftF) * (1 - Math.min(0.5, Math.abs(lateralSpeed) / 400));
    this.vx -= lateralX * lateralSpeed * correctionFactor;
    this.vy -= lateralY * lateralSpeed * correctionFactor;

    // Drag / rolling resistance
    const drag = this.offTrack ? 4.5 : 1.8;
    this.vx *= Math.pow(1 - drag * dt_s, 1);
    this.vy *= Math.pow(1 - drag * dt_s, 1);

    // Update position
    this.x += this.vx * dt_s;
    this.y += this.vy * dt_s;

    // Rotate towards velocity direction when moving
    this.speed = Math.sqrt(this.vx*this.vx + this.vy*this.vy);
    if (this.speed > 30) {
      const velAngle = Math.atan2(this.vy, this.vx);
      let angleDiff = velAngle - this.angle;
      while (angleDiff > Math.PI) angleDiff -= Math.PI*2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI*2;
      this.slipAngle = angleDiff;
      // Steer angle affects heading
      this.angle += effectiveSteer * dt_s * (this.speed / 500);
      // Partial velocity direction pull
      this.angle += angleDiff * grip * 0.15;
    }

    // Drift detection
    this.isDrifting = Math.abs(this.slipAngle) > 0.25 && this.speed > 100;
    if (this.isDrifting) {
      this.driftSmokeTimer -= dt;
      if (this.driftSmokeTimer <= 0) {
        this.driftSmokeTimer = 60;
        this.addSmoke(0.6);
      }
    }

    // Exhaust smoke always
    if (throttle > 0 && this.speed < 200) {
      this.addSmoke(0.15);
    }

    // Update particles
    this.particles = this.particles.filter(p => p.life > 0);
    this.particles.forEach(p => {
      p.x += p.vx * dt_s;
      p.y += p.vy * dt_s;
      p.life -= dt;
      p.radius *= 0.99;
    });

    // Gear simulation
    this.updateGear(dt_s);

    // Off-track penalty
    if (this.offTrack) {
      this.offTrackTime += dt_s;
      if (this.offTrackTime >= 0.5) {
        this.totalPenalty += dt_s;
      }
    } else {
      this.offTrackTime = 0;
    }

    // Track closest spline point
    this.updateSplineProgress(spline);
  }

  addSmoke(alpha) {
    const rx = -Math.sin(this.angle) * (Math.random()-0.5) * 8;
    const ry =  Math.cos(this.angle) * (Math.random()-0.5) * 8;
    const backX = -Math.cos(this.angle) * this.def.height/2;
    const backY = -Math.sin(this.angle) * this.def.height/2;
    this.particles.push({
      x: this.x + backX + rx,
      y: this.y + backY + ry,
      vx: (-Math.cos(this.angle) * 20 + (Math.random()-0.5)*40) + this.vx*0.05,
      vy: (-Math.sin(this.angle) * 20 + (Math.random()-0.5)*40) + this.vy*0.05,
      life: 600 + Math.random()*400,
      maxLife: 1000,
      radius: 4 + Math.random()*4,
      alpha
    });
  }

  updateGear(dt_s) {
    const thresholds = [0, 80, 180, 310, 470, 640, 800, 1000];
    let g = 1;
    for (let i = 1; i < thresholds.length; i++) {
      if (this.speed > thresholds[i]) g = i + 1;
    }
    if (g !== this.gear) {
      this.gear = g;
      this.gearTimer = 180; // ms flash
    }
    if (this.gearTimer > 0) this.gearTimer -= dt_s * 1000;
    const inGearMin = thresholds[Math.min(this.gear-1, thresholds.length-1)];
    const inGearMax = thresholds[Math.min(this.gear, thresholds.length-1)];
    const range = Math.max(1, inGearMax - inGearMin);
    this.rpm = 0.3 + 0.7 * ((this.speed - inGearMin) / range);
  }

  updateSplineProgress(spline) {
    if (!spline || spline.length === 0) return;
    // Search nearby
    let bestDist = Infinity;
    let bestIdx = this.closestSplineIdx;
    const search = 30;
    const start = Math.max(0, this.closestSplineIdx - 5);
    const end = Math.min(spline.length - 1, this.closestSplineIdx + search);
    for (let i = start; i <= end; i++) {
      const dx = spline[i].x - this.x;
      const dy = spline[i].y - this.y;
      const d = dx*dx + dy*dy;
      if (d < bestDist) { bestDist = d; bestIdx = i; }
    }
    if (bestIdx > this.closestSplineIdx) {
      this.closestSplineIdx = bestIdx;
      this.splineProgress = bestIdx / (spline.length - 1);
    }
    // Off-track = too far from spline centre
    this.offTrack = Math.sqrt(bestDist) > TRACK_WIDTH * 0.65;
  }

  getSpeedKMH() {
    return Math.round(this.speed * 0.08); // px/s → approx km/h
  }

  draw(ctx, camX, camY) {
    const sx = this.x - camX;
    const sy = this.y - camY;

    // Draw particles
    this.particles.forEach(p => {
      const px = p.x - camX;
      const py = p.y - camY;
      const a = (p.life / p.maxLife) * p.alpha;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = this.isDrifting ? '#c8a870' : '#888';
      ctx.beginPath();
      ctx.arc(px, py, p.radius, 0, Math.PI*2);
      ctx.fill();
      ctx.restore();
    });

    // Draw car body
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(this.angle + Math.PI/2);

    const w = this.def.width;
    const h = this.def.height;

    // Shadow
    ctx.save();
    ctx.translate(3, 3);
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.roundRect(-w/2, -h/2, w, h, 3);
    ctx.fill();
    ctx.restore();

    // Body
    ctx.fillStyle = this.def.color;
    ctx.beginPath();
    ctx.roundRect(-w/2, -h/2, w, h, 3);
    ctx.fill();

    // Roof / windscreen
    ctx.fillStyle = this.def.accentColor;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(-w/2+3, -h/2+5, w-6, 8);
    ctx.globalAlpha = 1;

    // Headlights
    ctx.fillStyle = '#ffff99';
    ctx.fillRect(-w/2+2, -h/2+1, 5, 3);
    ctx.fillRect(w/2-7, -h/2+1, 5, 3);

    // Taillights
    ctx.fillStyle = '#ff2200';
    ctx.fillRect(-w/2+2, h/2-4, 5, 3);
    ctx.fillRect(w/2-7, h/2-4, 5, 3);

    // Drift streak on tyres
    if (this.isDrifting) {
      ctx.globalAlpha = 0.6;
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-w/2+2, h/2-8);
      ctx.lineTo(-w/2+2, h/2+4);
      ctx.moveTo(w/2-2, h/2-8);
      ctx.lineTo(w/2-2, h/2+4);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }
}
