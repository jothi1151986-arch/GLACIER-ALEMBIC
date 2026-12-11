
"use strict";

// ==========================================
// G0832 - GLACIER ALEMBIC
// Complete 20-level 2D game engine
// ==========================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;

const $ = id => document.getElementById(id);

const screens = {
  start: $("startScreen"),
  pause: $("pauseScreen"),
  result: $("resultScreen")
};

const names = [
  "Frostline Approach",
  "Blueglass Ravine",
  "The Silent Shelf",
  "Crevasse Bridge",
  "Aurora Outpost",
  "Shiverstone Pass",
  "White Labyrinth",
  "Frozen Observatory",
  "Cornice Crossing",
  "Echoing Ice Hall",
  "Vapor Gardens",
  "Glacial Switchback",
  "Broken Foundry",
  "Crystalwind Basin",
  "The Deep Freeze",
  "Hollow Glacier",
  "Stormglass Vault",
  "Last Distillery",
  "Crown of Ice",
  "The Purest Dawn"
];

const keys = {};

let level = 0;
let running = false;
let paused = false;
let gameOver = false;
let lastTime = 0;
let exposure = 0;
let pulseCooldown = 0;
let soundEnabled = true;
let audio = null;

let player;
let vaporOrbs = [];
let obstacles = [];
let hazards = [];
let particles = [];

let machine;
let exit;
let distillCount = 0;
let elixirCreated = false;
let collected = 0;

// ==========================================
// SOUND SYSTEM
// ==========================================

