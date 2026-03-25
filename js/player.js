var Player = {
  x: 0, y: 0,
  w: CONFIG.PLAYER_WIDTH, h: CONFIG.PLAYER_HEIGHT,
  vx: 0, vy: 0,
  alive: true,
  onGround: false,
  facing: 1,
  // Momentum
  runTime: 0,
  // Jump
  coyoteTimer: 0,
  jumpBufferTimer: 0,
  jumping: false,
  // Double jump
  hasDoubleJumped: false,
  // Dash
  dashTimer: 0,
  dashCooldown: 0,
  dashDirX: 0,
  dashDirY: 0,
  hasDashed: false,
  // Spark timer (fade if no sparks collected)
  sparkTimer: 0,
  sparkTimeLimit: 30,
  // Wall
  wallDir: 0,
  wallLockTimer: 0,
  wallSlideParticleTimer: 0,
  // Squash & stretch
  scaleX: 1, scaleY: 1,
  targetScaleX: 1, targetScaleY: 1,
  // Animation state
  animState: 'idle',
  animTimer: 0,
  idleTimer: 0,
  landTimer: 0,
  runCycle: 0,
  // Visual
  trailTimer: 0,
  eyeBlink: 3,
  flameOffset: 0,
  ghostTrail: [],
  // Dim
  dimTimer: 0,
  dimLevel: 0,
  // Stats
  deaths: 0,
  sparkle: 0,
  // Color
  color: { h: 25, s: 100, l: 55 },

  cx: function() { return this.x + this.w / 2; },
  cy: function() { return this.y + this.h / 2; },
  bottom: function() { return this.y + this.h; },

  reset: function(sx, sy) {
    this.x = sx * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2 - this.w / 2;
    this.y = sy * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE - this.h;
    this.vx = 0; this.vy = 0;
    this.alive = true;
    this.onGround = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.jumping = false;
    this.wallDir = 0;
    this.wallLockTimer = 0;
    this.runTime = 0;
    this.dimTimer = 0;
    this.dimLevel = 0;
    this.trailTimer = 0;
    this.hasDoubleJumped = false;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashDirX = 0;
    this.dashDirY = 0;
    this.hasDashed = false;
    this.sparkTimer = 0;
    this.sparkTimeLimit = 30;
    this.scaleX = 1; this.scaleY = 1;
    this.targetScaleX = 1; this.targetScaleY = 1;
    this.sparkle = 0;
    this.eyeBlink = 3;
    this.flameOffset = 0;
    this.animState = 'idle';
    this.animTimer = 0;
    this.idleTimer = 0;
    this.landTimer = 0;
    this.runCycle = 0;
    this.ghostTrail = [];
  },

  update: function(dt, level) {
    if (!this.alive) return;

    var mx = Input.moveX();
    this.wallLockTimer -= dt;
    this.animTimer += dt;
    this.sparkle += dt;

    // Ground check
    var wasOnGround = this.onGround;
    this.onGround = Physics.onGround(this, level);

    if (this.onGround) {
      this.coyoteTimer = CONFIG.COYOTE_TIME;
      this.hasDoubleJumped = false;
      this.hasDashed = false;
      this.dashCooldown = 0;
      if (!wasOnGround && this.vy >= 0) {
        var impact = Math.min(Math.abs(this.vy) / CONFIG.MAX_FALL, 1);
        this.targetScaleX = 1 + impact * 0.6;
        this.targetScaleY = 1 - impact * 0.4;
        this.landTimer = 0.15;
        this.animState = 'land';
        this.animTimer = 0;
        if (impact > 0.15) {
          Particles.emitLand(this.cx(), this.bottom(), impact);
          Effects.shake(impact * 5);
          Audio.playLand(impact);
        }
      }
    } else {
      this.coyoteTimer -= dt;
    }

    // Wall check
    var touchL = Physics.wallCheck(this, level, -1);
    var touchR = Physics.wallCheck(this, level, 1);
    this.wallDir = 0;
    if (!this.onGround) {
      if (touchL && mx < 0) this.wallDir = -1;
      else if (touchR && mx > 0) this.wallDir = 1;
    }

    // --- MOMENTUM ---
    if (mx !== 0) {
      this.facing = mx;
      if (Math.sign(this.vx) === mx || Math.abs(this.vx) < 10) {
        this.runTime = Math.min(this.runTime + dt, CONFIG.RUN_BUILDUP_TIME);
      } else {
        this.runTime = 0;
      }
      var t = this.runTime / CONFIG.RUN_BUILDUP_TIME;
      var maxSpeed = CONFIG.RUN_MAX_BASE + (CONFIG.RUN_MAX_FULL - CONFIG.RUN_MAX_BASE) * t * t;
      var accel = this.onGround ? CONFIG.RUN_ACCEL : CONFIG.AIR_ACCEL;
      if (this.wallLockTimer > 0 && mx === -Math.sign(this.vx)) accel *= 0.2;
      this.vx = moveToward(this.vx, mx * maxSpeed, accel * dt);
    } else {
      this.runTime = Math.max(0, this.runTime - dt * 2);
      var friction = this.onGround ? CONFIG.GROUND_FRICTION : CONFIG.AIR_FRICTION;
      this.vx = moveToward(this.vx, 0, friction * dt);
    }

    // --- JUMP ---
    if (Input.jumpPressed()) this.jumpBufferTimer = CONFIG.JUMP_BUFFER;
    else this.jumpBufferTimer -= dt;

    if (this.jumpBufferTimer > 0) {
      if (this.coyoteTimer > 0) {
        var speedBonus = Math.min(Math.abs(this.vx) / CONFIG.RUN_MAX_FULL, 1) * CONFIG.JUMP_SPEED_BONUS;
        this.vy = CONFIG.JUMP_FORCE + speedBonus;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.jumping = true;
        this.onGround = false;
        this.targetScaleX = 0.6;
        this.targetScaleY = 1.5;
        this.animState = 'jumpUp';
        this.animTimer = 0;
        Particles.emitJump(this.cx(), this.bottom());
        Audio.playJump();
      } else if (this.wallDir !== 0) {
        this.vx = -this.wallDir * CONFIG.WALL_JUMP_FORCE_X;
        this.vy = CONFIG.WALL_JUMP_FORCE_Y;
        this.jumpBufferTimer = 0;
        this.jumping = true;
        this.hasDoubleJumped = false;
        this.hasDashed = false;
        this.wallLockTimer = CONFIG.WALL_JUMP_LOCK;
        this.facing = -this.wallDir;
        this.targetScaleX = 0.55;
        this.targetScaleY = 1.5;
        this.animState = 'jumpUp';
        this.animTimer = 0;
        Particles.emitWallJump(this.cx() + this.wallDir * 4, this.cy(), -this.wallDir);
        Audio.playJump();
      } else if (!this.hasDoubleJumped) {
        this.vy = CONFIG.JUMP_FORCE * 0.85;
        this.jumpBufferTimer = 0;
        this.jumping = true;
        this.hasDoubleJumped = true;
        this.targetScaleX = 0.65;
        this.targetScaleY = 1.4;
        this.animState = 'jumpUp';
        this.animTimer = 0;
        Particles.emitJump(this.cx(), this.bottom());
        Audio.playJump();
      }
    }

    // Variable jump height
    if (!Input.jumpHeld() && this.vy < 0 && this.jumping) {
      this.vy *= CONFIG.JUMP_CUT_MULT;
      this.jumping = false;
    }

    // --- DASH ---
    this.dashCooldown -= dt;
    if (Input.dashPressed() && !this.hasDashed && this.dashCooldown <= 0 && this.dashTimer <= 0) {
      var dmx = Input.moveX();
      var dmy = Input.moveY();
      if (dmx === 0 && dmy === 0) { dmx = this.facing; dmy = 0; }
      var dlen = Math.sqrt(dmx * dmx + dmy * dmy);
      this.dashDirX = dmx / dlen;
      this.dashDirY = dmy / dlen;
      this.dashTimer = CONFIG.DASH_DURATION;
      this.dashCooldown = CONFIG.DASH_COOLDOWN;
      this.hasDashed = true;
      this.hasDoubleJumped = false;
      this.targetScaleX = 1.5;
      this.targetScaleY = 0.6;
      Effects.shake(3);
      Particles.emitJump(this.cx(), this.cy());
      Audio.playJump();
    }
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.vx = this.dashDirX * CONFIG.DASH_SPEED;
      this.vy = this.dashDirY * CONFIG.DASH_SPEED;
      if (this.dashDirY === 0) this.vy = 0;
    }

    // Wall slide
    if (this.wallDir !== 0 && this.vy > 0) {
      this.vy = Math.min(this.vy, CONFIG.WALL_SLIDE_SPEED);
      this.wallSlideParticleTimer -= dt;
      if (this.wallSlideParticleTimer <= 0) {
        this.wallSlideParticleTimer = 0.05;
        Particles.emitWallSlide(this.cx() + this.wallDir * (this.w / 2 + 1), this.cy());
      }
    }

    // Gravity with apex float
    var grav = CONFIG.GRAVITY;
    if (Math.abs(this.vy) < CONFIG.APEX_THRESHOLD && this.vy < 0) grav *= CONFIG.APEX_GRAVITY_MULT;
    this.vy += grav * dt;
    if (this.vy > CONFIG.MAX_FALL) this.vy = CONFIG.MAX_FALL;

    // Move and collide
    var rx = Physics.moveX(this, this.vx * dt, level);
    if (rx === 'hazard') { this.die(); return; }
    if (rx === 'solid') this.vx = 0;
    var ry = Physics.moveY(this, this.vy * dt, level);
    if (ry === 'hazard') { this.die(); return; }
    if (ry === 'ground') { this.vy = 0; this.jumping = false; }
    if (ry === 'ceiling') this.vy = 0;

    if (this.y > (level.height + 3) * CONFIG.TILE_SIZE) { this.die(); return; }

    // --- ANIMATION STATE ---
    this.landTimer -= dt;
    var speed = Math.abs(this.vx);
    var totalSpeed = vecMag(this.vx, this.vy);

    if (this.onGround) {
      if (this.landTimer > 0) {
        this.animState = 'land';
      } else if (speed > 15) {
        this.animState = 'run';
        this.runCycle += dt * (4 + speed * 0.03);
        this.idleTimer = 0;
      } else {
        this.idleTimer += dt;
        this.animState = this.idleTimer > 3 ? 'sleepy' : 'idle';
      }
    } else if (this.wallDir !== 0 && this.vy > 0) {
      this.animState = 'wallSlide';
    } else if (this.vy < -30) {
      this.animState = 'jumpUp';
    } else if (this.vy > 60) {
      this.animState = 'fall';
    } else {
      this.animState = 'apex';
    }

    // --- SQUASH & STRETCH ---
    this.scaleX = lerp(this.scaleX, this.targetScaleX, 14 * dt);
    this.scaleY = lerp(this.scaleY, this.targetScaleY, 14 * dt);
    this.targetScaleX = lerp(this.targetScaleX, 1, 10 * dt);
    this.targetScaleY = lerp(this.targetScaleY, 1, 10 * dt);

    if (this.animState === 'run' && speed > CONFIG.SPEED_DUST_THRESHOLD) {
      var rs = speed / CONFIG.RUN_MAX_FULL;
      this.targetScaleX = 1 + rs * 0.18;
      this.targetScaleY = 1 - rs * 0.1;
    }
    if (this.animState === 'fall') {
      var fs = Math.min(Math.abs(this.vy) / CONFIG.MAX_FALL, 1);
      this.targetScaleX = 1 - fs * 0.2;
      this.targetScaleY = 1 + fs * 0.25;
    }
    if (this.animState === 'apex') {
      this.targetScaleX = 1.08;
      this.targetScaleY = 0.92;
    }

    // Flame animation
    this.flameOffset += dt * (5 + speed * 0.025);
    this.eyeBlink -= dt;
    if (this.eyeBlink <= 0) this.eyeBlink = 2.5 + Math.random() * 4;

    // Ghost trail at high speed
    if (speed > CONFIG.SPEED_LINES_THRESHOLD) {
      this.ghostTrail.push({ x: this.cx(), y: this.cy(), sx: this.scaleX, sy: this.scaleY, life: 0.12 });
      if (this.ghostTrail.length > 6) this.ghostTrail.shift();
    }
    for (var i = this.ghostTrail.length - 1; i >= 0; i--) {
      this.ghostTrail[i].life -= dt;
      if (this.ghostTrail[i].life <= 0) this.ghostTrail.splice(i, 1);
    }

    // Trail particles
    this.trailTimer -= dt;
    if (this.trailTimer <= 0) {
      var rate = totalSpeed > CONFIG.SPEED_FIRE_THRESHOLD ? 0.008 :
                 totalSpeed > CONFIG.SPEED_DUST_THRESHOLD ? 0.025 : 0.05;
      this.trailTimer = rate;
      Particles.emitTrail(this.cx(), this.bottom(), this.vx, this.vy, totalSpeed, this.color);
    }

    if (this.onGround && speed > CONFIG.SPEED_DUST_THRESHOLD && Math.random() < 0.4) {
      Particles.emitDust(this.cx() - this.facing * 2, this.bottom());
    }

    // Spark timer — base 30s, +4s per spark collected
    this.sparkTimer += dt;
    if (this.sparkTimer >= this.sparkTimeLimit) { this.die(); return; }

    // Dimming — tied to spark timer now
    var dimStart = this.sparkTimeLimit * 0.66;
    var fadeProgress = Math.max(0, (this.sparkTimer - dimStart) / (this.sparkTimeLimit - dimStart));
    this.dimLevel = fadeProgress * CONFIG.DIM_MAX;
  },

  die: function() {
    if (!this.alive) return;
    this.alive = false;
    this.deaths++;
    Particles.emitDeath(this.cx(), this.cy(), this.color);
    Audio.playDeath();
    Effects.shake(7);
    Effects.flash(0.15);
  },

  collectSpark: function() {
    this.sparkTimer = 0;
    this.sparkTimeLimit += 4;
    this.dimLevel = 0;
  },

  render: function(ctx, cam) {
    if (!this.alive) return;

    var px = this.cx() - cam.x;
    var py = this.cy() - cam.y;
    var speed = Math.abs(this.vx);
    var col = hslToRgb(this.color.h, this.color.s / 100, this.color.l / 100);

    // Ghost trail (afterimages)
    for (var g = 0; g < this.ghostTrail.length; g++) {
      var gh = this.ghostTrail[g];
      var ga = gh.life / 0.12 * 0.25;
      ctx.save();
      ctx.globalAlpha = ga;
      ctx.translate(gh.x - cam.x, gh.y - cam.y);
      ctx.scale(gh.sx, gh.sy);
      ctx.fillStyle = 'rgb(' + col.r + ',' + col.g + ',' + col.b + ')';
      ctx.fillRect(-this.w / 2, -this.h / 2, this.w, this.h);
      ctx.restore();
    }

    // Glow (scales with speed)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var glowR = 16 + Math.sin(this.sparkle * 5) * 3 + speed * 0.03;
    var glowA = 0.15 + speed * 0.0006;
    var grad = ctx.createRadialGradient(px, py, 0, px, py, glowR);
    grad.addColorStop(0, 'rgba(' + col.r + ',' + col.g + ',' + col.b + ',' + Math.min(glowA, 0.45) + ')');
    grad.addColorStop(1, 'rgba(' + col.r + ',' + col.g + ',' + col.b + ',0)');
    ctx.fillStyle = grad;
    ctx.fillRect(px - glowR, py - glowR, glowR * 2, glowR * 2);
    ctx.restore();

    // Body with squash/stretch
    ctx.save();
    ctx.translate(px, py + this.h * 0.15); // pivot near feet

    // Tilt when running
    var tilt = 0;
    if (this.animState === 'run') tilt = this.facing * Math.min(speed / CONFIG.RUN_MAX_FULL, 1) * 0.15;
    if (this.animState === 'wallSlide') tilt = -this.wallDir * 0.2;
    ctx.rotate(tilt);

    ctx.scale(this.scaleX, this.scaleY);

    var hw = this.w / 2;
    var hh = this.h / 2 + this.h * 0.15;

    // Shadow under feet
    if (this.onGround) {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      var sw = this.w + 2;
      ctx.fillRect(Math.floor(-sw / 2), Math.floor(hh - this.h * 0.15 - 1), sw, 2);
    }

    // === BODY ===
    var coreCol = hslToRgb(this.color.h, this.color.s / 100, Math.min(1, this.color.l / 100 + 0.08));
    ctx.fillStyle = 'rgb(' + coreCol.r + ',' + coreCol.g + ',' + coreCol.b + ')';
    ctx.fillRect(Math.floor(-hw), Math.floor(-hh), this.w, this.h);

    // Highlight (top brighter)
    var hiCol = hslToRgb(this.color.h - 5, this.color.s / 100, Math.min(1, this.color.l / 100 + 0.22));
    ctx.fillStyle = 'rgb(' + hiCol.r + ',' + hiCol.g + ',' + hiCol.b + ')';
    ctx.fillRect(Math.floor(-hw + 1), Math.floor(-hh + 1), this.w - 2, Math.floor(this.h * 0.45));

    // Hot core
    ctx.fillStyle = 'rgba(255,255,220,0.5)';
    ctx.fillRect(Math.floor(-1), Math.floor(-hh + this.h * 0.3), 2, 3);

    // Darker bottom edge
    var darkCol = hslToRgb(this.color.h + 5, this.color.s / 100, Math.max(0, this.color.l / 100 - 0.15));
    ctx.fillStyle = 'rgb(' + darkCol.r + ',' + darkCol.g + ',' + darkCol.b + ')';
    ctx.fillRect(Math.floor(-hw), Math.floor(hh - this.h * 0.15 - 2), this.w, 2);

    // === FLAME TIPS ===
    var ft = this.flameOffset;
    var flameIntensity = this.animState === 'sleepy' ? 0.4 : 1;
    var flameH = this.animState === 'run' ? 4 + speed * 0.01 : 3;

    for (var i = 0; i < 4; i++) {
      var fx = -hw + i * 2;
      var phase = ft + i * 1.8;
      var fh = (flameH + Math.sin(phase) * 1.5 + Math.sin(phase * 1.7) * 0.8) * flameIntensity;
      // Outer flame
      var fCol = hslToRgb((this.color.h + 10 + Math.sin(phase) * 5 + 360) % 360, 1, 0.65);
      ctx.fillStyle = 'rgb(' + fCol.r + ',' + fCol.g + ',' + fCol.b + ')';
      ctx.fillRect(Math.floor(fx), Math.floor(-hh - fh), 2, Math.ceil(fh));
      // Bright tip
      if (fh > 2) {
        ctx.fillStyle = 'rgba(255,255,200,0.7)';
        ctx.fillRect(Math.floor(fx), Math.floor(-hh - fh), 1, 1);
      }
    }

    // Wind flame when moving fast (trails behind)
    if (speed > 80) {
      var windDir = -this.facing;
      var windStr = Math.min(speed / CONFIG.RUN_MAX_FULL, 1);
      for (var i = 0; i < 2; i++) {
        var wfx = windDir * (2 + i * 2) * windStr;
        var wfy = -hh - 1 - Math.sin(ft * 2 + i) * 1.5;
        var wCol = hslToRgb((this.color.h + 15) % 360, 1, 0.55 + windStr * 0.15);
        ctx.fillStyle = 'rgba(' + wCol.r + ',' + wCol.g + ',' + wCol.b + ',' + (0.4 + windStr * 0.3) + ')';
        ctx.fillRect(Math.floor(wfx - 1), Math.floor(wfy), 2, 2);
      }
    }

    // === EYES ===
    var eyeY = Math.floor(-hh + 3);
    var eyeOffX = this.facing > 0 ? 0 : -3;
    var blinking = this.eyeBlink > 0 && this.eyeBlink < 0.07;
    var sleepy = this.animState === 'sleepy';
    var scared = this.animState === 'fall' && this.vy > 200;

    if (sleepy) {
      // Droopy half-closed eyes
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(eyeOffX, eyeY + 1, 1, 1);
      ctx.fillRect(eyeOffX + 2, eyeY + 1, 1, 1);
    } else if (blinking) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(eyeOffX, eyeY + 1, 1, 1);
      ctx.fillRect(eyeOffX + 2, eyeY + 1, 1, 1);
    } else {
      // Full eyes
      var eyeH = scared ? 3 : 2;
      ctx.fillStyle = '#fff';
      ctx.fillRect(eyeOffX, eyeY, 1, eyeH);
      ctx.fillRect(eyeOffX + 2, eyeY, 1, eyeH);
      // Pupils
      var pupilY = eyeY + (scared ? 1 : 1);
      ctx.fillStyle = '#1a0800';
      ctx.fillRect(eyeOffX, pupilY, 1, 1);
      ctx.fillRect(eyeOffX + 2, pupilY, 1, 1);
      // Highlight dot
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillRect(eyeOffX, eyeY, 1, 1);
    }

    // === FEET (run cycle) ===
    if (this.animState === 'run') {
      var footPhase = this.runCycle;
      var footY = Math.floor(hh - this.h * 0.15);
      var f1 = Math.sin(footPhase * Math.PI * 2) * 1.5;
      var f2 = Math.sin((footPhase + 0.5) * Math.PI * 2) * 1.5;
      ctx.fillStyle = 'rgb(' + darkCol.r + ',' + darkCol.g + ',' + darkCol.b + ')';
      ctx.fillRect(Math.floor(-hw), Math.floor(footY + f1), 2, 1);
      ctx.fillRect(Math.floor(hw - 2), Math.floor(footY + f2), 2, 1);
    }

    // === WALL SLIDE FLATTEN ===
    if (this.animState === 'wallSlide') {
      // Little friction lines
      var wsx = this.wallDir > 0 ? hw - 1 : -hw;
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      for (var i = 0; i < 2; i++) {
        var lsy = -hh + 3 + i * 3 + Math.sin(this.sparkle * 8 + i) * 1;
        ctx.fillRect(Math.floor(wsx), Math.floor(lsy), 1, 2);
      }
    }

    ctx.restore();

    // Speed lines when going fast
    if (speed > CONFIG.SPEED_LINES_THRESHOLD) {
      ctx.save();
      var slAlpha = Math.min((speed - CONFIG.SPEED_LINES_THRESHOLD) / 150, 0.35);
      ctx.globalAlpha = slAlpha;
      ctx.strokeStyle = 'rgba(255,200,100,0.6)';
      ctx.lineWidth = 1;
      for (var i = 0; i < 4; i++) {
        var lx = px + randFloat(-10, 10);
        var ly = py + randFloat(-8, 8);
        var len = 0.03 + speed * 0.00015;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx - this.vx * len, ly - this.vy * len);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
};

function moveToward(current, target, step) {
  if (current < target) return Math.min(current + step, target);
  if (current > target) return Math.max(current - step, target);
  return target;
}
