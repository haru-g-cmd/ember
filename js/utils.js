function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(val, min, max) {
  return val < min ? min : val > max ? max : val;
}

function randFloat(min, max) {
  return min + Math.random() * (max - min);
}

function randInt(min, max) {
  return Math.floor(randFloat(min, max + 1));
}

function vecMag(x, y) {
  return Math.sqrt(x * x + y * y);
}

function vecNormalize(x, y) {
  var m = vecMag(x, y);
  if (m === 0) return { x: 0, y: 0 };
  return { x: x / m, y: y / m };
}

function vecDot(ax, ay, bx, by) {
  return ax * bx + ay * by;
}

function vecReflect(vx, vy, nx, ny) {
  var d = 2 * vecDot(vx, vy, nx, ny);
  return { x: vx - d * nx, y: vy - d * ny };
}

function circleOverlap(x1, y1, r1, x2, y2, r2) {
  var dx = x2 - x1;
  var dy = y2 - y1;
  var dist = dx * dx + dy * dy;
  var rSum = r1 + r2;
  return dist < rSum * rSum;
}

function hslToRgb(h, s, l) {
  h = h / 360;
  var r, g, b;
  if (s === 0) {
    r = g = b = l;
  } else {
    function hue2rgb(p, q, t) {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1/6) return p + (q - p) * 6 * t;
      if (t < 1/2) return q;
      if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
      return p;
    }
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    var p = 2 * l - q;
    r = hue2rgb(p, q, h + 1/3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1/3);
  }
  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255)
  };
}
