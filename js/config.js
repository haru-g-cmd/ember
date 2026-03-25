var CONFIG = {
  GAME_WIDTH: 480,
  GAME_HEIGHT: 270,
  TILE_SIZE: 16,

  // Momentum physics
  GRAVITY: 750,
  MAX_FALL: 400,

  // Ground movement - momentum builds over time
  RUN_ACCEL: 380,
  RUN_MAX_BASE: 110,
  RUN_MAX_FULL: 260,
  RUN_BUILDUP_TIME: 1.8,
  GROUND_FRICTION: 500,

  // Air movement
  AIR_ACCEL: 280,
  AIR_FRICTION: 80,

  // Jump
  JUMP_FORCE: -280,
  JUMP_SPEED_BONUS: -40,
  JUMP_CUT_MULT: 0.35,
  COYOTE_TIME: 0.12,
  JUMP_BUFFER: 0.15,
  APEX_GRAVITY_MULT: 0.45,
  APEX_THRESHOLD: 60,

  // Wall
  WALL_SLIDE_SPEED: 55,
  WALL_JUMP_FORCE_X: 220,
  WALL_JUMP_FORCE_Y: -265,
  WALL_JUMP_LOCK: 0.12,

  // Dash
  DASH_SPEED: 350,
  DASH_DURATION: 0.12,
  DASH_COOLDOWN: 0.35,

  // Ember color options
  EMBER_COLORS: [
    { name: 'ORANGE', h: 25, s: 100, l: 55 },
    { name: 'BLUE', h: 210, s: 100, l: 60 },
    { name: 'PURPLE', h: 280, s: 80, l: 60 },
    { name: 'RED', h: 0, s: 100, l: 50 },
    { name: 'GREEN', h: 120, s: 80, l: 50 },
    { name: 'YELLOW', h: 50, s: 100, l: 55 }
  ],

  // Player
  PLAYER_WIDTH: 6,
  PLAYER_HEIGHT: 10,

  // Energy / dimming
  DIM_START_DELAY: 8,
  DIM_RATE: 0.02,
  DIM_MAX: 0.65,
  DIM_MOVE_RESET: 0.5,

  // Particles
  POOL_SIZE: 3000,

  // Camera
  CAMERA_LERP: 5,
  CAMERA_LOOK_AHEAD_X: 40,
  CAMERA_LOOK_AHEAD_Y: 20,

  // Effects
  SHAKE_DECAY: 0.88,

  // Collectibles
  SPARK_RADIUS: 8,
  SPARK_BOB_SPEED: 2.5,
  SPARK_BOB_AMOUNT: 3,

  // Exit
  EXIT_RADIUS: 14,

  // Speed thresholds for effects
  SPEED_DUST_THRESHOLD: 80,
  SPEED_LINES_THRESHOLD: 160,
  SPEED_FIRE_THRESHOLD: 200,

  // Worlds
  WORLDS: [
    {
      name: 'The Depths',
      bg: '#080812',
      bgAlt: '#0c0c20',
      wallColor: '#1a1a3a',
      wallTop: '#2a2a5a',
      wallInner: '#121228',
      accentColor: 'rgb(64,96,255)',
      particleHue: 220,
      bgParticle: { r: 60, g: 80, b: 180 }
    },
    {
      name: 'The Clockwork',
      bg: '#120a04',
      bgAlt: '#1a1008',
      wallColor: '#2a1f15',
      wallTop: '#4a3525',
      wallInner: '#1a1008',
      accentColor: 'rgb(255,128,48)',
      particleHue: 25,
      bgParticle: { r: 180, g: 100, b: 40 }
    },
    {
      name: 'The Void',
      bg: '#08001a',
      bgAlt: '#100028',
      wallColor: '#1a0a2a',
      wallTop: '#3a1a5a',
      wallInner: '#0e0418',
      accentColor: 'rgb(192,64,255)',
      particleHue: 280,
      bgParticle: { r: 140, g: 50, b: 200 }
    }
  ]
};
