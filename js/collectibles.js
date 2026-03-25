var Collectibles = {
  sparks: [],
  timer: 0,

  load: function(sparkPositions) {
    this.sparks = [];
    for (var i = 0; i < sparkPositions.length; i++) {
      this.sparks.push({
        x: sparkPositions[i][0] * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2,
        y: sparkPositions[i][1] * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2,
        collected: false,
        collectAnim: 0
      });
    }
    this.timer = 0;
  },

  update: function(dt, player) {
    this.timer += dt;
    for (var i = 0; i < this.sparks.length; i++) {
      var s = this.sparks[i];
      if (s.collected) {
        s.collectAnim -= dt;
        continue;
      }
      // Collision with player center
      var dx = player.cx() - s.x;
      var dy = player.cy() - s.y;
      var dist = dx * dx + dy * dy;
      var r = CONFIG.SPARK_RADIUS + player.w;
      if (dist < r * r) {
        s.collected = true;
        s.collectAnim = 0.3;
        player.collectSpark();
        Particles.emitCollect(s.x, s.y);
        Audio.playCollect();
        Effects.freeze(0.03);
      }
    }
  },

  collectedCount: function() {
    var c = 0;
    for (var i = 0; i < this.sparks.length; i++) {
      if (this.sparks[i].collected) c++;
    }
    return c;
  },

  render: function(ctx, cam) {
    var t = this.timer;

    for (var i = 0; i < this.sparks.length; i++) {
      var s = this.sparks[i];
      if (s.collected && s.collectAnim <= 0) continue;

      var sx = s.x - cam.x;
      var sy = s.y - cam.y + Math.sin(t * CONFIG.SPARK_BOB_SPEED + i * 1.3) * CONFIG.SPARK_BOB_AMOUNT;

      if (sx < -20 || sx > CONFIG.GAME_WIDTH + 20 || sy < -20 || sy > CONFIG.GAME_HEIGHT + 20) continue;

      ctx.save();

      if (s.collected) {
        // Shrink out animation
        var scale = s.collectAnim / 0.3;
        ctx.globalAlpha = scale;
        ctx.translate(sx, sy);
        ctx.scale(scale, scale);
        ctx.translate(-sx, -sy);
      }

      // Soft glow
      ctx.globalCompositeOperation = 'lighter';
      var glowR = 12 + Math.sin(t * 3 + i * 0.7) * 2;
      var grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, glowR);
      grad.addColorStop(0, 'rgba(255,255,180,0.35)');
      grad.addColorStop(0.5, 'rgba(255,220,80,0.1)');
      grad.addColorStop(1, 'rgba(255,200,50,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(sx - glowR, sy - glowR, glowR * 2, glowR * 2);

      // Diamond body
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#fffbe0';
      ctx.save();
      ctx.translate(sx, sy);
      var rot = Math.PI / 4 + Math.sin(t * 1.5 + i * 0.8) * 0.12;
      ctx.rotate(rot);
      ctx.fillRect(-3, -3, 6, 6);
      // Inner bright
      ctx.fillStyle = '#fff';
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();

      ctx.restore();
    }
  }
};