function playSound(frequency = 440, duration = 0.1) {
  if (!soundEnabled) return;

  try {
    audio ||= new (
      window.AudioContext ||
      window.webkitAudioContext
    )();

    const oscillator = audio.createOscillator();
    const gain = audio.createGain();

    oscillator.frequency.value = frequency;
    oscillator.connect(gain);
    gain.connect(audio.destination);

    gain.gain.setValueAtTime(0.05, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audio.currentTime + duration
    );

    oscillator.start();
    oscillator.stop(audio.currentTime + duration);
  } catch (error) {
    console.log("Audio unavailable");
  }
}

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function random(min, max) {
  return Math.random() * (max - min) + min;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function circleRect(x, y, radius, rect) {
  const nearestX = clamp(x, rect.x, rect.x + rect.w);
  const nearestY = clamp(y, rect.y, rect.y + rect.h);

  return Math.hypot(
    x - nearestX,
    y - nearestY
  ) < radius;
}

// ==========================================
// CREATE LEVEL
// ==========================================

function createLevel(number) {
  level = number;

  player = {
    x: 65,
    y: HEIGHT / 2,
    radius: 13,
    speed: 190,
    invulnerable: 0
  };

  machine = {
    x: WIDTH * 0.52,
    y: HEIGHT * 0.5,
    radius: 25
  };

  exit = {
    x: WIDTH - 60,
    y: HEIGHT / 2,
    radius: 23
  };

  const vaporCount = 3 + Math.floor(level / 4);

  const positions = [
    [230, 140],
    [290, 460],
    [420, 250],
    [670, 430],
    [750, 140],
    [510, 520]
  ];

  vaporOrbs = positions.slice(0, vaporCount).map(pos => ({
    x: pos[0] + random(-15, 15),
    y: pos[1] + random(-15, 15),
    radius: 10,
    collected: false,
    phase: random(0, 6)
  }));

  collected = 0;

  obstacles = [];

  const obstacleCount = 3 + Math.min(level, 9);

  for (let i = 0; i < obstacleCount; i++) {
    const x = random(150, WIDTH - 170);
    const y = random(65, HEIGHT - 65);

    const rect = {
      x,
      y,
      w: random(40, 85),
      h: random(25, 55)
    };

    if (
      x < 170 ||
      Math.abs(x - machine.x) < 85 ||
      Math.abs(x - exit.x) < 100
    ) {
      i--;
      continue;
    }

    obstacles.push(rect);
  }

  hazards = [];

  const hazardCount = Math.min(
    1 + Math.floor(level / 3),
    6
  );

  for (let i = 0; i < hazardCount; i++) {
    hazards.push({
      x: random(200, WIDTH - 150),
      y: random(70, HEIGHT - 70),
      radius: 19 + random(0, 8),
      vx: random(25, 50) * (Math.random() < 0.5 ? 1 : -1),
      vy: random(15, 35) * (Math.random() < 0.5 ? 1 : -1),
      stunned: 0
    });
  }

  exposure = 0;
  distillCount = 0;
  elixirCreated = false;
  pulseCooldown = 0;
  particles = [];

  updateDashboard();
}

// ==========================================
// DASHBOARD
// ==========================================

function updateDashboard() {
  $("levelDisplay").textContent =
    String(level + 1).padStart(2, "0") + " / 20";

  $("levelName").textContent = names[level];

  $("vaporDisplay").textContent =
    collected + " / " + vaporOrbs.length;

  $("elixirDisplay").textContent =
    elixirCreated ? "PURE ELIXIR" : "NOT READY";

  $("machineDisplay").textContent =
    elixirCreated
      ? "Alembic activated"
      : "Find the alembic";

  $("exposureBar").style.width = exposure + "%";

  $("exposureText").textContent =
    exposure > 65 ? "DANGER!" : "Stay hidden";
}

// ==========================================
// PLAYER MOVEMENT
// ==========================================

function movePlayer(dx, dy, dt) {
  const magnitude = Math.hypot(dx, dy);

  if (!magnitude) return;

  dx /= magnitude;
  dy /= magnitude;

  const stealth =
    keys.ShiftLeft || keys.ShiftRight;

  const speed = player.speed * (stealth ? 0.55 : 1);

  const nextX = clamp(
    player.x + dx * speed * dt,
    player.radius + 10,
    WIDTH - player.radius - 10
  );

  const nextY = clamp(
    player.y + dy * speed * dt,
    player.radius + 10,
    HEIGHT - player.radius - 10
  );

  let blocked = obstacles.some(o =>
    circleRect(nextX, player.y, player.radius, o)
  );

  if (!blocked) player.x = nextX;

  blocked = obstacles.some(o =>
    circleRect(player.x, nextY, player.radius, o)
  );

  if (!blocked) player.y = nextY;
}

// ==========================================
// ROTATING SPOTLIGHT
// ==========================================

function spotlightAngle() {
  return performance.now() * 0.00035 + level * 0.37;
}

function playerDetected() {
  const dx = player.x - WIDTH / 2;
  const dy = player.y - HEIGHT / 2;

  const angle = Math.atan2(dy, dx);
  const spotlight = spotlightAngle();

  const difference = Math.atan2(
    Math.sin(angle - spotlight),
    Math.cos(angle - spotlight)
  );

  const range = 255 + level * 5;

  return (
    Math.hypot(dx, dy) < range &&
    Math.abs(difference) < 0.43
  );
}

// ==========================================
// VAPOR COLLECTION
// ==========================================

function collectVapor() {
  vaporOrbs.forEach(orb => {
    if (orb.collected) return;

    if (
      distance(player, orb) <
      player.radius + orb.radius + 3
    ) {
      orb.collected = true;
      collected++;

      playSound(620, 0.12);
      createParticles(orb.x, orb.y, "#91f2ff");

      updateDashboard();
    }
  });
}

// ==========================================
// ALCHEMY SYSTEM
// ==========================================

function operateMachine() {
  if (distance(player, machine) > 65) return;

  if (collected < vaporOrbs.length) {
    $("machineDisplay").textContent =
      "Collect every vapor first!";

    playSound(150);
    return;
  }

  if (elixirCreated) return;

  distillCount++;

  playSound(400 + distillCount * 100);

  $("machineDisplay").textContent =
    "Distillation: " + distillCount + " / 3";

  if (distillCount >= 3) {
    elixirCreated = true;

    createParticles(machine.x, machine.y, "#64ffbd");

    playSound(850, 0.3);

    $("machineDisplay").textContent =
      "Pure elixir ready!";

    updateDashboard();
  }
}

// ==========================================
// ICE PULSE ABILITY
// ==========================================

function icePulse() {
  if (pulseCooldown > 0) return;

  pulseCooldown = 3;

  hazards.forEach(hazard => {
    if (distance(player, hazard) < 140) {
      hazard.stunned = 2.2;
    }
  });

  exposure = Math.max(0, exposure - 25);

  createParticles(player.x, player.y, "#8eefff");

  playSound(260, 0.2);
  updateDashboard();
}

// ==========================================
// INTERACTION
// ==========================================

function interact() {
  if (distance(player, machine) < 65) {
    operateMachine();
    return;
  }

  if (distance(player, exit) < 75) {
    if (elixirCreated) {
      completeLevel();
    } else {
      $("exposureText").textContent =
        "Distil the elixir first!";

      playSound(160);
    }
  }
}

// ==========================================
// HAZARD MOVEMENT
// ==========================================

function updateHazards(dt) {
  hazards.forEach(hazard => {
    if (hazard.stunned > 0) {
      hazard.stunned -= dt;
      return;
    }

    hazard.x += hazard.vx * dt;
    hazard.y += hazard.vy * dt;

    if (hazard.x < 125 || hazard.x > WIDTH - 125) {
      hazard.vx *= -1;
    }

    if (hazard.y < 45 || hazard.y > HEIGHT - 45) {
      hazard.vy *= -1;
    }

    if (
      distance(player, hazard) <
      player.radius + hazard.radius &&
      player.invulnerable <= 0
    ) {
      player.x = 65;
      player.y = HEIGHT / 2;
      exposure = Math.min(100, exposure + 15);
      player.invulnerable = 1.2;

      playSound(130);
    }
  });
}

// ==========================================
// STEALTH EXPOSURE
// ==========================================

function updateStealth(dt) {
  const stealth =
    keys.ShiftLeft || keys.ShiftRight;

  if (playerDetected() && !stealth) {
    exposure += dt * (15 + level * 0.5);
  } else {
    exposure -= dt * 23;
  }

  exposure = clamp(exposure, 0, 100);

  if (exposure >= 100) {
    player.x = 65;
    player.y = HEIGHT / 2;
    exposure = 0;
    player.invulnerable = 1.5;
    playSound(110);
  }
}

// ==========================================
// PARTICLE EFFECTS
// ==========================================

function createParticles(x, y, color) {
  for (let i = 0; i < 20; i++) {
    particles.push({
      x,
      y,
      vx: random(-130, 130),
      vy: random(-130, 130),
      life: 0.55,
      color
    });
  }
}

function updateParticles(dt) {
  particles = particles.filter(p => p.life > 0);

  particles.forEach(p => {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  });
}

// ==========================================
// LEVEL PROGRESSION
// ==========================================

function completeLevel() {
  if (gameOver) return;

  gameOver = true;
  running = false;

  $("resultTag").textContent =
    "LEVEL " + (level + 1) + " COMPLETE";

  $("resultTitle").innerHTML =
    "PURE <span>ELIXIR!</span>";

  $("resultText").textContent =
    level === 19
      ? "You have completed all 20 expeditions!"
      : "The next frozen frontier is waiting.";

  $("nextBtn").textContent =
    level === 19 ? "PLAY AGAIN" : "NEXT LEVEL";

  screens.result.classList.remove("hidden");

  playSound(750, 0.3);
}

function nextLevel() {
  screens.result.classList.add("hidden");

  if (level === 19) {
    startGame();
    return;
  }

  createLevel(level + 1);

  gameOver = false;
  paused = false;
  running = true;

  lastTime = performance.now();

  requestAnimationFrame(gameLoop);
}

// ==========================================
// DRAW BACKGROUND
// ==========================================

function drawBackground() {
  const gradient = ctx.createLinearGradient(
    0, 0, WIDTH, HEIGHT
  );

  gradient.addColorStop(0, "#123b50");
  gradient.addColorStop(0.5, "#0a2639");
  gradient.addColorStop(1, "#041521");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Ice grid
  ctx.strokeStyle = "rgba(135,220,245,0.07)";
  ctx.lineWidth = 1;

  for (let x = 0; x < WIDTH; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, HEIGHT);
    ctx.stroke();
  }

  for (let y = 0; y < HEIGHT; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y);
    ctx.stroke();
  }

  // Snow particles in background
  for (let i = 0; i < 100; i++) {
    const x = (i * 137 + level * 29) % WIDTH;
    const y = (i * 83 + performance.now() * 0.02) % HEIGHT;

    ctx.fillStyle = "rgba(210,245,255,0.3)";
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.strokeStyle = "#63b9d1";
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, WIDTH - 16, HEIGHT - 16);
}

