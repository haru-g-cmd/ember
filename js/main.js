var Game = {
  canvas: null,
  ctx: null,
  state: 'MENU',
  currentLevel: 0,
  levelTimer: 0,
  totalTime: 0,
  cam: { x: 0, y: 0 },
  lastTime: 0,
  accumulator: 0,
  fixedDt: 1 / 60,
  menuTime: 0,
  deathTimer: 0,
  currentWorld: 0,
  lastWorld: -1,
  colorIndex: 0,
  clearedLevels: {},
  levelSelectIndex: 0,
  // Parallax layers
  bgLayers: [],

  init: function() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');
    this.canvas.width = CONFIG.GAME_WIDTH;
    this.canvas.height = CONFIG.GAME_HEIGHT;
    this.ctx.imageSmoothingEnabled = false;

    this._generateBGLayers();

    this.resize();
    window.addEventListener('resize', this.resize.bind(this));

    this._loadProgress();

    Input.init();
    Particles.init();
    Effects.init();

    var self = this;
    function initAudio() {
      Audio.init();
      Audio.resume();
      window.removeEventListener('keydown', initAudio);
      window.removeEventListener('click', initAudio);
    }
    window.addEventListener('keydown', initAudio);
    window.addEventListener('click', initAudio);

    this.lastTime = performance.now();
    requestAnimationFrame(this.loop.bind(this));
  },

  _generateBGLayers: function() {
    this.bgLayers = [];
    // Layer 0: Far stars/dots (very slow parallax)
    var l0 = [];
    for (var i = 0; i < 40; i++) {
      l0.push({
        x: Math.random() * 2000, y: Math.random() * 1200,
        size: Math.random() < 0.2 ? 2 : 1,
        flicker: Math.random() * 6.28, brightness: 0.3 + Math.random() * 0.4
      });
    }
    this.bgLayers.push({ parallax: 0.05, items: l0 });

    // Layer 1: Mid shapes (medium parallax)
    var l1 = [];
    for (var i = 0; i < 20; i++) {
      l1.push({
        x: Math.random() * 2000, y: Math.random() * 1200,
        w: 8 + Math.random() * 30, h: 4 + Math.random() * 16,
        type: Math.random() < 0.5 ? 'rect' : 'line'
      });
    }
    this.bgLayers.push({ parallax: 0.1, items: l1 });

    // Layer 2: Near shapes (faster parallax)
    var l2 = [];
    for (var i = 0; i < 15; i++) {
      l2.push({
        x: Math.random() * 2000, y: 100 + Math.random() * 800,
        w: 15 + Math.random() * 40, h: 6 + Math.random() * 20,
        type: 'platform'
      });
    }
    this.bgLayers.push({ parallax: 0.18, items: l2 });
  },

  resize: function() {
    var scaleX = window.innerWidth / CONFIG.GAME_WIDTH;
    var scaleY = window.innerHeight / CONFIG.GAME_HEIGHT;
    var scale = Math.floor(Math.min(scaleX, scaleY));
    if (scale < 1) scale = 1;
    this.canvas.style.width = (CONFIG.GAME_WIDTH * scale) + 'px';
    this.canvas.style.height = (CONFIG.GAME_HEIGHT * scale) + 'px';
    this.canvas.style.position = 'absolute';
    this.canvas.style.left = ((window.innerWidth - CONFIG.GAME_WIDTH * scale) / 2) + 'px';
    this.canvas.style.top = ((window.innerHeight - CONFIG.GAME_HEIGHT * scale) / 2) + 'px';
  },

  getWorldIndex: function(idx) {
    return Math.min(Math.floor(idx / 5), CONFIG.WORLDS.length - 1);
  },

  loadLevel: function(index) {
    if (index >= LEVELS.length) { this.state = 'WIN'; return; }
    this.currentLevel = index;
    var worldIndex = this.getWorldIndex(index);
    if (worldIndex !== this.lastWorld && this.lastWorld >= 0) {
      UI.startWorldTransition(CONFIG.WORLDS[worldIndex].name);
    }
    this.lastWorld = worldIndex;
    this.currentWorld = worldIndex;
    var data = LEVELS[index];
    if (!data) { this.loadLevel(index + 1); return; }
    Level.load(data, worldIndex);
    Player.reset(data.playerStart[0], data.playerStart[1]);
    Collectibles.load(data.sparks || []);
    Particles.init();
    this.levelTimer = 0;
    this.deathTimer = 0;
    UI.reset();
    this.state = 'PLAYING';
    this.cam.x = Player.cx() - CONFIG.GAME_WIDTH / 2;
    this.cam.y = Player.cy() - CONFIG.GAME_HEIGHT / 2;
    this.clampCamera();
  },

  clampCamera: function() {
    var maxX = Level.width * CONFIG.TILE_SIZE - CONFIG.GAME_WIDTH;
    var maxY = Level.height * CONFIG.TILE_SIZE - CONFIG.GAME_HEIGHT;
    this.cam.x = clamp(this.cam.x, 0, Math.max(0, maxX));
    this.cam.y = clamp(this.cam.y, 0, Math.max(0, maxY));
  },

  loop: function(now) {
    var dt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    if (dt > 0.1) dt = 0.1;
    this.accumulator += dt;
    var updated = false;
    while (this.accumulator >= this.fixedDt) {
      this.update(this.fixedDt);
      this.accumulator -= this.fixedDt;
      updated = true;
    }
    if (updated) Input.endFrame();
    this.render();
    requestAnimationFrame(this.loop.bind(this));
  },

  _loadProgress: function() {
    try {
      var d = JSON.parse(localStorage.getItem('ember_progress') || '{}');
      this.clearedLevels = d.cleared || {};
      this.colorIndex = d.colorIndex || 0;
      var c = CONFIG.EMBER_COLORS[this.colorIndex];
      if (c) Player.color = { h: c.h, s: c.s, l: c.l };
    } catch(e) { this.clearedLevels = {}; }
  },

  _saveProgress: function() {
    try {
      localStorage.setItem('ember_progress', JSON.stringify({
        cleared: this.clearedLevels,
        colorIndex: this.colorIndex
      }));
    } catch(e) {}
  },

  hasClearedAny: function() {
    for (var k in this.clearedLevels) { if (this.clearedLevels[k]) return true; }
    return false;
  },

  maxAvailableLevel: function() {
    var max = 0;
    for (var k in this.clearedLevels) {
      if (this.clearedLevels[k]) {
        var n = parseInt(k);
        if (n + 1 > max) max = n + 1;
      }
    }
    return Math.min(max, LEVELS.length - 1);
  },

  update: function(dt) {
    this.menuTime += dt;
    switch (this.state) {
      case 'MENU':
        var colors = CONFIG.EMBER_COLORS;
        if (Input.wasPressed('ArrowLeft') || Input.wasPressed('KeyA')) {
          this.colorIndex = (this.colorIndex - 1 + colors.length) % colors.length;
          var c = colors[this.colorIndex];
          Player.color = { h: c.h, s: c.s, l: c.l };
          this._saveProgress();
        }
        if (Input.wasPressed('ArrowRight') || Input.wasPressed('KeyD')) {
          this.colorIndex = (this.colorIndex + 1) % colors.length;
          var c = colors[this.colorIndex];
          Player.color = { h: c.h, s: c.s, l: c.l };
          this._saveProgress();
        }
        if (Input.wasPressed('Space') || Input.wasPressed('Enter')) {
          Player.deaths = 0;
          this.totalTime = 0;
          this.lastWorld = -1;
          Audio.playMenuSelect();
          this.loadLevel(0);
        }
        if (this.hasClearedAny() && (Input.wasPressed('KeyL') || Input.wasPressed('Tab'))) {
          this.state = 'LEVEL_SELECT';
          this.levelSelectIndex = 0;
        }
        break;
      case 'LEVEL_SELECT':
        var maxLvl = this.maxAvailableLevel();
        if (Input.wasPressed('ArrowLeft') || Input.wasPressed('KeyA')) {
          this.levelSelectIndex = Math.max(0, this.levelSelectIndex - 1);
        }
        if (Input.wasPressed('ArrowRight') || Input.wasPressed('KeyD')) {
          this.levelSelectIndex = Math.min(maxLvl, this.levelSelectIndex + 1);
        }
        if (Input.wasPressed('ArrowUp') || Input.wasPressed('KeyW')) {
          this.levelSelectIndex = Math.max(0, this.levelSelectIndex - 5);
        }
        if (Input.wasPressed('ArrowDown') || Input.wasPressed('KeyS')) {
          this.levelSelectIndex = Math.min(maxLvl, this.levelSelectIndex + 5);
        }
        if (Input.wasPressed('Space') || Input.wasPressed('Enter')) {
          Player.deaths = 0;
          this.totalTime = 0;
          this.lastWorld = -1;
          Audio.playMenuSelect();
          this.loadLevel(this.levelSelectIndex);
        }
        if (Input.wasPressed('Escape')) {
          this.state = 'MENU';
        }
        break;
      case 'PLAYING':
        if (Input.wasPressed('Escape')) {
          this.state = 'PAUSED';
          break;
        }
        UI.update(dt);
        if (UI.worldTransition > 2) break;
        if (!Effects.isFrozen()) {
          this.levelTimer += dt;
          this.totalTime += dt;
          Player.update(dt, Level);
          Collectibles.update(dt, Player);
        }
        Particles.update(dt);
        Effects.update(dt);
        var lookX = Player.facing * CONFIG.CAMERA_LOOK_AHEAD_X;
        var lookY = (Player.vy > 50 ? 1 : Player.vy < -50 ? -1 : 0) * CONFIG.CAMERA_LOOK_AHEAD_Y;
        var targetX = Player.cx() - CONFIG.GAME_WIDTH / 2 + lookX;
        var targetY = Player.cy() - CONFIG.GAME_HEIGHT / 2 + lookY;
        this.cam.x = lerp(this.cam.x, targetX, CONFIG.CAMERA_LERP * dt);
        this.cam.y = lerp(this.cam.y, targetY, CONFIG.CAMERA_LERP * dt);
        this.clampCamera();
        if (!Player.alive) { this.state = 'DEAD'; this.deathTimer = 0; }
        if (Player.alive && Level.checkExit(Player.cx(), Player.cy())) {
          this.state = 'COMPLETE';
          this.clearedLevels[this.currentLevel] = true;
          this._saveProgress();
          Audio.playLevelComplete();
          Effects.flash(0.25);
        }
        break;
      case 'PAUSED':
        if (Input.wasPressed('Escape') || Input.wasPressed('Space')) {
          this.state = 'PLAYING';
        }
        if (Input.wasPressed('KeyM') || Input.wasPressed('KeyQ')) {
          this.state = 'MENU';
          this.menuTime = 0;
        }
        if (Input.wasPressed('KeyR')) {
          this.loadLevel(this.currentLevel);
        }
        break;
      case 'DEAD':
        this.deathTimer += dt;
        Particles.update(dt);
        Effects.update(dt);
        UI.update(dt);
        if (this.deathTimer > 0.4 && Input.anyKeyPressed()) {
          this.loadLevel(this.currentLevel);
        }
        break;
      case 'COMPLETE':
        this.totalTime += dt;
        Particles.update(dt);
        Effects.update(dt);
        UI.update(dt);
        if (Input.wasPressed('Space') || Input.wasPressed('Enter')) {
          this.loadLevel(this.currentLevel + 1);
        }
        break;
      case 'WIN':
        if (Input.wasPressed('Space') || Input.wasPressed('Enter')) {
          this.state = 'MENU';
          this.menuTime = 0;
        }
        break;
    }
  },

  renderBackground: function(ctx, w) {
    // Solid background
    ctx.fillStyle = w.bg;
    ctx.fillRect(0, 0, CONFIG.GAME_WIDTH, CONFIG.GAME_HEIGHT);

    // Gradient overlay
    var grd = ctx.createLinearGradient(0, 0, 0, CONFIG.GAME_HEIGHT);
    grd.addColorStop(0, w.bgAlt);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, CONFIG.GAME_WIDTH, CONFIG.GAME_HEIGHT);
    ctx.globalAlpha = 1;

    var bp = w.bgParticle;
    var t = this.menuTime;

    // Parallax layer 0: Stars
    var layer0 = this.bgLayers[0];
    for (var i = 0; i < layer0.items.length; i++) {
      var s = layer0.items[i];
      var sx = ((s.x - this.cam.x * layer0.parallax) % (CONFIG.GAME_WIDTH + 40)) ;
      var sy = ((s.y - this.cam.y * layer0.parallax) % (CONFIG.GAME_HEIGHT + 40));
      if (sx < 0) sx += CONFIG.GAME_WIDTH + 40;
      if (sy < 0) sy += CONFIG.GAME_HEIGHT + 40;
      var flick = s.brightness * (0.6 + Math.sin(t * 1.2 + s.flicker) * 0.4);
      ctx.globalAlpha = flick * 0.12;
      ctx.fillStyle = 'rgb(' + bp.r + ',' + bp.g + ',' + bp.b + ')';
      ctx.fillRect(Math.floor(sx), Math.floor(sy), s.size, s.size);
    }

    // Parallax layer 1: Mid shapes (silhouette platforms/walls)
    var layer1 = this.bgLayers[1];
    ctx.globalAlpha = 0.04;
    ctx.fillStyle = w.wallColor;
    for (var i = 0; i < layer1.items.length; i++) {
      var s = layer1.items[i];
      var sx = ((s.x - this.cam.x * layer1.parallax) % (CONFIG.GAME_WIDTH + 100));
      var sy = ((s.y - this.cam.y * layer1.parallax) % (CONFIG.GAME_HEIGHT + 60));
      if (sx < -50) sx += CONFIG.GAME_WIDTH + 100;
      if (sy < -30) sy += CONFIG.GAME_HEIGHT + 60;
      if (s.type === 'rect') {
        ctx.fillRect(Math.floor(sx), Math.floor(sy), s.w, s.h);
      } else {
        ctx.fillRect(Math.floor(sx), Math.floor(sy), s.w, 1);
      }
    }

    // Parallax layer 2: Near silhouettes
    var layer2 = this.bgLayers[2];
    ctx.globalAlpha = 0.06;
    ctx.fillStyle = w.wallTop;
    for (var i = 0; i < layer2.items.length; i++) {
      var s = layer2.items[i];
      var sx = ((s.x - this.cam.x * layer2.parallax) % (CONFIG.GAME_WIDTH + 120));
      var sy = ((s.y - this.cam.y * layer2.parallax) % (CONFIG.GAME_HEIGHT + 80));
      if (sx < -60) sx += CONFIG.GAME_WIDTH + 120;
      if (sy < -40) sy += CONFIG.GAME_HEIGHT + 80;
      // Platform shape with top highlight
      ctx.fillRect(Math.floor(sx), Math.floor(sy), s.w, s.h);
      ctx.fillStyle = 'rgba(255,255,255,0.02)';
      ctx.fillRect(Math.floor(sx), Math.floor(sy), s.w, 1);
      ctx.fillStyle = w.wallTop;
    }

    ctx.globalAlpha = 1;

    // Vignette
    var gx = CONFIG.GAME_WIDTH / 2;
    var gy = CONFIG.GAME_HEIGHT / 2;
    var vg = ctx.createRadialGradient(gx, gy, CONFIG.GAME_WIDTH * 0.25, gx, gy, CONFIG.GAME_WIDTH * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.3)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, CONFIG.GAME_WIDTH, CONFIG.GAME_HEIGHT);
  },

  render: function() {
    var ctx = this.ctx;
    var w = CONFIG.WORLDS[this.currentWorld];

    switch (this.state) {
      case 'MENU':
        UI.renderMenu(ctx, this.menuTime, this.colorIndex, this.hasClearedAny());
        break;
      case 'LEVEL_SELECT':
        UI.renderLevelSelect(ctx, this.menuTime, this.levelSelectIndex, this.clearedLevels, this.colorIndex);
        break;
      case 'PLAYING':
      case 'DEAD':
      case 'COMPLETE':
      case 'PAUSED':
        this.renderBackground(ctx, w);

        ctx.save();
        ctx.translate(Math.floor(Effects.shakeX), Math.floor(Effects.shakeY));
        var rc = { x: this.cam.x, y: this.cam.y };

        Level.render(ctx, rc);
        Collectibles.render(ctx, rc);
        if (Player.alive) Player.render(ctx, rc);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        Particles.render(ctx, rc);
        ctx.restore();

        ctx.restore();

        Effects.renderFlash(ctx);
        if (Player.alive) UI.renderDimOverlay(ctx, Player.dimLevel);

        UI.renderHUD(ctx, this.currentLevel + 1, LEVELS.length, Player.deaths, this.levelTimer,
                      Collectibles.collectedCount(), Collectibles.sparks.length);
        UI.renderLevelName(ctx, Level.name, CONFIG.WORLDS[this.currentWorld].name);
        UI.renderWorldTransition(ctx);

        if (this.state === 'DEAD') UI.renderDeath(ctx, this.deathTimer);
        if (this.state === 'COMPLETE') UI.renderComplete(ctx, this.levelTimer, Level.par);
        if (this.state === 'PAUSED') UI.renderPause(ctx);
        break;
      case 'WIN':
        UI.renderWin(ctx, this.menuTime, Player.deaths, this.totalTime);
        break;
    }
  }
};
