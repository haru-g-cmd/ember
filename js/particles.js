var Particles = {
  pool: [],
  active: 0,

  init: function() {
    this.pool = [];
    for (var i = 0; i < CONFIG.POOL_SIZE; i++) {
      this.pool.push({
        alive: false, x: 0, y: 0, vx: 0, vy: 0,
        life: 0, maxLife: 0, size: 1, sizeEnd: 0,
        r: 255, g: 200, b: 50, alpha: 1,
        gravity: 0, friction: 1, rotation: 0, rotSpeed: 0
      });
    }
  },

  _get: function() {
    for (var i = 0; i < this.pool.length; i++) {
      if (!this.pool[i].alive) return this.pool[i];
    }
    return null;
  },

  spawn: function(cfg) {
    var p = this._get();
    if (!p) return;
    p.alive = true;
    p.x = cfg.x + randFloat(-(cfg.spread || 0), cfg.spread || 0);
    p.y = cfg.y + randFloat(-(cfg.spread || 0), cfg.spread || 0);
    p.vx = (cfg.vx || 0) + randFloat(-(cfg.vxR || 0), cfg.vxR || 0);
    p.vy = (cfg.vy || 0) + randFloat(-(cfg.vyR || 0), cfg.vyR || 0);
    p.life = cfg.life + randFloat(0, cfg.lifeR || 0);
    p.maxLife = p.life;
    p.size = cfg.size || 1;
    p.sizeEnd = cfg.sizeEnd !== undefined ? cfg.sizeEnd : cfg.size || 1;
    p.r = cfg.r || 255; p.g = cfg.g || 200; p.b = cfg.b || 50;
    p.alpha = cfg.alpha || 1;
    p.gravity = cfg.gravity || 0;
    p.friction = cfg.friction || 1;
    p.rotation = cfg.rotation || 0;
    p.rotSpeed = cfg.rotSpeed || 0;
  },

  update: function(dt) {
    this.active = 0;
    for (var i = 0; i < this.pool.length; i++) {
      var p = this.pool[i];
      if (!p.alive) continue;
      this.active++;
      p.life -= dt;
      if (p.life <= 0) { p.alive = false; continue; }
      p.vx *= Math.pow(p.friction, dt * 60);
      p.vy *= Math.pow(p.friction, dt * 60);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.rotation += p.rotSpeed * dt;
    }
  },

  render: function(ctx, cam) {
    for (var i = 0; i < this.pool.length; i++) {
      var p = this.pool[i];
      if (!p.alive) continue;
      var sx = p.x - cam.x;
      var sy = p.y - cam.y;
      if (sx < -20 || sx > CONFIG.GAME_WIDTH + 20 || sy < -20 || sy > CONFIG.GAME_HEIGHT + 20) continue;

      var t = 1 - p.life / p.maxLife;
      var alpha = p.alpha * (1 - t * t); // Smooth fade
      var size = p.size + (p.sizeEnd - p.size) * t;

      if (alpha < 0.01) continue;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgb(' + p.r + ',' + p.g + ',' + p.b + ')';

      if (size <= 2) {
        ctx.fillRect(Math.floor(sx), Math.floor(sy), Math.ceil(size), Math.ceil(size));
      } else {
        ctx.beginPath();
        ctx.arc(sx, sy, size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  },

  // --- EMITTERS ---

  emitTrail: function(x, y, vx, vy, speed, color) {
    if (speed < 30) return;
    var intensity = Math.min(speed / 300, 1);
    var count = intensity > 0.5 ? 2 : 1;
    for (var i = 0; i < count; i++) {
      var hShift = randFloat(-15, 15);
      var col = hslToRgb((color.h + hShift + 360) % 360, color.s / 100, Math.min(1, color.l / 100 + intensity * 0.2));
      this.spawn({
        x: x, y: y, spread: 2,
        vx: -vx * 0.08, vy: -vy * 0.08, vxR: 15, vyR: 15,
        life: 0.15 + intensity * 0.25, lifeR: 0.1,
        size: 1 + intensity, sizeEnd: 0,
        r: col.r, g: col.g, b: col.b, alpha: 0.6 + intensity * 0.3,
        gravity: -40, friction: 0.95
      });
    }
  },

  emitJump: function(x, y) {
    for (var i = 0; i < 8; i++) {
      this.spawn({
        x: x, y: y, spread: 3,
        vx: randFloat(-50, 50), vy: randFloat(-40, -5), vxR: 10, vyR: 5,
        life: 0.2, lifeR: 0.1,
        size: randFloat(1, 2), sizeEnd: 0,
        r: 220, g: 220, b: 220, alpha: 0.6,
        gravity: 50, friction: 0.97
      });
    }
    // Orange burst
    for (var i = 0; i < 4; i++) {
      var col = hslToRgb(25 + randFloat(-10, 10), 1, 0.65);
      this.spawn({
        x: x, y: y, spread: 2,
        vx: randFloat(-30, 30), vy: randFloat(-60, -20),
        life: 0.2, lifeR: 0.1,
        size: 1.5, sizeEnd: 0,
        r: col.r, g: col.g, b: col.b, alpha: 0.8,
        gravity: -20, friction: 0.96
      });
    }
  },

  emitLand: function(x, y, impact) {
    var count = Math.floor(4 + impact * 10);
    for (var i = 0; i < count; i++) {
      var angle = Math.PI + randFloat(-0.4, 0.4);
      var spd = 20 + impact * 60;
      this.spawn({
        x: x + randFloat(-4, 4), y: y,
        vx: Math.cos(angle) * spd * randFloat(0.5, 1.5),
        vy: -Math.abs(Math.sin(angle)) * spd * randFloat(0.3, 1),
        life: 0.15 + impact * 0.2, lifeR: 0.1,
        size: 1 + impact, sizeEnd: 0,
        r: 200, g: 200, b: 200, alpha: 0.5,
        gravity: 120, friction: 0.96
      });
    }
  },

  emitWallJump: function(x, y, dir) {
    for (var i = 0; i < 10; i++) {
      this.spawn({
        x: x, y: y + randFloat(-4, 4),
        vx: dir * randFloat(30, 80), vy: randFloat(-50, 20),
        life: 0.2, lifeR: 0.1,
        size: randFloat(1, 2), sizeEnd: 0,
        r: 220, g: 220, b: 220, alpha: 0.5,
        gravity: 40, friction: 0.96
      });
    }
    for (var i = 0; i < 4; i++) {
      var col = hslToRgb(25 + randFloat(-10, 10), 1, 0.6);
      this.spawn({
        x: x, y: y,
        vx: dir * randFloat(20, 60), vy: randFloat(-40, -10),
        life: 0.25, lifeR: 0.1,
        size: 1.5, sizeEnd: 0,
        r: col.r, g: col.g, b: col.b, alpha: 0.7,
        gravity: -20, friction: 0.97
      });
    }
  },

  emitWallSlide: function(x, y) {
    this.spawn({
      x: x, y: y, spread: 1,
      vx: randFloat(-8, 8), vy: randFloat(-20, -5),
      life: 0.2, lifeR: 0.08,
      size: 1, sizeEnd: 0,
      r: 180, g: 180, b: 180, alpha: 0.3,
      gravity: 15, friction: 0.98
    });
  },

  emitDust: function(x, y) {
    this.spawn({
      x: x + randFloat(-3, 3), y: y,
      vx: randFloat(-15, 15), vy: randFloat(-10, -2),
      life: 0.15, lifeR: 0.08,
      size: 1, sizeEnd: 0,
      r: 160, g: 160, b: 160, alpha: 0.25,
      gravity: 20, friction: 0.98
    });
  },

  emitCollect: function(x, y) {
    for (var i = 0; i < 16; i++) {
      var a = (Math.PI * 2 / 16) * i;
      var spd = randFloat(60, 140);
      this.spawn({
        x: x, y: y,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        life: 0.35, lifeR: 0.15,
        size: randFloat(1, 2.5), sizeEnd: 0,
        r: 255, g: 255, b: 200, alpha: 0.9,
        gravity: -30, friction: 0.95
      });
    }
    // Inner bright burst
    for (var i = 0; i < 6; i++) {
      this.spawn({
        x: x, y: y, spread: 2,
        vx: randFloat(-20, 20), vy: randFloat(-30, -5),
        life: 0.3, lifeR: 0.1,
        size: 2, sizeEnd: 0,
        r: 255, g: 255, b: 255, alpha: 0.8,
        gravity: -40, friction: 0.97
      });
    }
  },

  emitDeath: function(x, y, color) {
    // Big explosion
    for (var i = 0; i < 40; i++) {
      var a = Math.random() * Math.PI * 2;
      var spd = randFloat(40, 200);
      var col = hslToRgb((color.h + randFloat(-25, 25) + 360) % 360, color.s / 100, 0.3 + Math.random() * 0.4);
      this.spawn({
        x: x, y: y,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        life: 0.5, lifeR: 0.3,
        size: randFloat(1, 3.5), sizeEnd: 0,
        r: col.r, g: col.g, b: col.b, alpha: 0.9,
        gravity: 100, friction: 0.96
      });
    }
    // Bright flash
    for (var i = 0; i < 8; i++) {
      this.spawn({
        x: x, y: y, spread: 3,
        vx: randFloat(-40, 40), vy: randFloat(-60, -10),
        life: 0.2, lifeR: 0.1,
        size: 2.5, sizeEnd: 0,
        r: 255, g: 255, b: 200, alpha: 0.9,
        gravity: -20, friction: 0.97
      });
    }
  }
};