// ==========================================
// DRAW OBSTACLES
// ==========================================

function drawObstacles() {
  obstacles.forEach(o => {
    ctx.fillStyle = "#244e62";
    ctx.fillRect(o.x, o.y, o.w, o.h);

    ctx.strokeStyle = "#8bd8eb";
    ctx.lineWidth = 2;
    ctx.strokeRect(o.x, o.y, o.w, o.h);

    ctx.fillStyle = "rgba(220,250,255,.22)";
    ctx.fillRect(o.x + 5, o.y + 5, o.w - 10, 4);
  });
}

// ==========================================
// DRAW SPOTLIGHT
// ==========================================

function drawSpotlight() {
  ctx.save();

  ctx.translate(WIDTH / 2, HEIGHT / 2);
  ctx.rotate(spotlightAngle());

  ctx.fillStyle = "rgba(255,235,165,0.12)";

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, 255 + level * 5, -0.43, 0.43);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

// ==========================================
// DRAW VAPOR
// ==========================================

function drawVapor() {
  vaporOrbs.forEach(orb => {
    if (orb.collected) return;

    orb.phase += 0.035;

    const radius =
      orb.radius + Math.sin(orb.phase) * 2;

    ctx.beginPath();
    ctx.arc(orb.x, orb.y, radius + 8, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(90,220,255,.16)";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(orb.x, orb.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#8ef1ff";
    ctx.fill();

    ctx.strokeStyle = "#eaffff";
    ctx.stroke();
  });
}

// ==========================================
// DRAW MACHINE
// ==========================================

function drawMachine() {
  ctx.save();

  ctx.translate(machine.x, machine.y);

  ctx.fillStyle =
    elixirCreated ? "#4cdaa4" : "#388eaa";

  ctx.beginPath();
  ctx.arc(0, 0, machine.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#c5f8ff";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#062c3c";
  ctx.fillRect(-9, -18, 18, 36);

  ctx.fillStyle = "#c0faff";
  ctx.beginPath();
  ctx.arc(
    0, -8,
    5 + Math.sin(performance.now() * 0.006) * 2,
    0, Math.PI * 2
  );
  ctx.fill();

  ctx.restore();

  drawLabel("ALEMBIC", machine.x, machine.y + 42);
}

// ==========================================
// DRAW EXIT
// ==========================================

function drawExit() {
  ctx.beginPath();
  ctx.arc(exit.x, exit.y, 30, 0, Math.PI * 2);

  ctx.fillStyle = elixirCreated
    ? "rgba(60,255,170,.3)"
    : "rgba(70,140,170,.15)";

  ctx.fill();

  ctx.fillStyle = elixirCreated ? "#59ffc0" : "#527c91";

  ctx.fillRect(exit.x - 12, exit.y - 20, 24, 40);

  ctx.strokeStyle = "#d0f8ff";
  ctx.strokeRect(exit.x - 12, exit.y - 20, 24, 40);

  drawLabel("EXIT", exit.x, exit.y + 42);
}

// ==========================================
// DRAW HAZARDS
// ==========================================

function drawHazards() {
  hazards.forEach(h => {
    ctx.fillStyle = h.stunned ? "#a7f3ff" : "#739bad";

    ctx.beginPath();
    ctx.moveTo(h.x - h.radius, h.y - h.radius / 2);
    ctx.lineTo(h.x + h.radius * 0.6, h.y - h.radius);
    ctx.lineTo(h.x + h.radius, h.y + h.radius * 0.4);
    ctx.lineTo(h.x, h.y + h.radius);
    ctx.lineTo(h.x - h.radius, h.y + h.radius * 0.3);
    ctx.closePath();

    ctx.fill();

    ctx.strokeStyle = "#d2f7ff";
    ctx.stroke();
  });
}

// ==========================================
// DRAW PLAYER
// ==========================================

function drawPlayer() {
  ctx.save();

  ctx.translate(player.x, player.y);

  if (
    player.invulnerable > 0 &&
    Math.floor(performance.now() / 100) % 2
  ) {
    ctx.globalAlpha = 0.35;
  }

  ctx.fillStyle = "#d7faff";

  ctx.beginPath();
  ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#37c7e8";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#174b61";
  ctx.fillRect(-5, -3, 10, 6);

  ctx.restore();
}

// ==========================================
// DRAW INTERACTION PROMPT
// ==========================================

function drawPrompt() {
  let message = "";

  if (distance(player, machine) < 65) {
    message = collected === vaporOrbs.length
      ? "E - OPERATE ALEMBIC"
      : "COLLECT ALL VAPOR";
  } else if (distance(player, exit) < 75) {
    message = elixirCreated
      ? "E - ESCAPE"
      : "EXIT LOCKED";
  }

  if (!message) return;

  ctx.fillStyle = "rgba(0,15,25,.85)";
  ctx.fillRect(player.x - 100, player.y - 43, 200, 24);

  ctx.fillStyle = "#d9faff";
  ctx.font = "12px Oxanium";
  ctx.textAlign = "center";

  ctx.fillText(message, player.x, player.y - 27);
}

function drawLabel(text, x, y) {
  ctx.fillStyle = "#d5f7ff";
  ctx.font = "11px Oxanium";
  ctx.textAlign = "center";
  ctx.fillText(text, x, y);
}

// ==========================================
// DRAW COMPLETE SCENE
// ==========================================

function render() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);

  drawBackground();
  drawObstacles();
  drawSpotlight();
  drawHazards();
  drawVapor();
  drawMachine();
  drawExit();
  drawPlayer();
  drawPrompt();

  // Ice pulse cooldown
  ctx.fillStyle = "rgba(0,15,25,.8)";
  ctx.fillRect(WIDTH - 195, 18, 175, 30);

  ctx.fillStyle = "#c8f4ff";
  ctx.font = "12px Oxanium";
  ctx.textAlign = "left";

  ctx.fillText(
    "ICE PULSE: " +
    (pulseCooldown > 0
      ? pulseCooldown.toFixed(1) + "s"
      : "READY"),
    WIDTH - 185,
    38
  );

  // Particles
  particles.forEach(p => {
    ctx.globalAlpha = Math.max(0, p.life / 0.55);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, 4, 4);
    ctx.globalAlpha = 1;
  });
}

