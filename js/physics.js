var Physics = {
  getTile: function(level, col, row) {
    if (col < 0 || col >= level.width || row < 0 || row >= level.height) return 1;
    return level.tiles[row * level.width + col];
  },

  isSolid: function(level, col, row) {
    var t = this.getTile(level, col, row);
    return t === 1 || t === 2;
  },

  // Move entity on X axis, resolve collisions. Returns 'solid', 'hazard', or 'none'
  moveX: function(ent, dx, level) {
    var ts = CONFIG.TILE_SIZE;
    ent.x += dx;
    var left = Math.floor(ent.x / ts);
    var right = Math.floor((ent.x + ent.w - 0.01) / ts);
    var top = Math.floor(ent.y / ts);
    var bot = Math.floor((ent.y + ent.h - 0.01) / ts);

    for (var r = top; r <= bot; r++) {
      for (var c = left; c <= right; c++) {
        if (this.getTile(level, c, r) === 3) return 'hazard';
        if (this.isSolid(level, c, r)) {
          if (dx > 0) ent.x = c * ts - ent.w;
          else ent.x = (c + 1) * ts;
          return 'solid';
        }
      }
    }
    return 'none';
  },

  // Move entity on Y axis
  moveY: function(ent, dy, level) {
    var ts = CONFIG.TILE_SIZE;
    ent.y += dy;
    var left = Math.floor(ent.x / ts);
    var right = Math.floor((ent.x + ent.w - 0.01) / ts);
    var top = Math.floor(ent.y / ts);
    var bot = Math.floor((ent.y + ent.h - 0.01) / ts);

    for (var r = top; r <= bot; r++) {
      for (var c = left; c <= right; c++) {
        if (this.getTile(level, c, r) === 3) return 'hazard';
        if (this.isSolid(level, c, r)) {
          if (dy > 0) {
            ent.y = r * ts - ent.h;
            return 'ground';
          } else {
            ent.y = (r + 1) * ts;
            return 'ceiling';
          }
        }
      }
    }
    return 'none';
  },

  onGround: function(ent, level) {
    var ts = CONFIG.TILE_SIZE;
    var row = Math.floor((ent.y + ent.h + 1) / ts);
    var left = Math.floor((ent.x + 1) / ts);
    var right = Math.floor((ent.x + ent.w - 1) / ts);
    for (var c = left; c <= right; c++) {
      if (this.isSolid(level, c, row)) return true;
    }
    return false;
  },

  wallCheck: function(ent, level, dir) {
    var ts = CONFIG.TILE_SIZE;
    var col = dir > 0 ? Math.floor((ent.x + ent.w + 1) / ts) : Math.floor((ent.x - 1) / ts);
    var top = Math.floor((ent.y + 2) / ts);
    var bot = Math.floor((ent.y + ent.h - 2) / ts);
    for (var r = top; r <= bot; r++) {
      if (this.isSolid(level, col, r)) return true;
    }
    return false;
  }
};
