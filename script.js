/* ==========================================================================
   Glacier Alembic — Core Game Engine (Phase 2: Graphics & Environment)
   Provides: Config, State Machine, InputManager, AudioEngine,
             Procedural Frozen World Renderer (Glaciers, Snow Mountains,
             Ice Cavern, Frozen Lake, Depth Parallax, Volumetric Lighting,
             Glacial Lightning, 3-Layer Snow Particles & Animations),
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
    HORIZON_RATIO: 0.67,
    PARALLAX_STRENGTH: 28,
    SNOW_FAR_COUNT: 55,
    SNOW_MID_COUNT: 65,
    SNOW_NEAR_COUNT: 28,
    MOTE_COUNT: 24,
    STAR_COUNT: 110,
    CLOUD_COUNT: 10,
    BUBBLE_COUNT: 26,
    MIST_COUNT: 7,
    GLINT_COUNT: 38,
    CRACK_COUNT: 16,
    TRAIL_LENGTH: 22,
    ESSENCE_SPEED: 340,
    ESSENCE_DRAG: 0.88,
    PLAYER_WALK_SPEED: 195,
    PLAYER_RUN_SPEED: 345,
    PLAYER_STEALTH_SPEED: 105,
    PLAYER_ACCEL: 1450,
    PLAYER_FRICTION: 10.5,
    PLAYER_RADIUS: 18,
    PLAYER_WALK_ANIM_SPEED: 8.5,
    PLAYER_RUN_ANIM_SPEED: 14.5,
    PLAYER_STEALTH_ANIM_SPEED: 5.0,
    ICE_PULSE_COOLDOWN: 1.6,
    ICE_PULSE_MAX_RADIUS: 220,
    ICE_PULSE_SPEED: 380,
    INTERACT_RADIUS: 210,
    LIGHTNING_MIN_DELAY: 5.5,
    LIGHTNING_MAX_DELAY: 11.5,
    COLORS: Object.freeze({
      skyTop: '#030812',
      skyMid: '#081b30',
      skyLow: '#11304f',
      skyHorizon: '#1c4a6b',
      moonCore: '#f2fcff',
      moonShade: '#b8dcf0',
      ridgeFarShadow: '#0a1f34',
      ridgeFarLight: '#285275',
      ridgeMidShadow: '#0c2640',
      ridgeMidLight: '#36688d',
      ridgeNearShadow: '#0e2d48',
      ridgeNearLight: '#497fa3',
      snowCap: '#d7f3ff',
      snowCapShadow: '#6ba2c4',
      glacierDark: '#0b2c44',
      glacierMid: '#1c5a7f',
      glacierLight: '#58b7d9',
      glacierEdge: '#c8f6ff',
      lakeTop: '#113654',
      lakeMid: '#0b2740',
      lakeDeep: '#051526',
      cavernDark: '#051221',
      cavernMid: '#0d2b45',
      cavernRim: '#70dffb',
      frostBright: '#dff9ff',
      frostCyan: '#72e4ff',
      frostAqua: '#4ff0d8',
      frostBlue: '#38a5d8',
      brassGold: '#e8b86d',
      brassBright: '#ffdca0',
      brassDark: '#7a5a2b',
      emberCore: '#ffd68c',
      emberGlow: 'rgba(242, 158, 76, 0.42)',
    }),
  });

  /**
   * Game state enumeration.
   */
  const GameState = Object.freeze({
    TITLE: 'TITLE',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    LEVEL_COMPLETE: 'LEVEL_COMPLETE',
    GAME_OVER: 'GAME_OVER',
    VICTORY: 'VICTORY',
  });

  /**
   * Five-level campaign definitions (normalized to viewport dimensions).
   */
  const LEVEL_DEFS = Object.freeze([
    Object.freeze({
      id: 1,
      name: 'Frostline Approach',
      subtitle: 'Follow the snow paths, avoid the Watcher & spotlight, gather 2 shards.',
      spawn: { nx: 0.16, ny: 0.87 },
      lightningDelay: 7.5,
      shards: [
        { nx: 0.25, ny: 0.78 },
        { nx: 0.76, ny: 0.80 },
      ],
      pillars: [],
      rocks: [
        { nx: 0.24, ny: 0.89, r: 19 },
        { nx: 0.41, ny: 0.92, r: 16 },
        { nx: 0.63, ny: 0.89, r: 20 },
        { nx: 0.80, ny: 0.90, r: 15 },
      ],
      vapourVents: [
        { nx: 0.36, ny: 0.81, r: 34 },
        { nx: 0.66, ny: 0.79, r: 34 },
      ],
      watchers: [
        {
          waypoints: [
            { nx: 0.40, ny: 0.76 },
            { nx: 0.60, ny: 0.76 },
          ],
          speed: 48,
          detectRange: 72,
        },
      ],
      spotlight: {
        originNx: 0.50,
        originNy: 0.68,
        lengthRatio: 0.34,
        halfAngle: 0.16,
        minAngle: Math.PI * 0.26,
        maxAngle: Math.PI * 0.74,
        speed: 0.42,
      },
    }),
    Object.freeze({
      id: 2,
      name: 'Blueglass Ravine',
      subtitle: 'Cross narrow ice bridges over deep crevasses and evade the Crystal Sentinels.',
      spawn: { nx: 0.14, ny: 0.85 },
      lightningDelay: 6.5,
      shards: [
        { nx: 0.23, ny: 0.78 },
        { nx: 0.50, ny: 0.91 },
        { nx: 0.82, ny: 0.79 },
      ],
      pillars: [
        { nx: 0.28, ny: 0.89, r: 18 },
        { nx: 0.74, ny: 0.89, r: 18 },
      ],
      crevasses: [
        { nx: 0.36, w: 0.048, topNy: 0.69, botNy: 0.99 },
        { nx: 0.64, w: 0.048, topNy: 0.69, botNy: 0.99 },
      ],
      bridges: [
        { nx: 0.36, w: 0.078, ny: 0.84, h: 0.085 },
        { nx: 0.64, w: 0.078, ny: 0.84, h: 0.085 },
      ],
      movingBlocks: [
        { nx: 0.20, ny: 0.82, minNy: 0.73, maxNy: 0.91, r: 18, speed: 58, dir: 1 },
        { nx: 0.78, ny: 0.82, minNy: 0.73, maxNy: 0.91, r: 18, speed: 74, dir: -1 },
      ],
      vapourVents: [
        { nx: 0.22, ny: 0.86, r: 36, kind: 'frost' },
        { nx: 0.50, ny: 0.88, r: 38, kind: 'steam' },
      ],
      watchers: [
        {
          kind: 'sentinel',
          waypoints: [
            { nx: 0.44, ny: 0.76 },
            { nx: 0.56, ny: 0.76 },
          ],
          speed: 44,
          detectRange: 64,
        },
        {
          kind: 'sentinel',
          waypoints: [
            { nx: 0.46, ny: 0.82 },
            { nx: 0.56, ny: 0.82 },
          ],
          speed: 96,
          detectRange: 56,
        },
      ],
    }),
    Object.freeze({
      id: 3,
      name: 'The Silent Shelf',
      subtitle: 'Glide across slippery ice, evade the Frost Stalker & 3 crossing spotlights.',
      spawn: { nx: 0.14, ny: 0.88 },
      lightningDelay: 5.5,
      slipperyIce: true,
      snowstorm: true,
      shards: [
        { nx: 0.22, ny: 0.76 },
        { nx: 0.42, ny: 0.91 },
        { nx: 0.64, ny: 0.90 },
        { nx: 0.82, ny: 0.77 },
      ],
      pillars: [
        { nx: 0.28, ny: 0.84, r: 21 },
        { nx: 0.50, ny: 0.88, r: 19 },
        { nx: 0.72, ny: 0.83, r: 21 },
      ],
      cornices: [
        { nx: 0.18, w: 0.14 },
        { nx: 0.50, w: 0.18 },
        { nx: 0.82, w: 0.14 },
      ],
      hiddenPaths: [
        { x1: 0.14, y1: 0.88, x2: 0.36, y2: 0.80 },
        { x1: 0.62, y1: 0.89, x2: 0.82, y2: 0.77 },
      ],
      vapourVents: [
        { nx: 0.20, ny: 0.85, r: 36, kind: 'frost' },
        { nx: 0.50, ny: 0.80, r: 40, kind: 'aurora' },
        { nx: 0.80, ny: 0.86, r: 36, kind: 'steam' },
      ],
      watchers: [
        {
          kind: 'stalker',
          waypoints: [
            { nx: 0.35, ny: 0.76 },
            { nx: 0.62, ny: 0.76 },
          ],
          speed: 58,
          detectRange: 66,
        },
      ],
      spotlights: [
        { originNx: 0.26, originNy: 0.68, lengthRatio: 0.32, halfAngle: 0.13, minAngle: Math.PI * 0.22, maxAngle: Math.PI * 0.66, speed: 0.48 },
        { originNx: 0.50, originNy: 0.67, lengthRatio: 0.34, halfAngle: 0.13, minAngle: Math.PI * 0.28, maxAngle: Math.PI * 0.72, speed: 0.36 },
        { originNx: 0.74, originNy: 0.68, lengthRatio: 0.32, halfAngle: 0.13, minAngle: Math.PI * 0.34, maxAngle: Math.PI * 0.78, speed: 0.52 },
      ],
    }),
    Object.freeze({
      id: 4,
      name: 'Crevasse Bridge',
      subtitle: 'Cross complex ice bridges, dodge vapor machines, evade the Glacier Golem.',
      spawn: { nx: 0.14, ny: 0.86 },
      lightningDelay: 4.0,
      shards: [
        { nx: 0.20, ny: 0.75 },
        { nx: 0.36, ny: 0.90 },
        { nx: 0.50, ny: 0.86 },
        { nx: 0.66, ny: 0.90 },
        { nx: 0.83, ny: 0.76 },
      ],
      pillars: [
        { nx: 0.27, ny: 0.84, r: 22 },
        { nx: 0.42, ny: 0.82, r: 18 },
        { nx: 0.58, ny: 0.82, r: 18 },
        { nx: 0.74, ny: 0.84, r: 22 },
      ],
      crevasses: [
        { nx: 0.29, w: 0.042, topNy: 0.70, botNy: 0.98 },
        { nx: 0.50, w: 0.046, topNy: 0.70, botNy: 0.98 },
        { nx: 0.71, w: 0.042, topNy: 0.70, botNy: 0.98 },
      ],
      bridges: [
        { nx: 0.29, w: 0.072, ny: 0.78, h: 0.068 },
        { nx: 0.50, w: 0.076, ny: 0.86, h: 0.072 },
        { nx: 0.71, w: 0.072, ny: 0.78, h: 0.068 },
        { nx: 0.71, w: 0.068, ny: 0.91, h: 0.062 },
      ],
      vapourVents: [
        { nx: 0.24, ny: 0.80, r: 44, machine: true },
        { nx: 0.50, ny: 0.80, r: 46, machine: true },
        { nx: 0.76, ny: 0.80, r: 44, machine: true },
      ],
      assemblies: [
        { nx: 0.29, ny: 0.78, label: 'WEST CONDENSER' },
        { nx: 0.50, ny: 0.86, label: 'BRIDGE COIL' },
        { nx: 0.71, ny: 0.78, label: 'EAST CONDENSER' },
      ],
      watchers: [
        {
          kind: 'golem',
          waypoints: [
            { nx: 0.34, ny: 0.76 },
            { nx: 0.66, ny: 0.76 },
          ],
          speed: 64,
          pursuitSpeed: 108,
          detectRange: 72,
          alertRange: 145,
        },
      ],
      spotlights: [
        { originNx: 0.20, originNy: 0.68, lengthRatio: 0.34, halfAngle: 0.13, minAngle: Math.PI * 0.20, maxAngle: Math.PI * 0.62, speed: 0.52, reverseFreq: 0.22 },
        { originNx: 0.42, originNy: 0.67, lengthRatio: 0.36, halfAngle: 0.12, minAngle: Math.PI * 0.28, maxAngle: Math.PI * 0.74, speed: 0.44, reverseFreq: 0.31 },
        { originNx: 0.58, originNy: 0.67, lengthRatio: 0.36, halfAngle: 0.12, minAngle: Math.PI * 0.26, maxAngle: Math.PI * 0.72, speed: 0.46, reverseFreq: 0.27 },
        { originNx: 0.80, originNy: 0.68, lengthRatio: 0.34, halfAngle: 0.13, minAngle: Math.PI * 0.38, maxAngle: Math.PI * 0.80, speed: 0.50, reverseFreq: 0.25 },
      ],
    }),
    Object.freeze({
      id: 5,
      name: 'Aurora Outpost',
      subtitle: 'Survive the aurora storm, Ancient Frost Guardian, and fast spotlights.',
      spawn: { nx: 0.14, ny: 0.88 },
      lightningDelay: 3.2,
      slipperyIce: true,
      snowstorm: true,
      shards: [
        { nx: 0.18, ny: 0.75 },
        { nx: 0.32, ny: 0.91 },
        { nx: 0.44, ny: 0.72 },
        { nx: 0.58, ny: 0.72 },
        { nx: 0.70, ny: 0.91 },
        { nx: 0.84, ny: 0.76 },
      ],
      pillars: [
        { nx: 0.26, ny: 0.82, r: 23 },
        { nx: 0.40, ny: 0.86, r: 19 },
        { nx: 0.62, ny: 0.86, r: 19 },
        { nx: 0.76, ny: 0.82, r: 23 },
      ],
      rocks: [
        { nx: 0.22, ny: 0.90, r: 16 },
        { nx: 0.78, ny: 0.90, r: 16 },
      ],
      vapourVents: [
        { nx: 0.34, ny: 0.78, r: 44, machine: true },
        { nx: 0.66, ny: 0.78, r: 44, machine: true },
      ],
      assemblies: [
        { nx: 0.30, ny: 0.86, label: 'AURORA COIL' },
        { nx: 0.70, ny: 0.86, label: 'SANCTUM COIL' },
      ],
      movingBlocks: [
        { nx: 0.50, ny: 0.82, minNy: 0.76, maxNy: 0.92, r: 18, speed: 82, dir: 1 },
      ],
      watchers: [
        {
          kind: 'ancient',
          waypoints: [
            { nx: 0.28, ny: 0.75 },
            { nx: 0.72, ny: 0.75 },
            { nx: 0.68, ny: 0.84 },
            { nx: 0.32, ny: 0.84 },
          ],
          speed: 74,
          pursuitSpeed: 120,
          detectRange: 70,
          alertRange: 160,
        },
      ],
      spotlights: [
        { originNx: 0.22, originNy: 0.67, lengthRatio: 0.36, halfAngle: 0.14, minAngle: Math.PI * 0.20, maxAngle: Math.PI * 0.68, speed: 0.78, reverseFreq: 0.38, pulseAngle: 0.04, pulseLength: 0.06 },
        { originNx: 0.50, originNy: 0.66, lengthRatio: 0.38, halfAngle: 0.13, minAngle: Math.PI * 0.24, maxAngle: Math.PI * 0.76, speed: 0.92, reverseFreq: 0.44, pulseAngle: 0.05, pulseLength: 0.07 },
        { originNx: 0.78, originNy: 0.67, lengthRatio: 0.36, halfAngle: 0.14, minAngle: Math.PI * 0.32, maxAngle: Math.PI * 0.80, speed: 0.82, reverseFreq: 0.35, pulseAngle: 0.04, pulseLength: 0.06 },
      ],
    }),
  ]);

  /**
   * Reusable collision detection & push-out resolution helpers.
   */
  const CollisionSystem = Object.freeze({
    distance(ax, ay, bx, by) {
      return Math.hypot(bx - ax, by - ay);
    },
    clampToBounds(entity, minX, maxX, minY, maxY) {
      let hit = false;
      if (entity.x < minX) { entity.x = minX; entity.vx = Math.max(0, entity.vx); hit = true; }
      if (entity.x > maxX) { entity.x = maxX; entity.vx = Math.min(0, entity.vx); hit = true; }
      if (entity.y < minY) { entity.y = minY; entity.vy = Math.max(0, entity.vy); hit = true; }
      if (entity.y > maxY) { entity.y = maxY; entity.vy = Math.min(0, entity.vy); hit = true; }
      return hit;
    },
    resolveCircle(entity, cx, cy, r) {
      const dx = entity.x - cx;
      const dy = entity.y - cy;
      const minDist = r + entity.radius;
      const dSq = dx * dx + dy * dy;
      if (dSq < minDist * minDist && dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        entity.x = cx + (dx / d) * minDist;
        entity.y = cy + (dy / d) * minDist;
        return true;
      }
      return false;
    },
    resolveEllipse(entity, cx, cy, rx, ry) {
      const dx = (entity.x - cx) / rx;
      const dy = (entity.y - cy) / ry;
      const distSq = dx * dx + dy * dy;
      if (distSq < 1 && distSq > 0.00001) {
        const dist = Math.sqrt(distSq);
        entity.x = cx + (dx / dist) * rx;
        entity.y = cy + (dy / dist) * ry;
        return true;
      }
      return false;
    },
  });

  /**
   * Tracks per-level objectives: frost shard collection and altar distillation.
   */
  class ObjectiveManager {
    constructor(shardsRequired) {
      this.reset(shardsRequired);
    }
    reset(shardsRequired) {
      this.shardsRequired = Math.max(1, shardsRequired || 1);
      this.shardsCollected = 0;
      this.altarDistilled = false;
      this.completed = false;
    }
    collectShard() {
      if (this.shardsCollected < this.shardsRequired) {
        this.shardsCollected += 1;
      }
      return this.allShardsCollected();
    }
    allShardsCollected() {
      return this.shardsCollected >= this.shardsRequired;
    }
    completeAltar() {
      if (!this.allShardsCollected()) return false;
      this.altarDistilled = true;
      this.completed = true;
      return true;
    }
    getLabel() {
      if (this.completed) return 'COMPLETE';
      if (this.allShardsCollected()) return 'DISTILL [E]';
      return `${this.shardsCollected}/${this.shardsRequired} SHARDS`;
    }
  }

  /**
   * Deterministic Mulberry32 PRNG so world geometry never jitters or flickers.
   */
  function createRng(seed) {
    let a = seed >>> 0;
    return function next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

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
   * Builds a jagged lightning bolt polyline with optional branch forks.
   */
  function buildLightningBolt(startX, startY, endX, endY, jitter, rng, depth) {
    const segments = [];
    const main = [{ x: startX, y: startY }];
    const steps = depth === 0 ? 12 : 6;
    const dx = endX - startX;
    const dy = endY - startY;

    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const offset = (rng() - 0.5) * jitter * (1 - Math.abs(t - 0.5) * 0.6);
      const pt = {
        x: startX + dx * t + offset,
        y: startY + dy * t + (rng() - 0.5) * 0.015,
      };
      main.push(pt);

      if (depth === 0 && i > 1 && i < steps - 2 && rng() < 0.36) {
        const dir = rng() < 0.5 ? -1 : 1;
        const forkEndX = pt.x + dir * (0.04 + rng() * 0.08);
        const forkEndY = pt.y + 0.08 + rng() * 0.14;
        const child = buildLightningBolt(pt.x, pt.y, forkEndX, forkEndY, jitter * 0.55, rng, 1);
        for (let c = 0; c < child.length; c++) {
          segments.push(child[c]);
        }
      }
    }
    main.push({ x: endX, y: endY });
    segments.unshift({ points: main, main: depth === 0 });
    return segments;
  }

  /**
   * Generates a deterministic mountain range profile of peaks and valleys.
   */
  function createMountainRange(rng, pointCount, minHeight, maxHeight, snowLine) {
    const peaks = [];
    for (let i = 0; i <= pointCount; i++) {
      const t = i / pointCount;
      const isValleyCenter = Math.abs(t - 0.5) < 0.18;
      const valleyFactor = isValleyCenter ? 0.58 + Math.abs(t - 0.5) * 2.1 : 1;
      const h = (minHeight + rng() * (maxHeight - minHeight)) * valleyFactor;
      const ridgeSkew = (rng() - 0.5) * 0.04;
      peaks.push({
        t,
        height: h,
        ridgeSkew,
        snowLine: snowLine + (rng() - 0.5) * 0.14,
      });
    }
    return peaks;
  }

  /**
   * Generates crystalline glacier cliffs & spires flanking the frozen lake.
   */
  function createGlaciers(rng) {
    const list = [];
    const specs = [
      // Left glacier wall & spires
      { x: 0.04, w: 0.14, h: 0.34, side: -1, tilt: 0.08 },
      { x: 0.12, w: 0.11, h: 0.25, side: -1, tilt: 0.12 },
      { x: 0.20, w: 0.08, h: 0.17, side: -1, tilt: 0.14 },
      { x: 0.27, w: 0.055, h: 0.11, side: -1, tilt: 0.10 },
      // Right glacier wall & spires
      { x: 0.96, w: 0.14, h: 0.35, side: 1, tilt: -0.09 },
      { x: 0.88, w: 0.11, h: 0.26, side: 1, tilt: -0.11 },
      { x: 0.80, w: 0.08, h: 0.18, side: 1, tilt: -0.13 },
      { x: 0.73, w: 0.055, h: 0.115, side: 1, tilt: -0.09 },
    ];

    for (let i = 0; i < specs.length; i++) {
      const s = specs[i];
      list.push({
        x: s.x + (rng() - 0.5) * 0.015,
        w: s.w,
        h: s.h,
        side: s.side,
        tilt: s.tilt,
        shimmerPhase: rng() * Math.PI * 2,
        facetSplit: 0.38 + rng() * 0.24,
        ridgeY: 0.28 + rng() * 0.22,
      });
    }
    return list;
  }

  /**
   * Generates hanging icicles along the upper ice cavern arch.
   */
  function createCavernIcicles(rng) {
    const icicles = [];
    const count = 42;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const edgeWeight = Math.pow(Math.abs(t - 0.5) * 2, 1.45);
      const length = 0.028 + edgeWeight * 0.11 + rng() * 0.048;
      const width = 0.008 + edgeWeight * 0.014 + rng() * 0.01;
      icicles.push({
        x: t + (rng() - 0.5) * 0.012,
        length,
        width,
        archDrop: edgeWeight * 0.14,
        phase: rng() * Math.PI * 2,
        hasDrip: rng() < 0.28,
        dripSpeed: 0.18 + rng() * 0.24,
      });
    }
    return icicles;
  }

  /**
   * Generates foreground crystalline ice stalagmites framing lower corners.
   */
  function createCavernSpikes(rng) {
    const spikes = [];
    const placements = [
      { x: -0.02, w: 0.09, h: 0.29, skew: 0.04 },
      { x: 0.06, w: 0.075, h: 0.21, skew: 0.06 },
      { x: 0.13, w: 0.055, h: 0.13, skew: 0.05 },
      { x: 0.19, w: 0.04, h: 0.085, skew: 0.03 },
      { x: 1.02, w: 0.09, h: 0.30, skew: -0.04 },
      { x: 0.94, w: 0.075, h: 0.22, skew: -0.06 },
      { x: 0.87, w: 0.055, h: 0.14, skew: -0.05 },
      { x: 0.81, w: 0.04, h: 0.09, skew: -0.03 },
    ];
    for (let i = 0; i < placements.length; i++) {
      const p = placements[i];
      spikes.push({
        x: p.x,
        w: p.w,
        h: p.h,
        skew: p.skew,
        split: 0.4 + rng() * 0.2,
        phase: rng() * Math.PI * 2,
      });
    }
    return spikes;
  }

  /**
   * Generates branching frozen lake fracture lines in normalized lake coordinates.
   */
  function createLakeCracks(rng) {
    const cracks = [];
    for (let i = 0; i < CONFIG.CRACK_COUNT; i++) {
      const pts = [];
      let cx = 0.06 + rng() * 0.88;
      let cy = 0.08 + rng() * 0.82;
      const steps = 4 + Math.floor(rng() * 4);
      let angle = (rng() < 0.5 ? 0 : Math.PI) + (rng() - 0.5) * 0.9;
      pts.push({ x: cx, y: cy });
      for (let s = 0; s < steps; s++) {
        angle += (rng() - 0.5) * 0.85;
        const len = 0.028 + rng() * 0.05;
        cx = clamp(cx + Math.cos(angle) * len, 0.02, 0.98);
        cy = clamp(cy + Math.sin(angle) * len * 0.55, 0.04, 0.96);
        pts.push({ x: cx, y: cy });
      }
      cracks.push({
        pts,
        alpha: 0.18 + rng() * 0.28,
        width: 0.7 + rng() * 1.1,
      });
    }
    return cracks;
  }

  /**
   * Generates a single depth layer of snow particles.
   */
  function createSnowLayer(rng, count, speedMin, speedMax, radiusMin, radiusMax, alphaMin, alphaMax, driftScale) {
    const flakes = [];
    for (let i = 0; i < count; i++) {
      flakes.push({
        x: rng(),
        y: rng(),
        speedY: speedMin + rng() * (speedMax - speedMin),
        driftX: (rng() - 0.5) * driftScale,
        swayAmp: 0.004 + rng() * driftScale * 0.45,
        swayFreq: 0.7 + rng() * 1.5,
        phase: rng() * Math.PI * 2,
        radius: radiusMin + rng() * (radiusMax - radiusMin),
        alpha: alphaMin + rng() * (alphaMax - alphaMin),
      });
    }
    return flakes;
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
        nx: 0.5,
        ny: 0.5,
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
      this.pointer.nx = rect.width > 0 ? clamp(this.pointer.x / rect.width, 0, 1) : 0.5;
      this.pointer.ny = rect.height > 0 ? clamp(this.pointer.y / rect.height, 0, 1) : 0.5;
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

    isRunning() {
      return false;
    }

    isStealthHeld() {
      return (
        this.isDown('ShiftLeft') ||
        this.isDown('ShiftRight') ||
        this.isDown('ControlLeft') ||
        this.isDown('ControlRight')
      );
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
   * Lightweight Web Audio sound engine for state chimes and distant thunder.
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

    playThunder(intensity) {
      if (this.muted || !this.ctx) return;
      try {
        const now = this.ctx.currentTime;
        const dur = 1.6;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(68, now);
        osc.frequency.exponentialRampToValueAtTime(32, now + dur);

        const peak = clamp((intensity || 0.6) * 0.08, 0.015, 0.09);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(peak, now + 0.14);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.05);
      } catch (_) {
        // Ignore audio errors on restricted devices.
      }
    }
  }

  /**
   * Procedural 2D Canvas renderer for the layered Glacier Alembic frozen world.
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
      const horizonY = h * CONFIG.HORIZON_RATIO;
      const flash = world.lightning.flash;
      const camX = world.camera.x;
      const camY = world.camera.y;

      // 1. Sky & Celestial Bodies
      this._drawSky(ctx, w, h, horizonY, flash);
      this._drawStars(ctx, w, h, world.stars, t, camX, camY, flash);
      this._drawMoon(ctx, w, h, t, camX, camY, flash);
      this._drawAurora(ctx, w, h, horizonY, t, camX, flash);
      this._drawStormClouds(ctx, w, h, world.clouds, t, camX, flash);

      // 2. Distant Atmospheric Lightning Bolts (behind mountain peaks)
      if (world.lightning.boltAlpha > 0.01 && world.lightning.bolts.length > 0) {
        this._drawLightningBolts(ctx, w, h, world.lightning, camX * 0.25);
      }

      // 3. Multi-layer Snow-Capped Mountains with Aerial Haze
      this._drawMountainRange(
        ctx, w, h, horizonY - h * 0.015, world.mountains.far,
        CONFIG.COLORS.ridgeFarShadow, CONFIG.COLORS.ridgeFarLight,
        camX * 0.18, camY * 0.12, flash, 0.25
      );
      this._drawHazeBand(ctx, w, horizonY - h * 0.12, h * 0.16, 0.18 + flash * 0.14);

      this._drawMountainRange(
        ctx, w, h, horizonY + h * 0.004, world.mountains.mid,
        CONFIG.COLORS.ridgeMidShadow, CONFIG.COLORS.ridgeMidLight,
        camX * 0.34, camY * 0.2, flash, 0.55
      );
      this._drawHazeBand(ctx, w, horizonY - h * 0.08, h * 0.12, 0.22 + flash * 0.16);

      this._drawMountainRange(
        ctx, w, h, horizonY + h * 0.016, world.mountains.near,
        CONFIG.COLORS.ridgeNearShadow, CONFIG.COLORS.ridgeNearLight,
        camX * 0.5, camY * 0.26, flash, 0.85
      );

      // 4. Midground Glaciers & Crystalline Spires
      this._drawGlaciers(ctx, w, h, horizonY, world.glaciers, t, camX * 0.65, flash);

      // 5. Volumetric Moon/Cavern Light Shafts
      this._drawLightShafts(ctx, w, h, horizonY, t, camX * 0.4, flash);

      // 6. Far Snowfall Layer
      this._drawSnowLayer(ctx, w, h, world.snowFar, camX * 0.25, t, false);

      // 7. Reflective Frozen Lake & Surface Details
      this._drawFrozenLake(ctx, w, h, horizonY, world, state, t, camX, flash);

      // 7a. Deep Blueglass Crevasses & Narrow Ice Bridges
      if (world.levelCrevasses && world.levelCrevasses.length > 0) {
        this._drawCrevassesAndBridges(ctx, w, h, world.levelCrevasses, world.levelBridges || [], flash);
      }

      // 7b. Snow Paths winding across the frozen lake
      if (state !== GameState.TITLE) {
        this._drawSnowPaths(ctx, w, h, horizonY);
      }

      // 7c. Slow Rotating Spotlight Detection Cones
      if (world.spotlight && state !== GameState.TITLE) {
        this._drawSpotlight(ctx, w, h, world.spotlight);
      }
      if (world.levelSpotlights && world.levelSpotlights.length > 0 && state !== GameState.TITLE) {
        for (let i = 0; i < world.levelSpotlights.length; i++) {
          this._drawSpotlight(ctx, w, h, world.levelSpotlights[i]);
        }
      }
      // Snow cornices & hidden glowing trails
      if (world.levelCornices && world.levelCornices.length > 0) {
        this._drawCornices(ctx, w, horizonY, world.levelCornices, flash);
      }
      if (world.levelHiddenPaths && world.levelHiddenPaths.length > 0) {
        this._drawHiddenPaths(ctx, w, h, world.levelHiddenPaths, world.player, world.icePulses);
      }

      // 8. Drifting Frost Mist Banks
      this._drawMistBanks(ctx, w, h, horizonY, world.mistBanks, t, camX * 0.5, flash);

      // 8b. Level Ice Pillars, Ice Rocks, Vapour Vents, Guardians & Collectible Frost Shards
      if (world.levelRocks && world.levelRocks.length > 0) {
        this._drawIceRocks(ctx, w, h, world.levelRocks, flash);
      }
      if (world.levelVents && world.levelVents.length > 0) {
        this._drawVapourVents(ctx, w, h, world.levelVents, t);
      }
      if (world.vaporBursts && world.vaporBursts.length > 0) {
        this._drawVaporBursts(ctx, world.vaporBursts);
      }
      if (world.levelAssemblies && world.levelAssemblies.length > 0) {
        this._drawAlembicAssemblies(ctx, w, h, horizonY, world.levelAssemblies, world.player, t, camX * 0.72);
      }
      if (world.levelPillars && world.levelPillars.length > 0) {
        this._drawLevelPillars(ctx, w, h, world.levelPillars, flash);
      }
      if (world.levelMovingBlocks && world.levelMovingBlocks.length > 0) {
        this._drawMovingBlocks(ctx, w, h, world.levelMovingBlocks, flash);
      }
      if (world.levelWatchers && world.levelWatchers.length > 0) {
        this._drawIceWatchers(ctx, w, h, world.levelWatchers, t);
      }
      if (world.levelShards && world.levelShards.length > 0) {
        this._drawLevelShards(ctx, w, h, world.levelShards, t);
      }

      // 9 & 10. Y-sorted Centerpiece Dais & Player Character (depth feel)
      const daisBaseY = horizonY + (h - horizonY) * 0.31;
      const showPlayer = state === GameState.PLAYING || state === GameState.PAUSED;
      if (showPlayer && world.player && world.player.y < daisBaseY) {
        this._drawPlayer(ctx, world.player, horizonY, t, flash);
        this._drawAlembicAltar(ctx, w, h, horizonY, world, t, camX * 0.72, flash);
      } else {
        this._drawAlembicAltar(ctx, w, h, horizonY, world, t, camX * 0.72, flash);
        if (showPlayer && world.player) {
          this._drawPlayer(ctx, world.player, horizonY, t, flash);
        }
      }

      // 10b. Active Ice Pulse shockwave rings
      if (world.icePulses && world.icePulses.length > 0) {
        this._drawIcePulses(ctx, world.icePulses);
      }

      // 10c. Alembic Interaction surge burst ring
      if (world.interactBurst > 0.01) {
        const bx = w * 0.5 + camX * 0.72;
        const by = horizonY + (h - horizonY) * 0.31 - 56;
        const br = 68 + (1 - world.interactBurst) * 140;
        ctx.save();
        ctx.strokeStyle = `rgba(255, 222, 146, ${(world.interactBurst * 0.85).toFixed(3)})`;
        ctx.lineWidth = 4 * world.interactBurst;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 11. Midground Snow & Luminous Aurora Motes
      this._drawSnowLayer(ctx, w, h, world.snowMid, camX * 0.6, t, false);
      this._drawMotes(ctx, w, h, world.motes, t, camX * 0.75);

      // 12. Foreground Framing Ice Cavern Arch, Icicles & Stalagmites
      this._drawIceCavern(ctx, w, h, world, t, camX * 1.15, camY * 0.55, flash);

      // 13. Near Bokeh Snowfall Layer
      this._drawSnowLayer(ctx, w, h, world.snowNear, camX * 1.35, t, true);

      // 14. Post Atmosphere (Snowstorm Visibility Veil, Lightning Flash & Vignette)
      if (world.stormIntensity > 0.02) {
        ctx.fillStyle = `rgba(182, 224, 245, ${(world.stormIntensity * 0.34).toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);
      }
      this._drawAtmospherePost(ctx, w, h, flash);
    }

    _drawSky(ctx, w, h, horizonY, flash) {
      const grad = ctx.createLinearGradient(0, 0, 0, horizonY);
      grad.addColorStop(0, CONFIG.COLORS.skyTop);
      grad.addColorStop(0.45, CONFIG.COLORS.skyMid);
      grad.addColorStop(0.82, CONFIG.COLORS.skyLow);
      grad.addColorStop(1, CONFIG.COLORS.skyHorizon);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, horizonY + 8);

      if (flash > 0.01) {
        const fGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
        fGrad.addColorStop(0, `rgba(170, 228, 255, ${(flash * 0.42).toFixed(3)})`);
        fGrad.addColorStop(0.65, `rgba(114, 210, 255, ${(flash * 0.28).toFixed(3)})`);
        fGrad.addColorStop(1, `rgba(180, 240, 255, ${(flash * 0.14).toFixed(3)})`);
        ctx.fillStyle = fGrad;
        ctx.fillRect(0, 0, w, horizonY + 8);
      }
    }

    _drawStars(ctx, w, h, stars, t, camX, camY, flash) {
      ctx.save();
      const dim = clamp(1 - flash * 0.55, 0.35, 1);
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const sx = s.x * w + camX * 0.06;
        const sy = s.y * h * 0.52 + camY * 0.04;
        const alpha = (0.2 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.twinkleSpeed + s.phase))) * dim;
        ctx.fillStyle = `rgba(${s.r}, ${s.g}, ${s.b}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawMoon(ctx, w, h, t, camX, camY, flash) {
      const mx = w * 0.72 + camX * 0.08;
      const my = h * 0.19 + camY * 0.06;
      const r = clamp(Math.min(w, h) * 0.056, 28, 52);

      ctx.save();
      // Wide atmospheric halo
      const pulse = 1 + Math.sin(t * 0.7) * 0.03 + flash * 0.18;
      const halo = ctx.createRadialGradient(mx, my, r * 0.6, mx, my, r * 5.2 * pulse);
      halo.addColorStop(0, 'rgba(220, 248, 255, 0.42)');
      halo.addColorStop(0.28, 'rgba(114, 220, 255, 0.16)');
      halo.addColorStop(0.6, 'rgba(56, 140, 200, 0.06)');
      halo.addColorStop(1, 'rgba(10, 30, 52, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(mx, my, r * 5.2 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Moon disc
      const disc = ctx.createRadialGradient(mx - r * 0.25, my - r * 0.25, r * 0.15, mx, my, r);
      disc.addColorStop(0, CONFIG.COLORS.moonCore);
      disc.addColorStop(0.72, '#d8f1fc');
      disc.addColorStop(1, CONFIG.COLORS.moonShade);
      ctx.fillStyle = disc;
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      ctx.fill();

      // Soft lunar maria shading
      ctx.fillStyle = 'rgba(118, 165, 198, 0.24)';
      ctx.beginPath();
      ctx.arc(mx + r * 0.22, my - r * 0.12, r * 0.26, 0, Math.PI * 2);
      ctx.arc(mx - r * 0.24, my + r * 0.22, r * 0.18, 0, Math.PI * 2);
      ctx.arc(mx + r * 0.08, my + r * 0.34, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _drawAurora(ctx, w, h, horizonY, t, camX, flash) {
      ctx.save();
      const ribbons = [
        { base: h * 0.19, amp: h * 0.048, curtain: h * 0.14, speed: 0.38, phase: 0.2, c1: 'rgba(79, 240, 216, 0.16)', c2: 'rgba(84, 200, 255, 0.0)' },
        { base: h * 0.26, amp: h * 0.04, curtain: h * 0.12, speed: 0.27, phase: 2.3, c1: 'rgba(92, 224, 255, 0.14)', c2: 'rgba(156, 124, 255, 0.0)' },
        { base: h * 0.31, amp: h * 0.032, curtain: h * 0.10, speed: 0.44, phase: 4.1, c1: 'rgba(128, 255, 212, 0.11)', c2: 'rgba(72, 160, 220, 0.0)' },
      ];
      const boost = 1 + flash * 0.35;

      for (let b = 0; b < ribbons.length; b++) {
        const rb = ribbons[b];
        const steps = 20;
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const x = (i / steps) * (w + 160) - 80 + camX * 0.1;
          const wave = Math.sin(i * 0.48 + t * rb.speed + rb.phase) * rb.amp +
                       Math.cos(i * 0.9 - t * rb.speed * 0.7) * (rb.amp * 0.32);
          if (i === 0) ctx.moveTo(x, rb.base + wave);
          else ctx.lineTo(x, rb.base + wave);
        }
        for (let i = steps; i >= 0; i--) {
          const x = (i / steps) * (w + 160) - 80 + camX * 0.1;
          const wave = Math.sin(i * 0.48 + t * rb.speed + rb.phase) * rb.amp +
                       Math.cos(i * 0.9 - t * rb.speed * 0.7) * (rb.amp * 0.32);
          const heightMod = 0.75 + 0.35 * Math.sin(i * 0.75 + t * 0.6 + rb.phase);
          ctx.lineTo(x, Math.min(horizonY, rb.base + wave + rb.curtain * heightMod * boost));
        }
        ctx.closePath();

        const grad = ctx.createLinearGradient(0, rb.base - rb.amp, 0, rb.base + rb.curtain * 1.2);
        grad.addColorStop(0, rb.c2);
        grad.addColorStop(0.35, rb.c1);
        grad.addColorStop(0.75, 'rgba(79, 240, 216, 0.05)');
        grad.addColorStop(1, rb.c2);
        ctx.fillStyle = grad;
        ctx.fill();
      }
      ctx.restore();
    }

    _drawStormClouds(ctx, w, h, clouds, t, camX, flash) {
      ctx.save();
      for (let i = 0; i < clouds.length; i++) {
        const c = clouds[i];
        const cx = ((c.x + t * c.speed) % 1.3 - 0.15) * w + camX * 0.14;
        const cy = c.y * h;
        const rx = c.w * w;
        const ry = c.h * h;

        const grad = ctx.createRadialGradient(cx, cy, rx * 0.05, cx, cy, rx);
        const litAlpha = c.alpha + flash * 0.16;
        if (flash > 0.08) {
          grad.addColorStop(0, `rgba(175, 228, 255, ${litAlpha.toFixed(3)})`);
        } else {
          grad.addColorStop(0, `rgba(22, 52, 82, ${c.alpha.toFixed(3)})`);
        }
        grad.addColorStop(1, 'rgba(8, 24, 44, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawLightningBolts(ctx, w, h, lightning, offsetX) {
      const alpha = lightning.boltAlpha;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Origin sky bloom at top of strike
      const originX = lightning.originX * w + offsetX;
      const originY = lightning.originY * h;
      const bloom = ctx.createRadialGradient(originX, originY, 4, originX, originY, w * 0.28);
      bloom.addColorStop(0, `rgba(218, 248, 255, ${(alpha * 0.65).toFixed(3)})`);
      bloom.addColorStop(0.35, `rgba(92, 214, 255, ${(alpha * 0.26).toFixed(3)})`);
      bloom.addColorStop(1, 'rgba(40, 120, 190, 0)');
      ctx.fillStyle = bloom;
      ctx.beginPath();
      ctx.arc(originX, originY, w * 0.28, 0, Math.PI * 2);
      ctx.fill();

      for (let b = 0; b < lightning.bolts.length; b++) {
        const seg = lightning.bolts[b];
        const pts = seg.points;
        if (!pts || pts.length < 2) continue;

        ctx.beginPath();
        ctx.moveTo(pts[0].x * w + offsetX, pts[0].y * h);
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i].x * w + offsetX, pts[i].y * h);
        }

        // Outer cyan glow pass
        ctx.strokeStyle = `rgba(110, 224, 255, ${(alpha * (seg.main ? 0.58 : 0.34)).toFixed(3)})`;
        ctx.lineWidth = seg.main ? 8 : 3.5;
        ctx.stroke();

        // Crisp electric core pass
        ctx.strokeStyle = `rgba(240, 252, 255, ${(alpha * (seg.main ? 0.98 : 0.72)).toFixed(3)})`;
        ctx.lineWidth = seg.main ? 2.4 : 1.1;
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawMountainRange(ctx, w, h, baseY, peaks, shadowColor, lightColor, offsetX, offsetY, flash, snowStrength) {
      ctx.save();
      const pad = 120;
      const span = w + pad * 2;
      const yShift = offsetY;

      // Shadowed main mountain silhouette
      ctx.beginPath();
      ctx.moveTo(-pad + offsetX, h);
      for (let i = 0; i < peaks.length; i++) {
        const p = peaks[i];
        const px = -pad + p.t * span + offsetX;
        const py = baseY - p.height * h + yShift;
        ctx.lineTo(px, py);
      }
      ctx.lineTo(w + pad + offsetX, h);
      ctx.closePath();
      ctx.fillStyle = shadowColor;
      ctx.fill();

      // Moonlit / storm-lit right facets & snow caps
      for (let i = 0; i < peaks.length - 1; i++) {
        const p0 = peaks[i];
        const p1 = peaks[i + 1];
        const x0 = -pad + p0.t * span + offsetX;
        const y0 = baseY - p0.height * h + yShift;
        const x1 = -pad + p1.t * span + offsetX;
        const y1 = baseY - p1.height * h + yShift;

        // Higher peak casts lit facet towards the moon on the right
        if (p0.height > p1.height) {
          const midX = x0 + (x1 - x0) * (0.48 + p0.ridgeSkew);
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.lineTo(midX, baseY + yShift + 12);
          ctx.closePath();

          const litGrad = ctx.createLinearGradient(x0, y0, x1, baseY + yShift);
          litGrad.addColorStop(0, lightColor);
          litGrad.addColorStop(1, shadowColor);
          ctx.fillStyle = litGrad;
          ctx.fill();

          // Snow cap on upper lit face
          const capY = lerp(y0, y1, p0.snowLine);
          const capX = lerp(x0, x1, p0.snowLine);
          const capInnerX = lerp(x0, midX, p0.snowLine * 0.9);
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(capX, capY);
          ctx.lineTo(capInnerX, capY + 10);
          ctx.closePath();
          const capAlpha = clamp(snowStrength * 0.65 + flash * 0.25, 0.15, 0.92);
          ctx.fillStyle = `rgba(215, 243, 255, ${capAlpha.toFixed(3)})`;
          ctx.fill();
        } else if (p1.height > p0.height) {
          // Subtle backlit left edge snow rim
          const capX = lerp(x1, x0, 0.24);
          const capY = lerp(y1, y0, 0.24);
          ctx.strokeStyle = `rgba(170, 224, 248, ${(snowStrength * 0.34 + flash * 0.3).toFixed(3)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(capX, capY);
          ctx.stroke();
        }
      }

      // Subtle lightning rim outline across crest
      if (flash > 0.08) {
        ctx.beginPath();
        for (let i = 0; i < peaks.length; i++) {
          const p = peaks[i];
          const px = -pad + p.t * span + offsetX;
          const py = baseY - p.height * h + yShift;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = `rgba(215, 248, 255, ${(flash * 0.55).toFixed(3)})`;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawHazeBand(ctx, w, y, height, alpha) {
      const grad = ctx.createLinearGradient(0, y, 0, y + height);
      grad.addColorStop(0, 'rgba(30, 74, 108, 0)');
      grad.addColorStop(0.55, `rgba(108, 182, 218, ${alpha.toFixed(3)})`);
      grad.addColorStop(1, 'rgba(20, 56, 86, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, y, w, height);
    }

    _drawGlaciers(ctx, w, h, horizonY, glaciers, t, offsetX, flash) {
      ctx.save();
      for (let i = 0; i < glaciers.length; i++) {
        const g = glaciers[i];
        const baseX = g.x * w + offsetX;
        const baseY = horizonY + 8;
        const gw = g.w * w;
        const gh = g.h * h;
        const apexX = baseX + g.tilt * w * 0.35;
        const apexY = baseY - gh;

        const leftX = baseX - gw * 0.55;
        const rightX = baseX + gw * 0.55;
        const midX = lerp(leftX, rightX, g.facetSplit);
        const shoulderY = lerp(apexY, baseY, g.ridgeY);

        // Dark subsurface teal facet
        const darkGrad = ctx.createLinearGradient(apexX, apexY, baseX, baseY);
        darkGrad.addColorStop(0, CONFIG.COLORS.glacierLight);
        darkGrad.addColorStop(0.42, CONFIG.COLORS.glacierMid);
        darkGrad.addColorStop(1, CONFIG.COLORS.glacierDark);

        ctx.beginPath();
        ctx.moveTo(apexX, apexY);
        ctx.lineTo(rightX, baseY);
        ctx.lineTo(leftX, baseY);
        ctx.closePath();
        ctx.fillStyle = darkGrad;
        ctx.fill();

        // Translucent sunlit crystal face
        const shimmer = 0.08 * Math.sin(t * 1.1 + g.shimmerPhase) + flash * 0.25;
        const lightGrad = ctx.createLinearGradient(apexX, apexY, midX, baseY);
        lightGrad.addColorStop(0, `rgba(205, 248, 255, ${(0.78 + shimmer * 0.5).toFixed(3)})`);
        lightGrad.addColorStop(0.45, `rgba(88, 198, 232, ${(0.58 + shimmer * 0.5).toFixed(3)})`);
        lightGrad.addColorStop(1, 'rgba(20, 74, 112, 0.72)');

        ctx.beginPath();
        ctx.moveTo(apexX, apexY);
        if (g.side < 0) {
          ctx.lineTo(rightX, baseY);
          ctx.lineTo(midX, baseY);
          ctx.lineTo(lerp(apexX, midX, 0.35), shoulderY);
        } else {
          ctx.lineTo(leftX, baseY);
          ctx.lineTo(midX, baseY);
          ctx.lineTo(lerp(apexX, midX, 0.35), shoulderY);
        }
        ctx.closePath();
        ctx.fillStyle = lightGrad;
        ctx.fill();

        // Internal crystalline fracture line
        ctx.strokeStyle = `rgba(217, 250, 255, ${(0.35 + flash * 0.4).toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(apexX, apexY);
        ctx.lineTo(lerp(apexX, midX, 0.35), shoulderY);
        ctx.lineTo(midX, baseY);
        ctx.stroke();

        // Bright beveled outer edge
        ctx.strokeStyle = `rgba(210, 248, 255, ${(0.48 + flash * 0.42).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(apexX, apexY);
        ctx.lineTo(g.side < 0 ? rightX : leftX, baseY);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawLightShafts(ctx, w, h, horizonY, t, offsetX, flash) {
      ctx.save();
      const originX = w * 0.68 + offsetX;
      const originY = 0;
      const shafts = [
        { targetX: w * 0.34, width: w * 0.14, alpha: 0.055, speed: 0.35, phase: 0 },
        { targetX: w * 0.50, width: w * 0.18, alpha: 0.075, speed: 0.25, phase: 1.9 },
        { targetX: w * 0.63, width: w * 0.11, alpha: 0.045, speed: 0.42, phase: 3.4 },
      ];

      for (let i = 0; i < shafts.length; i++) {
        const s = shafts[i];
        const sway = Math.sin(t * s.speed + s.phase) * 28;
        const a = s.alpha * (0.85 + 0.25 * Math.sin(t * 0.6 + s.phase)) + flash * 0.06;
        const tx = s.targetX + sway + offsetX * 0.4;

        const grad = ctx.createLinearGradient(originX, originY, tx, horizonY + 80);
        grad.addColorStop(0, `rgba(180, 238, 255, ${(a * 1.1).toFixed(3)})`);
        grad.addColorStop(0.65, `rgba(114, 220, 255, ${(a * 0.45).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(114, 220, 255, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(originX - s.width * 0.22, originY);
        ctx.lineTo(originX + s.width * 0.22, originY);
        ctx.lineTo(tx + s.width * 0.68, horizonY + 90);
        ctx.lineTo(tx - s.width * 0.52, horizonY + 90);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    _drawFrozenLake(ctx, w, h, horizonY, world, state, t, camX, flash) {
      const lakeH = h - horizonY;
      ctx.save();

      // Base translucent glacial lake gradient
      const lakeGrad = ctx.createLinearGradient(0, horizonY, 0, h);
      lakeGrad.addColorStop(0, CONFIG.COLORS.lakeTop);
      lakeGrad.addColorStop(0.35, CONFIG.COLORS.lakeMid);
      lakeGrad.addColorStop(1, CONFIG.COLORS.lakeDeep);
      ctx.fillStyle = lakeGrad;
      ctx.fillRect(0, horizonY, w, lakeH);

      // Clip interior ice effects to lake surface
      ctx.beginPath();
      ctx.rect(0, horizonY, w, lakeH);
      ctx.clip();

      // Reflected aurora wash on the frozen ice
      const auroraReflX = w * 0.5 + Math.sin(t * 0.35) * w * 0.14 + camX * 0.15;
      const auroraRefl = ctx.createRadialGradient(auroraReflX, horizonY + lakeH * 0.25, 10, auroraReflX, horizonY + lakeH * 0.32, w * 0.48);
      auroraRefl.addColorStop(0, `rgba(79, 240, 216, ${(0.16 + flash * 0.14).toFixed(3)})`);
      auroraRefl.addColorStop(0.55, `rgba(72, 180, 240, ${(0.08 + flash * 0.1).toFixed(3)})`);
      auroraRefl.addColorStop(1, 'rgba(8, 28, 48, 0)');
      ctx.fillStyle = auroraRefl;
      ctx.fillRect(0, horizonY, w, lakeH);

      // Reflected moon shimmer path
      const moonX = w * 0.72 + camX * 0.12;
      const moonPath = ctx.createLinearGradient(moonX, horizonY, moonX, h);
      moonPath.addColorStop(0, `rgba(218, 248, 255, ${(0.24 + flash * 0.2).toFixed(3)})`);
      moonPath.addColorStop(0.5, 'rgba(130, 216, 250, 0.08)');
      moonPath.addColorStop(1, 'rgba(12, 40, 66, 0)');
      ctx.fillStyle = moonPath;
      ctx.beginPath();
      ctx.moveTo(moonX - w * 0.03, horizonY);
      ctx.lineTo(moonX + w * 0.03, horizonY);
      ctx.lineTo(moonX + w * 0.14, h);
      ctx.lineTo(moonX - w * 0.14, h);
      ctx.closePath();
      ctx.fill();

      // Horizontal ice shimmer bands
      for (let i = 0; i < 8; i++) {
        const yRatio = (i + 0.5) / 8;
        const sy = horizonY + Math.pow(yRatio, 1.35) * lakeH;
        const wave = Math.sin(t * 1.4 + i * 1.3) * 26;
        const rw = w * (0.04 + yRatio * 0.08);
        ctx.fillStyle = `rgba(220, 248, 255, ${(0.06 + 0.04 * Math.sin(t * 2 + i)).toFixed(3)})`;
        ctx.fillRect(moonX + wave - rw * 0.5, sy, rw, 1.5 + yRatio * 2);
      }

      // Reflected alembic cyan & amber glow beneath dais
      const cx = w * 0.5 + camX * 0.72;
      const daisY = horizonY + lakeH * 0.31;
      const vesselRefl = ctx.createRadialGradient(cx, daisY + 42, 8, cx, daisY + 58, Math.min(w, h) * 0.24);
      vesselRefl.addColorStop(0, 'rgba(114, 228, 255, 0.34)');
      vesselRefl.addColorStop(0.45, 'rgba(232, 184, 109, 0.14)');
      vesselRefl.addColorStop(1, 'rgba(8, 28, 48, 0)');
      ctx.fillStyle = vesselRefl;
      ctx.beginPath();
      ctx.ellipse(cx, daisY + 56, Math.min(w, h) * 0.25, lakeH * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();

      // Reflected dynamic essence orb on ice surface
      if (state === GameState.PLAYING || state === GameState.PAUSED) {
        const ex = world.essence.x;
        const ey = world.essence.y >= horizonY
          ? Math.min(h - 12, world.essence.y + 18)
          : clamp(horizonY + (horizonY - world.essence.y) * 0.35 + 14, horizonY + 14, h - 18);
        const eRefl = ctx.createRadialGradient(ex, ey, 2, ex, ey, 80);
        eRefl.addColorStop(0, 'rgba(190, 246, 255, 0.26)');
        eRefl.addColorStop(0.5, 'rgba(232, 184, 109, 0.12)');
        eRefl.addColorStop(1, 'rgba(114, 228, 255, 0)');
        ctx.fillStyle = eRefl;
        ctx.beginPath();
        ctx.ellipse(ex, ey, 82, 26, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subsurface branching ice cracks
      for (let i = 0; i < world.lakeCracks.length; i++) {
        const crack = world.lakeCracks[i];
        const pts = crack.pts;
        ctx.beginPath();
        ctx.moveTo(pts[0].x * w + camX * 0.65, horizonY + pts[0].y * lakeH);
        for (let p = 1; p < pts.length; p++) {
          ctx.lineTo(pts[p].x * w + camX * 0.65, horizonY + pts[p].y * lakeH);
        }
        ctx.strokeStyle = `rgba(3, 14, 26, ${(crack.alpha * 0.85).toFixed(3)})`;
        ctx.lineWidth = crack.width + 1.2;
        ctx.stroke();

        ctx.strokeStyle = `rgba(196, 242, 255, ${(crack.alpha + flash * 0.22).toFixed(3)})`;
        ctx.lineWidth = crack.width;
        ctx.stroke();
      }

      // Twinkling frost surface glints
      for (let i = 0; i < world.lakeGlints.length; i++) {
        const g = world.lakeGlints[i];
        const pulse = Math.pow(0.5 + 0.5 * Math.sin(t * g.speed + g.phase), 6);
        if (pulse < 0.12) continue;
        const gx = g.x * w + camX * (0.45 + g.y * 0.45);
        const gy = horizonY + g.y * lakeH;
        ctx.fillStyle = `rgba(232, 252, 255, ${(pulse * 0.85).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(gx, gy, g.radius * (0.8 + pulse * 0.8), 0, Math.PI * 2);
        ctx.fill();
      }

      // Distant shoreline snow bank edge
      const shoreGrad = ctx.createLinearGradient(0, horizonY - 4, 0, horizonY + 14);
      shoreGrad.addColorStop(0, `rgba(205, 240, 255, ${(0.5 + flash * 0.35).toFixed(3)})`);
      shoreGrad.addColorStop(1, 'rgba(60, 140, 190, 0)');
      ctx.fillStyle = shoreGrad;
      ctx.fillRect(0, horizonY, w, 14);

      ctx.restore();
    }

    _drawMistBanks(ctx, w, h, horizonY, mistBanks, t, offsetX, flash) {
      ctx.save();
      const lakeH = h - horizonY;
      for (let i = 0; i < mistBanks.length; i++) {
        const m = mistBanks[i];
        const mx = ((m.x + t * m.speed) % 1.4 - 0.2) * w + offsetX;
        const my = horizonY + m.y * lakeH * 0.65;
        const rx = m.w * w;
        const ry = m.h * h;
        const alpha = m.alpha + flash * 0.08;
        const grad = ctx.createRadialGradient(mx, my, rx * 0.08, mx, my, rx);
        grad.addColorStop(0, `rgba(182, 232, 252, ${alpha.toFixed(3)})`);
        grad.addColorStop(1, 'rgba(114, 210, 245, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(mx, my, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawAlembicAltar(ctx, w, h, horizonY, world, t, offsetX, flash) {
      const cx = w * 0.5 + offsetX;
      const baseY = horizonY + (h - horizonY) * 0.31;
      const scale = clamp(Math.min(w, h) / 720, 0.62, 1.25);
      const bob = Math.sin(t * 1.6) * 3.5 * scale;
      const bulbY = baseY - 122 * scale + bob;
      const bulbR = 70 * scale;

      ctx.save();

      // Carved hexagonal glacial dais rising from the frozen lake
      const daisW = 132 * scale;
      const daisH = 26 * scale;
      const daisTopY = baseY - 6 * scale;

      // Dais contact glow on lake
      ctx.fillStyle = 'rgba(2, 10, 20, 0.5)';
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 18 * scale, daisW * 1.06, 20 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Dais front beveled rock-ice faces
      ctx.beginPath();
      ctx.moveTo(cx - daisW, daisTopY);
      ctx.lineTo(cx - daisW * 0.72, daisTopY + daisH + 6 * scale);
      ctx.lineTo(cx + daisW * 0.72, daisTopY + daisH + 6 * scale);
      ctx.lineTo(cx + daisW, daisTopY);
      ctx.closePath();
      const daisFront = ctx.createLinearGradient(0, daisTopY, 0, daisTopY + daisH + 6 * scale);
      daisFront.addColorStop(0, '#1e5b82');
      daisFront.addColorStop(1, '#092036');
      ctx.fillStyle = daisFront;
      ctx.fill();

      // Dais top glossy frost ellipse
      ctx.beginPath();
      ctx.ellipse(cx, daisTopY, daisW, 18 * scale, 0, 0, Math.PI * 2);
      const daisTopGrad = ctx.createLinearGradient(cx - daisW, daisTopY, cx + daisW, daisTopY);
      daisTopGrad.addColorStop(0, '#2a6f96');
      daisTopGrad.addColorStop(0.5, '#7ccfe8');
      daisTopGrad.addColorStop(1, '#26658b');
      ctx.fillStyle = daisTopGrad;
      ctx.fill();
      ctx.strokeStyle = `rgba(218, 250, 255, ${(0.55 + flash * 0.35).toFixed(3)})`;
      ctx.lineWidth = 1.6 * scale;
      ctx.stroke();

      // Warm ambient burner ember glow behind vessel tripod
      const emberPulse = 0.88 + 0.16 * Math.sin(t * 5.2) + 0.08 * Math.sin(t * 11.7);
      const ember = ctx.createRadialGradient(
        cx, baseY - 26 * scale, 3 * scale,
        cx, baseY - 26 * scale, 68 * scale * emberPulse
      );
      ember.addColorStop(0, 'rgba(255, 224, 152, 0.72)');
      ember.addColorStop(0.35, CONFIG.COLORS.emberGlow);
      ember.addColorStop(1, 'rgba(232, 140, 56, 0)');
      ctx.fillStyle = ember;
      ctx.beginPath();
      ctx.arc(cx, baseY - 26 * scale, 68 * scale * emberPulse, 0, Math.PI * 2);
      ctx.fill();

      // Soft cyan aura halo around the alembic bulb
      const aura = ctx.createRadialGradient(cx, bulbY, bulbR * 0.12, cx, bulbY, bulbR * 3.1);
      aura.addColorStop(0, 'rgba(128, 240, 255, 0.36)');
      aura.addColorStop(0.45, 'rgba(56, 175, 226, 0.14)');
      aura.addColorStop(1, 'rgba(10, 31, 54, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, bulbY, bulbR * 3.1, 0, Math.PI * 2);
      ctx.fill();

      // Catch basin on right side of dais with concentric ripples
      const basinX = cx + 104 * scale;
      const basinY = daisTopY - 2 * scale;
      ctx.fillStyle = 'rgba(12, 42, 68, 0.82)';
      ctx.strokeStyle = CONFIG.COLORS.brassGold;
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.ellipse(basinX, basinY, 22 * scale, 7 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      for (let i = 0; i < world.ripples.length; i++) {
        const rp = world.ripples[i];
        const a = (1 - rp.progress) * 0.7;
        ctx.strokeStyle = `rgba(170, 246, 255, ${a.toFixed(3)})`;
        ctx.lineWidth = 1.4 * scale;
        ctx.beginPath();
        ctx.ellipse(basinX, basinY, (4 + rp.progress * 17) * scale, (1.4 + rp.progress * 5.2) * scale, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Brass tripod legs
      ctx.strokeStyle = CONFIG.COLORS.brassGold;
      ctx.lineWidth = 4.2 * scale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 56 * scale, daisTopY + 2 * scale);
      ctx.lineTo(cx - 32 * scale, bulbY + bulbR * 0.84);
      ctx.moveTo(cx + 56 * scale, daisTopY + 2 * scale);
      ctx.lineTo(cx + 32 * scale, bulbY + bulbR * 0.84);
      ctx.moveTo(cx, daisTopY + 6 * scale);
      ctx.lineTo(cx, bulbY + bulbR * 0.92);
      ctx.stroke();

      // Burner flame crystal
      ctx.fillStyle = CONFIG.COLORS.emberCore;
      ctx.beginPath();
      ctx.moveTo(cx - 10 * scale, daisTopY - 2 * scale);
      ctx.quadraticCurveTo(cx, daisTopY - 34 * scale * emberPulse, cx + 10 * scale, daisTopY - 2 * scale);
      ctx.closePath();
      ctx.fill();

      // Pedestal brass ring
      ctx.fillStyle = CONFIG.COLORS.brassDark;
      ctx.strokeStyle = CONFIG.COLORS.brassBright;
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.ellipse(cx, bulbY + bulbR * 0.88, 38 * scale, 8 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glass swan-neck condensing spout curving over the catch basin
      ctx.strokeStyle = 'rgba(205, 246, 255, 0.66)';
      ctx.lineWidth = 9.5 * scale;
      ctx.beginPath();
      ctx.moveTo(cx, bulbY - bulbR - 44 * scale);
      ctx.bezierCurveTo(
        cx + 8 * scale, bulbY - bulbR - 98 * scale,
        cx + 104 * scale, bulbY - bulbR - 66 * scale,
        basinX, bulbY - 12 * scale
      );
      ctx.stroke();

      ctx.strokeStyle = 'rgba(114, 228, 255, 0.28)';
      ctx.lineWidth = 4.5 * scale;
      ctx.stroke();

      // Animated distilling droplet falling into catch basin
      const dropProgress = world.dropProgress;
      const dropY = bulbY - 8 * scale + dropProgress * (basinY - (bulbY - 8 * scale));
      ctx.fillStyle = `rgba(176, 248, 255, ${(1 - dropProgress * 0.4).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(basinX, dropY, 4.4 * scale * (1 - dropProgress * 0.25), 0, Math.PI * 2);
      ctx.fill();

      // Liquid clipped inside crystal alembic bulb
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, bulbY, bulbR - 3 * scale, 0, Math.PI * 2);
      ctx.clip();

      const liquidTop = bulbY + 4 * scale;
      const liquidGrad = ctx.createLinearGradient(0, liquidTop - 16 * scale, 0, bulbY + bulbR);
      liquidGrad.addColorStop(0, 'rgba(160, 248, 255, 0.9)');
      liquidGrad.addColorStop(0.5, 'rgba(56, 178, 228, 0.82)');
      liquidGrad.addColorStop(1, 'rgba(18, 66, 114, 0.94)');

      ctx.beginPath();
      ctx.moveTo(cx - bulbR, bulbY + bulbR);
      for (let x = -bulbR; x <= bulbR; x += 8) {
        const wave = Math.sin(x * 0.065 + t * 2.9) * 5 * scale;
        ctx.lineTo(cx + x, liquidTop + wave);
      }
      ctx.lineTo(cx + bulbR, bulbY + bulbR);
      ctx.closePath();
      ctx.fillStyle = liquidGrad;
      ctx.fill();

      // Rising luminescent condensation bubbles
      for (let i = 0; i < world.bubbles.length; i++) {
        const b = world.bubbles[i];
        const bx = cx + b.ox * bulbR * 0.72;
        const by = bulbY + bulbR * 0.86 - b.progress * bulbR * 1.18;
        ctx.fillStyle = `rgba(225, 252, 255, ${(b.alpha * (1 - b.progress * 0.45)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(bx, by, b.radius * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Crystal bulb shell
      const glassGrad = ctx.createRadialGradient(
        cx - bulbR * 0.3, bulbY - bulbR * 0.3, bulbR * 0.1,
        cx, bulbY, bulbR
      );
      glassGrad.addColorStop(0, 'rgba(240, 253, 255, 0.3)');
      glassGrad.addColorStop(0.68, 'rgba(114, 228, 255, 0.07)');
      glassGrad.addColorStop(1, 'rgba(217, 248, 255, 0.48)');
      ctx.fillStyle = glassGrad;
      ctx.beginPath();
      ctx.arc(cx, bulbY, bulbR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(222, 250, 255, 0.78)';
      ctx.lineWidth = 2.4 * scale;
      ctx.stroke();

      // Alembic brass collar & glass neck
      ctx.fillStyle = CONFIG.COLORS.brassGold;
      ctx.fillRect(cx - 18 * scale, bulbY - bulbR - 8 * scale, 36 * scale, 10 * scale);
      ctx.strokeStyle = 'rgba(222, 250, 255, 0.74)';
      ctx.lineWidth = 2 * scale;
      ctx.strokeRect(cx - 12 * scale, bulbY - bulbR - 44 * scale, 24 * scale, 36 * scale);

      // Gentle steam wisps rising from neck
      for (let i = 0; i < 3; i++) {
        const sp = ((t * 0.35 + i * 0.33) % 1);
        const sx = cx + Math.sin(t * 1.4 + i * 2.1) * 14 * scale * sp;
        const sy = bulbY - bulbR - 48 * scale - sp * 58 * scale;
        ctx.fillStyle = `rgba(210, 246, 255, ${((1 - sp) * 0.2).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, (6 + sp * 16) * scale, 0, Math.PI * 2);
        ctx.fill();
      }

      // Specular glass highlight arc
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 3.6 * scale;
      ctx.beginPath();
      ctx.arc(cx, bulbY, bulbR * 0.78, Math.PI * 1.08, Math.PI * 1.48);
      ctx.stroke();

      ctx.restore();
    }

    _drawPlayer(ctx, player, horizonY, t, flash) {
      const px = player.x;
      const py = player.y;
      const facing = player.facing >= 0 ? 1 : -1;
      const crouch = clamp(player.crouch, 0, 1);
      const speed = Math.hypot(player.vx, player.vy);
      const isMoving = speed > 14;
      const isRun = player.stance === 'RUN';
      const isStealth = player.stance === 'STEALTH';
      const phase = player.animPhase;
      const s = 1.0;

      ctx.save();

      // Footstep frost prints fading behind the player on the ice
      for (let i = 0; i < player.footsteps.length; i++) {
        const fp = player.footsteps[i];
        const a = clamp(fp.life, 0, 1) * (fp.stealth ? 0.16 : 0.34);
        ctx.fillStyle = `rgba(215, 246, 255, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(fp.x, fp.y, fp.radius * 1.4, fp.radius * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Dynamic ground contact shadow (wider in stealth, pulsing with stride)
      const shadowScaleX = (1.0 + crouch * 0.28 + (isRun ? 0.14 : 0)) * (1 + (isMoving ? Math.sin(phase * 2) * 0.08 : 0));
      const shadowAlpha = isStealth ? 0.56 : 0.44 + flash * 0.12;
      ctx.fillStyle = `rgba(2, 10, 22, ${shadowAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(px, py + 3, 21 * shadowScaleX, 7.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle translucent frozen-lake reflection silhouette directly below boots
      ctx.save();
      ctx.globalAlpha = isStealth ? 0.12 : 0.2;
      const reflGrad = ctx.createLinearGradient(px, py + 4, px, py + 48);
      reflGrad.addColorStop(0, 'rgba(114, 228, 255, 0.55)');
      reflGrad.addColorStop(1, 'rgba(14, 48, 82, 0)');
      ctx.fillStyle = reflGrad;
      ctx.beginPath();
      ctx.ellipse(px, py + 24, 13 * s, 21 * (1 - crouch * 0.25), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Subtle stealth shimmer ring around feet
      if (isStealth) {
        const ringAlpha = 0.22 + 0.1 * Math.sin(t * 3.5);
        ctx.strokeStyle = `rgba(98, 232, 224, ${ringAlpha.toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(px, py + 2, 26, 9, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Soft lantern light pool cast onto ice around player
      const lanternPulse = 0.92 + 0.08 * Math.sin(t * 5.2);
      const poolR = (isStealth ? 56 : 86) * lanternPulse;
      const poolGrad = ctx.createRadialGradient(px + facing * 12, py - 8, 2, px + facing * 10, py - 4, poolR);
      poolGrad.addColorStop(0, isStealth ? 'rgba(98, 232, 224, 0.14)' : 'rgba(128, 240, 255, 0.24)');
      poolGrad.addColorStop(1, 'rgba(56, 165, 216, 0)');
      ctx.fillStyle = poolGrad;
      ctx.beginPath();
      ctx.ellipse(px + facing * 10, py - 2, poolR, poolR * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();

      // Breath mist puffs rising in the cold air
      for (let i = 0; i < player.breathPuffs.length; i++) {
        const bp = player.breathPuffs[i];
        const a = clamp(bp.life, 0, 1) * 0.42;
        ctx.fillStyle = `rgba(224, 248, 255, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(bp.x, bp.y, bp.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Compute animation kinematics
      const bob = isMoving
        ? Math.abs(Math.sin(phase)) * (isRun ? -7.5 : isStealth ? -2.2 : -4.2)
        : Math.sin(t * 2.4) * 1.6;
      const crouchOffset = crouch * 13;
      const hipY = py - 22 + crouchOffset + bob;
      const shoulderY = hipY - 22 + crouch * 4;
      const headY = shoulderY - 12 + crouch * 2;
      const leanX = player.lean * facing;

      const strideAmp = !isMoving ? 0 : isRun ? 15 : isStealth ? 7 : 10.5;
      const liftAmp = !isMoving ? 0 : isRun ? 8 : isStealth ? 2.5 : 4.5;
      const legA = Math.sin(phase);
      const legB = Math.sin(phase + Math.PI);

      // Helper for drawing articulated leg & boot
      const drawLeg = (swing, back) => {
        const footX = px + swing * strideAmp * facing + (back ? -3 * facing : 3 * facing);
        const footY = py - Math.max(0, swing) * liftAmp;
        ctx.strokeStyle = back ? '#10243a' : '#1b3854';
        ctx.lineWidth = 7.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px + leanX * 0.2, hipY);
        ctx.lineTo(lerp(px, footX, 0.55) + facing * (isStealth ? 5 : 2), lerp(hipY, footY, 0.5));
        ctx.lineTo(footX, footY - 2);
        ctx.stroke();

        // Insulated boot
        ctx.fillStyle = back ? '#0a1929' : '#13283d';
        ctx.beginPath();
        ctx.ellipse(footX + facing * 3.5, footY - 2, 6.2, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(170, 232, 255, 0.35)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      };

      // Alpha dim slightly in stealth mode
      if (isStealth) ctx.globalAlpha = 0.86;

      // Flowing scarf trailing behind shoulders (multi-segment wave)
      const scarfAnchorX = px + leanX * 0.85 - facing * 4;
      const scarfAnchorY = shoulderY + 2;
      const scarfLen = isRun ? 38 : isMoving ? 30 : 22;
      ctx.beginPath();
      ctx.moveTo(scarfAnchorX, scarfAnchorY);
      const segs = 5;
      for (let i = 1; i <= segs; i++) {
        const r = i / segs;
        const sx = scarfAnchorX - facing * r * scarfLen;
        const flutter = Math.sin(t * (isRun ? 11 : 5) - r * 3.2) * (2.5 + r * (isRun ? 6 : 3.2));
        const sy = scarfAnchorY + r * (isStealth ? 8 : 5) + flutter;
        ctx.lineTo(sx, sy);
      }
      ctx.strokeStyle = '#3dcde3';
      ctx.lineWidth = 6.2;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.strokeStyle = '#bff6ff';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Back leg
      drawLeg(legB, true);

      // Back arm
      const armSwing = isMoving ? -legA * (isRun ? 12 : isStealth ? 3.5 : 8) : 0;
      ctx.strokeStyle = '#122940';
      ctx.lineWidth = 5.6;
      ctx.beginPath();
      ctx.moveTo(px + leanX * 0.7 - facing * 4, shoulderY + 2);
      ctx.lineTo(px + leanX * 0.4 + armSwing * facing - facing * 5, hipY - 2);
      ctx.stroke();

      // Sculpted hooded winter cloak / coat torso
      ctx.beginPath();
      ctx.moveTo(px + leanX * 0.9 - 10, shoulderY);
      ctx.lineTo(px + leanX * 0.9 + 10, shoulderY);
      ctx.quadraticCurveTo(
        px + leanX * 0.2 + facing * 13, hipY + 4,
        px - facing * 14, hipY + 12
      );
      ctx.lineTo(px + facing * 11, hipY + 11);
      ctx.quadraticCurveTo(
        px + leanX * 0.5 - facing * 12, shoulderY + 12,
        px + leanX * 0.9 - 10, shoulderY
      );
      ctx.closePath();

      const cloakGrad = ctx.createLinearGradient(px - 14, shoulderY, px + 14, hipY + 12);
      cloakGrad.addColorStop(0, '#234a6e');
      cloakGrad.addColorStop(0.55, '#132d48');
      cloakGrad.addColorStop(1, '#091829');
      ctx.fillStyle = cloakGrad;
      ctx.fill();
      ctx.strokeStyle = `rgba(148, 228, 255, ${(0.38 + flash * 0.35).toFixed(3)})`;
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Brass alchemical belt & buckle
      ctx.strokeStyle = CONFIG.COLORS.brassGold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px + leanX * 0.3 - 9, hipY - 4);
      ctx.lineTo(px + leanX * 0.3 + 9, hipY - 4);
      ctx.stroke();

      // Fur-trimmed shoulder cowl
      ctx.fillStyle = '#c8e9f5';
      ctx.beginPath();
      ctx.ellipse(px + leanX * 0.9, shoulderY + 2, 12.5, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Front leg
      drawLeg(legA, false);

      // Front arm + miniature glowing hip lantern
      const handX = px + leanX * 0.5 - armSwing * facing + facing * 9;
      const handY = hipY - 1 + (isStealth ? -3 : 0);
      ctx.strokeStyle = '#1f4466';
      ctx.lineWidth = 5.8;
      ctx.beginPath();
      ctx.moveTo(px + leanX * 0.8 + facing * 4, shoulderY + 3);
      ctx.lineTo(handX, handY);
      ctx.stroke();

      // Glove
      ctx.fillStyle = '#d7eef7';
      ctx.beginPath();
      ctx.arc(handX, handY, 3.3, 0, Math.PI * 2);
      ctx.fill();

      // Glowing alchemical lantern / flask dangling from hand
      const lx = handX + facing * 3;
      const ly = handY + 7;
      ctx.fillStyle = CONFIG.COLORS.brassGold;
      ctx.fillRect(lx - 2.6, ly - 5, 5.2, 2.4);
      const lGlow = ctx.createRadialGradient(lx, ly, 1, lx, ly, isStealth ? 9 : 15);
      lGlow.addColorStop(0, '#ffffff');
      lGlow.addColorStop(0.4, isStealth ? '#62e8e0' : '#72e4ff');
      lGlow.addColorStop(1, 'rgba(114, 228, 255, 0)');
      ctx.fillStyle = lGlow;
      ctx.beginPath();
      ctx.arc(lx, ly, isStealth ? 9 : 15, 0, Math.PI * 2);
      ctx.fill();

      // Hooded head
      const hx = px + leanX * 1.15;
      ctx.beginPath();
      ctx.arc(hx, headY, 10.5, 0, Math.PI * 2);
      ctx.fillStyle = '#142f4a';
      ctx.fill();
      ctx.strokeStyle = 'rgba(182, 236, 255, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Dark inner hood shadow & glowing alchemist eyes/visor
      ctx.fillStyle = '#071322';
      ctx.beginPath();
      ctx.arc(hx + facing * 3.2, headY + 0.5, 6.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isStealth ? '#62e8e0' : isRun ? '#ffd68c' : '#aef4ff';
      ctx.beginPath();
      ctx.arc(hx + facing * 5.6, headY - 0.5, 1.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawCornices(ctx, w, horizonY, cornices, flash) {
      ctx.save();
      for (let i = 0; i < cornices.length; i++) {
        const c = cornices[i];
        const cx = c.nx * w;
        const cw = c.w * w;
        ctx.fillStyle = flash > 0.1 ? '#eefaff' : '#cfeef9';
        ctx.beginPath();
        ctx.ellipse(cx, horizonY + 2, cw * 0.5, 11, 0, 0, Math.PI);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawHiddenPaths(ctx, w, h, paths, player, pulses) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 0; i < paths.length; i++) {
        const hp = paths[i];
        const x1 = hp.x1 * w;
        const y1 = hp.y1 * h;
        const x2 = hp.x2 * w;
        const y2 = hp.y2 * h;
        const mx = (x1 + x2) * 0.5;
        const my = (y1 + y2) * 0.5;
        const nearPlayer = player && Math.hypot(player.x - mx, player.y - my) < 140;
        const revealed = nearPlayer || (pulses && pulses.length > 0);
        ctx.strokeStyle = revealed ? 'rgba(130, 246, 255, 0.42)' : 'rgba(130, 224, 255, 0.08)';
        ctx.lineWidth = revealed ? 12 : 6;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawCrevassesAndBridges(ctx, w, h, crevasses, bridges, flash) {
      ctx.save();
      for (let i = 0; i < crevasses.length; i++) {
        const c = crevasses[i];
        const x = (c.nx - c.w * 0.5) * w;
        const cw = c.w * w;
        const y = c.topNy * h;
        const ch = (c.botNy - c.topNy) * h;

        const g = ctx.createLinearGradient(x, y, x + cw, y);
        g.addColorStop(0, '#07223a');
        g.addColorStop(0.5, '#01050c');
        g.addColorStop(1, '#07223a');
        ctx.fillStyle = g;
        ctx.fillRect(x, y, cw, ch);

        ctx.strokeStyle = `rgba(114, 228, 255, ${(0.55 + flash * 0.35).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, cw, ch);
      }

      for (let i = 0; i < bridges.length; i++) {
        const b = bridges[i];
        const bx = (b.nx - b.w * 0.5) * w;
        const bw = b.w * w;
        const by = (b.ny - b.h * 0.5) * h;
        const bh = b.h * h;

        const bg = ctx.createLinearGradient(bx, by, bx, by + bh);
        bg.addColorStop(0, '#8fe8ff');
        bg.addColorStop(0.5, '#3b9dc2');
        bg.addColorStop(1, '#1b5f82');
        ctx.fillStyle = bg;
        ctx.fillRect(bx, by, bw, bh);

        ctx.strokeStyle = '#dffaff';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, bw, bh);
      }
      ctx.restore();
    }

    _drawMovingBlocks(ctx, w, h, blocks, flash) {
      ctx.save();
      for (let i = 0; i < blocks.length; i++) {
        const mb = blocks[i];
        const r = mb.r;
        ctx.fillStyle = 'rgba(2, 10, 22, 0.45)';
        ctx.beginPath();
        ctx.ellipse(mb.x, mb.y + 6, r * 1.1, r * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();

        const g = ctx.createLinearGradient(mb.x - r, mb.y - r, mb.x + r, mb.y + r);
        g.addColorStop(0, '#d8f6ff');
        g.addColorStop(0.5, '#46a8cf');
        g.addColorStop(1, '#103554');
        ctx.fillStyle = g;
        ctx.fillRect(mb.x - r, mb.y - r * 0.85, r * 2, r * 1.7);
        ctx.strokeStyle = `rgba(220, 250, 255, ${(0.6 + flash * 0.3).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(mb.x - r, mb.y - r * 0.85, r * 2, r * 1.7);
      }
      ctx.restore();
    }

    _drawSnowPaths(ctx, w, h, horizonY) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(w * 0.14, h * 0.89);
      ctx.quadraticCurveTo(w * 0.28, h * 0.78, w * 0.50, horizonY + (h - horizonY) * 0.42);
      ctx.quadraticCurveTo(w * 0.72, h * 0.77, w * 0.82, h * 0.84);
      ctx.strokeStyle = 'rgba(205, 238, 255, 0.14)';
      ctx.lineWidth = 48;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(225, 248, 255, 0.22)';
      ctx.lineWidth = 24;
      ctx.stroke();
      ctx.restore();
    }

    _drawSpotlight(ctx, w, h, sp) {
      const ox = sp.originNx * w;
      const oy = sp.originNy * h;
      const len = Math.max(w, h) * sp.lengthRatio;
      const a1 = sp.angle - sp.halfAngle;
      const a2 = sp.angle + sp.halfAngle;

      ctx.save();
      const grad = ctx.createRadialGradient(ox, oy, 8, ox, oy, len);
      if (sp.alert) {
        grad.addColorStop(0, 'rgba(255, 110, 110, 0.52)');
        grad.addColorStop(0.65, 'rgba(255, 90, 90, 0.20)');
        grad.addColorStop(1, 'rgba(255, 70, 70, 0)');
      } else {
        grad.addColorStop(0, 'rgba(255, 232, 166, 0.34)');
        grad.addColorStop(0.55, 'rgba(130, 224, 255, 0.14)');
        grad.addColorStop(1, 'rgba(130, 224, 255, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.arc(ox, oy, len, a1, a2);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = sp.alert ? 'rgba(255, 120, 120, 0.6)' : 'rgba(255, 230, 165, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }

    _drawIceRocks(ctx, w, h, rocks, flash) {
      ctx.save();
      for (let i = 0; i < rocks.length; i++) {
        const rk = rocks[i];
        const rx = rk.nx * w;
        const ry = rk.ny * h;
        const r = rk.r;

        // Shadow
        ctx.fillStyle = 'rgba(2, 10, 22, 0.42)';
        ctx.beginPath();
        ctx.ellipse(rx, ry + r * 0.28, r * 1.15, r * 0.46, 0, 0, Math.PI * 2);
        ctx.fill();

        // Faceted ice rock body
        ctx.beginPath();
        ctx.moveTo(rx - r, ry + r * 0.2);
        ctx.lineTo(rx - r * 0.72, ry - r * 0.62);
        ctx.lineTo(rx + r * 0.08, ry - r * 0.92);
        ctx.lineTo(rx + r * 0.85, ry - r * 0.42);
        ctx.lineTo(rx + r, ry + r * 0.25);
        ctx.closePath();

        const g = ctx.createLinearGradient(rx, ry - r, rx, ry + r * 0.3);
        g.addColorStop(0, '#c8f0ff');
        g.addColorStop(0.5, '#3b7fa3');
        g.addColorStop(1, '#0e2842');
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = `rgba(218, 248, 255, ${(0.45 + flash * 0.3).toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawAlembicAssemblies(ctx, w, h, horizonY, assemblies, player, t, offsetX) {
      const altarX = w * 0.5 + offsetX;
      const altarY = horizonY + (h - horizonY) * 0.31 - 14;
      ctx.save();
      for (let i = 0; i < assemblies.length; i++) {
        const a = assemblies[i];
        const ax = a.nx * w;
        const ay = a.ny * h;
        const near = player && Math.hypot(player.x - ax, player.y - ay) <= 72;

        // Glowing conduit line to main Alembic Altar once connected
        if (a.state === 'PROCESSING' || a.state === 'READY') {
          ctx.strokeStyle = a.state === 'READY'
            ? 'rgba(114, 255, 224, 0.55)'
            : `rgba(232, 184, 109, ${(0.35 + 0.25 * Math.sin(t * 6)).toFixed(3)})`;
          ctx.lineWidth = a.state === 'READY' ? 3 : 2;
          ctx.beginPath();
          ctx.moveTo(ax, ay - 12);
          ctx.lineTo(altarX, altarY);
          ctx.stroke();
        }

        // Brass/glass assembly pedestal
        ctx.fillStyle = a.state === 'READY' ? '#1c6d7a' : '#13324d';
        ctx.strokeStyle = a.state === 'READY' ? '#72ffe0' : a.state === 'PROCESSING' ? '#ffd68c' : '#e8b86d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(ax, ay, 22, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Spinning internal condenser coil ring
        const r = 12;
        const pulse = a.state === 'PROCESSING' ? Math.sin(t * 9) * 2 : 0;
        ctx.fillStyle = a.state === 'READY' ? 'rgba(114, 255, 224, 0.72)' : a.state === 'PROCESSING' ? 'rgba(255, 214, 140, 0.75)' : 'rgba(114, 228, 255, 0.28)';
        ctx.beginPath();
        ctx.arc(ax, ay - 14, r + pulse * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Processing progress ring
        if (a.state === 'PROCESSING') {
          ctx.strokeStyle = '#72ffe0';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(ax, ay - 14, 18, -Math.PI * 0.5, -Math.PI * 0.5 + a.progress * Math.PI * 2);
          ctx.stroke();
        }

        // Interaction / status indicator dot above machine
        if (near || a.state !== 'IDLE') {
          ctx.fillStyle = a.state === 'READY' ? '#72ffe0' : a.state === 'PROCESSING' ? '#ffd68c' : '#ffffff';
          ctx.beginPath();
          ctx.arc(ax, ay - 36, near ? 5 : 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    _drawVaporBursts(ctx, bursts) {
      ctx.save();
      for (let i = 0; i < bursts.length; i++) {
        const b = bursts[i];
        const a = clamp(b.life, 0, 1);
        ctx.strokeStyle = `rgba(${b.rgb}, ${(a * 0.85).toFixed(3)})`;
        ctx.lineWidth = 2.6 * a;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = `rgba(${b.rgb}, ${(a * 0.32).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(b.x, b.y - (1 - a) * 28, 6 * a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawVapourVents(ctx, w, h, vents, t) {
      ctx.save();
      for (let i = 0; i < vents.length; i++) {
        const v = vents[i];
        const vx = v.nx * w;
        const vy = v.ny * h;

        // Dark vent crack in ice
        ctx.fillStyle = 'rgba(4, 22, 38, 0.7)';
        ctx.beginPath();
        ctx.ellipse(vx, vy, 16, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Rising vapour cloud puffs
        for (let p = 0; p < 4; p++) {
          const prog = (t * 0.38 + p * 0.25 + i * 0.17) % 1;
          const px = vx + Math.sin(t * 1.4 + p * 2.1 + i) * 14 * prog;
          const py = vy - prog * 54;
          const pr = 10 + prog * 26;
          const a = (1 - prog) * 0.24;
          const g = ctx.createRadialGradient(px, py, 2, px, py, pr);
          g.addColorStop(0, `rgba(205, 242, 255, ${a.toFixed(3)})`);
          g.addColorStop(1, 'rgba(130, 210, 245, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    _drawIceWatchers(ctx, w, h, watchers, t) {
      ctx.save();
      for (let i = 0; i < watchers.length; i++) {
        const gw = watchers[i];
        const stunned = gw.stunTimer > 0;
        const bob = Math.sin(t * 3 + i) * 4;
        const gx = gw.x;
        const gy = gw.y - 18 + bob;

        // Short detection range ring on ice
        if (!stunned) {
          ctx.fillStyle = gw.alert ? 'rgba(255, 80, 80, 0.18)' : 'rgba(114, 228, 255, 0.08)';
          ctx.strokeStyle = gw.alert ? 'rgba(255, 110, 110, 0.65)' : 'rgba(114, 228, 255, 0.35)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(gw.x, gw.y + 4, gw.detectRange, gw.detectRange * 0.42, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // Contact shadow
        ctx.fillStyle = 'rgba(2, 10, 22, 0.46)';
        ctx.beginPath();
        ctx.ellipse(gw.x, gw.y + 4, 16, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Floating crystalline guardian body
        ctx.beginPath();
        ctx.moveTo(gx, gy - 22);
        ctx.lineTo(gx + 15, gy);
        ctx.lineTo(gx, gy + 16);
        ctx.lineTo(gx - 15, gy);
        ctx.closePath();
        const bg = ctx.createLinearGradient(gx, gy - 22, gx, gy + 16);
        bg.addColorStop(0, stunned ? '#b0c8d8' : '#e0f8ff');
        bg.addColorStop(0.5, stunned ? '#4a6478' : '#2e88b8');
        bg.addColorStop(1, '#0b2238');
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.strokeStyle = stunned ? '#8fa8bc' : '#d8f6ff';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Glowing sensor eye tinted by AI state
        ctx.fillStyle = stunned ? '#88b4cc' : gw.aiState === 'CHASE' || gw.alert ? '#ff5555' : gw.aiState === 'SEARCH' ? '#ffa64d' : '#ffcf70';
        ctx.beginPath();
        ctx.arc(gx, gy - 2, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawLevelPillars(ctx, w, h, pillars, flash) {
      ctx.save();
      for (let i = 0; i < pillars.length; i++) {
        const p = pillars[i];
        const px = p.nx * w;
        const py = p.ny * h;
        const r = p.r;
        const ph = r * 2.3;

        // Contact shadow
        ctx.fillStyle = 'rgba(2, 10, 22, 0.45)';
        ctx.beginPath();
        ctx.ellipse(px, py + 4, r * 1.15, r * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();

        // Faceted ice pillar
        ctx.beginPath();
        ctx.moveTo(px - r * 0.9, py);
        ctx.lineTo(px - r * 0.5, py - ph * 0.85);
        ctx.lineTo(px, py - ph);
        ctx.lineTo(px + r * 0.6, py - ph * 0.78);
        ctx.lineTo(px + r * 0.9, py);
        ctx.closePath();

        const g = ctx.createLinearGradient(px, py - ph, px, py);
        g.addColorStop(0, '#c8f6ff');
        g.addColorStop(0.45, '#3b9cc2');
        g.addColorStop(1, '#0d2e4a');
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = `rgba(218, 250, 255, ${(0.5 + flash * 0.35).toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawLevelShards(ctx, w, h, shards, t) {
      ctx.save();
      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];
        if (s.collected) continue;
        const sx = s.nx * w;
        const sy = s.ny * h + Math.sin(t * 3.2 + i * 1.7) * 5;

        // Ground glow
        const glow = ctx.createRadialGradient(sx, s.ny * h + 4, 2, sx, s.ny * h + 4, 28);
        glow.addColorStop(0, 'rgba(114, 240, 255, 0.38)');
        glow.addColorStop(1, 'rgba(114, 240, 255, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.ellipse(sx, s.ny * h + 4, 28, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        // Floating crystal diamond
        ctx.beginPath();
        ctx.moveTo(sx, sy - 14);
        ctx.lineTo(sx + 8, sy);
        ctx.lineTo(sx, sy + 14);
        ctx.lineTo(sx - 8, sy);
        ctx.closePath();
        const sg = ctx.createLinearGradient(sx, sy - 14, sx, sy + 14);
        sg.addColorStop(0, '#ffffff');
        sg.addColorStop(0.5, '#72f0ff');
        sg.addColorStop(1, '#e8b86d');
        ctx.fillStyle = sg;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawIcePulses(ctx, pulses) {
      ctx.save();
      for (let i = 0; i < pulses.length; i++) {
        const p = pulses[i];
        const ratio = clamp(p.radius / p.maxRadius, 0, 1);
        const alpha = (1 - ratio) * 0.9;

        // Soft frost shockwave glow
        const grad = ctx.createRadialGradient(p.x, p.y, Math.max(1, p.radius - 26), p.x, p.y, p.radius + 8);
        grad.addColorStop(0, 'rgba(114, 228, 255, 0)');
        grad.addColorStop(0.65, `rgba(114, 228, 255, ${(alpha * 0.35).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(217, 248, 255, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius + 8, 0, Math.PI * 2);
        ctx.fill();

        // Crisp crystalline elliptical ice ring
        ctx.strokeStyle = `rgba(218, 250, 255, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 2.6 * (1 - ratio * 0.55);
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.radius, p.radius * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawEssence(ctx, essence, horizonY, t) {
      ctx.save();

      // Soft environmental illumination halo cast by orb
      const lightR = 115 + Math.sin(t * 4) * 10;
      const envGlow = ctx.createRadialGradient(essence.x, essence.y, 4, essence.x, essence.y, lightR);
      envGlow.addColorStop(0, 'rgba(170, 246, 255, 0.24)');
      envGlow.addColorStop(0.5, 'rgba(79, 224, 240, 0.08)');
      envGlow.addColorStop(1, 'rgba(79, 224, 240, 0)');
      ctx.fillStyle = envGlow;
      ctx.beginPath();
      ctx.arc(essence.x, essence.y, lightR, 0, Math.PI * 2);
      ctx.fill();

      // Glowing trail
      for (let i = 0; i < essence.trail.length; i++) {
        const pt = essence.trail[i];
        const ratio = (i + 1) / essence.trail.length;
        ctx.fillStyle = `rgba(114, 232, 255, ${(ratio * 0.36).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, ratio * 10.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Inner pulsing aurora-gold core
      const pulse = 1 + Math.sin(t * 6.5) * 0.12;
      const outerR = 26 * pulse;
      const grad = ctx.createRadialGradient(essence.x, essence.y, 2, essence.x, essence.y, outerR);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.32, '#b4f4ff');
      grad.addColorStop(0.68, 'rgba(232, 184, 109, 0.48)');
      grad.addColorStop(1, 'rgba(114, 228, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(essence.x, essence.y, outerR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(essence.x, essence.y, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawSnowLayer(ctx, w, h, flakes, offsetX, t, bokeh) {
      ctx.save();
      for (let i = 0; i < flakes.length; i++) {
        const p = flakes[i];
        const sway = Math.sin(t * p.swayFreq + p.phase) * p.swayAmp;
        const x = ((p.x + sway + offsetX / w) % 1 + 1) % 1 * w;
        const y = p.y * h;

        if (bokeh) {
          const grad = ctx.createRadialGradient(x, y, 0, x, y, p.radius * 2.1);
          grad.addColorStop(0, `rgba(235, 252, 255, ${(p.alpha * 0.85).toFixed(3)})`);
          grad.addColorStop(0.55, `rgba(180, 236, 255, ${(p.alpha * 0.25).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(180, 236, 255, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(x, y, p.radius * 2.1, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(222, 248, 255, ${p.alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    _drawMotes(ctx, w, h, motes, t, offsetX) {
      ctx.save();
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        const mx = m.x * w + Math.sin(t * m.driftFreq + m.phase) * 24 + offsetX;
        const my = m.y * h + Math.cos(t * m.driftFreq * 0.8 + m.phase) * 16;
        const pulse = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * m.pulseSpeed + m.phase));
        const r = m.radius * (0.8 + pulse * 0.6);

        const grad = ctx.createRadialGradient(mx, my, 0, mx, my, r * 3.2);
        grad.addColorStop(0, `rgba(${m.color}, ${(pulse * 0.72).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${m.color}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(mx, my, r * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawIceCavern(ctx, w, h, world, t, offsetX, offsetY, flash) {
      ctx.save();
      const rimAlpha = clamp(0.32 + flash * 0.45, 0.25, 0.9);

      // Upper framing ice cavern ceiling arch
      ctx.beginPath();
      ctx.moveTo(-80, -60);
      ctx.lineTo(w + 80, -60);
      ctx.lineTo(w + 80, h * 0.46 + offsetY);
      ctx.quadraticCurveTo(w * 0.92 + offsetX * 0.5, h * 0.16 + offsetY, w * 0.76 + offsetX * 0.3, h * 0.065 + offsetY);
      ctx.quadraticCurveTo(w * 0.5 + offsetX * 0.2, h * 0.015 + offsetY, w * 0.24 + offsetX * 0.3, h * 0.065 + offsetY);
      ctx.quadraticCurveTo(w * 0.08 + offsetX * 0.5, h * 0.16 + offsetY, -80, h * 0.46 + offsetY);
      ctx.closePath();

      const archGrad = ctx.createLinearGradient(0, 0, 0, h * 0.42);
      archGrad.addColorStop(0, CONFIG.COLORS.cavernDark);
      archGrad.addColorStop(0.65, '#09223a');
      archGrad.addColorStop(1, 'rgba(13, 46, 74, 0.9)');
      ctx.fillStyle = archGrad;
      ctx.fill();

      // Luminous inner cyan cavern rim highlight
      ctx.beginPath();
      ctx.moveTo(-80, h * 0.46 + offsetY);
      ctx.quadraticCurveTo(w * 0.08 + offsetX * 0.5, h * 0.16 + offsetY, w * 0.24 + offsetX * 0.3, h * 0.065 + offsetY);
      ctx.quadraticCurveTo(w * 0.5 + offsetX * 0.2, h * 0.015 + offsetY, w * 0.76 + offsetX * 0.3, h * 0.065 + offsetY);
      ctx.quadraticCurveTo(w * 0.92 + offsetX * 0.5, h * 0.16 + offsetY, w + 80, h * 0.46 + offsetY);
      ctx.strokeStyle = `rgba(118, 226, 255, ${rimAlpha.toFixed(3)})`;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Hanging icicles along the arch ceiling
      for (let i = 0; i < world.cavernIcicles.length; i++) {
        const ic = world.cavernIcicles[i];
        const ix = ic.x * w + offsetX * (0.35 + Math.abs(ic.x - 0.5) * 0.6);
        const topY = ic.archDrop * h * 0.85 + offsetY * 0.6 - 6;
        const tipY = topY + ic.length * h;
        const halfW = ic.width * w * 0.5;

        // Shadow side
        ctx.beginPath();
        ctx.moveTo(ix - halfW, topY);
        ctx.lineTo(ix + halfW, topY);
        ctx.lineTo(ix, tipY);
        ctx.closePath();
        const ig = ctx.createLinearGradient(ix, topY, ix, tipY);
        ig.addColorStop(0, '#0b2a46');
        ig.addColorStop(0.55, '#1d5b80');
        ig.addColorStop(1, 'rgba(180, 244, 255, 0.88)');
        ctx.fillStyle = ig;
        ctx.fill();

        // Translucent highlight edge
        ctx.strokeStyle = `rgba(200, 246, 255, ${(0.28 + 0.16 * Math.sin(t * 2 + ic.phase) + flash * 0.35).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ix - halfW * 0.5, topY + 4);
        ctx.lineTo(ix, tipY);
        ctx.stroke();

        // Occasional glistening ice drip glint
        if (ic.hasDrip) {
          const dp = (t * ic.dripSpeed + ic.phase) % 1;
          if (dp < 0.72) {
            const dy = tipY + dp * 64;
            ctx.fillStyle = `rgba(210, 250, 255, ${((1 - dp / 0.72) * 0.7).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(ix, dy, 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Foreground lower crystalline ice stalagmites framing corners
      for (let i = 0; i < world.cavernSpikes.length; i++) {
        const sp = world.cavernSpikes[i];
        const bx = sp.x * w + offsetX * 0.9;
        const bw = sp.w * w;
        const bh = sp.h * h;
        const apexX = bx + sp.skew * w;
        const apexY = h - bh + offsetY * 0.5;
        const leftX = bx - bw * 0.55;
        const rightX = bx + bw * 0.55;
        const midX = lerp(leftX, rightX, sp.split);

        // Dark silhouette face
        ctx.beginPath();
        ctx.moveTo(leftX, h + 16);
        ctx.lineTo(apexX, apexY);
        ctx.lineTo(rightX, h + 16);
        ctx.closePath();
        const sg = ctx.createLinearGradient(apexX, apexY, bx, h);
        sg.addColorStop(0, '#1f648a');
        sg.addColorStop(0.55, '#0b2842');
        sg.addColorStop(1, '#040f1c');
        ctx.fillStyle = sg;
        ctx.fill();

        // Translucent rim facet catching light
        ctx.beginPath();
        ctx.moveTo(apexX, apexY);
        ctx.lineTo(midX, h + 16);
        ctx.lineTo(sp.skew > 0 ? rightX : leftX, h + 16);
        ctx.closePath();
        ctx.fillStyle = `rgba(88, 200, 236, ${(0.22 + flash * 0.25).toFixed(3)})`;
        ctx.fill();

        ctx.strokeStyle = `rgba(195, 244, 255, ${(0.38 + flash * 0.35).toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(apexX, apexY);
        ctx.lineTo(sp.skew > 0 ? rightX : leftX, h + 16);
        ctx.stroke();
      }

      ctx.restore();
    }

    _drawAtmospherePost(ctx, w, h, flash) {
      if (flash > 0.02) {
        ctx.fillStyle = `rgba(210, 242, 255, ${(flash * 0.14).toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);
      }

      const vig = ctx.createRadialGradient(
        w * 0.5, h * 0.52, Math.min(w, h) * 0.28,
        w * 0.5, h * 0.5, Math.max(w, h) * 0.76
      );
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, 'rgba(2, 7, 15, 0.56)');
      ctx.fillStyle = vig;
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

      this.playerName = 'EXPLORER';
      this.bestScore = 0;
      this.hasSavedProfile = false;
      this.unlockedLevels = 1;
      this.achievements = new Set();
      this._loadProfile();
      this.score = 0;
      this.health = 100;
      this.objectives = new ObjectiveManager(LEVEL_DEFS[0].shards.length);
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
        levelCompleteScreen: document.getElementById('level-complete-screen'),
        victoryScreen: document.getElementById('victory-screen'),
        gameoverScreen: document.getElementById('gameover-screen'),
        levelSelectScreen: document.getElementById('level-select-screen'),
        instructionsScreen: document.getElementById('instructions-screen'),
        settingsScreen: document.getElementById('settings-screen'),
        scoreboardScreen: document.getElementById('scoreboard-screen'),
        scoreboardList: document.getElementById('scoreboard-list'),
        btnLevels: document.getElementById('btn-levels'),
        btnScoreboard: document.getElementById('btn-scoreboard'),
        btnSbBack: document.getElementById('btn-sb-back'),
        btnInstructions: document.getElementById('btn-instructions'),
        btnSettings: document.getElementById('btn-settings'),
        btnLsBack: document.getElementById('btn-ls-back'),
        btnInstBack: document.getElementById('btn-inst-back'),
        btnSetBack: document.getElementById('btn-set-back'),
        btnSetDebug: document.getElementById('btn-set-debug'),
        btnSetClear: document.getElementById('btn-set-clear'),
        btnLvl1: document.getElementById('btn-lvl-1'),
        btnLvl2: document.getElementById('btn-lvl-2'),
        btnLvl3: document.getElementById('btn-lvl-3'),
        btnLvl4: document.getElementById('btn-lvl-4'),
        btnLvl5: document.getElementById('btn-lvl-5'),
        lcEyebrow: document.getElementById('lc-eyebrow'),
        lcSubtitle: document.getElementById('lc-subtitle'),
        vicSubtitle: document.getElementById('vic-subtitle'),
        hudOverlay: document.getElementById('hud-overlay'),
        controlsHint: document.getElementById('controls-hint'),
        debugOverlay: document.getElementById('debug-overlay'),
        hudLevel: document.getElementById('hud-level'),
        hudPlayer: document.getElementById('hud-player'),
        hudHealth: document.getElementById('hud-health'),
        hudScore: document.getElementById('hud-score'),
        hudObjective: document.getElementById('hud-objective'),
        hudVapor: document.getElementById('hud-vapor'),
        hudAssemblies: document.getElementById('hud-assemblies'),
        hudPurity: document.getElementById('hud-purity'),
        hudTemp: document.getElementById('hud-temp'),
        hudDetect: document.getElementById('hud-detect'),
        hudAch: document.getElementById('hud-ach'),
        hudTime: document.getElementById('hud-time'),
        hudStance: document.getElementById('hud-stance'),
        hudPulse: document.getElementById('hud-pulse'),
        hudToast: document.getElementById('hud-toast'),
        muteLabel: document.getElementById('mute-label'),
        btnStart: document.getElementById('btn-start'),
        btnContinue: document.getElementById('btn-continue'),
        playerNameInput: document.getElementById('player-name-input'),
        btnResume: document.getElementById('btn-resume'),
        btnReset: document.getElementById('btn-reset'),
        btnMenu: document.getElementById('btn-menu'),
        btnPause: document.getElementById('btn-pause'),
        btnMute: document.getElementById('btn-mute'),
        btnDebug: document.getElementById('btn-debug'),
        btnNextLevel: document.getElementById('btn-next-level'),
        btnLcReplay: document.getElementById('btn-lc-replay'),
        btnPlayAgain: document.getElementById('btn-play-again'),
        btnRetry: document.getElementById('btn-retry'),
        dbgFps: document.getElementById('dbg-fps'),
        dbgDt: document.getElementById('dbg-dt'),
        dbgTicks: document.getElementById('dbg-ticks'),
        dbgSize: document.getElementById('dbg-size'),
        dbgDpr: document.getElementById('dbg-dpr'),
        dbgState: document.getElementById('dbg-state'),
        dbgLevel: document.getElementById('dbg-level'),
        dbgObj: document.getElementById('dbg-obj'),
        dbgVapor: document.getElementById('dbg-vapor'),
        dbgPos: document.getElementById('dbg-pos'),
        dbgStance: document.getElementById('dbg-stance'),
        dbgVel: document.getElementById('dbg-vel'),
        dbgInteract: document.getElementById('dbg-interact'),
        dbgPulse: document.getElementById('dbg-pulse'),
        dbgCam: document.getElementById('dbg-cam'),
        dbgSnow: document.getElementById('dbg-snow'),
        dbgBolt: document.getElementById('dbg-bolt'),
      };
    }

    _createInitialWorld() {
      const rng = createRng(20261229);

      const starTints = [
        [226, 248, 255],
        [182, 228, 255],
        [255, 242, 214],
      ];
      const stars = [];
      for (let i = 0; i < CONFIG.STAR_COUNT; i++) {
        const tint = starTints[i % starTints.length];
        stars.push({
          x: rng(),
          y: rng(),
          radius: 0.6 + rng() * 1.45,
          twinkleSpeed: 1.0 + rng() * 2.6,
          phase: rng() * Math.PI * 2,
          r: tint[0],
          g: tint[1],
          b: tint[2],
        });
      }

      const clouds = [];
      for (let i = 0; i < CONFIG.CLOUD_COUNT; i++) {
        clouds.push({
          x: rng() * 1.2,
          y: 0.1 + rng() * 0.28,
          w: 0.16 + rng() * 0.18,
          h: 0.04 + rng() * 0.05,
          speed: 0.004 + rng() * 0.008,
          alpha: 0.14 + rng() * 0.16,
        });
      }

      const mountains = {
        far: createMountainRange(rng, 18, 0.16, 0.34, 0.34),
        mid: createMountainRange(rng, 15, 0.12, 0.26, 0.30),
        near: createMountainRange(rng, 12, 0.08, 0.20, 0.26),
      };

      const glaciers = createGlaciers(rng);
      const cavernIcicles = createCavernIcicles(rng);
      const cavernSpikes = createCavernSpikes(rng);
      const lakeCracks = createLakeCracks(rng);

      const lakeGlints = [];
      for (let i = 0; i < CONFIG.GLINT_COUNT; i++) {
        lakeGlints.push({
          x: 0.05 + rng() * 0.9,
          y: 0.06 + rng() * 0.88,
          speed: 1.4 + rng() * 2.8,
          phase: rng() * Math.PI * 2,
          radius: 0.9 + rng() * 1.4,
        });
      }

      const mistBanks = [];
      for (let i = 0; i < CONFIG.MIST_COUNT; i++) {
        mistBanks.push({
          x: rng() * 1.3,
          y: 0.04 + rng() * 0.65,
          w: 0.18 + rng() * 0.22,
          h: 0.03 + rng() * 0.04,
          speed: 0.008 + rng() * 0.012,
          alpha: 0.06 + rng() * 0.075,
        });
      }

      const bubbles = [];
      for (let i = 0; i < CONFIG.BUBBLE_COUNT; i++) {
        bubbles.push({
          ox: (rng() - 0.5) * 1.6,
          progress: rng(),
          speed: 0.24 + rng() * 0.36,
          radius: 1.8 + rng() * 4.0,
          alpha: 0.32 + rng() * 0.45,
        });
      }

      const moteColors = ['140, 240, 255', '96, 255, 224', '255, 214, 148'];
      const motes = [];
      for (let i = 0; i < CONFIG.MOTE_COUNT; i++) {
        motes.push({
          x: 0.16 + rng() * 0.68,
          y: 0.24 + rng() * 0.58,
          radius: 1.5 + rng() * 2.4,
          driftFreq: 0.45 + rng() * 0.85,
          pulseSpeed: 1.6 + rng() * 2.6,
          phase: rng() * Math.PI * 2,
          color: moteColors[i % moteColors.length],
        });
      }

      const snowFar = createSnowLayer(rng, CONFIG.SNOW_FAR_COUNT, 0.018, 0.035, 0.7, 1.3, 0.16, 0.32, 0.012);
      const snowMid = createSnowLayer(rng, CONFIG.SNOW_MID_COUNT, 0.042, 0.085, 1.1, 2.2, 0.32, 0.62, 0.024);
      const snowNear = createSnowLayer(rng, CONFIG.SNOW_NEAR_COUNT, 0.095, 0.16, 2.4, 4.4, 0.24, 0.48, 0.042);

      return {
        elapsed: 0,
        stars,
        clouds,
        mountains,
        glaciers,
        cavernIcicles,
        cavernSpikes,
        lakeCracks,
        lakeGlints,
        mistBanks,
        bubbles,
        motes,
        snowFar,
        snowMid,
        snowNear,
        dropProgress: 0,
        ripples: [],
        icePulses: [],
        vaporBursts: [],
        vaporCollected: 0,
        vaporRequired: 0,
        purifyProgress: 0,
        elixirsPurified: 0,
        flaskTemp: 28,
        tempWarned: false,
        detectionMeter: 0,
        detectWarned: false,
        levelAssemblies: [],
        levelShards: [],
        levelPillars: [],
        levelRocks: [],
        levelVents: [],
        levelCrevasses: [],
        levelBridges: [],
        levelMovingBlocks: [],
        levelCornices: [],
        levelHiddenPaths: [],
        levelSpotlights: [],
        levelWatchers: [],
        spotlight: null,
        slipperyIce: false,
        snowstorm: false,
        stormIntensity: 0,
        interactBurst: 0,
        interactCount: 0,
        pulseCount: 0,
        pulseCooldown: 0,
        toastText: '',
        toastTimer: 0,
        lightning: {
          nextTimer: 3.5,
          flash: 0,
          boltAlpha: 0,
          originX: 0.5,
          originY: 0.12,
          bolts: [],
          strikeCount: 0,
          rng: createRng(987654),
        },
        camera: {
          x: 0,
          y: 0,
          targetX: 0,
          targetY: 0,
        },
        player: {
          x: this.renderer.width * 0.28,
          y: this.renderer.height * 0.84,
          vx: 0,
          vy: 0,
          radius: CONFIG.PLAYER_RADIUS,
          facing: 1,
          lean: 0,
          crouch: 0,
          stance: 'IDLE',
          stealthToggle: false,
          animPhase: 0,
          breathTimer: 1.2,
          stepTimer: 0,
          footsteps: [],
          breathPuffs: [],
          collisionHit: false,
        },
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
      const { btnStart, btnContinue, btnResume, btnReset, btnMenu, btnPause, btnMute, btnDebug, btnNextLevel, btnLcReplay, btnPlayAgain, btnRetry } = this.ui;

      if (btnStart) {
        btnStart.addEventListener('click', () => {
          this.audio.unlock();
          this.startGame();
        });
      }
      if (btnContinue) {
        btnContinue.addEventListener('click', () => {
          this.audio.unlock();
          this.continueGame();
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
      if (btnNextLevel) {
        btnNextLevel.addEventListener('click', () => this.nextLevel());
      }
      if (btnLcReplay) {
        btnLcReplay.addEventListener('click', () => this.loadLevel(this.levelIndex));
      }
      if (btnPlayAgain) {
        btnPlayAgain.addEventListener('click', () => this.startGame());
      }
      if (btnRetry) {
        btnRetry.addEventListener('click', () => this.loadLevel(this.levelIndex));
      }
      const openOverlay = (screenEl) => {
        if (this.ui.titleScreen) this.ui.titleScreen.classList.add('hidden');
        if (screenEl) screenEl.classList.remove('hidden');
      };
      const closeOverlays = () => {
        if (this.ui.levelSelectScreen) this.ui.levelSelectScreen.classList.add('hidden');
        if (this.ui.instructionsScreen) this.ui.instructionsScreen.classList.add('hidden');
        if (this.ui.settingsScreen) this.ui.settingsScreen.classList.add('hidden');
        if (this.ui.scoreboardScreen) this.ui.scoreboardScreen.classList.add('hidden');
        if (this.ui.titleScreen) this.ui.titleScreen.classList.remove('hidden');
      };
      if (this.ui.btnLevels) {
        this.ui.btnLevels.addEventListener('click', () => {
          this._syncLevelButtons();
          openOverlay(this.ui.levelSelectScreen);
        });
      }
      if (this.ui.btnScoreboard) {
        this.ui.btnScoreboard.addEventListener('click', () => {
          this._renderScoreboard();
          openOverlay(this.ui.scoreboardScreen);
        });
      }
      if (this.ui.btnSbBack) this.ui.btnSbBack.addEventListener('click', closeOverlays);
      if (this.ui.btnInstructions) {
        this.ui.btnInstructions.addEventListener('click', () => openOverlay(this.ui.instructionsScreen));
      }
      if (this.ui.btnSettings) {
        this.ui.btnSettings.addEventListener('click', () => openOverlay(this.ui.settingsScreen));
      }
      if (this.ui.btnLsBack) this.ui.btnLsBack.addEventListener('click', closeOverlays);
      if (this.ui.btnInstBack) this.ui.btnInstBack.addEventListener('click', closeOverlays);
      if (this.ui.btnSetBack) this.ui.btnSetBack.addEventListener('click', closeOverlays);
      if (this.ui.btnSetDebug) this.ui.btnSetDebug.addEventListener('click', () => this.toggleDebug());
      if (this.ui.btnSetClear) {
        this.ui.btnSetClear.addEventListener('click', () => {
          try { if (global.localStorage) global.localStorage.removeItem('ga_profile'); } catch (_) { /* ignore */ }
          this.unlockedLevels = 1;
          this.bestScore = 0;
          this.hasSavedProfile = false;
          this.playerName = 'EXPLORER';
          if (this.ui.playerNameInput) this.ui.playerNameInput.value = '';
          this._syncUI();
          this.showToast('PROFILE RESET', 1.2);
        });
      }
      const lvlBtns = [this.ui.btnLvl1, this.ui.btnLvl2, this.ui.btnLvl3, this.ui.btnLvl4, this.ui.btnLvl5];
      for (let i = 0; i < lvlBtns.length; i++) {
        const b = lvlBtns[i];
        if (!b) continue;
        const idx = i;
        b.addEventListener('click', () => {
          if (idx + 1 <= this.unlockedLevels) {
            if (this.ui.levelSelectScreen) this.ui.levelSelectScreen.classList.add('hidden');
            this.score = 0;
            this.health = 100;
            this.loadLevel(idx);
          }
        });
      }
    }

    unlockAchievement(id, label) {
      if (this.achievements.has(id)) return;
      this.achievements.add(id);
      this.score += 150;
      this._saveProfile();
      this.showToast(`ACHIEVEMENT: ${label} (+150)`, 1.8);
    }

    _loadScoreboard() {
      try {
        if (!global.localStorage) return [];
        const raw = global.localStorage.getItem('ga_scoreboard');
        const list = raw ? JSON.parse(raw) : [];
        return Array.isArray(list) ? list : [];
      } catch (_) {
        return [];
      }
    }

    _recordScore() {
      const list = this._loadScoreboard();
      list.push({
        name: this.playerName,
        score: this.score,
        levelsCompleted: this.levelIndex + 1,
      });
      list.sort((a, b) => b.score - a.score);
      const top = list.slice(0, 8);
      try {
        if (global.localStorage) global.localStorage.setItem('ga_scoreboard', JSON.stringify(top));
      } catch (_) { /* ignore */ }
    }

    _renderScoreboard() {
      if (!this.ui.scoreboardList) return;
      const list = this._loadScoreboard();
      if (list.length === 0) {
        this.ui.scoreboardList.textContent = 'No scores recorded yet.';
        return;
      }
      this.ui.scoreboardList.textContent = list
        .map((e, i) => `${i + 1}. ${e.name} — ${e.score} pts (Lvl ${e.levelsCompleted})`)
        .join('\n');
    }

    _syncLevelButtons() {
      const lvlBtns = [this.ui.btnLvl1, this.ui.btnLvl2, this.ui.btnLvl3, this.ui.btnLvl4, this.ui.btnLvl5];
      for (let i = 0; i < lvlBtns.length; i++) {
        const b = lvlBtns[i];
        if (!b) continue;
        const unlocked = i + 1 <= this.unlockedLevels;
        b.disabled = !unlocked;
        if (b.style) b.style.opacity = unlocked ? '1' : '0.45';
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

    loadLevel(index) {
      this.levelIndex = clamp(index, 0, LEVEL_DEFS.length - 1);
      const def = LEVEL_DEFS[this.levelIndex];
      this.world = this._createInitialWorld();
      this.world.levelShards = def.shards.map((s) => ({ nx: s.nx, ny: s.ny, collected: false }));
      this.world.levelPillars = def.pillars.map((p) => ({ nx: p.nx, ny: p.ny, r: p.r }));
      this.world.levelRocks = (def.rocks || []).map((r) => ({ nx: r.nx, ny: r.ny, r: r.r }));
      this.world.levelVents = (def.vapourVents || []).map((v) => ({ nx: v.nx, ny: v.ny, r: v.r, kind: v.kind || (v.machine ? 'steam' : 'frost'), collected: false }));
      this.world.vaporCollected = 0;
      this.world.vaporRequired = this.world.levelVents.length;
      this.world.purifyProgress = 0;
      this.world.elixirsPurified = 0;
      this.world.flaskTemp = 28;
      this.world.tempWarned = false;
      this.world.detectionMeter = 0;
      this.world.detectWarned = false;
      this.world.vaporBursts = [];
      this.world.levelAssemblies = (def.assemblies || []).map((a) => ({
        nx: a.nx,
        ny: a.ny,
        label: a.label || 'ASSEMBLY',
        state: 'IDLE',
        progress: 0,
      }));
      this.world.levelCrevasses = (def.crevasses || []).map((c) => ({ ...c }));
      this.world.levelBridges = (def.bridges || []).map((b) => ({ ...b }));
      this.world.levelMovingBlocks = (def.movingBlocks || []).map((mb) => ({
        ...mb,
        x: this.renderer.width * mb.nx,
        y: this.renderer.height * mb.ny,
      }));
      this.world.levelCornices = (def.cornices || []).map((c) => ({ ...c }));
      this.world.levelHiddenPaths = (def.hiddenPaths || []).map((hp) => ({ ...hp }));
      this.world.levelSpotlights = (def.spotlights || []).map((sp) => ({
        ...sp,
        angle: (sp.minAngle + sp.maxAngle) * 0.5,
        alert: false,
      }));
      this.world.slipperyIce = Boolean(def.slipperyIce);
      this.world.snowstorm = Boolean(def.snowstorm);
      this.world.stormIntensity = 0;
      this.world.levelWatchers = (def.watchers || []).map((wt) => {
        const start = wt.waypoints[0];
        return {
          kind: wt.kind || 'watcher',
          waypoints: wt.waypoints,
          wpIndex: 1 % wt.waypoints.length,
          x: this.renderer.width * start.nx,
          y: this.renderer.height * start.ny,
          speed: wt.speed,
          pursuitSpeed: wt.pursuitSpeed || wt.speed,
          detectRange: wt.detectRange,
          alertRange: wt.alertRange || wt.detectRange * 1.4,
          aiState: 'PATROL',
          searchX: this.renderer.width * start.nx,
          searchY: this.renderer.height * start.ny,
          searchTimer: 0,
          stunTimer: 0,
          alert: false,
        };
      });
      this.world.spotlight = def.spotlight
        ? {
            originNx: def.spotlight.originNx,
            originNy: def.spotlight.originNy,
            lengthRatio: def.spotlight.lengthRatio,
            halfAngle: def.spotlight.halfAngle,
            minAngle: def.spotlight.minAngle,
            maxAngle: def.spotlight.maxAngle,
            speed: def.spotlight.speed,
            angle: (def.spotlight.minAngle + def.spotlight.maxAngle) * 0.5,
            alert: false,
          }
        : null;
      this.world.lightning.nextTimer = def.lightningDelay;
      this.world.player.x = this.renderer.width * def.spawn.nx;
      this.world.player.y = this.renderer.height * def.spawn.ny;
      this.objectives.reset(def.shards.length);
      this.playTime = 0;
      this.tickCount = 0;
      this.accumulator = 0;
      this.setState(GameState.PLAYING);
      this.showToast(`LVL ${def.id}: ${def.name.toUpperCase()}`, 1.8);
      if (typeof this.canvas.focus === 'function') {
        this.canvas.focus();
      }
    }

    nextLevel() {
      if (this.levelIndex + 1 < LEVEL_DEFS.length) {
        this.loadLevel(this.levelIndex + 1);
        this.audio.playChime(587.33, 0.3, 0.06);
      } else {
        this.setState(GameState.VICTORY);
        this.audio.playChime(783.99, 0.45, 0.07);
      }
    }

    _loadProfile() {
      this.levelIndex = 0;
      try {
        if (!global.localStorage) return;
        const raw = global.localStorage.getItem('ga_profile');
        if (!raw) return;
        const data = JSON.parse(raw);
        if (data && typeof data === 'object') {
          this.hasSavedProfile = true;
          if (typeof data.name === 'string' && data.name.trim()) {
            this.playerName = data.name.trim().slice(0, 16).toUpperCase();
          }
          if (data.unlockedLevels >= 1 && data.unlockedLevels <= LEVEL_DEFS.length) {
            this.unlockedLevels = data.unlockedLevels;
          }
          if (data.bestScore >= 0) {
            this.bestScore = data.bestScore;
          }
          if (Array.isArray(data.achievements)) {
            this.achievements = new Set(data.achievements);
          }
        }
      } catch (_) { /* ignore storage errors */ }
    }

    _saveProfile() {
      if (this.score > this.bestScore) this.bestScore = this.score;
      this.hasSavedProfile = true;
      try {
        if (!global.localStorage) return;
        global.localStorage.setItem('ga_profile', JSON.stringify({
          name: this.playerName,
          unlockedLevels: this.unlockedLevels,
          bestScore: this.bestScore,
          lastLevel: this.levelIndex,
          achievements: Array.from(this.achievements),
        }));
      } catch (_) { /* ignore storage errors */ }
    }

    continueGame() {
      this._loadProfile();
      this.score = 0;
      this.health = 100;
      const resumeIdx = clamp(this.unlockedLevels - 1, 0, LEVEL_DEFS.length - 1);
      this.loadLevel(resumeIdx);
      this.audio.playChime(587.33, 0.28, 0.06);
    }

    startGame() {
      this.audio.unlock();
      if (this.ui.playerNameInput && typeof this.ui.playerNameInput.value === 'string') {
        const entered = this.ui.playerNameInput.value.trim();
        if (entered) this.playerName = entered.slice(0, 16).toUpperCase();
      }
      this.score = 0;
      this.health = 100;
      this._saveProfile();
      this.loadLevel(0);
      this.audio.playChime(523.25, 0.28, 0.06);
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

    showToast(text, duration) {
      this.world.toastText = text;
      this.world.toastTimer = duration || 1.35;
      if (this.ui.hudToast) {
        this.ui.hudToast.textContent = text;
        this.ui.hudToast.classList.remove('hidden');
      }
    }

    triggerInteract() {
      const p = this.world.player;
      const w = this.renderer.width;
      const h = this.renderer.height;
      const daisX = w * 0.5 + this.world.camera.x * 0.72;
      const daisY = h * CONFIG.HORIZON_RATIO + (h - h * CONFIG.HORIZON_RATIO) * 0.31;
      const dist = CollisionSystem.distance(p.x, p.y, daisX, daisY);

      // 1. Prioritize nearby uncollected vapor sources unless ready to distill at altar
      const readyToDistill = this.objectives.allShardsCollected() && dist <= CONFIG.INTERACT_RADIUS;
      if (!readyToDistill) {
        // 1a. Check nearby Alembic Assemblies to connect & process or isolate pure elixir
        const assemblies = this.world.levelAssemblies || [];
        for (let i = 0; i < assemblies.length; i++) {
          const a = assemblies[i];
          if (a.state !== 'IDLE' && a.state !== 'READY') continue;
          const ax = a.nx * w;
          const ay = a.ny * h;
          if (CollisionSystem.distance(p.x, p.y, ax, ay) <= 76) {
            if (a.state === 'IDLE') {
              a.state = 'PROCESSING';
              a.progress = 0;
              this.world.interactCount += 1;
              this.audio.playChime(523.25, 0.25, 0.06);
              this.showToast(`${a.label} ONLINE`, 1.4);
            } else {
              a.state = 'PURIFIED';
              this.world.elixirsPurified += 1;
              this.score += 250;
              this.world.interactCount += 1;
              this.unlockAchievement('PURE_ALCHEMIST', 'PURE ALCHEMIST');
              this.audio.playChime(987.77, 0.34, 0.065);
              this.showToast(`PURE ELIXIR #${this.world.elixirsPurified} (+250)`, 1.5);
            }
            return;
          }
        }

        const vents = this.world.levelVents || [];
        for (let i = 0; i < vents.length; i++) {
          const v = vents[i];
          if (v.collected) continue;
          const vx = v.nx * w;
          const vy = v.ny * h;
          if (CollisionSystem.distance(p.x, p.y, vx, vy) <= v.r + 36) {
            v.collected = true;
            this.world.vaporCollected += 1;
            const rgb = v.kind === 'aurora' ? '120, 255, 214' : v.kind === 'steam' ? '255, 224, 148' : '130, 232, 255';
            this.world.vaporBursts.push({ x: vx, y: vy, radius: 10, rgb, life: 1 });
            this.score += 50;
            this.world.interactCount += 1;
            this.unlockAchievement('FIRST_VAPOR', 'FIRST VAPOR');
            this.audio.playChime(698.46, 0.28, 0.06);
            this.showToast(`VAPOR ${this.world.vaporCollected}/${this.world.vaporRequired} (+50)`, 1.4);
            return;
          }
        }
      }

      this.world.interactCount += 1;
      if (dist <= CONFIG.INTERACT_RADIUS) {
        this.world.interactBurst = 1.0;
        if (this.objectives.completeAltar()) {
          this.score += 500;
          if (this.health >= 100) this.unlockAchievement('GHOST_WALKER', 'GHOST WALKER');
          if (this.levelIndex + 1 >= LEVEL_DEFS.length) this.unlockAchievement('SANCTUM_HERO', 'SANCTUM HERO');
          this.health = Math.min(100, this.health + 25);
          const nextIdx = this.levelIndex + 1;
          if (nextIdx < LEVEL_DEFS.length && nextIdx + 1 > this.unlockedLevels) {
            this.unlockedLevels = nextIdx + 1;
          }
          this._saveProfile();
          this._recordScore();
          this.audio.playChime(783.99, 0.42, 0.07);
          const def = LEVEL_DEFS[this.levelIndex];
          if (this.ui.lcEyebrow) this.ui.lcEyebrow.textContent = `LEVEL ${def.id} COMPLETE · +500 PTS · +25 HP`;
          if (this.ui.lcSubtitle) {
            const elixirNote = `Score: ${this.score} · Elixirs: ${this.world.elixirsPurified}`;
            this.ui.lcSubtitle.textContent = nextIdx < LEVEL_DEFS.length
              ? `${elixirNote} · Unlocked Level ${nextIdx + 1}: ${LEVEL_DEFS[nextIdx].name}`
              : `${elixirNote} · All chambers distilled!`;
          }
          if (this.ui.vicSubtitle && nextIdx >= LEVEL_DEFS.length) {
            this.ui.vicSubtitle.textContent = `Final Score: ${this.score} · Health: ${this.health} · All 5 levels cleared!`;
          }
          if (nextIdx >= LEVEL_DEFS.length) {
            this.setState(GameState.VICTORY);
          } else {
            this.setState(GameState.LEVEL_COMPLETE);
          }
        } else {
          this.audio.playChime(659.25, 0.34, 0.065);
          this.showToast(`NEED ${this.objectives.shardsRequired - this.objectives.shardsCollected} MORE SHARDS`, 1.4);
        }
      } else {
        this.audio.playChime(246.94, 0.14, 0.035);
        this.showToast('MOVE CLOSER TO ALEMBIC', 1.2);
      }
    }

    triggerIcePulse() {
      if (this.world.pulseCooldown > 0) return;
      const p = this.world.player;
      this.world.icePulses.push({
        x: p.x,
        y: p.y,
        radius: 12,
        maxRadius: CONFIG.ICE_PULSE_MAX_RADIUS,
      });
      this.world.pulseCooldown = CONFIG.ICE_PULSE_COOLDOWN;
      this.world.pulseCount += 1;
      this.world.flaskTemp = Math.max(18, this.world.flaskTemp - 22);
      this.unlockAchievement('PULSE_MASTER', 'PULSE MASTER');
      if (this.world.flaskTemp < 70) this.world.tempWarned = false;
      this.audio.playChime(783.99, 0.28, 0.06);
      this.showToast('ICE PULSE · COOLED', 1.1);
    }

    resetGame() {
      this.loadLevel(this.levelIndex);
      this.audio.playChime(587.33, 0.24, 0.055);
      this.showToast('RESTARTED', 1.1);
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

    triggerLightning() {
      const l = this.world.lightning;
      const rng = l.rng;
      const startX = 0.2 + rng() * 0.6;
      const startY = 0.04 + rng() * 0.08;
      const endX = startX + (rng() - 0.5) * 0.14;
      const endY = CONFIG.HORIZON_RATIO - 0.06 - rng() * 0.1;

      l.originX = startX;
      l.originY = startY;
      l.bolts = buildLightningBolt(startX, startY, endX, endY, 0.09, rng, 0);
      l.flash = 0.92;
      l.boltAlpha = 1;
      l.strikeCount += 1;
      l.nextTimer = CONFIG.LIGHTNING_MIN_DELAY + rng() * (CONFIG.LIGHTNING_MAX_DELAY - CONFIG.LIGHTNING_MIN_DELAY);
      this.audio.playThunder(0.65);
    }

    _syncUI() {
      const { titleScreen, pauseScreen, levelCompleteScreen, victoryScreen, gameoverScreen, hudOverlay, controlsHint, debugOverlay } = this.ui;

      if (titleScreen) titleScreen.classList.toggle('hidden', this.state !== GameState.TITLE);
      if (this.ui.btnContinue) {
        this.ui.btnContinue.classList.toggle('hidden', !this.hasSavedProfile || this.state !== GameState.TITLE);
        if (this.hasSavedProfile) {
          this.ui.btnContinue.textContent = `CONTINUE (LVL ${this.unlockedLevels})`;
        }
      }
      if (pauseScreen) pauseScreen.classList.toggle('hidden', this.state !== GameState.PAUSED);
      if (levelCompleteScreen) levelCompleteScreen.classList.toggle('hidden', this.state !== GameState.LEVEL_COMPLETE);
      if (victoryScreen) victoryScreen.classList.toggle('hidden', this.state !== GameState.VICTORY);
      if (gameoverScreen) gameoverScreen.classList.toggle('hidden', this.state !== GameState.GAME_OVER);
      if (hudOverlay) hudOverlay.classList.toggle('hidden', this.state === GameState.TITLE);
      if (controlsHint) controlsHint.classList.toggle('hidden', this.state !== GameState.PLAYING);
      if (debugOverlay) debugOverlay.classList.toggle('hidden', !this.debugVisible);
    }

    _handleGlobalShortcuts() {
      if (this.input.wasPressed('F3')) {
        this.toggleDebug();
      }
      if (this.input.wasPressed('KeyM')) {
        this.toggleMute();
      }
      if (this.input.wasPressed('KeyL')) {
        this.audio.unlock();
        this.triggerLightning();
      }

      if (this.state === GameState.TITLE) {
        if (this.input.wasPressed('Enter') || this.input.wasPressed('Space')) {
          this.startGame();
        }
      } else if (this.state === GameState.PLAYING) {
        if (this.input.wasPressed('KeyE')) {
          this.audio.unlock();
          this.triggerInteract();
        } else if (this.input.wasPressed('Space')) {
          this.audio.unlock();
          this.triggerIcePulse();
        } else if (this.input.wasPressed('KeyC')) {
          this.world.player.stealthToggle = !this.world.player.stealthToggle;
        } else if (this.input.wasPressed('Escape') || this.input.wasPressed('KeyP') || this.input.wasPressed('KeyR')) {
          this.resetGame();
        }
      } else if (this.state === GameState.PAUSED) {
        if (this.input.wasPressed('Escape') || this.input.wasPressed('KeyP')) {
          this.resetGame();
        } else if (this.input.wasPressed('Enter')) {
          this.resumeGame();
        } else if (this.input.wasPressed('KeyR')) {
          this.resetGame();
        }
      }
    }

    _updateSnowLayer(flakes, dt, wind) {
      for (let i = 0; i < flakes.length; i++) {
        const p = flakes[i];
        p.y += p.speedY * dt;
        p.x += (p.driftX + wind) * dt;

        if (p.y > 1.04) {
          p.y = -0.04;
          p.x = (p.x + 0.37 + i * 0.013) % 1;
        }
        if (p.x < -0.04) p.x += 1.08;
        if (p.x > 1.04) p.x -= 1.08;
      }
    }

    _updateAmbient(dt) {
      this.world.elapsed += dt;
      const t = this.world.elapsed;

      // Subtle rolling arctic wind gusts (intensified during snowstorms)
      this.world.stormIntensity = this.world.snowstorm
        ? Math.max(0, Math.sin(t * 0.35) * 0.85 + 0.15)
        : 0;
      const windBoost = 1 + this.world.stormIntensity * 2.4;
      const wind = (Math.sin(t * 0.28) * 0.016 + Math.sin(t * 0.72) * 0.008) * windBoost;
      this._updateSnowLayer(this.world.snowFar, dt, wind * 0.4);
      this._updateSnowLayer(this.world.snowMid, dt, wind);
      this._updateSnowLayer(this.world.snowNear, dt, wind * 1.6);

      // Alembic rising condensation bubbles
      for (let i = 0; i < this.world.bubbles.length; i++) {
        const b = this.world.bubbles[i];
        b.progress += b.speed * dt;
        if (b.progress >= 1) {
          b.progress = 0;
          b.ox = (Math.sin(t * 13.7 + i * 2.1) * 0.8);
        }
      }

      // Alembic falling droplet & basin ripple rings
      this.world.dropProgress += dt * 0.58;
      if (this.world.dropProgress >= 1) {
        this.world.dropProgress = 0;
        this.world.ripples.push({ progress: 0 });
        if (this.world.ripples.length > 4) {
          this.world.ripples.shift();
        }
      }
      for (let i = this.world.ripples.length - 1; i >= 0; i--) {
        this.world.ripples[i].progress += dt * 0.85;
        if (this.world.ripples[i].progress >= 1) {
          this.world.ripples.splice(i, 1);
        }
      }

      // Dynamic ice pulse rings & cooldown
      if (this.world.pulseCooldown > 0) {
        this.world.pulseCooldown = Math.max(0, this.world.pulseCooldown - dt);
      }
      for (let i = this.world.icePulses.length - 1; i >= 0; i--) {
        const ip = this.world.icePulses[i];
        ip.radius += CONFIG.ICE_PULSE_SPEED * dt;
        if (ip.radius >= ip.maxRadius) {
          this.world.icePulses.splice(i, 1);
        }
      }
      if (this.world.vaporBursts) {
        for (let i = this.world.vaporBursts.length - 1; i >= 0; i--) {
          const vb = this.world.vaporBursts[i];
          vb.radius += 110 * dt;
          vb.life -= dt * 1.4;
          if (vb.life <= 0) this.world.vaporBursts.splice(i, 1);
        }
      }
      if (this.world.levelAssemblies) {
        for (let i = 0; i < this.world.levelAssemblies.length; i++) {
          const a = this.world.levelAssemblies[i];
          if (a.state === 'PROCESSING') {
            a.progress += dt * 0.45;
            if (a.progress >= 1) {
              a.progress = 1;
              a.state = 'READY';
              this.audio.playChime(880, 0.28, 0.05);
              this.showToast(`${a.label} READY`, 1.3);
            }
          }
        }
      }
      if (this.world.interactBurst > 0) {
        this.world.interactBurst = Math.max(0, this.world.interactBurst - dt * 1.4);
      }
      if (this.world.toastTimer > 0) {
        this.world.toastTimer -= dt;
        if (this.world.toastTimer <= 0 && this.ui.hudToast) {
          this.ui.hudToast.classList.add('hidden');
        }
      }

      // Dynamic glacial lightning cycle
      const l = this.world.lightning;
      l.nextTimer -= dt;
      if (l.nextTimer <= 0) {
        this.triggerLightning();
      }
      l.flash = Math.max(0, l.flash - dt * 2.2);
      l.boltAlpha = Math.max(0, l.boltAlpha - dt * 2.8);

      // Smooth multi-plane parallax camera
      const cam = this.world.camera;
      if (this.state === GameState.PLAYING && this.world.player) {
        const normX = this.renderer.width > 0 ? this.world.player.x / this.renderer.width - 0.5 : 0;
        const normY = this.renderer.height > 0 ? this.world.player.y / this.renderer.height - 0.5 : 0;
        cam.targetX = -normX * CONFIG.PARALLAX_STRENGTH * 2;
        cam.targetY = -normY * CONFIG.PARALLAX_STRENGTH * 0.45;
      } else if (this.input.pointer.active) {
        cam.targetX = -(this.input.pointer.nx - 0.5) * CONFIG.PARALLAX_STRENGTH * 1.4;
        cam.targetY = -(this.input.pointer.ny - 0.5) * CONFIG.PARALLAX_STRENGTH * 0.6;
      } else {
        cam.targetX = Math.sin(t * 0.25) * 14;
        cam.targetY = Math.cos(t * 0.18) * 5;
      }
      const follow = 1 - Math.exp(-3.5 * dt);
      cam.x = lerp(cam.x, cam.targetX, follow);
      cam.y = lerp(cam.y, cam.targetY, follow);
    }

    _resolvePlayerCollisions(player, w, h) {
      const horizonY = h * CONFIG.HORIZON_RATIO;
      let hit = false;

      // Frozen lake shoreline & viewport bounds
      if (CollisionSystem.clampToBounds(player, 48, Math.max(58, w - 48), horizonY + 18, Math.max(horizonY + 28, h - 22))) {
        hit = true;
      }

      // Central Alembic Altar dais ellipse obstacle
      const scale = clamp(Math.min(w, h) / 720, 0.62, 1.25);
      const daisX = w * 0.5 + this.world.camera.x * 0.72;
      const daisY = horizonY + (h - horizonY) * 0.31;
      if (CollisionSystem.resolveEllipse(player, daisX, daisY, 138 * scale + player.radius * 0.75, 28 * scale + player.radius * 0.45)) {
        hit = true;
      }

      // Lower-left & lower-right corner ice stalagmite obstacles
      if (CollisionSystem.resolveCircle(player, w * 0.04, h * 0.96, 56)) hit = true;
      if (CollisionSystem.resolveCircle(player, w * 0.96, h * 0.96, 56)) hit = true;

      // Level-specific ice pillar obstacles
      const pillars = this.world.levelPillars || [];
      for (let i = 0; i < pillars.length; i++) {
        const pl = pillars[i];
        if (CollisionSystem.resolveCircle(player, pl.nx * w, pl.ny * h, pl.r)) {
          hit = true;
        }
      }

      // Level-specific ice rock obstacles
      const rocks = this.world.levelRocks || [];
      for (let i = 0; i < rocks.length; i++) {
        const rk = rocks[i];
        if (CollisionSystem.resolveCircle(player, rk.nx * w, rk.ny * h, rk.r)) {
          hit = true;
        }
      }

      // Level-specific moving ice blocks
      const blocks = this.world.levelMovingBlocks || [];
      for (let i = 0; i < blocks.length; i++) {
        const mb = blocks[i];
        if (CollisionSystem.resolveCircle(player, mb.x, mb.y, mb.r)) {
          hit = true;
        }
      }

      // Auto-collect frost shards on contact
      const shards = this.world.levelShards || [];
      for (let i = 0; i < shards.length; i++) {
        const sh = shards[i];
        if (sh.collected) continue;
        if (CollisionSystem.distance(player.x, player.y, sh.nx * w, sh.ny * h) <= player.radius + 22) {
          sh.collected = true;
          this.score += 100;
          const allDone = this.objectives.collectShard();
          this.audio.playChime(allDone ? 783.99 : 659.25, 0.25, 0.06);
          this.showToast(allDone ? 'RETURN TO ALEMBIC [E]' : `SHARD ${this.objectives.shardsCollected}/${this.objectives.shardsRequired} (+100)`, 1.5);
        }
      }

      player.collisionHit = hit;
    }

    _updatePlayer(dt) {
      const p = this.world.player;
      const axis = this.input.getMoveAxis();
      const stealthActive = p.stealthToggle || this.input.isStealthHeld();
      const running = !stealthActive && this.input.isRunning() && (axis.x !== 0 || axis.y !== 0);

      const maxSpeed = stealthActive
        ? CONFIG.PLAYER_STEALTH_SPEED
        : running
          ? CONFIG.PLAYER_RUN_SPEED
          : CONFIG.PLAYER_WALK_SPEED;

      if (axis.x !== 0 || axis.y !== 0) {
        p.vx += axis.x * CONFIG.PLAYER_ACCEL * dt;
        p.vy += axis.y * CONFIG.PLAYER_ACCEL * dt;
        const speed = Math.hypot(p.vx, p.vy);
        if (speed > maxSpeed) {
          const k = maxSpeed / speed;
          p.vx *= k;
          p.vy *= k;
        }
        if (Math.abs(axis.x) > 0.05) {
          p.facing = axis.x > 0 ? 1 : -1;
        }
      } else {
        const friction = this.world.slipperyIce ? 2.6 : CONFIG.PLAYER_FRICTION;
        const damp = Math.exp(-friction * dt);
        p.vx *= damp;
        p.vy *= damp;
        if (Math.hypot(p.vx, p.vy) < 4) {
          p.vx = 0;
          p.vy = 0;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      this._resolvePlayerCollisions(p, this.renderer.width, this.renderer.height);

      // Stance & smooth posture interpolation
      const curSpeed = Math.hypot(p.vx, p.vy);
      if (stealthActive) {
        p.stance = 'STEALTH';
      } else if (curSpeed > CONFIG.PLAYER_WALK_SPEED + 25) {
        p.stance = 'RUN';
      } else if (curSpeed > 14) {
        p.stance = 'WALK';
      } else {
        p.stance = 'IDLE';
      }

      const targetCrouch = stealthActive ? 1 : 0;
      p.crouch = lerp(p.crouch, targetCrouch, 1 - Math.exp(-10 * dt));

      // Condense-driven stealth: holding stealth purifies collected vapor fractions into pure elixirs
      const purifying = stealthActive && this.world.vaporCollected > this.world.elixirsPurified;
      if (purifying) {
        this.world.flaskTemp = Math.min(100, this.world.flaskTemp + dt * 14);
        this.world.purifyProgress += dt * 0.45;
        if (this.world.purifyProgress >= 1) {
          this.world.purifyProgress = 0;
          this.world.elixirsPurified += 1;
          this.score += 250;
          this.unlockAchievement('PURE_ALCHEMIST', 'PURE ALCHEMIST');
          this.audio.playChime(987.77, 0.32, 0.06);
          this.showToast(`PURE ELIXIR #${this.world.elixirsPurified} (+250)`, 1.5);
        }
      } else {
        this.world.flaskTemp = Math.max(24, this.world.flaskTemp - dt * 6.5);
      }

      if (this.world.flaskTemp >= 75 && !this.world.tempWarned) {
        this.world.tempWarned = true;
        this.audio.playChime(293.66, 0.25, 0.06);
        this.showToast('TEMP WARNING · USE [SPACE]', 1.6);
      } else if (this.world.flaskTemp < 68) {
        this.world.tempWarned = false;
      }

      if (this.world.flaskTemp >= 100) {
        this.audio.playChime(174.61, 0.4, 0.075);
        this.showToast('FLASK OVERHEATED', 1.6);
        this.setState(GameState.GAME_OVER);
      }

      const targetLean = p.stance === 'RUN' ? 8 : p.stance === 'STEALTH' ? 5.5 : p.stance === 'WALK' ? 3 : 0;
      p.lean = lerp(p.lean, targetLean, 1 - Math.exp(-9 * dt));

      // Animation stride phase
      if (curSpeed > 14) {
        const animSpeed = p.stance === 'RUN'
          ? CONFIG.PLAYER_RUN_ANIM_SPEED
          : p.stance === 'STEALTH'
            ? CONFIG.PLAYER_STEALTH_ANIM_SPEED
            : CONFIG.PLAYER_WALK_ANIM_SPEED;
        p.animPhase += animSpeed * dt;

        // Leave frost footprints on frozen lake
        p.stepTimer -= dt;
        const stepInterval = p.stance === 'RUN' ? 0.2 : p.stance === 'STEALTH' ? 0.45 : 0.32;
        if (p.stepTimer <= 0) {
          p.stepTimer = stepInterval;
          p.footsteps.push({
            x: p.x + (p.facing > 0 ? -4 : 4),
            y: p.y + 1,
            radius: p.stance === 'RUN' ? 4.2 : 3.1,
            life: 1,
            stealth: stealthActive,
          });
          if (p.footsteps.length > 26) p.footsteps.shift();
        }
      }

      // Fade footsteps
      for (let i = p.footsteps.length - 1; i >= 0; i--) {
        p.footsteps[i].life -= dt * 0.42;
        if (p.footsteps[i].life <= 0) p.footsteps.splice(i, 1);
      }

      // Cold breath mist puffs
      p.breathTimer -= dt;
      if (p.breathTimer <= 0) {
        p.breathTimer = p.stance === 'RUN' ? 0.65 : p.stance === 'STEALTH' ? 2.4 : 1.7;
        p.breathPuffs.push({
          x: p.x + p.facing * 9,
          y: p.y - 54 + p.crouch * 16,
          vx: p.facing * 14,
          vy: -12,
          radius: p.stance === 'STEALTH' ? 2.6 : 3.8,
          life: 1,
        });
      }
      for (let i = p.breathPuffs.length - 1; i >= 0; i--) {
        const bp = p.breathPuffs[i];
        bp.x += bp.vx * dt;
        bp.y += bp.vy * dt;
        bp.radius += dt * 4.5;
        bp.life -= dt * 0.9;
        if (bp.life <= 0) p.breathPuffs.splice(i, 1);
      }
    }

    _updateHazards(dt) {
      const w = this.renderer.width;
      const h = this.renderer.height;
      const p = this.world.player;
      const isStealth = p.stance === 'STEALTH';

      // Move sliding ice block obstacles
      const blocks = this.world.levelMovingBlocks || [];
      for (let i = 0; i < blocks.length; i++) {
        const mb = blocks[i];
        mb.x = mb.nx * w;
        mb.y += mb.speed * mb.dir * dt;
        const minY = mb.minNy * h;
        const maxY = mb.maxNy * h;
        if (mb.y <= minY) { mb.y = minY; mb.dir = 1; }
        if (mb.y >= maxY) { mb.y = maxY; mb.dir = -1; }
      }

      // Check deep crevasses (safe if standing on a narrow ice bridge)
      const crevasses = this.world.levelCrevasses || [];
      const bridges = this.world.levelBridges || [];
      for (let i = 0; i < crevasses.length; i++) {
        const c = crevasses[i];
        const x1 = (c.nx - c.w * 0.5) * w;
        const x2 = (c.nx + c.w * 0.5) * w;
        const y1 = c.topNy * h;
        const y2 = c.botNy * h;
        if (p.x > x1 && p.x < x2 && p.y > y1 && p.y < y2) {
          let onBridge = false;
          for (let b = 0; b < bridges.length; b++) {
            const br = bridges[b];
            const bx1 = (br.nx - br.w * 0.5) * w;
            const bx2 = (br.nx + br.w * 0.5) * w;
            const by1 = (br.ny - br.h * 0.5) * h;
            const by2 = (br.ny + br.h * 0.5) * h;
            if (p.x >= bx1 && p.x <= bx2 && p.y >= by1 && p.y <= by2) {
              onBridge = true;
              break;
            }
          }
          if (!onBridge) {
            this.audio.playChime(174.61, 0.35, 0.07);
            this.showToast('FELL INTO CREVASSE', 1.5);
            this.setState(GameState.GAME_OVER);
            return;
          }
        }
      }

      // Check if player is concealed inside a vapour vent cloud
      let inVapour = false;
      const vents = this.world.levelVents || [];
      for (let i = 0; i < vents.length; i++) {
        const v = vents[i];
        if (CollisionSystem.distance(p.x, p.y, v.nx * w, v.ny * h) <= v.r) {
          inVapour = true;
          break;
        }
      }

      // Update patrolling Ice Watcher guardians
      const watchers = this.world.levelWatchers || [];
      for (let i = 0; i < watchers.length; i++) {
        const gw = watchers[i];
        gw.alert = false;

        // Check if active Ice Pulse stuns this guardian
        for (let k = 0; k < this.world.icePulses.length; k++) {
          const ip = this.world.icePulses[k];
          if (CollisionSystem.distance(gw.x, gw.y, ip.x, ip.y) <= ip.radius + 14 && gw.stunTimer <= 0) {
            gw.stunTimer = 2.6;
            gw.aiState = 'PATROL';
            gw.searchTimer = 0;
            this.showToast('WATCHER STUNNED', 1.2);
          }
        }

        if (gw.stunTimer > 0) {
          gw.stunTimer = Math.max(0, gw.stunTimer - dt);
          continue;
        }

        // Unique AI behaviors: PATROL, SEARCH (investigate last seen), CHASE (pursuit)
        const distToPlayer = CollisionSystem.distance(p.x, p.y, gw.x, gw.y);
        const effAlertRange = inVapour ? gw.alertRange * 0.35 : isStealth ? gw.alertRange * 0.55 : gw.alertRange;
        if ((gw.kind === 'golem' || gw.kind === 'ancient') && distToPlayer <= effAlertRange) {
          gw.alert = true;
          gw.aiState = 'CHASE';
          gw.searchX = p.x;
          gw.searchY = p.y;
          gw.searchTimer = 2.5;
          const pdx = p.x - gw.x;
          const pdy = p.y - gw.y;
          if (distToPlayer > 1) {
            gw.x += (pdx / distToPlayer) * gw.pursuitSpeed * dt;
            gw.y += (pdy / distToPlayer) * gw.pursuitSpeed * dt;
          }
        } else if (gw.kind === 'stalker' && this.world.detectionMeter >= 25 && !inVapour) {
          gw.aiState = 'SEARCH';
          gw.searchX = p.x;
          gw.searchY = p.y;
          gw.searchTimer = 2.2;
          const sdx = gw.searchX - gw.x;
          const sdy = gw.searchY - gw.y;
          const sdist = Math.hypot(sdx, sdy);
          if (sdist > 6) {
            gw.x += (sdx / sdist) * gw.speed * 1.15 * dt;
            gw.y += (sdy / sdist) * gw.speed * 1.15 * dt;
          }
        } else if (gw.searchTimer > 0) {
          gw.aiState = 'SEARCH';
          gw.searchTimer = Math.max(0, gw.searchTimer - dt);
          const sdx = gw.searchX - gw.x;
          const sdy = gw.searchY - gw.y;
          const sdist = Math.hypot(sdx, sdy);
          if (sdist > 6) {
            gw.x += (sdx / sdist) * gw.speed * 0.9 * dt;
            gw.y += (sdy / sdist) * gw.speed * 0.9 * dt;
          }
        } else {
          gw.aiState = 'PATROL';
          const target = gw.waypoints[gw.wpIndex];
          const tx = target.nx * w;
          const ty = target.ny * h;
          const dx = tx - gw.x;
          const dy = ty - gw.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 6) {
            gw.wpIndex = (gw.wpIndex + 1) % gw.waypoints.length;
          } else {
            gw.x += (dx / dist) * gw.speed * dt;
            gw.y += (dy / dist) * gw.speed * dt;
          }
        }

      // Short detection range (reduced in stealth / hidden in vapour)
        const effRange = inVapour ? gw.detectRange * 0.35 : isStealth ? gw.detectRange * 0.62 : gw.detectRange;
        if (CollisionSystem.distance(p.x, p.y, gw.x, gw.y) <= effRange) {
          gw.alert = true;
          this.world.detectionMeter = Math.min(100, this.world.detectionMeter + dt * (isStealth ? 42 : 78));
          if (this.world.detectionMeter >= 100) {
            this.world.detectionMeter = 0;
            this.health = Math.max(0, this.health - 35);
            this.score = Math.max(0, this.score - 50);
            this.audio.playChime(196, 0.35, 0.07);
            if (this.health <= 0) {
              this.showToast('DETECTED BY WATCHER', 1.5);
              this.setState(GameState.GAME_OVER);
            } else {
              this.showToast(`SPOTTED! -35 HP (-50 PTS)`, 1.4);
            }
            return;
          }
        }
      }

      // Update slow rotating spotlights (single or multiple crossing)
      const allSpotlights = this.world.spotlight
        ? [this.world.spotlight, ...(this.world.levelSpotlights || [])]
        : (this.world.levelSpotlights || []);
      for (let s = 0; s < allSpotlights.length; s++) {
        const sp = allSpotlights[s];
        const mid = (sp.minAngle + sp.maxAngle) * 0.5;
        const amp = (sp.maxAngle - sp.minAngle) * 0.5;
        const phase = sp.reverseFreq
          ? this.world.elapsed * sp.speed + Math.sin(this.world.elapsed * sp.reverseFreq) * 2.2
          : this.world.elapsed * sp.speed + s * 1.4;
        sp.angle = mid + Math.sin(phase) * amp;
        const baseHalf = sp.baseHalfAngle !== undefined ? sp.baseHalfAngle : (sp.baseHalfAngle = sp.halfAngle);
        const baseLen = sp.baseLengthRatio !== undefined ? sp.baseLengthRatio : (sp.baseLengthRatio = sp.lengthRatio);
        if (sp.pulseAngle) {
          sp.halfAngle = baseHalf + Math.sin(this.world.elapsed * 1.3 + s) * sp.pulseAngle;
        }
        if (sp.pulseLength) {
          sp.lengthRatio = baseLen + Math.cos(this.world.elapsed * 1.1 + s) * sp.pulseLength;
        }
        sp.alert = false;

        if (!inVapour && !isStealth) {
          const ox = sp.originNx * w;
          const oy = sp.originNy * h;
          const len = Math.max(w, h) * sp.lengthRatio;
          const dx = p.x - ox;
          const dy = p.y - oy;
          const d = Math.hypot(dx, dy);
          if (d <= len && d > 20) {
            const pa = Math.atan2(dy, dx);
            const diff = Math.abs(Math.atan2(Math.sin(pa - sp.angle), Math.cos(pa - sp.angle)));
            if (diff <= sp.halfAngle) {
              sp.alert = true;
              this.world.detectionMeter = Math.min(100, this.world.detectionMeter + dt * 68);
              if (this.world.detectionMeter >= 100) {
                this.world.detectionMeter = 0;
                this.health = Math.max(0, this.health - 35);
                this.score = Math.max(0, this.score - 50);
                this.audio.playChime(220, 0.35, 0.07);
                if (this.health <= 0) {
                  this.showToast('CAUGHT IN SPOTLIGHT', 1.5);
                  this.setState(GameState.GAME_OVER);
                } else {
                  this.showToast('SPOTLIGHT HIT! -35 HP (-50 PTS)', 1.4);
                }
                return;
              }
            }
          }
        }
      }

      // Decay detection meter when concealed or clear of cones (escape window)
      const anyAlert = watchers.some((w) => w.alert) || allSpotlights.some((s) => s.alert);
      if (!anyAlert) {
        this.world.detectionMeter = Math.max(0, this.world.detectionMeter - dt * (inVapour ? 52 : 35));
      }
      if (this.world.detectionMeter >= 40 && !this.world.detectWarned) {
        this.world.detectWarned = true;
        this.audio.playChime(329.63, 0.22, 0.055);
        this.showToast('DETECTION WARNING · HIDE!', 1.3);
      } else if (this.world.detectionMeter < 25) {
        this.world.detectWarned = false;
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
        this._updatePlayer(dt);
        this._updateHazards(dt);
        this._updateEssence(dt);
        this.tickCount += 1;
      }

      this.input.consumeFrame();
    }

    _updateHUD() {
      if (this.ui.hudPlayer && this.state !== GameState.TITLE) {
        this.ui.hudPlayer.textContent = this.playerName;
      }
      if (this.ui.hudHealth && this.state !== GameState.TITLE) {
        this.ui.hudHealth.textContent = String(this.health);
        if (this.ui.hudHealth.style) {
          this.ui.hudHealth.style.color = this.health <= 35 ? '#ff6b6b' : this.health <= 70 ? '#ffd68c' : '#72ffe0';
        }
      }
      if (this.ui.hudScore && this.state !== GameState.TITLE) {
        this.ui.hudScore.textContent = String(this.score);
      }
      if (this.ui.hudLevel && this.state !== GameState.TITLE) {
        this.ui.hudLevel.textContent = `${this.levelIndex + 1} / ${LEVEL_DEFS.length}`;
      }
      if (this.ui.hudObjective && this.state !== GameState.TITLE) {
        this.ui.hudObjective.textContent = this.objectives.getLabel();
      }
      if (this.ui.hudVapor && this.state !== GameState.TITLE) {
        this.ui.hudVapor.textContent = `${this.world.vaporCollected}/${this.world.vaporRequired}`;
      }
      if (this.ui.hudAssemblies && this.state !== GameState.TITLE) {
        const list = this.world.levelAssemblies || [];
        let ready = 0;
        for (let i = 0; i < list.length; i++) {
          if (list[i].state === 'READY' || list[i].state === 'PURIFIED') ready += 1;
        }
        this.ui.hudAssemblies.textContent = `${ready}/${list.length}`;
      }
      if (this.ui.hudPurity && this.state !== GameState.TITLE) {
        const pct = Math.round(clamp(this.world.purifyProgress, 0, 1) * 100);
        this.ui.hudPurity.textContent = `${pct}% · ${this.world.elixirsPurified}E`;
      }
      if (this.ui.hudTemp && this.state !== GameState.TITLE) {
        const temp = Math.round(this.world.flaskTemp);
        this.ui.hudTemp.textContent = `${temp}°C`;
        if (this.ui.hudTemp.style) {
          this.ui.hudTemp.style.color = temp >= 85 ? '#ff6b6b' : temp >= 70 ? '#ffd68c' : '#dff9ff';
        }
      }
      if (this.ui.hudDetect && this.state !== GameState.TITLE) {
        const det = Math.round(this.world.detectionMeter);
        this.ui.hudDetect.textContent = `${det}%`;
        if (this.ui.hudDetect.style) {
          this.ui.hudDetect.style.color = det >= 70 ? '#ff6b6b' : det >= 40 ? '#ffd68c' : '#72e4ff';
        }
      }
      if (this.ui.hudAch && this.state !== GameState.TITLE) {
        this.ui.hudAch.textContent = `${this.achievements.size}/5`;
      }
      if (this.ui.hudTime && this.state !== GameState.TITLE) {
        this.ui.hudTime.textContent = formatTime(this.playTime);
      }
      if (this.ui.hudStance && this.state !== GameState.TITLE && this.world.player) {
        this.ui.hudStance.textContent = this.world.player.stance;
      }
      if (this.ui.hudPulse && this.state !== GameState.TITLE) {
        this.ui.hudPulse.textContent = this.world.pulseCooldown > 0
          ? `${this.world.pulseCooldown.toFixed(1)}s`
          : 'READY';
      }

      if (this.debugVisible) {
        if (this.ui.dbgFps) this.ui.dbgFps.textContent = String(Math.round(this.fps));
        if (this.ui.dbgDt) this.ui.dbgDt.textContent = this.frameDtMs.toFixed(1);
        if (this.ui.dbgTicks) this.ui.dbgTicks.textContent = String(this.tickCount);
        if (this.ui.dbgSize) this.ui.dbgSize.textContent = `${this.renderer.width}x${this.renderer.height}`;
        if (this.ui.dbgDpr) this.ui.dbgDpr.textContent = String(this.renderer.dpr);
        if (this.ui.dbgState) this.ui.dbgState.textContent = this.state;
        if (this.ui.dbgLevel) this.ui.dbgLevel.textContent = String(this.levelIndex + 1);
        if (this.ui.dbgObj) this.ui.dbgObj.textContent = `${this.objectives.shardsCollected}/${this.objectives.shardsRequired}`;
        if (this.ui.dbgVapor) this.ui.dbgVapor.textContent = `${this.world.vaporCollected}/${this.world.vaporRequired}`;
        if (this.ui.dbgPos && this.world.player) {
          this.ui.dbgPos.textContent = `${Math.round(this.world.player.x)}, ${Math.round(this.world.player.y)}`;
        }
        if (this.ui.dbgStance && this.world.player) {
          this.ui.dbgStance.textContent = this.world.player.stance;
        }
        if (this.ui.dbgVel && this.world.player) {
          this.ui.dbgVel.textContent = `${Math.round(this.world.player.vx)}, ${Math.round(this.world.player.vy)}`;
        }
        if (this.ui.dbgInteract) {
          this.ui.dbgInteract.textContent = String(this.world.interactCount);
        }
        if (this.ui.dbgPulse) {
          this.ui.dbgPulse.textContent = String(this.world.pulseCount);
        }
        if (this.ui.dbgCam) {
          this.ui.dbgCam.textContent = `${Math.round(this.world.camera.x)}, ${Math.round(this.world.camera.y)}`;
        }
        if (this.ui.dbgSnow) {
          const totalSnow = this.world.snowFar.length + this.world.snowMid.length + this.world.snowNear.length;
          this.ui.dbgSnow.textContent = String(totalSnow);
        }
        if (this.ui.dbgBolt) {
          this.ui.dbgBolt.textContent = this.world.lightning.flash > 0.05 ? `FLASH (#${this.world.lightning.strikeCount})` : `CALM (${this.world.lightning.nextTimer.toFixed(1)}s)`;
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
    LEVEL_DEFS,
    CollisionSystem,
    ObjectiveManager,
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
