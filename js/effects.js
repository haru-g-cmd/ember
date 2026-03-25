var Effects = {
  shakeAmount: 0,
  shakeX: 0,
  shakeY: 0,
  // Hitstop / freeze frame
  freezeTimer: 0,
  // Flash
  flashAlpha: 0,

  init: function() {
    this.shakeAmount = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.freezeTimer = 0;
    this.flashAlpha = 0;
  },

  shake: function(amount) {
    this.shakeAmount = Math.max(this.shakeAmount, amount);
  },

  freeze: function(duration) {
    this.freezeTimer = Math.max(this.freezeTimer, duration);
  },

  flash: function(alpha) {
    this.flashAlpha = alpha || 0.3;
  },

  isFrozen: function() {
    return this.freezeTimer > 0;
  },

  update: function(dt) {
    // Freeze
    if (this.freezeTimer > 0) {
      this.freezeTimer -= dt;
    }

    // Shake
    if (this.shakeAmount > 0.2) {
      this.shakeX = (Math.random() * 2 - 1) * this.shakeAmount;
      this.shakeY = (Math.random() * 2 - 1) * this.shakeAmount;
      this.shakeAmount *= CONFIG.SHAKE_DECAY;
    } else {
      this.shakeX = 0;
      this.shakeY = 0;
      this.shakeAmount = 0;
    }

    // Flash fade
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 4);
    }
  },

  renderFlash: function(ctx) {
    if (this.flashAlpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = this.flashAlpha;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, CONFIG.GAME_WIDTH, CONFIG.GAME_HEIGHT);
    ctx.restore();
  }
};