// ==========================================
// GAME UPDATE
// ==========================================

function update(dt) {
  let dx = 0;
  let dy = 0;

  if (keys.KeyW || keys.ArrowUp) dy--;
  if (keys.KeyS || keys.ArrowDown) dy++;
  if (keys.KeyA || keys.ArrowLeft) dx--;
  if (keys.KeyD || keys.ArrowRight) dx++;

  movePlayer(dx, dy, dt);

  player.invulnerable = Math.max(
    0,
    player.invulnerable - dt
  );

  pulseCooldown = Math.max(
    0,
    pulseCooldown - dt
  );

  updateHazards(dt);
  collectVapor();
  updateStealth(dt);
  updateParticles(dt);

  if (
    distance(player, exit) <
      player.radius + exit.radius &&
    elixirCreated
  ) {
    completeLevel();
  }

  updateDashboard();
}

// ==========================================
// MAIN GAME LOOP
// ==========================================

function gameLoop(timestamp) {
  if (!running || paused) return;

  const dt = Math.min(
    (timestamp - lastTime) / 1000,
    0.033
  );

  lastTime = timestamp;

  update(dt);
  render();

  if (running && !paused) {
    requestAnimationFrame(gameLoop);
  }
}

// ==========================================
// START / PAUSE / RESTART
// ==========================================

