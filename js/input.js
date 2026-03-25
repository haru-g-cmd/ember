var Input = {
  keysDown: {},
  _justPressed: {},
  _consumed: {},

  init: function() {
    var self = this;
    window.addEventListener('keydown', function(e) {
      var dominated = ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space',
        'KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','KeyR','Enter',
        'Escape','KeyX','KeyZ','KeyJ','KeyK','KeyL','KeyM','KeyQ','Tab'];
      if (dominated.indexOf(e.code) !== -1) e.preventDefault();
      if (!self.keysDown[e.code]) {
        self._justPressed[e.code] = true;
      }
      self.keysDown[e.code] = true;
    });
    window.addEventListener('keyup', function(e) {
      self.keysDown[e.code] = false;
      delete self._consumed[e.code];
    });
    window.addEventListener('blur', function() {
      self.keysDown = {};
      self._justPressed = {};
      self._consumed = {};
    });
  },

  // Call once per frame AFTER update
  endFrame: function() {
    this._justPressed = {};
  },

  isDown: function(code) { return !!this.keysDown[code]; },

  wasPressed: function(code) {
    if (this._justPressed[code] && !this._consumed[code]) {
      this._consumed[code] = true;
      return true;
    }
    return false;
  },

  moveX: function() {
    var x = 0;
    if (this.isDown('ArrowLeft') || this.isDown('KeyA')) x -= 1;
    if (this.isDown('ArrowRight') || this.isDown('KeyD')) x += 1;
    return x;
  },

  moveY: function() {
    var y = 0;
    if (this.isDown('ArrowUp') || this.isDown('KeyW')) y -= 1;
    if (this.isDown('ArrowDown') || this.isDown('KeyS')) y += 1;
    return y;
  },

  jumpPressed: function() {
    return this.wasPressed('Space') || this.wasPressed('KeyZ') ||
           this.wasPressed('KeyJ') || this.wasPressed('ArrowUp') || this.wasPressed('KeyW');
  },

  jumpHeld: function() {
    return this.isDown('Space') || this.isDown('KeyZ') ||
           this.isDown('KeyJ') || this.isDown('ArrowUp') || this.isDown('KeyW');
  },

  dashPressed: function() {
    return this.wasPressed('ShiftLeft') || this.wasPressed('ShiftRight') ||
           this.wasPressed('KeyX') || this.wasPressed('KeyK');
  },

  anyKeyPressed: function() {
    for (var code in this._justPressed) {
      if (this._justPressed[code] && !this._consumed[code]) {
        this._consumed[code] = true;
        return true;
      }
    }
    return false;
  }
};
