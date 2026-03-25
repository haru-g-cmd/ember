var Audio = {
  ctx: null,
  masterGain: null,
  initialized: false,

  init: function() {
    if (this.initialized) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.4;
      this.masterGain.connect(this.ctx.destination);
      this.initialized = true;
    } catch(e) {}
  },

  resume: function() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },

  playJump: function() {
    if (!this.initialized) return;
    var c = this.ctx, now = c.currentTime;
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.07);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.12);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain); gain.connect(this.masterGain);
    osc.start(now); osc.stop(now + 0.16);

    // Subtle click layer
    var osc2 = c.createOscillator();
    var g2 = c.createGain();
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(800, now);
    g2.gain.setValueAtTime(0.03, now);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc2.connect(g2); g2.connect(this.masterGain);
    osc2.start(now); osc2.stop(now + 0.05);
  },

  playLand: function(impact) {
    if (!this.initialized || impact < 0.15) return;
    var c = this.ctx, now = c.currentTime;
    // Thud
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(100 + impact * 60, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.08);
    gain.gain.setValueAtTime(0.08 * impact, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain); gain.connect(this.masterGain);
    osc.start(now); osc.stop(now + 0.12);

    // Noise layer for texture
    var buf = c.createBuffer(1, c.sampleRate * 0.06, c.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1);
    var noise = c.createBufferSource();
    noise.buffer = buf;
    var ng = c.createGain();
    ng.gain.setValueAtTime(0.04 * impact, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    var filt = c.createBiquadFilter();
    filt.type = 'lowpass'; filt.frequency.value = 800;
    noise.connect(filt); filt.connect(ng); ng.connect(this.masterGain);
    noise.start(now); noise.stop(now + 0.08);
  },

  playCollect: function() {
    if (!this.initialized) return;
    var c = this.ctx, now = c.currentTime;
    // Two-note chime
    var notes = [880, 1320];
    for (var i = 0; i < notes.length; i++) {
      var osc = c.createOscillator();
      var gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.value = notes[i];
      var t = now + i * 0.07;
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(gain); gain.connect(this.masterGain);
      osc.start(t); osc.stop(t + 0.25);
    }
  },

  playDeath: function() {
    if (!this.initialized) return;
    var c = this.ctx, now = c.currentTime;
    // Falling tone
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(350, now);
    osc.frequency.exponentialRampToValueAtTime(35, now + 0.6);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.connect(gain); gain.connect(this.masterGain);
    osc.start(now); osc.stop(now + 0.7);

    // Crunch noise
    var buf = c.createBuffer(1, c.sampleRate * 0.15, c.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1);
    var noise = c.createBufferSource();
    noise.buffer = buf;
    var ng = c.createGain();
    ng.gain.setValueAtTime(0.08, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    noise.connect(ng); ng.connect(this.masterGain);
    noise.start(now); noise.stop(now + 0.2);
  },

  playLevelComplete: function() {
    if (!this.initialized) return;
    var c = this.ctx, now = c.currentTime;
    var notes = [523, 659, 784, 1047];
    for (var i = 0; i < notes.length; i++) {
      var osc = c.createOscillator();
      var gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.value = notes[i];
      var t = now + i * 0.1;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.08, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain); gain.connect(this.masterGain);
      osc.start(t); osc.stop(t + 0.4);
    }
  },

  playMenuSelect: function() {
    if (!this.initialized) return;
    var c = this.ctx, now = c.currentTime;
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.05);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain); gain.connect(this.masterGain);
    osc.start(now); osc.stop(now + 0.1);
  }
};
