/* ==========================================================================
   Glacier Alembic — Core Game Engine (Phase 1: Project Setup)
   Provides: Config, State Machine, InputManager, AudioEngine, Renderer,
             and Fixed-Timestep Main Loop.
   ========================================================================== */

'use strict';

(function (global) {
  /**
   * Central game configuration constants.
   */
  const CONFIG = Object.freeze({
    TITLE: 'Glacier Alembic',
    FIXED_DT: 1 / 60,
    MAX_FRAME_DT: 0.05,
    MAX_DPR: 2,
    SNOW_COUNT: 90,
    BUBBLE_COUNT: 26,
    TRAIL_LENGTH: 18,
    ESSENCE_SPEED: 340,
    ESSENCE_DRAG: 0.88,
    COLORS: Object.freeze({
      skyTop: '#040a14',
      skyMid: '#0a1f36',
      skyBottom: '#143656',
      auroraA: 'rgba(84, 230, 255, 0.14)',
      auroraB: 'rgba(130, 255, 214, 0.10)',
      ridgeFar: '#0b2036',
      ridgeMid: '#0e2842',
      ridgeNear: '#133250',
      groundTop: '#163a5c',
      groundBottom: '#071423',
      frostBright: '#d9f8ff',
      frostCyan: '#72e4ff',
      frostBlue: '#38a5d8',
      brassGold: '#e8b86d',
      brassDark: '#7a5a2b',
    }),
  });

  /**
   * Game state enumeration.
   */
  const GameState = Object.freeze({
    TITLE: 'TITLE',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
  });

  /**
   * Lightweight helper math utilities.
   */
  function clamp(value, min, max) {
    return value < min ? min : value > max ? max : value;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function formatTime(seconds) {
    const whole = Math.max(0, Math.floor(seconds));
    const mins = Math.floor(whole / 60);
    const secs = whole % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  /**
   * Manages keyboard and pointer input with per-frame edge detection.
   */
  class InputManager {
    constructor(targetElement) {
      this.target = targetElement;
      this.keysDown = new Set();
      this.keysPressed = new Set();
      this.keysReleased = new Set();

      this.pointer = {
        x: 0,
        y: 0,
        active: false,
        down: false,
        justPressed: false,
      };

      this._onKeyDown = this._handleKeyDown.bind(this);
      this._onKeyUp = this._handleKeyUp.bind(this);
      this._onBlur = this.clearAll.bind(this);
      this._onPointerMove = this._handlePointerMove.bind(this);
      this._onPointerDown = this._handlePointerDown.bind(this);
      this._onPointerUp = this._handlePointerUp.bind(this);
      this._onPointerLeave = this._handlePointerLeave.bind(this);
    }

    attach() {
      global.addEventListener('keydown', this._onKeyDown, { passive: false });
      global.addEventListener('keyup', this._onKeyUp);
      global.addEventListener('blur', this._onBlur);

      if (this.target && typeof this.target.addEventListener === 'function') {
        this.target.addEventListener('pointermove', this._onPointerMove);
        this.target.addEventListener('pointerdown', this._onPointerDown);
        global.addEventListener('pointerup', this._onPointerUp);
        this.target.addEventListener('pointerleave', this._onPointerLeave);
      }
    }

    detach() {
      global.removeEventListener('keydown', this._onKeyDown);
      global.removeEventListener('keyup', this._onKeyUp);
      global.removeEventListener('blur', this._onBlur);

      if (this.target && typeof this.target.removeEventListener === 'function') {
        this.target.removeEventListener('pointermove', this._onPointerMove);
        this.target.removeEventListener('pointerdown', this._onPointerDown);
        global.removeEventListener('pointerup', this._onPointerUp);
        this.target.removeEventListener('pointerleave', this._onPointerLeave);
      }
    }

    _handleKeyDown(event) {
      const code = event.code || event.key;
      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space' ||
        code === 'F3'
      ) {
        event.preventDefault();
      }

      if (!this.keysDown.has(code)) {
        this.keysPressed.add(code);
      }
      this.keysDown.add(code);
    }

    _handleKeyUp(event) {
      const code = event.code || event.key;
      this.keysDown.delete(code);
      this.keysReleased.add(code);
    }

    _updatePointerCoords(event) {
      if (!this.target || typeof this.target.getBoundingClientRect !== 'function') {
        return;
      }
      const rect = this.target.getBoundingClientRect();
      this.pointer.x = event.clientX - rect.left;
      this.pointer.y = event.clientY - rect.top;
    }

    _handlePointerMove(event) {
      this._updatePointerCoords(event);
      this.pointer.active = true;
    }

    _handlePointerDown(event) {
      this._updatePointerCoords(event);
      this.pointer.active = true;
      this.pointer.down = true;
      this.pointer.justPressed = true;
    }

    _handlePointerUp() {
      this.pointer.down = false;
    }

    _handlePointerLeave() {
      this.pointer.active = false;
    }

    isDown(code) {
      return this.keysDown.has(code);
    }

    wasPressed(code) {
      return this.keysPressed.has(code);
    }

    wasReleased(code) {
      return this.keysReleased.has(code);
    }

    getMoveAxis() {
      let x = 0;
      let y = 0;
      if (this.isDown('KeyA') || this.isDown('ArrowLeft')) x -= 1;
      if (this.isDown('KeyD') || this.isDown('ArrowRight')) x += 1;
      if (this.isDown('KeyW') || this.isDown('ArrowUp')) y -= 1;
      if (this.isDown('KeyS') || this.isDown('ArrowDown')) y += 1;

      if (x !== 0 && y !== 0) {
        const inv = 1 / Math.SQRT2;
        x *= inv;
        y *= inv;
      }
      return { x, y };
    }

    consumeFrame() {
      this.keysPressed.clear();
      this.keysReleased.clear();
      this.pointer.justPressed = false;
    }

    clearAll() {
      this.keysDown.clear();
      this.keysPressed.clear();
      this.keysReleased.clear();
      this.pointer.down = false;
      this.pointer.justPressed = false;
    }
  }

  /**
   * Minimal Web Audio sound stub for state feedback chimes.
   */
  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    unlock() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }

      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;

      try {
        this.ctx = new AudioCtx();
      } catch (_) {
        this.ctx = null;
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    playChime(frequency, duration, gainValue) {
      if (this.muted || !this.ctx) return;

      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(frequency, now);
        osc.frequency.exponentialRampToValueAtTime(frequency * 1.25, now + duration);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(gainValue || 0.06, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.02);
      } catch (_) {
        // Ignore audio errors on restricted devices.
      }
    }
  }

  /**
   * Procedural 2D Canvas renderer for the Glacier Alembic scene.
   */
  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.width = 1280;
      this.height = 720;
      this.dpr = 1;
    }

    resize(cssWidth, cssHeight) {
      const safeWidth = Math.max(320, Math.floor(cssWidth || global.innerWidth || 1280));
      const safeHeight = Math.max(240, Math.floor(cssHeight || global.innerHeight || 720));
      const rawDpr = global.devicePixelRatio || 1;
      this.dpr = clamp(rawDpr, 1, CONFIG.MAX_DPR);
      this.width = safeWidth;
      this.height = safeHeight;

      this.canvas.width = Math.round(safeWidth * this.dpr);
      this.canvas.height = Math.round(safeHeight * this.dpr);
      this.canvas.style.width = `${safeWidth}px`;
      this.canvas.style.height = `${safeHeight}px`;

      if (this.ctx && typeof this.ctx.setTransform === 'function') {
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      }
    }

    render(world, state) {
      const ctx = this.ctx;
      if (!ctx) return;

      const w = this.width;
      const h = this.height;
      const t = world.elapsed;

      this._drawSky(ctx, w, h);
      this._drawAurora(ctx, w, h, t);
      this._drawStars(ctx, w, h, world.stars, t);
      this._drawMountainLayer(ctx, w, h, h * 0.66, 0.12, CONFIG.COLORS.ridgeFar, 0.0032, 1.1);
      this._drawMountainLayer(ctx, w, h, h * 0.72, 0.10, CONFIG.COLORS.ridgeMid, 0.0046, 2.7);
      this._drawMountainLayer(ctx, w, h, h * 0.78, 0.075, CONFIG.COLORS.ridgeNear, 0.0062, 4.3);
      this._drawGround(ctx, w, h);
      this._drawAlembic(ctx, w, h, world, t);

      if (state === GameState.PLAYING || state === GameState.PAUSED) {
        this._drawEssence(ctx, world.essence, t);
      }

      this._drawSnow(ctx, w, h, world.snow);
      this._drawVignette(ctx, w, h);
    }

    _drawSky(ctx, w, h) {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, CONFIG.COLORS.skyTop);
      grad.addColorStop(0.55, CONFIG.COLORS.skyMid);
      grad.addColorStop(1, CONFIG.COLORS.skyBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    _drawAurora(ctx, w, h, t) {
      ctx.save();
      const bands = [
        { base: h * 0.22, amp: h * 0.055, speed: 0.45, color: CONFIG.COLORS.auroraA, phase: 0 },
        { base: h * 0.30, amp: h * 0.045, speed: 0.32, color: CONFIG.COLORS.auroraB, phase: 2.1 },
      ];

      for (let b = 0; b < bands.length; b++) {
        const band = bands[b];
        ctx.beginPath();
        ctx.moveTo(0, band.base);
        const steps = 16;
        for (let i = 0; i <= steps; i++) {
          const x = (i / steps) * w;
          const wave = Math.sin(i * 0.55 + t * band.speed + band.phase) * band.amp;
          ctx.lineTo(x, band.base + wave);
        }
        ctx.lineTo(w, band.base + band.amp * 2.4);
        ctx.lineTo(0, band.base + band.amp * 2.4);
        ctx.closePath();

        const grad = ctx.createLinearGradient(0, band.base - band.amp, 0, band.base + band.amp * 2.4);
        grad.addColorStop(0, 'rgba(114, 228, 255, 0)');
        grad.addColorStop(0.45, band.color);
        grad.addColorStop(1, 'rgba(114, 228, 255, 0)');
        ctx.fillStyle = grad;
        ctx.fill();
      }
      ctx.restore();
    }

    _drawStars(ctx, w, h, stars, t) {
      ctx.save();
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.twinkleSpeed + s.phase));
        ctx.fillStyle = `rgba(217, 248, 255, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h * 0.58, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawMountainLayer(ctx, w, h, baseY, peakRatio, color, freq, seed) {
      ctx.save();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, h);

      const segments = 22;
      for (let i = 0; i <= segments; i++) {
        const x = (i / segments) * w;
        const ridge =
          Math.abs(Math.sin(x * freq + seed)) * 0.65 +
          Math.abs(Math.cos(x * freq * 1.9 + seed * 1.7)) * 0.35;
        const y = baseY - ridge * h * peakRatio;
        ctx.lineTo(x, y);
      }

      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    _drawGround(ctx, w, h) {
      const groundY = h * 0.79;
      const grad = ctx.createLinearGradient(0, groundY, 0, h);
      grad.addColorStop(0, CONFIG.COLORS.groundTop);
      grad.addColorStop(1, CONFIG.COLORS.groundBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, groundY, w, h - groundY);

      // Subtle horizon ice sheen
      ctx.strokeStyle = 'rgba(130, 224, 255, 0.26)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(w, groundY);
      ctx.stroke();
    }

    _drawAlembic(ctx, w, h, world, t) {
      const cx = w * 0.5;
      const baseY = h * 0.79;
      const scale = clamp(Math.min(w, h) / 720, 0.65, 1.3);
      const bob = Math.sin(t * 1.6) * 4 * scale;
      const bulbY = baseY - 120 * scale + bob;
      const bulbR = 72 * scale;

      ctx.save();

      // Ambient glow behind vessel
      const glow = ctx.createRadialGradient(cx, bulbY, bulbR * 0.15, cx, bulbY, bulbR * 2.8);
      glow.addColorStop(0, 'rgba(114, 228, 255, 0.32)');
      glow.addColorStop(0.5, 'rgba(56, 165, 216, 0.12)');
      glow.addColorStop(1, 'rgba(10, 31, 54, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, bulbY, bulbR * 2.8, 0, Math.PI * 2);
      ctx.fill();

      // Brass tripod pedestal
      ctx.strokeStyle = CONFIG.COLORS.brassGold;
      ctx.lineWidth = 4 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 56 * scale, baseY + 10 * scale);
      ctx.lineTo(cx - 32 * scale, bulbY + bulbR * 0.85);
      ctx.moveTo(cx + 56 * scale, baseY + 10 * scale);
      ctx.lineTo(cx + 32 * scale, bulbY + bulbR * 0.85);
      ctx.stroke();

      // Ground contact shadow
      ctx.fillStyle = 'rgba(2, 8, 16, 0.45)';
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 10 * scale, 68 * scale, 10 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pedestal burner ring
      ctx.fillStyle = CONFIG.COLORS.brassDark;
      ctx.strokeStyle = CONFIG.COLORS.brassGold;
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.ellipse(cx, bulbY + bulbR * 0.88, 38 * scale, 8 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glass alembic spout (swan neck)
      ctx.strokeStyle = 'rgba(195, 242, 255, 0.58)';
      ctx.lineWidth = 10 * scale;
      ctx.beginPath();
      ctx.moveTo(cx, bulbY - bulbR - 46 * scale);
      ctx.bezierCurveTo(
        cx + 8 * scale,
        bulbY - bulbR - 98 * scale,
        cx + 128 * scale,
        bulbY - bulbR - 72 * scale,
        cx + 136 * scale,
        bulbY - 12 * scale
      );
      ctx.stroke();

      ctx.strokeStyle = 'rgba(114, 228, 255, 0.22)';
      ctx.lineWidth = 5 * scale;
      ctx.stroke();

      // Distilling droplet falling from spout
      const dropProgress = (t * 0.65) % 1;
      const dropY = bulbY - 6 * scale + dropProgress * (baseY - (bulbY - 6 * scale));
      ctx.fillStyle = `rgba(145, 240, 255, ${(1 - dropProgress * 0.6).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(cx + 136 * scale, dropY, 4.5 * scale * (1 - dropProgress * 0.3), 0, Math.PI * 2);
      ctx.fill();

      // Liquid clipped inside glass bulb
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, bulbY, bulbR - 3 * scale, 0, Math.PI * 2);
      ctx.clip();

      const liquidTop = bulbY + 6 * scale;
      const liquidGrad = ctx.createLinearGradient(0, liquidTop - 16 * scale, 0, bulbY + bulbR);
      liquidGrad.addColorStop(0, 'rgba(140, 242, 255, 0.85)');
      liquidGrad.addColorStop(0.55, 'rgba(56, 165, 216, 0.78)');
      liquidGrad.addColorStop(1, 'rgba(18, 66, 112, 0.92)');

      ctx.beginPath();
      ctx.moveTo(cx - bulbR, bulbY + bulbR);
      for (let x = -bulbR; x <= bulbR; x += 8) {
        const wave = Math.sin(x * 0.06 + t * 2.8) * 5 * scale;
        ctx.lineTo(cx + x, liquidTop + wave);
      }
      ctx.lineTo(cx + bulbR, bulbY + bulbR);
      ctx.closePath();
      ctx.fillStyle = liquidGrad;
      ctx.fill();

      // Rising condensation bubbles
      for (let i = 0; i < world.bubbles.length; i++) {
        const b = world.bubbles[i];
        const bx = cx + b.ox * bulbR * 0.72;
        const by = bulbY + bulbR * 0.85 - b.progress * bulbR * 1.1;
        ctx.fillStyle = `rgba(217, 248, 255, ${(b.alpha * (1 - b.progress * 0.5)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(bx, by, b.radius * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Bulb glass rim & neck
      const glassGrad = ctx.createRadialGradient(
        cx - bulbR * 0.3,
        bulbY - bulbR * 0.3,
        bulbR * 0.1,
        cx,
        bulbY,
        bulbR
      );
      glassGrad.addColorStop(0, 'rgba(235, 252, 255, 0.25)');
      glassGrad.addColorStop(0.7, 'rgba(114, 228, 255, 0.06)');
      glassGrad.addColorStop(1, 'rgba(217, 248, 255, 0.42)');
      ctx.fillStyle = glassGrad;
      ctx.beginPath();
      ctx.arc(cx, bulbY, bulbR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(217, 248, 255, 0.72)';
      ctx.lineWidth = 2.5 * scale;
      ctx.stroke();

      // Alembic neck collar
      ctx.fillStyle = CONFIG.COLORS.brassGold;
      ctx.fillRect(cx - 18 * scale, bulbY - bulbR - 8 * scale, 36 * scale, 10 * scale);
      ctx.strokeStyle = 'rgba(217, 248, 255, 0.7)';
      ctx.lineWidth = 2 * scale;
      ctx.strokeRect(cx - 12 * scale, bulbY - bulbR - 46 * scale, 24 * scale, 38 * scale);

      // Specular glass highlight arc
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 3.5 * scale;
      ctx.beginPath();
      ctx.arc(cx, bulbY, bulbR * 0.78, Math.PI * 1.08, Math.PI * 1.46);
      ctx.stroke();

      ctx.restore();
    }

    _drawEssence(ctx, essence, t) {
      ctx.save();

      // Trail
      for (let i = 0; i < essence.trail.length; i++) {
        const pt = essence.trail[i];
        const ratio = (i + 1) / essence.trail.length;
        ctx.fillStyle = `rgba(114, 228, 255, ${(ratio * 0.35).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, ratio * 10, 0, Math.PI * 2);
        ctx.fill();
      }

      const pulse = 1 + Math.sin(t * 6) * 0.12;
      const outerR = 26 * pulse;
      const grad = ctx.createRadialGradient(essence.x, essence.y, 2, essence.x, essence.y, outerR);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.32, '#aef1ff');
      grad.addColorStop(0.65, 'rgba(232, 184, 109, 0.45)');
      grad.addColorStop(1, 'rgba(114, 228, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(essence.x, essence.y, outerR, 0, Math.PI * 2);
      ctx.fill();

      // Core spark
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(essence.x, essence.y, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawSnow(ctx, w, h, snow) {
      ctx.save();
      for (let i = 0; i < snow.length; i++) {
        const p = snow[i];
        ctx.fillStyle = `rgba(217, 248, 255, ${p.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawVignette(ctx, w, h) {
      const grad = ctx.createRadialGradient(
        w * 0.5,
        h * 0.48,
        Math.min(w, h) * 0.25,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.72
      );
      grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      grad.addColorStop(1, 'rgba(3, 8, 16, 0.58)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
  }

  /**
   * Main game engine coordinating loop, state, input, world, and UI overlays.
   */
  class GameEngine {
    constructor(options) {
      const opts = options || {};
      this.canvas = opts.canvas || document.getElementById('game-canvas');
      if (!this.canvas) {
        throw new Error('Glacier Alembic: #game-canvas element not found.');
      }

      this.renderer = new Renderer(this.canvas);
      this.input = new InputManager(this.canvas);
      this.audio = new AudioEngine();

      this.state = GameState.TITLE;
      this.debugVisible = false;
      this.running = false;
      this.rafId = null;

      this.lastTimestamp = 0;
      this.accumulator = 0;
      this.tickCount = 0;
      this.playTime = 0;
      this.fps = 60;
      this.frameDtMs = 16.7;
      this._fpsTimer = 0;
      this._fpsFrames = 0;

      this.world = this._createInitialWorld();
      this.ui = this._queryUI();

      this._boundLoop = this._loop.bind(this);
      this._boundResize = this._handleResize.bind(this);
      this._resizeObserver = null;
    }

    _queryUI() {
      return {
        titleScreen: document.getElementById('title-screen'),
        pauseScreen: document.getElementById('pause-screen'),
        hudOverlay: document.getElementById('hud-overlay'),
        controlsHint: document.getElementById('controls-hint'),
        debugOverlay: document.getElementById('debug-overlay'),
        hudState: document.getElementById('hud-state'),
        hudTime: document.getElementById('hud-time'),
        muteLabel: document.getElementById('mute-label'),
        btnStart: document.getElementById('btn-start'),
        btnResume: document.getElementById('btn-resume'),
        btnReset: document.getElementById('btn-reset'),
        btnMenu: document.getElementById('btn-menu'),
        btnPause: document.getElementById('btn-pause'),
        btnMute: document.getElementById('btn-mute'),
        btnDebug: document.getElementById('btn-debug'),
        dbgFps: document.getElementById('dbg-fps'),
        dbgDt: document.getElementById('dbg-dt'),
        dbgTicks: document.getElementById('dbg-ticks'),
        dbgSize: document.getElementById('dbg-size'),
        dbgDpr: document.getElementById('dbg-dpr'),
        dbgState: document.getElementById('dbg-state'),
        dbgPos: document.getElementById('dbg-pos'),
      };
    }

    _createInitialWorld() {
      const stars = [];
      for (let i = 0; i < 65; i++) {
        stars.push({
          x: Math.random(),
          y: Math.random(),
          radius: 0.7 + Math.random() * 1.4,
          twinkleSpeed: 1.2 + Math.random() * 2.4,
          phase: Math.random() * Math.PI * 2,
        });
      }

      const snow = [];
      for (let i = 0; i < CONFIG.SNOW_COUNT; i++) {
        snow.push({
          x: Math.random(),
          y: Math.random(),
          speedY: 0.03 + Math.random() * 0.065,
          driftX: (Math.random() - 0.5) * 0.025,
          radius: 0.9 + Math.random() * 2.1,
          alpha: 0.2 + Math.random() * 0.55,
        });
      }

      const bubbles = [];
      for (let i = 0; i < CONFIG.BUBBLE_COUNT; i++) {
        bubbles.push({
          ox: (Math.random() - 0.5) * 1.6,
          progress: Math.random(),
          speed: 0.25 + Math.random() * 0.35,
          radius: 2 + Math.random() * 4,
          alpha: 0.3 + Math.random() * 0.45,
        });
      }

      return {
        elapsed: 0,
        stars,
        snow,
        bubbles,
        essence: {
          x: this.renderer.width * 0.5,
          y: this.renderer.height * 0.42,
          vx: 0,
          vy: 0,
          trail: [],
        },
      };
    }

    _bindUI() {
      const { btnStart, btnResume, btnReset, btnMenu, btnPause, btnMute, btnDebug } = this.ui;

      if (btnStart) {
        btnStart.addEventListener('click', () => {
          this.audio.unlock();
          this.startGame();
        });
      }
      if (btnResume) {
        btnResume.addEventListener('click', () => this.resumeGame());
      }
      if (btnReset) {
        btnReset.addEventListener('click', () => this.resetGame());
      }
      if (btnMenu) {
        btnMenu.addEventListener('click', () => this.returnToTitle());
      }
      if (btnPause) {
        btnPause.addEventListener('click', () => this.togglePause());
      }
      if (btnMute) {
        btnMute.addEventListener('click', () => this.toggleMute());
      }
      if (btnDebug) {
        btnDebug.addEventListener('click', () => this.toggleDebug());
      }
    }

    init() {
      this._handleResize();
      this.world.essence.x = this.renderer.width * 0.5;
      this.world.essence.y = this.renderer.height * 0.42;

      this.input.attach();
      this._bindUI();

      global.addEventListener('resize', this._boundResize);
      if (typeof global.ResizeObserver === 'function' && this.canvas.parentElement) {
        this._resizeObserver = new global.ResizeObserver(this._boundResize);
        this._resizeObserver.observe(this.canvas.parentElement);
      }

      this._syncUI();
      this.renderer.render(this.world, this.state);

      this.running = true;
      this.lastTimestamp = (global.performance && global.performance.now()) || Date.now();
      this.rafId = global.requestAnimationFrame(this._boundLoop);
      return this;
    }

    destroy() {
      this.running = false;
      if (this.rafId !== null && typeof global.cancelAnimationFrame === 'function') {
        global.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.input.detach();
      global.removeEventListener('resize', this._boundResize);
      if (this._resizeObserver) {
        this._resizeObserver.disconnect();
        this._resizeObserver = null;
      }
    }

    _handleResize() {
      const parent = this.canvas.parentElement;
      const w = parent ? parent.clientWidth : global.innerWidth;
      const h = parent ? parent.clientHeight : global.innerHeight;
      this.renderer.resize(w, h);

      if (this.world && this.world.essence) {
        this.world.essence.x = clamp(this.world.essence.x, 24, this.renderer.width - 24);
        this.world.essence.y = clamp(this.world.essence.y, 24, this.renderer.height - 24);
      }
    }

    setState(nextState) {
      this.state = nextState;
      this._syncUI();
    }

    startGame() {
      this.audio.unlock();
      this.playTime = 0;
      this.world.essence.x = this.renderer.width * 0.5;
      this.world.essence.y = this.renderer.height * 0.42;
      this.world.essence.vx = 0;
      this.world.essence.vy = 0;
      this.world.essence.trail.length = 0;
      this.setState(GameState.PLAYING);
      this.audio.playChime(523.25, 0.28, 0.06);
      if (typeof this.canvas.focus === 'function') {
        this.canvas.focus();
      }
    }

    pauseGame() {
      if (this.state !== GameState.PLAYING) return;
      this.setState(GameState.PAUSED);
      this.audio.playChime(329.63, 0.2, 0.045);
    }

    resumeGame() {
      if (this.state !== GameState.PAUSED) return;
      this.setState(GameState.PLAYING);
      this.audio.playChime(440, 0.2, 0.05);
      if (typeof this.canvas.focus === 'function') {
        this.canvas.focus();
      }
    }

    togglePause() {
      if (this.state === GameState.PLAYING) {
        this.pauseGame();
      } else if (this.state === GameState.PAUSED) {
        this.resumeGame();
      }
    }

    resetGame() {
      this.world = this._createInitialWorld();
      this.playTime = 0;
      this.tickCount = 0;
      this.accumulator = 0;
      this.setState(GameState.PLAYING);
      this.audio.playChime(587.33, 0.24, 0.055);
      if (typeof this.canvas.focus === 'function') {
        this.canvas.focus();
      }
    }

    returnToTitle() {
      this.setState(GameState.TITLE);
      this.audio.playChime(293.66, 0.22, 0.04);
    }

    toggleMute() {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      if (this.ui.muteLabel) {
        this.ui.muteLabel.textContent = muted ? 'SFX OFF' : 'SFX ON';
      }
    }

    toggleDebug() {
      this.debugVisible = !this.debugVisible;
      this._syncUI();
    }

    _syncUI() {
      const { titleScreen, pauseScreen, hudOverlay, controlsHint, debugOverlay, hudState } = this.ui;

      if (titleScreen) titleScreen.classList.toggle('hidden', this.state !== GameState.TITLE);
      if (pauseScreen) pauseScreen.classList.toggle('hidden', this.state !== GameState.PAUSED);
      if (hudOverlay) hudOverlay.classList.toggle('hidden', this.state === GameState.TITLE);
      if (controlsHint) controlsHint.classList.toggle('hidden', this.state !== GameState.PLAYING);
      if (debugOverlay) debugOverlay.classList.toggle('hidden', !this.debugVisible);
      if (hudState) hudState.textContent = this.state === GameState.PLAYING ? 'ACTIVE' : this.state;
    }

    _handleGlobalShortcuts() {
      if (this.input.wasPressed('F3')) {
        this.toggleDebug();
      }
      if (this.input.wasPressed('KeyM')) {
        this.toggleMute();
      }

      if (this.state === GameState.TITLE) {
        if (this.input.wasPressed('Enter') || this.input.wasPressed('Space')) {
          this.startGame();
        }
      } else if (this.state === GameState.PLAYING) {
        if (this.input.wasPressed('Escape') || this.input.wasPressed('KeyP')) {
          this.pauseGame();
        } else if (this.input.wasPressed('KeyR')) {
          this.resetGame();
        }
      } else if (this.state === GameState.PAUSED) {
        if (this.input.wasPressed('Escape') || this.input.wasPressed('KeyP') || this.input.wasPressed('Enter')) {
          this.resumeGame();
        } else if (this.input.wasPressed('KeyR')) {
          this.resetGame();
        }
      }
    }

    _updateAmbient(dt) {
      this.world.elapsed += dt;

      for (let i = 0; i < this.world.snow.length; i++) {
        const p = this.world.snow[i];
        p.y += p.speedY * dt;
        p.x += (p.driftX + Math.sin(this.world.elapsed * 0.9 + i) * 0.006) * dt;

        if (p.y > 1.02) {
          p.y = -0.02;
          p.x = Math.random();
        }
        if (p.x < -0.02) p.x = 1.02;
        if (p.x > 1.02) p.x = -0.02;
      }

      for (let i = 0; i < this.world.bubbles.length; i++) {
        const b = this.world.bubbles[i];
        b.progress += b.speed * dt;
        if (b.progress >= 1) {
          b.progress = 0;
          b.ox = (Math.random() - 0.5) * 1.6;
        }
      }
    }

    _updateEssence(dt) {
      const essence = this.world.essence;
      const axis = this.input.getMoveAxis();

      if (axis.x !== 0 || axis.y !== 0) {
        essence.vx += axis.x * CONFIG.ESSENCE_SPEED * dt * 6;
        essence.vy += axis.y * CONFIG.ESSENCE_SPEED * dt * 6;
      } else if (this.input.pointer.active) {
        essence.x = lerp(essence.x, this.input.pointer.x, 1 - Math.exp(-8 * dt));
        essence.y = lerp(essence.y, this.input.pointer.y, 1 - Math.exp(-8 * dt));
      }

      essence.x += essence.vx * dt;
      essence.y += essence.vy * dt;
      essence.vx *= CONFIG.ESSENCE_DRAG;
      essence.vy *= CONFIG.ESSENCE_DRAG;

      essence.x = clamp(essence.x, 24, this.renderer.width - 24);
      essence.y = clamp(essence.y, 24, this.renderer.height - 24);

      essence.trail.push({ x: essence.x, y: essence.y });
      if (essence.trail.length > CONFIG.TRAIL_LENGTH) {
        essence.trail.shift();
      }
    }

    step(dt) {
      this._handleGlobalShortcuts();

      if (this.state !== GameState.PAUSED) {
        this._updateAmbient(dt);
      }

      if (this.state === GameState.PLAYING) {
        this.playTime += dt;
        this._updateEssence(dt);
        this.tickCount += 1;
      }

      this.input.consumeFrame();
    }

    _updateHUD() {
      if (this.ui.hudTime && this.state !== GameState.TITLE) {
        this.ui.hudTime.textContent = formatTime(this.playTime);
      }

      if (this.debugVisible) {
        if (this.ui.dbgFps) this.ui.dbgFps.textContent = String(Math.round(this.fps));
        if (this.ui.dbgDt) this.ui.dbgDt.textContent = this.frameDtMs.toFixed(1);
        if (this.ui.dbgTicks) this.ui.dbgTicks.textContent = String(this.tickCount);
        if (this.ui.dbgSize) this.ui.dbgSize.textContent = `${this.renderer.width}x${this.renderer.height}`;
        if (this.ui.dbgDpr) this.ui.dbgDpr.textContent = String(this.renderer.dpr);
        if (this.ui.dbgState) this.ui.dbgState.textContent = this.state;
        if (this.ui.dbgPos) {
          this.ui.dbgPos.textContent = `${Math.round(this.world.essence.x)}, ${Math.round(this.world.essence.y)}`;
        }
      }
    }

    _loop(timestamp) {
      if (!this.running) return;

      const rawDt = Math.max(0, (timestamp - this.lastTimestamp) / 1000);
      this.lastTimestamp = timestamp;
      const frameDt = Math.min(rawDt, CONFIG.MAX_FRAME_DT);

      this.frameDtMs = rawDt * 1000;
      this._fpsTimer += Math.min(rawDt, 0.5);
      this._fpsFrames += 1;
      if (this._fpsTimer >= 0.4) {
        this.fps = this._fpsFrames / this._fpsTimer;
        this._fpsTimer = 0;
        this._fpsFrames = 0;
      }

      this.accumulator += frameDt;
      let steps = 0;
      while (this.accumulator >= CONFIG.FIXED_DT && steps < 5) {
        this.step(CONFIG.FIXED_DT);
        this.accumulator -= CONFIG.FIXED_DT;
        steps += 1;
      }

      this.renderer.render(this.world, this.state);
      this._updateHUD();

      this.rafId = global.requestAnimationFrame(this._boundLoop);
    }
  }

  // Expose cleanly for debugging and automated tests.
  global.GlacierAlembic = Object.freeze({
    CONFIG,
    GameState,
    InputManager,
    AudioEngine,
    Renderer,
    GameEngine,
  });

  function bootstrap() {
    const canvas = document.getElementById('game-canvas');
    if (!canvas) return;
    global.game = new GameEngine({ canvas }).init();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bootstrap);
    } else {
      bootstrap();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
