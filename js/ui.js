var UI = {
  levelNameTimer: 0,
  worldTransition: 0,
  worldTransitionName: '',
  deathDelay: 0,

  reset: function() {
    this.levelNameTimer = 2.5;
    this.deathDelay = 0;
  },

  update: function(dt) {
    if (this.levelNameTimer > 0) this.levelNameTimer -= dt;
    if (this.worldTransition > 0) this.worldTransition -= dt;
    if (this.deathDelay > 0) this.deathDelay -= dt;
  },

  startWorldTransition: function(name) {
    this.worldTransition = 3;
    this.worldTransitionName = name;
  },

  text: function(ctx, str, x, y, scale, color, align) {
    PixelFont.draw(ctx, str, x, y, scale, color, align);
  },

  renderHUD: function(ctx, levelNum, totalLevels, deaths, timer, sparksCollected, sparksTotal) {
    ctx.save();
    ctx.globalAlpha = 0.4;
    this.text(ctx, levelNum + '/' + totalLevels, 10, 10, 1, '#fff', 'left');
    this.text(ctx, this.formatTime(timer), CONFIG.GAME_WIDTH - 10, 10, 1, '#fff', 'right');
    if (sparksTotal > 0) {
      this.text(ctx, sparksCollected + '/' + sparksTotal, CONFIG.GAME_WIDTH / 2, 10, 1, '#ffd060', 'center');
    }
    ctx.restore();

    // Ember fade timer bar
    var sparkT = Player.sparkTimer;
    var sparkLimit = Player.sparkTimeLimit;
    if (sparkT > sparkLimit * 0.5) {
      var barW = 60;
      var barH = 3;
      var bx = (CONFIG.GAME_WIDTH - barW) / 2;
      var by = 20;
      var fill = Math.max(0, 1 - (sparkT / sparkLimit));
      ctx.save();
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = '#333';
      ctx.fillRect(bx, by, barW, barH);
      var barCol = fill > 0.4 ? '#ffa030' : fill > 0.2 ? '#ff5030' : '#ff2020';
      ctx.globalAlpha = 0.6 + Math.sin(Date.now() * 0.008) * (fill < 0.3 ? 0.3 : 0.1);
      ctx.fillStyle = barCol;
      ctx.fillRect(bx, by, barW * fill, barH);
      ctx.restore();
    }
  },

  renderLevelName: function(ctx, name, worldName) {
    if (this.levelNameTimer <= 0) return;
    var a = this.levelNameTimer > 1.5 ? 1 : this.levelNameTimer / 1.5;
    ctx.save();
    ctx.globalAlpha = a * 0.6;
    this.text(ctx, worldName, CONFIG.GAME_WIDTH / 2, CONFIG.GAME_HEIGHT / 2 - 22, 1, '#ff9040', 'center');
    ctx.globalAlpha = a;
    this.text(ctx, name, CONFIG.GAME_WIDTH / 2, CONFIG.GAME_HEIGHT / 2 - 8, 2, '#fff', 'center');
    if (this.levelNameTimer > 2) {
      ctx.globalAlpha = a * 0.3;
      this.text(ctx, 'WASD=MOVE  SPACE=JUMP  SHIFT=DASH', CONFIG.GAME_WIDTH / 2, CONFIG.GAME_HEIGHT / 2 + 10, 1, '#ccc', 'center');
    }
    ctx.restore();
  },

  renderDeath: function(ctx, deathTimer) {
    var a = Math.min(deathTimer / 0.5, 1);
    ctx.save();
    ctx.globalAlpha = a * 0.6;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, CONFIG.GAME_WIDTH, CONFIG.GAME_HEIGHT);
    ctx.globalAlpha = a;
    this.text(ctx, 'FADED', CONFIG.GAME_WIDTH / 2, CONFIG.GAME_HEIGHT / 2 - 8, 3, '#ff4030', 'center');
    ctx.globalAlpha = a * (0.3 + Math.sin(Date.now() * 0.004) * 0.2);
    this.text(ctx, 'PRESS ANY KEY', CONFIG.GAME_WIDTH / 2, CONFIG.GAME_HEIGHT / 2 + 14, 1, '#aaa', 'center');
    ctx.restore();
  },

  renderComplete: function(ctx, timer, par) {
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, CONFIG.GAME_WIDTH, CONFIG.GAME_HEIGHT);
    ctx.globalAlpha = 1;
    this.text(ctx, 'CLEAR', CONFIG.GAME_WIDTH / 2, CONFIG.GAME_HEIGHT / 2 - 18, 3, '#ffc040', 'center');
    this.text(ctx, this.formatTime(timer), CONFIG.GAME_WIDTH / 2, CONFIG.GAME_HEIGHT / 2 + 2, 2, '#fff', 'center');
    if (par > 0) {
      var pc = timer <= par ? '#50ff50' : '#ff8050';
      this.text(ctx, 'PAR ' + this.formatTime(par), CONFIG.GAME_WIDTH / 2, CONFIG.GAME_HEIGHT / 2 + 16, 1, pc, 'center');
    }
    ctx.globalAlpha = 0.3 + Math.sin(Date.now() * 0.003) * 0.2;
    this.text(ctx, 'SPACE TO CONTINUE', CONFIG.GAME_WIDTH / 2, CONFIG.GAME_HEIGHT / 2 + 32, 1, '#ccc', 'center');
    ctx.restore();
  },

  renderPause: function(ctx) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, CONFIG.GAME_WIDTH, CONFIG.GAME_HEIGHT);

    ctx.globalAlpha = 1;
    this.text(ctx, 'PAUSED', CONFIG.GAME_WIDTH / 2, CONFIG.GAME_HEIGHT / 2 - 16, 3, '#fff', 'center');

    ctx.globalAlpha = 0.5;
    this.text(ctx, 'ESC/SPACE - RESUME', CONFIG.GAME_WIDTH / 2, CONFIG.GAME_HEIGHT / 2 + 8, 1, '#ccc', 'center');
    this.text(ctx, 'R - RESTART LEVEL', CONFIG.GAME_WIDTH / 2, CONFIG.GAME_HEIGHT / 2 + 20, 1, '#ccc', 'center');
    this.text(ctx, 'M - MAIN MENU', CONFIG.GAME_WIDTH / 2, CONFIG.GAME_HEIGHT / 2 + 32, 1, '#ccc', 'center');
    ctx.restore();
  },

  renderLevelSelect: function(ctx, time, selected, cleared, colorIndex) {
    var ec = CONFIG.EMBER_COLORS[colorIndex];
    var col = hslToRgb(ec.h, ec.s / 100, ec.l / 100);
    var colStr = 'rgb(' + col.r + ',' + col.g + ',' + col.b + ')';

    ctx.fillStyle = '#050510';
    ctx.fillRect(0, 0, CONFIG.GAME_WIDTH, CONFIG.GAME_HEIGHT);

    ctx.save();
    ctx.globalAlpha = 0.7;
    this.text(ctx, 'LEVEL SELECT', CONFIG.GAME_WIDTH / 2, 24, 2, colStr, 'center');

    ctx.globalAlpha = 0.3;
    this.text(ctx, 'ARROWS TO BROWSE  SPACE TO PLAY  ESC TO BACK', CONFIG.GAME_WIDTH / 2, 44, 1, '#888', 'center');

    // Grid of levels: 5 columns
    var cols = 5;
    var cellW = 50;
    var cellH = 32;
    var gridW = cols * cellW;
    var startX = (CONFIG.GAME_WIDTH - gridW) / 2;
    var startY = 60;

    var maxAvail = 0;
    for (var k in cleared) { if (cleared[k]) { var n = parseInt(k); if (n + 1 > maxAvail) maxAvail = n + 1; } }
    maxAvail = Math.min(maxAvail, LEVELS.length - 1);

    for (var i = 0; i < LEVELS.length; i++) {
      var gx = i % cols;
      var gy = Math.floor(i / cols);
      var cx = startX + gx * cellW + cellW / 2;
      var cy = startY + gy * cellH + cellH / 2;
      var isCleared = !!cleared[i];
      var isAvail = i <= maxAvail;
      var isSel = i === selected;

      // Selection box
      if (isSel) {
        ctx.globalAlpha = 0.25 + Math.sin(time * 4) * 0.1;
        ctx.fillStyle = colStr;
        ctx.fillRect(cx - cellW / 2 + 4, cy - cellH / 2 + 2, cellW - 8, cellH - 4);
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = colStr;
        // Border
        ctx.fillRect(cx - cellW / 2 + 4, cy - cellH / 2 + 2, cellW - 8, 1);
        ctx.fillRect(cx - cellW / 2 + 4, cy + cellH / 2 - 3, cellW - 8, 1);
        ctx.fillRect(cx - cellW / 2 + 4, cy - cellH / 2 + 2, 1, cellH - 4);
        ctx.fillRect(cx + cellW / 2 - 5, cy - cellH / 2 + 2, 1, cellH - 4);
      }

      // Level number
      ctx.globalAlpha = isAvail ? (isSel ? 1 : 0.6) : 0.2;
      var numCol = isCleared ? '#50ff50' : (isAvail ? '#fff' : '#444');
      this.text(ctx, '' + (i + 1), cx, cy - 5, 2, numCol, 'center');

      // Level name (small)
      if (isAvail && LEVELS[i]) {
        ctx.globalAlpha = isSel ? 0.5 : 0.25;
        this.text(ctx, LEVELS[i].name.toUpperCase(), cx, cy + 8, 1, '#aaa', 'center');
      }

      // Checkmark for cleared
      if (isCleared) {
        ctx.globalAlpha = 0.6;
        ctx.fillStyle = '#50ff50';
        ctx.fillRect(cx + cellW / 2 - 12, cy - cellH / 2 + 4, 3, 1);
        ctx.fillRect(cx + cellW / 2 - 11, cy - cellH / 2 + 5, 1, 1);
        ctx.fillRect(cx + cellW / 2 - 13, cy - cellH / 2 + 5, 1, 1);
      }

      // Lock icon for unavailable
      if (!isAvail) {
        ctx.globalAlpha = 0.15;
        ctx.fillStyle = '#888';
        ctx.fillRect(cx - 2, cy + 9, 4, 3);
        ctx.fillRect(cx - 1, cy + 7, 2, 2);
      }
    }

    ctx.restore();
  },

  renderMenu: function(ctx, time, colorIndex, hasClearedAny) {
    var ec = CONFIG.EMBER_COLORS[colorIndex];
    var col = hslToRgb(ec.h, ec.s / 100, ec.l / 100);
    var colStr = 'rgb(' + col.r + ',' + col.g + ',' + col.b + ')';
    var colHi = hslToRgb(ec.h, ec.s / 100, Math.min(1, ec.l / 100 + 0.2));
    var colHiStr = 'rgb(' + colHi.r + ',' + colHi.g + ',' + colHi.b + ')';

    ctx.fillStyle = '#050510';
    ctx.fillRect(0, 0, CONFIG.GAME_WIDTH, CONFIG.GAME_HEIGHT);

    // BG particles in ember color
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 30; i++) {
      var px = (Math.sin(time * 0.3 + i * 7.3) * 0.5 + 0.5) * CONFIG.GAME_WIDTH;
      var py = (Math.cos(time * 0.2 + i * 4.1) * 0.5 + 0.5) * CONFIG.GAME_HEIGHT;
      ctx.globalAlpha = 0.04 + Math.sin(time * 2 + i * 3) * 0.02;
      ctx.fillStyle = colStr;
      ctx.fillRect(Math.floor(px), Math.floor(py), 1, 1);
    }
    ctx.restore();

    // Title glow
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var gx = CONFIG.GAME_WIDTH / 2;
    var gy = CONFIG.GAME_HEIGHT / 2 - 40;
    var tg = ctx.createRadialGradient(gx, gy, 5, gx, gy, 60);
    tg.addColorStop(0, 'rgba(' + col.r + ',' + col.g + ',' + col.b + ',0.12)');
    tg.addColorStop(1, 'rgba(' + col.r + ',' + col.g + ',' + col.b + ',0)');
    ctx.fillStyle = tg;
    ctx.fillRect(gx - 80, gy - 40, 160, 80);
    ctx.restore();

    ctx.save();
    var flicker = 0.85 + Math.sin(time * 4) * 0.08;
    ctx.globalAlpha = flicker;
    this.text(ctx, 'EMBER', CONFIG.GAME_WIDTH / 2, CONFIG.GAME_HEIGHT / 2 - 38, 5, colHiStr, 'center');

    ctx.globalAlpha = 0.4;
    this.text(ctx, 'KEEP MOVING OR FADE AWAY', CONFIG.GAME_WIDTH / 2, CONFIG.GAME_HEIGHT / 2 - 10, 1, colStr, 'center');

    ctx.globalAlpha = 0.3 + Math.sin(time * 2.5) * 0.25;
    this.text(ctx, 'PRESS SPACE', CONFIG.GAME_WIDTH / 2, CONFIG.GAME_HEIGHT / 2 + 16, 2, '#fff', 'center');

    ctx.globalAlpha = 0.2;
    this.text(ctx, 'WASD  SPACE=JUMP  SHIFT=DASH', CONFIG.GAME_WIDTH / 2, CONFIG.GAME_HEIGHT / 2 + 38, 1, '#888', 'center');

    ctx.restore();

    // --- Color picker (bottom-left) ---
    this._renderColorPicker(ctx, time, colorIndex);

    // Level select hint (bottom-right)
    if (hasClearedAny) {
      ctx.save();
      ctx.globalAlpha = 0.3 + Math.sin(time * 2) * 0.1;
      this.text(ctx, 'L - LEVEL SELECT', CONFIG.GAME_WIDTH - 14, CONFIG.GAME_HEIGHT - 18, 1, '#888', 'right');
      ctx.restore();
    }
  },

  _renderColorPicker: function(ctx, time, colorIndex) {
    var colors = CONFIG.EMBER_COLORS;
    var baseX = 14;
    var baseY = CONFIG.GAME_HEIGHT - 28;

    ctx.save();

    // Label
    ctx.globalAlpha = 0.35;
    this.text(ctx, 'A/D  CHANGE COLOR', baseX, baseY - 14, 1, '#666', 'left');

    // Color swatches
    var swatchSize = 7;
    var gap = 3;
    for (var i = 0; i < colors.length; i++) {
      var c = colors[i];
      var rgb = hslToRgb(c.h, c.s / 100, c.l / 100);
      var sx = baseX + i * (swatchSize + gap);
      var sy = baseY;
      var selected = (i === colorIndex);

      // Selection indicator
      if (selected) {
        ctx.globalAlpha = 0.6;
        ctx.fillStyle = '#fff';
        ctx.fillRect(sx - 1, sy - 1, swatchSize + 2, swatchSize + 2);
      }

      // Swatch
      ctx.globalAlpha = selected ? 1 : 0.4;
      ctx.fillStyle = 'rgb(' + rgb.r + ',' + rgb.g + ',' + rgb.b + ')';
      ctx.fillRect(sx, sy, swatchSize, swatchSize);

      // Bright center for selected
      if (selected) {
        var hi = hslToRgb(c.h, c.s / 100, Math.min(1, c.l / 100 + 0.25));
        ctx.fillStyle = 'rgb(' + hi.r + ',' + hi.g + ',' + hi.b + ')';
        ctx.fillRect(sx + 2, sy + 1, 3, 3);
      }
    }

    // Mini ember preview next to swatches
    var previewX = baseX + colors.length * (swatchSize + gap) + 8;
    var previewY = baseY - 2;
    var ec = colors[colorIndex];
    var prgb = hslToRgb(ec.h, ec.s / 100, ec.l / 100);
    var prgbHi = hslToRgb(ec.h, ec.s / 100, Math.min(1, ec.l / 100 + 0.2));

    // Glow
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.15 + Math.sin(time * 5) * 0.05;
    var eg = ctx.createRadialGradient(previewX + 4, previewY + 4, 0, previewX + 4, previewY + 4, 14);
    eg.addColorStop(0, 'rgba(' + prgb.r + ',' + prgb.g + ',' + prgb.b + ',0.4)');
    eg.addColorStop(1, 'rgba(' + prgb.r + ',' + prgb.g + ',' + prgb.b + ',0)');
    ctx.fillStyle = eg;
    ctx.fillRect(previewX - 10, previewY - 10, 28, 28);
    ctx.globalCompositeOperation = 'source-over';

    // Body
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgb(' + prgbHi.r + ',' + prgbHi.g + ',' + prgbHi.b + ')';
    ctx.fillRect(previewX, previewY, 8, 12);
    // Highlight
    ctx.fillStyle = 'rgba(255,255,220,0.4)';
    ctx.fillRect(previewX + 2, previewY + 1, 4, 5);
    // Darker bottom
    var prgbDk = hslToRgb((ec.h + 5) % 360, ec.s / 100, Math.max(0, ec.l / 100 - 0.15));
    ctx.fillStyle = 'rgb(' + prgbDk.r + ',' + prgbDk.g + ',' + prgbDk.b + ')';
    ctx.fillRect(previewX, previewY + 10, 8, 2);

    // Flame tips
    var ft = time * 6;
    for (var i = 0; i < 3; i++) {
      var fx = previewX + i * 3;
      var fh = 3 + Math.sin(ft + i * 2.1) * 1.5;
      var frgb = hslToRgb((ec.h + 10) % 360, 1, 0.65);
      ctx.fillStyle = 'rgb(' + frgb.r + ',' + frgb.g + ',' + frgb.b + ')';
      ctx.fillRect(fx, Math.floor(previewY - fh), 2, Math.ceil(fh));
      if (fh > 2) {
        ctx.fillStyle = 'rgba(255,255,200,0.7)';
        ctx.fillRect(fx, Math.floor(previewY - fh), 1, 1);
      }
    }

    // Eyes
    ctx.fillStyle = '#fff';
    ctx.fillRect(previewX + 2, previewY + 3, 1, 2);
    ctx.fillRect(previewX + 5, previewY + 3, 1, 2);
    ctx.fillStyle = '#1a0800';
    ctx.fillRect(previewX + 2, previewY + 4, 1, 1);
    ctx.fillRect(previewX + 5, previewY + 4, 1, 1);

    // Color name
    ctx.globalAlpha = 0.5;
    this.text(ctx, ec.name, previewX + 14, previewY + 4, 1, 'rgb(' + prgb.r + ',' + prgb.g + ',' + prgb.b + ')', 'left');

    ctx.restore();
  },

  renderWin: function(ctx, time, deaths, totalTime) {
    ctx.fillStyle = '#050510';
    ctx.fillRect(0, 0, CONFIG.GAME_WIDTH, CONFIG.GAME_HEIGHT);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var gx = CONFIG.GAME_WIDTH / 2;
    var gy = CONFIG.GAME_HEIGHT / 2 - 10;
    var tg = ctx.createRadialGradient(gx, gy, 10, gx, gy, 100);
    tg.addColorStop(0, 'rgba(255,180,60,0.1)');
    tg.addColorStop(1, 'rgba(255,80,20,0)');
    ctx.fillStyle = tg;
    ctx.fillRect(gx - 120, gy - 60, 240, 120);
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = 0.8 + Math.sin(time * 2) * 0.15;
    this.text(ctx, 'THE EMBER BURNS ON', CONFIG.GAME_WIDTH / 2, CONFIG.GAME_HEIGHT / 2 - 28, 2, '#ffc040', 'center');
    ctx.globalAlpha = 0.5;
    this.text(ctx, this.formatTime(totalTime), CONFIG.GAME_WIDTH / 2, CONFIG.GAME_HEIGHT / 2 - 4, 2, '#fff', 'center');
    this.text(ctx, deaths + ' DEATH' + (deaths !== 1 ? 'S' : ''), CONFIG.GAME_WIDTH / 2, CONFIG.GAME_HEIGHT / 2 + 12, 1, '#aaa', 'center');
    ctx.globalAlpha = 0.3 + Math.sin(time * 2) * 0.2;
    this.text(ctx, 'SPACE TO PLAY AGAIN', CONFIG.GAME_WIDTH / 2, CONFIG.GAME_HEIGHT / 2 + 28, 1, '#fff', 'center');
    ctx.restore();
  },

  renderWorldTransition: function(ctx) {
    if (this.worldTransition <= 0) return false;
    var a;
    if (this.worldTransition > 2) a = 1 - (this.worldTransition - 2);
    else if (this.worldTransition < 1) a = this.worldTransition;
    else a = 1;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, CONFIG.GAME_WIDTH, CONFIG.GAME_HEIGHT);
    ctx.globalAlpha = a * 0.9;
    this.text(ctx, this.worldTransitionName, CONFIG.GAME_WIDTH / 2, CONFIG.GAME_HEIGHT / 2, 3, '#ffc040', 'center');
    ctx.restore();
    return this.worldTransition > 2;
  },

  renderDimOverlay: function(ctx, dimLevel) {
    if (dimLevel <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = dimLevel;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, CONFIG.GAME_WIDTH, CONFIG.GAME_HEIGHT);
    if (dimLevel > 0.1) {
      var gx = CONFIG.GAME_WIDTH / 2;
      var gy = CONFIG.GAME_HEIGHT / 2;
      var vg = ctx.createRadialGradient(gx, gy, 30, gx, gy, CONFIG.GAME_WIDTH * 0.7);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(0,0,0,' + (dimLevel * 0.5) + ')');
      ctx.globalAlpha = 1;
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, CONFIG.GAME_WIDTH, CONFIG.GAME_HEIGHT);
    }
    ctx.restore();
  },

  formatTime: function(t) {
    var m = Math.floor(t / 60);
    var s = Math.floor(t % 60);
    var ms = Math.floor((t % 1) * 100);
    return (m > 0 ? m + ':' : '') + (s < 10 && m > 0 ? '0' : '') + s + '.' + (ms < 10 ? '0' : '') + ms;
  }
};
