var Level = {
  data: null,
  tiles: [],
  width: 0,
  height: 0,
  name: '',
  exit: { x: 0, y: 0 },
  par: 0,
  worldIndex: 0,
  _seed: [],
  // Decorations generated per level
  decorations: [],

  load: function(data, worldIndex) {
    this.data = data;
    this.tiles = data.tiles;
    this.width = data.width;
    this.height = data.height;
    this.name = data.name || '';
    this.par = data.par || 0;
    this.worldIndex = worldIndex || 0;
    this.exit = {
      x: data.exit[0] * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2,
      y: data.exit[1] * CONFIG.TILE_SIZE + CONFIG.TILE_SIZE / 2
    };
    this._seed = [];
    for (var i = 0; i < this.width * this.height; i++) {
      this._seed[i] = ((i * 2654435761) >>> 0) % 1000 / 1000;
    }
    this._generateDecorations();
  },

  getTile: function(col, row) {
    if (col < 0 || col >= this.width || row < 0 || row >= this.height) return 1;
    return this.tiles[row * this.width + col];
  },

  checkExit: function(px, py) {
    var dx = px - this.exit.x;
    var dy = py - this.exit.y;
    return (dx * dx + dy * dy) < CONFIG.EXIT_RADIUS * CONFIG.EXIT_RADIUS;
  },

  // Generate background decorations based on world theme
  _generateDecorations: function() {
    this.decorations = [];
    var ts = CONFIG.TILE_SIZE;
    var world = this.worldIndex;

    for (var row = 0; row < this.height; row++) {
      for (var col = 0; col < this.width; col++) {
        var tile = this.getTile(col, row);
        var above = this.getTile(col, row - 1);
        var below = this.getTile(col, row + 1);
        var seed = this._seed[row * this.width + col];

        // Stalactites from solid ceilings into air (World 0: The Depths)
        if (world === 0) {
          if ((tile === 1 || tile === 2) && (below === 0)) {
            if (seed < 0.15) {
              this.decorations.push({
                type: 'stalactite', x: col * ts + seed * 10, y: (row + 1) * ts,
                h: 4 + seed * 8
              });
            }
          }
          // Crystals on walls
          if (tile === 0 && (this.getTile(col - 1, row) === 1 || this.getTile(col + 1, row) === 1)) {
            if (seed > 0.85) {
              var dir = this.getTile(col - 1, row) === 1 ? 1 : -1;
              this.decorations.push({
                type: 'crystal', x: col * ts + (dir > 0 ? 0 : ts - 3),
                y: row * ts + seed * 8, dir: dir, size: 2 + seed * 3
              });
            }
          }
          // Glowing moss on floor surfaces
          if (tile === 0 && (above === 1 || above === 2)) {
            if (seed > 0.7 && seed < 0.85) {
              this.decorations.push({
                type: 'moss', x: col * ts + 2, y: row * ts, w: 4 + seed * 8
              });
            }
          }
          // Drip points
          if ((tile === 1) && below === 0 && seed > 0.9) {
            this.decorations.push({
              type: 'drip', x: col * ts + seed * 12, y: (row + 1) * ts,
              timer: seed * 5
            });
          }
        }

        // World 1: The Clockwork — pipes, rivets, gears
        if (world === 1) {
          // Rivets on walls
          if (tile === 1 && seed < 0.12) {
            this.decorations.push({
              type: 'rivet', x: col * ts + 3 + seed * 8, y: row * ts + 3 + seed * 8
            });
          }
          // Pipe along ceilings
          if ((tile === 1 || tile === 2) && below === 0 && seed > 0.75) {
            this.decorations.push({
              type: 'pipe', x: col * ts, y: (row + 1) * ts, horizontal: true
            });
          }
          // Steam vents
          if (tile === 0 && (above === 1) && seed > 0.92) {
            this.decorations.push({
              type: 'steam', x: col * ts + 6, y: row * ts
            });
          }
          // Small gears in bg
          if (tile === 0 && seed > 0.94) {
            this.decorations.push({
              type: 'bgGear', x: col * ts + 8, y: row * ts + 8,
              r: 4 + seed * 4, speed: 0.5 + seed * 1.5
            });
          }
        }

        // World 2: The Void — tendrils, cracks, energy
        if (world === 2) {
          // Void tendrils from walls
          if (tile === 0 && (this.getTile(col - 1, row) === 1 || this.getTile(col + 1, row) === 1)) {
            if (seed > 0.82) {
              var dir = this.getTile(col - 1, row) === 1 ? 1 : -1;
              this.decorations.push({
                type: 'tendril', x: col * ts + (dir > 0 ? 0 : ts),
                y: row * ts + seed * 10, dir: dir, len: 5 + seed * 8
              });
            }
          }
          // Energy cracks in walls
          if (tile === 1 && seed > 0.88) {
            this.decorations.push({
              type: 'crack', x: col * ts + 2 + seed * 8, y: row * ts + 2 + seed * 8
            });
          }
          // Floating debris
          if (tile === 0 && seed > 0.95) {
            this.decorations.push({
              type: 'debris', x: col * ts + seed * 12, y: row * ts + seed * 12,
              size: 1 + seed * 2
            });
          }
        }
      }
    }
  },

  render: function(ctx, cam) {
    var ts = CONFIG.TILE_SIZE;
    var w = CONFIG.WORLDS[this.worldIndex];
    var startCol = Math.max(0, Math.floor(cam.x / ts) - 1);
    var endCol = Math.min(this.width - 1, Math.ceil((cam.x + CONFIG.GAME_WIDTH) / ts) + 1);
    var startRow = Math.max(0, Math.floor(cam.y / ts) - 1);
    var endRow = Math.min(this.height - 1, Math.ceil((cam.y + CONFIG.GAME_HEIGHT) / ts) + 1);

    // BG decorations first (behind tiles)
    this._renderBGDecorations(ctx, cam, w);

    // Tiles
    for (var row = startRow; row <= endRow; row++) {
      for (var col = startCol; col <= endCol; col++) {
        var idx = row * this.width + col;
        var tile = this.tiles[idx];
        if (tile === 0) continue;
        var sx = Math.floor(col * ts - cam.x);
        var sy = Math.floor(row * ts - cam.y);
        var seed = this._seed[idx];
        if (tile === 1 || tile === 2) {
          this._drawWall(ctx, sx, sy, col, row, w, seed, tile === 2);
        } else if (tile === 3) {
          this._drawHazard(ctx, sx, sy, col, row, w, seed);
        }
      }
    }

    // FG decorations (stalactites, crystals etc)
    this._renderFGDecorations(ctx, cam, w);

    // Exit portal
    this._drawExit(ctx, cam, w);
  },

  _drawWall: function(ctx, sx, sy, col, row, w, seed, isSpecial) {
    var ts = CONFIG.TILE_SIZE;
    var above = this.getTile(col, row - 1);
    var below = this.getTile(col, row + 1);
    var left = this.getTile(col - 1, row);
    var right = this.getTile(col + 1, row);
    var topOpen = above === 0 || above === 3;
    var botOpen = below === 0 || below === 3;
    var leftOpen = left === 0 || left === 3;
    var rightOpen = right === 0 || right === 3;

    // Inner fill
    ctx.fillStyle = w.wallInner;
    ctx.fillRect(sx, sy, ts, ts);

    // Main body
    ctx.fillStyle = w.wallColor;
    ctx.fillRect(sx + 1, sy + 1, ts - 2, ts - 2);

    // Top edge (bright highlight — this is the most important edge)
    if (topOpen) {
      ctx.fillStyle = w.wallTop;
      ctx.fillRect(sx, sy, ts, 3);
      // Extra bright line
      var topHighlight = isSpecial ? w.accentColor : 'rgba(255,255,255,0.12)';
      ctx.fillStyle = topHighlight;
      ctx.fillRect(sx, sy, ts, 1);
    }

    // Side edges
    if (leftOpen) {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(sx, sy, 1, ts);
    }
    if (rightOpen) {
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fillRect(sx + ts - 1, sy, 1, ts);
    }
    if (botOpen) {
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(sx, sy + ts - 1, ts, 1);
    }

    // Inner shadow from top when ceiling exists above
    if (!topOpen) {
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.fillRect(sx + 1, sy, ts - 2, 2);
    }

    // Corner highlights where two open edges meet
    if (topOpen && leftOpen) {
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fillRect(sx, sy, 3, 1);
      ctx.fillRect(sx, sy, 1, 3);
    }
    if (topOpen && rightOpen) {
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(sx + ts - 3, sy, 3, 1);
    }

    // Texture detail — world-specific
    if (this.worldIndex === 0) {
      // Depths: subtle stone cracks
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      if (seed > 0.6) ctx.fillRect(sx + 3 + (seed * 6 | 0), sy + 5, 2, 1);
      if (seed < 0.25) ctx.fillRect(sx + 7, sy + 3 + (seed * 8 | 0), 1, 3);
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      if (seed > 0.4 && seed < 0.5) ctx.fillRect(sx + 5, sy + 9, 3, 1);
    } else if (this.worldIndex === 1) {
      // Clockwork: metal panels, rivets
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      // Panel lines
      if (seed > 0.5) {
        ctx.fillRect(sx + 7, sy + 1, 1, ts - 2);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.05)';
      if (seed > 0.5) ctx.fillRect(sx + 8, sy + 1, 1, ts - 2);
    } else {
      // Void: glitchy distortion
      ctx.fillStyle = 'rgba(192,64,255,0.04)';
      if (seed > 0.7) ctx.fillRect(sx + 2, sy + (seed * 10 | 0), 4, 1);
      if (seed < 0.15) ctx.fillRect(sx + (seed * 10 | 0), sy + 6, 1, 4);
    }

    // Special tile glow
    if (isSpecial) {
      ctx.save();
      ctx.globalAlpha = 0.12 + Math.sin(Date.now() * 0.003 + col + row) * 0.06;
      ctx.fillStyle = w.accentColor;
      ctx.fillRect(sx + 2, sy + 2, ts - 4, ts - 4);
      ctx.restore();
    }
  },

  _drawHazard: function(ctx, sx, sy, col, row, w, seed) {
    var ts = CONFIG.TILE_SIZE;
    var t = Date.now() * 0.003;
    var above = this.getTile(col, row - 1);
    var below = this.getTile(col, row + 1);
    var leftT = this.getTile(col - 1, row);
    var rightT = this.getTile(col + 1, row);

    var dir = 'up';
    if (above === 1 || above === 2) dir = 'down';
    else if (below === 1 || below === 2) dir = 'up';
    else if (leftT === 1 || leftT === 2) dir = 'right';
    else if (rightT === 1 || rightT === 2) dir = 'left';

    if (this.worldIndex === 0) {
      this._drawCrystalSpikes(ctx, sx, sy, ts, dir, t, col, row, seed);
    } else if (this.worldIndex === 1) {
      this._drawLavaPool(ctx, sx, sy, ts, dir, t, col, row, seed);
    } else {
      this._drawVoidOrbs(ctx, sx, sy, ts, dir, t, col, row, seed);
    }
  },

  _drawCrystalSpikes: function(ctx, sx, sy, ts, dir, t, col, row, seed) {
    // The Depths: jagged crystal spikes — pixel art, no canvas paths
    var p = Math.sin(t * 1.5 + col * 0.7 + row) * 0.15;

    // Dark base slab
    ctx.fillStyle = '#0a0a1a';
    if (dir === 'up') ctx.fillRect(sx, sy + ts - 4, ts, 4);
    else if (dir === 'down') ctx.fillRect(sx, sy, ts, 4);
    else if (dir === 'right') ctx.fillRect(sx, sy, 4, ts);
    else ctx.fillRect(sx + ts - 4, sy, 4, ts);

    // Three crystal spikes of varying height
    var heights = [8 + seed * 3, 11, 7 + seed * 2];
    var offsets = [1, 5, 10];
    var widths = [3, 4, 3];
    var colors = ['#3050aa', '#4070cc', '#3060bb'];
    var tips = ['#80b0ff', '#a0d0ff', '#90c0ff'];

    for (var i = 0; i < 3; i++) {
      var h = heights[i];
      var cx = offsets[i];
      var cw = widths[i];
      var bright = 0.7 + p;

      ctx.globalAlpha = bright;
      ctx.fillStyle = colors[i];

      if (dir === 'up') {
        // Crystal body growing upward
        ctx.fillRect(sx + cx, sy + ts - 4 - h, cw, h);
        // Brighter top pixel
        ctx.fillStyle = tips[i];
        ctx.fillRect(sx + cx + 1, sy + ts - 4 - h, 1, 2);
        // Dark edge
        ctx.fillStyle = '#1a2050';
        ctx.fillRect(sx + cx + cw - 1, sy + ts - 4 - h + 2, 1, h - 2);
      } else if (dir === 'down') {
        ctx.fillRect(sx + cx, sy + 4, cw, h);
        ctx.fillStyle = tips[i];
        ctx.fillRect(sx + cx + 1, sy + 4 + h - 2, 1, 2);
        ctx.fillStyle = '#1a2050';
        ctx.fillRect(sx + cx + cw - 1, sy + 4, 1, h - 2);
      } else if (dir === 'right') {
        ctx.fillRect(sx + 4, sy + cx, h, cw);
        ctx.fillStyle = tips[i];
        ctx.fillRect(sx + 4 + h - 2, sy + cx + 1, 2, 1);
      } else {
        ctx.fillRect(sx + ts - 4 - h, sy + cx, h, cw);
        ctx.fillStyle = tips[i];
        ctx.fillRect(sx + ts - 4 - h, sy + cx + 1, 2, 1);
      }
    }

    ctx.globalAlpha = 1;

    // Glow
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.08 + p * 0.15;
    ctx.fillStyle = '#4080ff';
    ctx.fillRect(sx, sy, ts, ts);
    ctx.restore();
  },

  _drawLavaPool: function(ctx, sx, sy, ts, dir, t, col, row, seed) {
    // The Clockwork: bubbling lava pool with animated surface
    var phase = t + col * 1.3 + row * 0.9;

    // Dark container
    ctx.fillStyle = '#1a0800';
    ctx.fillRect(sx, sy, ts, ts);

    // Metal rim
    ctx.fillStyle = '#3a2a1a';
    if (dir === 'up') {
      ctx.fillRect(sx, sy + ts - 3, ts, 3);
      ctx.fillStyle = '#4a3a28';
      ctx.fillRect(sx, sy + ts - 3, ts, 1);
    } else if (dir === 'down') {
      ctx.fillRect(sx, sy, ts, 3);
      ctx.fillStyle = '#4a3a28';
      ctx.fillRect(sx, sy + 2, ts, 1);
    }

    // Lava body
    var lavaY = dir === 'up' ? sy + 2 : sy + 3;
    var lavaH = ts - 5;
    if (dir === 'down') { lavaY = sy + 3; }

    // Base lava color
    ctx.fillStyle = '#cc3010';
    ctx.fillRect(sx + 1, lavaY, ts - 2, lavaH);

    // Brighter hot spots that move
    ctx.fillStyle = '#ff6020';
    for (var i = 0; i < 3; i++) {
      var bx = sx + 2 + ((Math.sin(phase + i * 2.5) * 0.5 + 0.5) * (ts - 6)) | 0;
      var by = lavaY + 1 + ((Math.cos(phase * 0.7 + i * 1.8) * 0.5 + 0.5) * (lavaH - 4)) | 0;
      ctx.fillRect(bx, by, 3, 2);
    }

    // Yellow-white hottest spots
    ctx.fillStyle = '#ffaa30';
    var hx = sx + 3 + ((Math.sin(phase * 1.2) * 0.5 + 0.5) * (ts - 8)) | 0;
    var hy = lavaY + 2 + ((Math.cos(phase * 0.8) * 0.5 + 0.5) * (lavaH - 6)) | 0;
    ctx.fillRect(hx, hy, 2, 1);
    ctx.fillStyle = '#ffe080';
    ctx.fillRect(hx, hy, 1, 1);

    // Animated bubble
    var bubblePhase = (phase * 2) % 4;
    if (bubblePhase < 1.5) {
      var bub = bubblePhase / 1.5;
      var bubX = sx + 4 + seed * 8;
      var bubY = lavaY + lavaH - 2 - bub * (lavaH - 2);
      ctx.fillStyle = '#ff8040';
      ctx.fillRect(Math.floor(bubX), Math.floor(bubY), 2, 2);
      if (bub > 0.7) {
        ctx.fillStyle = '#ffcc80';
        ctx.fillRect(Math.floor(bubX), Math.floor(bubY), 1, 1);
      }
    }

    // Surface shimmer line
    ctx.fillStyle = '#ff9030';
    var shimmer = Math.sin(phase * 3) * 2;
    ctx.fillRect(sx + 2, lavaY + (shimmer > 0 ? 0 : 1), ts - 4, 1);

    // Glow
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.06 + Math.sin(phase * 2) * 0.03;
    ctx.fillStyle = '#ff4010';
    ctx.fillRect(sx - 2, sy - 2, ts + 4, ts + 4);
    ctx.restore();
  },

  _drawVoidOrbs: function(ctx, sx, sy, ts, dir, t, col, row, seed) {
    // The Void: pulsing energy orbs with electric arcs
    var phase = t * 1.5 + col * 0.8 + row * 1.1;
    var pulse = 0.7 + Math.sin(phase * 2) * 0.3;

    // Dark void base
    ctx.fillStyle = '#08001a';
    ctx.fillRect(sx, sy, ts, ts);

    // Central orb
    var cx = sx + ts / 2;
    var cy = sy + ts / 2;
    var orbR = 4 + Math.sin(phase) * 0.5;

    // Outer glow ring
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.12 * pulse;
    var og = ctx.createRadialGradient(cx, cy, orbR - 1, cx, cy, orbR + 5);
    og.addColorStop(0, 'rgba(160,50,255,0.4)');
    og.addColorStop(1, 'rgba(160,50,255,0)');
    ctx.fillStyle = og;
    ctx.fillRect(sx, sy, ts, ts);
    ctx.restore();

    // Orb body (pixel circle)
    ctx.fillStyle = '#6020aa';
    ctx.fillRect(cx - 3, cy - 4, 6, 8);
    ctx.fillRect(cx - 4, cy - 3, 8, 6);
    // Bright core
    ctx.fillStyle = '#a050ff';
    ctx.fillRect(cx - 2, cy - 3, 4, 6);
    ctx.fillRect(cx - 3, cy - 2, 6, 4);
    // Hot center
    ctx.fillStyle = '#d0a0ff';
    ctx.fillRect(cx - 1, cy - 2, 2, 4);
    ctx.fillRect(cx - 2, cy - 1, 4, 2);
    // White pixel core
    ctx.fillStyle = '#f0e0ff';
    ctx.fillRect(cx - 1, cy - 1, 2, 2);

    // Electric arcs (small pixel lightning)
    ctx.fillStyle = '#c080ff';
    ctx.globalAlpha = 0.5 + Math.sin(phase * 4) * 0.3;
    // Arc 1
    var a1x = cx + Math.floor(Math.sin(phase * 3) * 5);
    var a1y = cy + Math.floor(Math.cos(phase * 2.5) * 5);
    ctx.fillRect(a1x, a1y, 1, 1);
    ctx.fillRect(a1x + (a1x > cx ? -1 : 1), a1y, 1, 1);
    // Arc 2
    var a2x = cx + Math.floor(Math.cos(phase * 2.8) * 6);
    var a2y = cy + Math.floor(Math.sin(phase * 3.2) * 4);
    ctx.fillRect(a2x, a2y, 1, 1);
    ctx.globalAlpha = 1;

    // Directional energy wisps toward the open side
    ctx.fillStyle = '#8040cc';
    ctx.globalAlpha = 0.3 + Math.sin(phase * 3) * 0.2;
    if (dir === 'up') {
      for (var i = 0; i < 3; i++) {
        var wy = sy + 1 + i * 2 + Math.sin(phase + i) * 1;
        ctx.fillRect(sx + 3 + i * 4, Math.floor(wy), 2, 1);
      }
    } else if (dir === 'down') {
      for (var i = 0; i < 3; i++) {
        var wy = sy + ts - 3 - i * 2 + Math.sin(phase + i) * 1;
        ctx.fillRect(sx + 3 + i * 4, Math.floor(wy), 2, 1);
      }
    }
    ctx.globalAlpha = 1;
  },

  _renderBGDecorations: function(ctx, cam, w) {
    var t = Date.now() * 0.001;
    ctx.save();

    for (var i = 0; i < this.decorations.length; i++) {
      var d = this.decorations[i];
      var dx = d.x - cam.x;
      var dy = d.y - cam.y;
      if (dx < -30 || dx > CONFIG.GAME_WIDTH + 30 || dy < -30 || dy > CONFIG.GAME_HEIGHT + 30) continue;

      if (d.type === 'bgGear') {
        // Rotating gear in background
        ctx.save();
        ctx.globalAlpha = 0.08;
        ctx.translate(dx, dy);
        ctx.rotate(t * d.speed);
        ctx.strokeStyle = w.accentColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, d.r, 0, Math.PI * 2);
        ctx.stroke();
        for (var j = 0; j < 6; j++) {
          var a = (Math.PI * 2 / 6) * j;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (d.r - 2), Math.sin(a) * (d.r - 2));
          ctx.lineTo(Math.cos(a) * (d.r + 2), Math.sin(a) * (d.r + 2));
          ctx.stroke();
        }
        ctx.restore();
      }

      if (d.type === 'debris') {
        // Floating void debris
        var bob = Math.sin(t * 0.8 + d.x * 0.1) * 3;
        ctx.globalAlpha = 0.15;
        ctx.fillStyle = w.accentColor;
        ctx.fillRect(Math.floor(dx), Math.floor(dy + bob), Math.ceil(d.size), Math.ceil(d.size));
        ctx.globalAlpha = 1;
      }
    }

    ctx.restore();
  },

  _renderFGDecorations: function(ctx, cam, w) {
    var t = Date.now() * 0.001;

    for (var i = 0; i < this.decorations.length; i++) {
      var d = this.decorations[i];
      var dx = d.x - cam.x;
      var dy = d.y - cam.y;
      if (dx < -30 || dx > CONFIG.GAME_WIDTH + 30 || dy < -30 || dy > CONFIG.GAME_HEIGHT + 30) continue;

      if (d.type === 'stalactite') {
        ctx.fillStyle = w.wallTop;
        ctx.beginPath();
        ctx.moveTo(dx - 2, dy);
        ctx.lineTo(dx, dy + d.h);
        ctx.lineTo(dx + 2, dy);
        ctx.fill();
        // Drip highlight
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.fillRect(Math.floor(dx - 1), Math.floor(dy), 1, Math.floor(d.h * 0.5));
      }

      if (d.type === 'crystal') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var cPulse = 0.15 + Math.sin(t * 2 + d.x) * 0.08;
        ctx.globalAlpha = cPulse;
        ctx.fillStyle = w.accentColor;
        ctx.beginPath();
        ctx.moveTo(dx, dy);
        ctx.lineTo(dx + d.dir * d.size, dy - d.size * 0.5);
        ctx.lineTo(dx + d.dir * d.size * 0.6, dy + d.size * 0.3);
        ctx.fill();
        ctx.restore();
      }

      if (d.type === 'moss') {
        ctx.fillStyle = 'rgba(40,120,60,0.2)';
        for (var j = 0; j < d.w; j += 2) {
          var mh = 1 + Math.sin(j + d.x) * 0.5;
          ctx.fillRect(Math.floor(dx + j), Math.floor(dy - mh), 2, Math.ceil(mh));
        }
      }

      if (d.type === 'drip') {
        d.timer += 0.016;
        if (d.timer > 4) d.timer = 0;
        if (d.timer < 0.5) {
          var dropY = dy + d.timer * 30;
          ctx.fillStyle = 'rgba(100,150,255,0.3)';
          ctx.fillRect(Math.floor(dx), Math.floor(dropY), 1, 2);
        }
      }

      if (d.type === 'rivet') {
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(Math.floor(dx), Math.floor(dy), 2, 2);
        ctx.fillStyle = 'rgba(0,0,0,0.1)';
        ctx.fillRect(Math.floor(dx + 1), Math.floor(dy + 1), 1, 1);
      }

      if (d.type === 'pipe') {
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        ctx.fillRect(Math.floor(dx), Math.floor(dy - 3), 16, 3);
        ctx.fillStyle = 'rgba(0,0,0,0.06)';
        ctx.fillRect(Math.floor(dx), Math.floor(dy - 1), 16, 1);
      }

      if (d.type === 'steam') {
        // Animated steam wisps
        var st = (t * 2 + d.x * 0.1) % 3;
        if (st < 1.5) {
          ctx.save();
          ctx.globalAlpha = 0.08 * (1 - st / 1.5);
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(dx + Math.sin(st * 3) * 2, dy - st * 10, 2 + st * 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      if (d.type === 'tendril') {
        ctx.save();
        ctx.globalAlpha = 0.15;
        ctx.strokeStyle = w.accentColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(dx, dy);
        var segments = 4;
        for (var s = 1; s <= segments; s++) {
          var st = s / segments;
          var tx = dx + d.dir * d.len * st;
          var ty = dy + Math.sin(t * 1.5 + s + d.x * 0.1) * 3 * st;
          ctx.lineTo(tx, ty);
        }
        ctx.stroke();
        ctx.restore();
      }

      if (d.type === 'crack') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.06 + Math.sin(t * 3 + d.x) * 0.03;
        ctx.strokeStyle = w.accentColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(dx, dy);
        ctx.lineTo(dx + 3, dy + 2);
        ctx.lineTo(dx + 1, dy + 5);
        ctx.lineTo(dx + 4, dy + 7);
        ctx.stroke();
        ctx.restore();
      }
    }
  },

  _drawExit: function(ctx, cam, w) {
    var ex = this.exit.x - cam.x;
    var ey = this.exit.y - cam.y;
    var t = Date.now() * 0.001;

    ctx.save();

    // Outer glow ring
    ctx.globalCompositeOperation = 'lighter';
    var pulse = 0.35 + Math.sin(t * 3) * 0.12;
    var gr = CONFIG.EXIT_RADIUS + 10 + Math.sin(t * 2) * 3;
    var grad = ctx.createRadialGradient(ex, ey, 2, ex, ey, gr);
    grad.addColorStop(0, 'rgba(255,255,200,' + (pulse * 0.5) + ')');
    grad.addColorStop(0.3, w.accentColor.replace('rgb(', 'rgba(').replace(')', ',' + (pulse * 0.3) + ')'));
    grad.addColorStop(1, 'rgba(255,200,50,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(ex - gr, ey - gr, gr * 2, gr * 2);

    // Orbiting sparkles
    for (var i = 0; i < 5; i++) {
      var angle = t * 1.8 + (Math.PI * 2 / 5) * i;
      var orbitR = 9 + Math.sin(t * 2.5 + i) * 2;
      var ox = ex + Math.cos(angle) * orbitR;
      var oy = ey + Math.sin(angle) * orbitR;
      ctx.globalAlpha = 0.4 + Math.sin(t * 3 + i * 1.5) * 0.3;
      ctx.fillStyle = '#fffbe0';
      ctx.fillRect(Math.floor(ox), Math.floor(oy), 2, 2);
    }

    // Core diamond
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.85 + Math.sin(t * 4) * 0.15;
    ctx.fillStyle = '#fff';
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(Math.PI / 4 + Math.sin(t * 2) * 0.12);
    ctx.fillRect(-5, -5, 10, 10);
    ctx.fillStyle = '#fffbe0';
    ctx.fillRect(-3, -3, 6, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();

    ctx.restore();
  }
};