function startGame() {
  level = 0;
  createLevel(0);

  screens.start.classList.add("hidden");
  screens.pause.classList.add("hidden");
  screens.result.classList.add("hidden");

  running = true;
  paused = false;
  gameOver = false;

  lastTime = performance.now();

  requestAnimationFrame(gameLoop);
}

function togglePause() {
  if (!running || gameOver) return;

  paused = !paused;

  screens.pause.classList.toggle(
    "hidden",
    !paused
  );

  if (!paused) {
    lastTime = performance.now();
    requestAnimationFrame(gameLoop);
  }
}

function restartLevel() {
  createLevel(level);

  screens.pause.classList.add("hidden");

  paused = false;
  running = true;
  gameOver = false;

  lastTime = performance.now();

  requestAnimationFrame(gameLoop);
}

// ==========================================
// KEYBOARD INPUT
// ==========================================

window.addEventListener("keydown", event => {
  if (
    ["ArrowUp", "ArrowDown", "ArrowLeft",
     "ArrowRight", "Space"].includes(event.code)
  ) {
    event.preventDefault();
  }

  if (
    event.repeat &&
    ["KeyE", "Escape", "Space"].includes(event.code)
  ) return;

  keys[event.code] = true;

  if (!running || paused) return;

  if (event.code === "KeyE") {
    interact();
  }

  if (event.code === "Space") {
    icePulse();
  }
});

window.addEventListener("keyup", event => {
  keys[event.code] = false;
});

// ==========================================
// BUTTON EVENTS
// ==========================================

$("startBtn").addEventListener("click", startGame);

$("pauseBtn").addEventListener("click", togglePause);

$("resumeBtn").addEventListener("click", togglePause);

$("restartBtn").addEventListener("click", restartLevel);

$("nextBtn").addEventListener("click", nextLevel);

$("soundBtn").addEventListener("click", () => {
  soundEnabled = !soundEnabled;

  $("soundBtn").textContent =
    soundEnabled ? "SOUND ON" : "SOUND OFF";

  if (soundEnabled) playSound(500);
});

// ==========================================
// INITIALIZE
// ==========================================

createLevel(0);
render();

console.log("G0832 GLACIER ALEMBIC INITIALIZED");
console.log("20 levels loaded.");
