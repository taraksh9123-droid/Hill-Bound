const canvas = document.getElementById('gameCanvas');
const context = canvas.getContext('2d');
const frame = document.querySelector('.game-frame');
const distanceValue = document.getElementById('distanceValue');
const coinValue = document.getElementById('coinValue');
const fuelValue = document.getElementById('fuelValue');
const fuelBar = document.getElementById('fuelBar');
const speedValue = document.getElementById('speedValue');
const speedBar = document.getElementById('speedBar');
const airTimeValue = document.getElementById('airTimeValue');
const levelValue = document.getElementById('levelValue');
const bestValue = document.getElementById('bestValue');
const centerMessage = document.getElementById('centerMessage');
const gameOver = document.getElementById('gameOver');
const gameOverTitle = document.getElementById('gameOverTitle');
const gameOverStats = document.getElementById('gameOverStats');
const statusText = document.getElementById('statusText');
const restartButton = document.getElementById('restartButton');
const playAgainButton = document.getElementById('playAgain');
const mobileButtons = document.querySelectorAll('.control-button');

const input = { gas: false, brake: false };
const colors = { ink: '#202629', orange: '#f26b38', yellow: '#f8c34f', green: '#8bbf67', dirt: '#9c693e', darkDirt: '#684a35' };
const LEVELS = [
  { name: 'CITY EDGE', target: 0 },
  { name: 'MIDTOWN', target: 180 },
  { name: 'DOWNTOWN', target: 420 },
  { name: 'SKYLINE', target: 700 },
  { name: 'SUMMIT', target: 1000 }
];
let pixelRatio = 1;
let width = 900;
let height = 600;
let terrain = [];
let coins = [];
let fuelStations = [];
let stones = [];
let grassTufts = [];
let backgroundClouds = [];
let backgroundBuildings = [];
let nextGrassX = 9000;
let nextBuildingX = 9000;
let particles = [];
let lastTime = 0;
let elapsed = 0;
let cameraX = 0;
let nextCoinX = 470;
let nextFuelStationX = 2150;
let bestDistance = Number(localStorage.getItem('hillbound-best') || 0);
let run = null;

bestValue.textContent = String(bestDistance).padStart(3, '0');

function getLevelForDistance(distance) {
  let currentLevel = 1;
  for (let index = 1; index < LEVELS.length; index += 1) {
    if (distance >= LEVELS[index].target) currentLevel = index + 1;
  }
  return currentLevel;
}

function resizeCanvas() {
  const bounds = frame.getBoundingClientRect();
  pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  width = bounds.width;
  height = bounds.height;
  canvas.width = Math.floor(width * pixelRatio);
  canvas.height = Math.floor(height * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}

function groundY(x) {
  const base = height * 0.68;
  return base + Math.sin(x * 0.006) * 35 + Math.sin(x * 0.014 + 1.7) * 24 + Math.sin(x * 0.0021 + 4) * 45;
}

function createWorld() {
  terrain = [];
  coins = [];
  fuelStations = [];
  stones = [];
  grassTufts = [];
  backgroundClouds = [];
  backgroundBuildings = [];
  nextGrassX = 9000;
  nextBuildingX = 9000;
  nextCoinX = 470;
  nextFuelStationX = 2150;
  for (let x = -300; x < 9000; x += 16) terrain.push({ x, y: groundY(x) });
  for (let x = -300; x < 9000; x += 68) {
    const stoneWave = Math.sin(x * .047) + Math.sin(x * .013 + 2.4);
    if (stoneWave > -.65) {
      stones.push({ x, depth: 18 + Math.abs(Math.sin(x * .031)) * 105, size: 5 + Math.abs(Math.sin(x * .071)) * 8, rotation: Math.sin(x * .019) * .3 });
    }
  }
  for (let x = -320; x < 9000; x += 19) {
    if (Math.sin(x * .11) + Math.sin(x * .037 + 1.8) > -.25) grassTufts.push({ x, height: 6 + Math.abs(Math.sin(x * .063)) * 8, lean: Math.sin(x * .17) * 3 });
  }
  for (let x = -500; x < 9000; x += 540) backgroundClouds.push({ x, y: 90 + Math.abs(Math.sin(x * .021)) * 100, scale: .65 + Math.abs(Math.sin(x * .037)) * .55 });
  for (let x = -580; x < 9000; x += 110) {
    const buildingWidth = 36 + Math.abs(Math.sin(x * .07)) * 38;
    const buildingHeight = 48 + Math.abs(Math.sin(x * .11 + 1.3)) * 120 + (x % 220 === 0 ? 30 : 0);
    backgroundBuildings.push({
      x,
      width: buildingWidth,
      height: buildingHeight,
      tint: x % 2 === 0 ? '#3c5367' : '#2d4257',
      accent: x % 3 === 0 ? '#5e7b8d' : '#4c6479'
    });
  }
  ensurePickupsAhead(9000);
}

function ensurePickupsAhead(maxX) {
  while (nextCoinX <= maxX) {
    coins.push({ x: nextCoinX, y: groundY(nextCoinX) - 58, collected: false, phase: Math.random() * 8 });
    nextCoinX += 210;
  }
  while (nextFuelStationX <= maxX) {
    fuelStations.push({ x: nextFuelStationX, y: groundY(nextFuelStationX), used: false });
    nextFuelStationX += 2000;
  }
  ensureSceneryAhead(maxX);
}

function ensureSceneryAhead(maxX) {
  while (nextGrassX <= maxX) {
    if (Math.sin(nextGrassX * .11) + Math.sin(nextGrassX * .037 + 1.8) > -.25) grassTufts.push({ x: nextGrassX, height: 6 + Math.abs(Math.sin(nextGrassX * .063)) * 8, lean: Math.sin(nextGrassX * .17) * 3 });
    nextGrassX += 19;
  }
  while (nextBuildingX <= maxX) {
    const buildingWidth = 38 + Math.abs(Math.sin(nextBuildingX * .08)) * 42;
    const buildingHeight = 60 + Math.abs(Math.sin(nextBuildingX * .12 + .8)) * 130;
    backgroundBuildings.push({
      x: nextBuildingX,
      width: buildingWidth,
      height: buildingHeight,
      tint: nextBuildingX % 140 > 70 ? '#2d465d' : '#3e5d76',
      accent: nextBuildingX % 110 < 55 ? '#7095a8' : '#526d7f'
    });
    nextBuildingX += 110;
  }
}

function resetGame() {
  createWorld();
  run = { x: 150, y: groundY(150) - 40, vx: 0, vy: 0, angle: 0, angularVelocity: 0, wheelSpin: 0, fuel: 100, coins: 0, distance: 0, level: 1, airTime: 0, lastAirTime: 0, airborne: false, groundContactTime: 0, contactAngle: 0, active: true, started: false };
  cameraX = 0;
  particles = [];
  centerMessage.classList.remove('hidden');
  gameOver.classList.remove('visible');
  statusText.textContent = 'RUN IN PROGRESS';
  updateHud();
}

function updateHud() {
  const distance = Math.max(0, Math.floor((run.x - 150) / 10));
  run.distance = distance;
  run.level = getLevelForDistance(distance);
  distanceValue.textContent = String(distance).padStart(3, '0');
  coinValue.textContent = run.coins;
  airTimeValue.textContent = Math.max(run.airTime, run.lastAirTime).toFixed(1);
  levelValue.textContent = String(run.level);
  const speed = Math.min(220, Math.round(Math.abs(run.vx) * 0.42));
  speedValue.textContent = String(speed).padStart(3, '0');
  speedBar.style.width = `${(speed / 220) * 100}%`;
  const fuel = Math.max(0, Math.ceil(run.fuel));
  fuelValue.textContent = `${fuel}%`;
  fuelBar.style.width = `${fuel}%`;
  fuelBar.style.background = fuel < 25 ? colors.orange : '#8bbf67';
  if (run.active && run.started && !gameOver.classList.contains('visible')) {
    const levelName = LEVELS[Math.min(run.level - 1, LEVELS.length - 1)].name;
    statusText.textContent = `${levelName} · LEVEL ${run.level}`;
  }
}

function terrainHeightAt(x) { return groundY(x); }

function update(delta) {
  if (!run.active) return;
  const dt = Math.min(delta, 0.033);
  const throttle = input.gas && run.fuel > 0 ? 1 : 0;
  const braking = input.brake ? 1 : 0;
  const tiltInput = braking - (input.gas ? 1 : 0);
  const slope = (terrainHeightAt(run.x + 24) - terrainHeightAt(run.x - 24)) / 48;
  const longHillSlope = (terrainHeightAt(run.x + 220) - terrainHeightAt(run.x - 40)) / 260;
  const wasStarted = run.started;
  if (throttle || braking) run.started = true;
  if (run.started) centerMessage.classList.add('hidden');

  run.fuel = Math.max(0, run.fuel - throttle * dt * 2.45);
  run.vx += (throttle * 760 - braking * 760 - slope * 210 - run.vx * 0.74) * dt;
  run.vx = Math.max(-420, Math.min(620, run.vx));
  run.vy += 930 * dt;
  run.x += run.vx * dt;
  ensurePickupsAhead(run.x + 9000);
  run.y += run.vy * dt;
  run.wheelSpin += (run.vx / 18) * dt;

  if (run.airborne) {
    const airTurnStrength = 9.5;
    run.angularVelocity += (tiltInput * airTurnStrength - run.angularVelocity * 1.6) * dt;
    run.angularVelocity = Math.max(-2.6, Math.min(2.6, run.angularVelocity));
  } else {
    run.angularVelocity += ((slope * 0.4) - run.angle * 3.4 - run.angularVelocity * 4.2) * dt;
    run.angularVelocity *= 0.9;
    if (Math.abs(run.angularVelocity) < 0.02) run.angularVelocity = 0;
  }

  run.angle += run.angularVelocity * dt;

  const wheelBase = 78;
  const wheelRadius = 18;
  const frontWheel = { x: run.x + Math.cos(run.angle) * wheelBase / 2, y: run.y + Math.sin(run.angle) * wheelBase / 2 + 22 };
  const rearWheel = { x: run.x - Math.cos(run.angle) * wheelBase / 2, y: run.y - Math.sin(run.angle) * wheelBase / 2 + 22 };
  const frontGround = terrainHeightAt(frontWheel.x);
  const rearGround = terrainHeightAt(rearWheel.x);
  const frontClearance = frontGround - (frontWheel.y + wheelRadius);
  const rearClearance = rearGround - (rearWheel.y + wheelRadius);
  const deepestPenetration = Math.max(0, -frontClearance, -rearClearance);
  const wasAirborne = run.airborne;
  const airborne = frontClearance > 2 && rearClearance > 2;
  const landingAngle = Math.atan2(Math.sin(run.angle), Math.cos(run.angle));
  const upsideDownLanding = !airborne && Math.abs(landingAngle) > Math.PI / 2;
  if (airborne && !wasAirborne && longHillSlope < -0.12) {
    const speedLift = Math.min(180, Math.abs(run.vx) * 0.38);
    const hillLift = Math.max(0, -longHillSlope) * 120;
    run.vy -= 170 + speedLift + hillLift;
  }
  if (airborne) {
    run.airTime += dt;
    run.groundContactTime = 0;
  } else if (run.airborne) {
    run.lastAirTime = run.airTime;
    run.airTime = 0;
    run.groundContactTime = 0;
    run.contactAngle = landingAngle;
  } else {
    run.groundContactTime += dt;
  }
  run.airborne = airborne;
  if (deepestPenetration > 0) {
    run.y -= deepestPenetration;
    run.vy *= -0.12;
    if (!upsideDownLanding) run.angle += (slope - run.angle) * 0.18;
    if (Math.abs(run.vy) > 35 && wasStarted) emitDust(rearWheel.x, rearGround - 2);
  }
  if (!airborne && Math.random() < dt * 20 && ((throttle && run.vx > 25) || (braking && run.vx < -25))) emitDriveDust(rearWheel.x, rearGround - 2, run.vx < 0);
  if (!airborne && Math.abs(run.contactAngle) > Math.PI / 2 && run.groundContactTime > 0.08) endRun('CRASHED');
  if (run.active && run.fuel <= 0 && !airborne && Math.abs(run.vx) < 10) endRun('OUT OF FUEL');

  for (const coin of coins) {
    if (!coin.collected && Math.hypot(coin.x - run.x, coin.y - (run.y - 8)) < 42) {
      coin.collected = true;
      run.coins += 1;
      emitCoinBurst(coin.x, coin.y);
    }
  }
  for (const station of fuelStations) {
    if (!station.used && Math.abs(station.x - run.x) < 65 && Math.abs(station.y - run.y) < 75) {
      station.used = true;
      run.fuel = 100;
      emitFuelBurst(station.x, station.y - 42);
    }
  }
  particles = particles.filter(particle => particle.life > 0);
  for (const particle of particles) { particle.x += particle.vx * dt; particle.y += particle.vy * dt; particle.vy += 180 * dt; particle.life -= dt; }
  cameraX += (run.x - width * 0.34 - cameraX) * Math.min(1, dt * 4.5);

  updateHud();
}

function emitDust(x, y) { for (let index = 0; index < 3; index += 1) particles.push({ x, y, vx: -25 - Math.random() * 35, vy: -20 - Math.random() * 35, size: 3 + Math.random() * 5, life: .35 + Math.random() * .25, color: '#e7d2b4' }); }
function emitDriveDust(x, y, reversing) { for (let index = 0; index < 2; index += 1) particles.push({ x, y, vx: reversing ? 18 + Math.random() * 28 : -24 - Math.random() * 42, vy: -12 - Math.random() * 28, size: 2 + Math.random() * 4, life: .28 + Math.random() * .2, color: reversing ? '#c68b56' : '#d9a16a' }); }
function emitCoinBurst(x, y) { for (let index = 0; index < 8; index += 1) particles.push({ x, y, vx: (Math.random() - .5) * 100, vy: -50 - Math.random() * 80, size: 2 + Math.random() * 3, life: .5, color: colors.yellow }); }
function emitFuelBurst(x, y) { for (let index = 0; index < 12; index += 1) particles.push({ x, y, vx: (Math.random() - .5) * 120, vy: -40 - Math.random() * 90, size: 2 + Math.random() * 3, life: .7, color: colors.green }); }

function endRun(title) {
  run.active = false;
  gameOverTitle.textContent = title;
  gameOverStats.textContent = `You reached ${run.distance} m with ${run.coins} coins`;
  gameOver.classList.add('visible');
  statusText.textContent = title === 'CRASHED' ? 'PAUSED AFTER CRASH' : 'RUN COMPLETE';
  if (run.distance > bestDistance) { bestDistance = run.distance; localStorage.setItem('hillbound-best', bestDistance); bestValue.textContent = String(bestDistance).padStart(3, '0'); }
  if (run.active === false && gameOverTitle.textContent === title) {
    const levelName = LEVELS[Math.min(run.level - 1, LEVELS.length - 1)].name;
    gameOverStats.textContent = `You reached ${run.distance} m in ${levelName} with ${run.coins} coins`;
  }
}

function draw() {
  context.clearRect(0, 0, width, height);
  drawSky();
  drawCityBackdrop();
  drawGround();
  drawStones();
  drawGrass();
  drawFuelStations();
  drawCoins();
  drawParticles();
  drawCar();
}

function drawSky() {
  const gradient = context.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, '#b6d7eb');
  gradient.addColorStop(0.6, '#dfe9ee');
  gradient.addColorStop(1, '#edf1e5');
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);

  const sunX = width * .8;
  context.fillStyle = 'rgba(255, 224, 144, .8)';
  context.beginPath();
  context.arc(sunX, 92, 44, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = 'rgba(255,255,255,.28)';
  context.beginPath();
  context.arc(sunX, 92, 70, 0, Math.PI * 2);
  context.fill();

  for (const cloud of backgroundClouds) {
    const screenX = cloud.x - cameraX * .08;
    if (screenX > -130 && screenX < width + 130) drawCloud(screenX, cloud.y, cloud.scale);
  }
}

function drawCloud(x, y, scale) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  context.fillStyle = 'rgba(255, 255, 239, .4)';
  context.beginPath();
  context.arc(-25, 5, 16, 0, Math.PI * 2);
  context.arc(0, -4, 24, 0, Math.PI * 2);
  context.arc(27, 6, 15, 0, Math.PI * 2);
  context.roundRect(-41, 4, 82, 18, 9);
  context.fill();
  context.restore();
}

function drawCityBackdrop() {
  const baseY = height * .72;
  context.fillStyle = '#d9dde1';
  context.fillRect(0, baseY, width, height - baseY);

  for (const building of backgroundBuildings) {
    const screenX = building.x - cameraX * .45;
    const buildingY = baseY - building.height;
    if (screenX + building.width < -40 || screenX > width + 40) continue;

    context.fillStyle = building.tint;
    context.fillRect(screenX, buildingY, building.width, building.height);

    context.fillStyle = building.accent;
    context.fillRect(screenX + 6, buildingY + 10, building.width - 12, 6);

    const rows = Math.max(3, Math.floor(building.height / 20));
    const columns = Math.max(2, Math.floor(building.width / 12));
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const winX = screenX + 8 + column * 12;
        const winY = buildingY + 22 + row * 18;
        if (winY + 8 > baseY) continue;
        context.fillStyle = (row + column + Math.floor(building.x / 50)) % 2 === 0 ? '#f6df8e' : '#dfe8ef';
        context.fillRect(winX, winY, 6, 10);
      }
    }
  }

  context.fillStyle = 'rgba(38, 51, 59, 0.34)';
  context.fillRect(0, baseY + 12, width, 18);
}

function drawGround() {
  const groundPath = new Path2D();
  groundPath.moveTo(0, height);
  for (let screenX = -10; screenX <= width + 10; screenX += 10) groundPath.lineTo(screenX, terrainHeightAt(screenX + cameraX));
  groundPath.lineTo(width, height);
  groundPath.closePath();

  const dirtGradient = context.createLinearGradient(0, height * .55, 0, height);
  dirtGradient.addColorStop(0, '#b97946');
  dirtGradient.addColorStop(1, '#72482f');
  context.fillStyle = dirtGradient;
  context.fill(groundPath);

  context.save();
  context.clip(groundPath);
  context.globalAlpha = .25;
  context.strokeStyle = '#d89a60';
  context.lineWidth = 2;
  for (let stripe = 0; stripe < 12; stripe += 1) {
    const stripeY = height * .7 + stripe * 26;
    context.beginPath();
    context.moveTo(0, stripeY);
    context.lineTo(width, stripeY - 38 + Math.sin(stripe * 1.8) * 16);
    context.stroke();
  }
  context.restore();

  drawRoadRibbon();

  context.strokeStyle = '#5b4433';
  context.lineWidth = 9;
  context.beginPath();
  for (let screenX = -10; screenX <= width + 10; screenX += 10) context.lineTo(screenX, terrainHeightAt(screenX + cameraX) + 4);
  context.stroke();

  context.strokeStyle = '#d08a4d';
  context.lineWidth = 6;
  context.beginPath();
  for (let screenX = -10; screenX <= width + 10; screenX += 10) context.lineTo(screenX, terrainHeightAt(screenX + cameraX));
  context.stroke();

  context.strokeStyle = '#e0a45c';
  context.lineWidth = 2;
  context.beginPath();
  for (let screenX = -10; screenX <= width + 10; screenX += 10) context.lineTo(screenX, terrainHeightAt(screenX + cameraX) - 3);
  context.stroke();
}

function drawRoadRibbon() {
  context.beginPath();
  for (let screenX = -18; screenX <= width + 18; screenX += 12) {
    const worldX = screenX + cameraX;
    const roadY = terrainHeightAt(worldX) + 8;
    if (screenX === -18) context.moveTo(screenX, roadY);
    else context.lineTo(screenX, roadY);
  }
  for (let screenX = width + 18; screenX >= -18; screenX -= 12) {
    const worldX = screenX + cameraX;
    const roadY = terrainHeightAt(worldX) + 18;
    context.lineTo(screenX, roadY);
  }
  context.closePath();

  const asphalt = context.createLinearGradient(0, height * .55, 0, height);
  asphalt.addColorStop(0, '#3c4a4d');
  asphalt.addColorStop(0.55, '#2b3336');
  asphalt.addColorStop(1, '#1e2324');
  context.fillStyle = asphalt;
  context.fill();

  context.lineWidth = 2;
  context.strokeStyle = 'rgba(255, 235, 180, 0.3)';
  context.beginPath();
  for (let screenX = -18; screenX <= width + 18; screenX += 18) {
    const worldX = screenX + cameraX;
    const roadY = terrainHeightAt(worldX) + 14;
    if (screenX === -18) context.moveTo(screenX, roadY);
    else context.lineTo(screenX, roadY);
  }
  context.stroke();

  context.setLineDash([12, 16]);
  context.lineWidth = 2;
  context.strokeStyle = 'rgba(248, 195, 79, 0.8)';
  context.beginPath();
  for (let screenX = -18; screenX <= width + 18; screenX += 28) {
    const worldX = screenX + cameraX;
    const roadY = terrainHeightAt(worldX) + 12;
    if (screenX === -18) context.moveTo(screenX, roadY);
    else context.lineTo(screenX, roadY);
  }
  context.stroke();
  context.setLineDash([]);
}
function drawStones() {
  for (const stone of stones) {
    const screenX = stone.x - cameraX;
    if (screenX < -35 || screenX > width + 35) continue;
    const ground = terrainHeightAt(stone.x);
    const y = ground + stone.depth;
    const size = stone.size;
    context.save(); context.translate(screenX, y); context.rotate(stone.rotation);
    context.fillStyle = '#59483d'; context.beginPath(); context.ellipse(0, 0, size + 3, size * .7 + 2, 0, 0, Math.PI * 2); context.fill();
    context.fillStyle = '#806b58'; context.beginPath(); context.ellipse(-1, -2, size, size * .62, 0, 0, Math.PI * 2); context.fill();
    context.fillStyle = 'rgba(227, 196, 145, .5)'; context.beginPath(); context.ellipse(-size * .3, -size * .3, size * .28, size * .14, 0, 0, Math.PI * 2); context.fill(); context.restore();
  }
}
function drawGrass() {
  for (const tuft of grassTufts) {
    const screenX = tuft.x - cameraX;
    if (screenX < -20 || screenX > width + 20) continue;
    const ground = terrainHeightAt(tuft.x);
    context.strokeStyle = Math.sin(tuft.x * .08) > 0 ? '#5f8a57' : '#789b58'; context.lineWidth = 2; context.beginPath();
    context.moveTo(screenX, ground + 1); context.lineTo(screenX - 3 + tuft.lean, ground - tuft.height); context.moveTo(screenX, ground + 1); context.lineTo(screenX + 4 + tuft.lean, ground - tuft.height * .75); context.stroke();
  }
}
function drawCoins() {
  for (const coin of coins) if (!coin.collected) { const screenX = coin.x - cameraX; if (screenX < -30 || screenX > width + 30) continue; const bob = Math.sin(elapsed * 4 + coin.phase) * 5; context.fillStyle = colors.yellow; context.beginPath(); context.arc(screenX, coin.y + bob, 10, 0, Math.PI * 2); context.fill(); context.fillStyle = '#fff0a6'; context.beginPath(); context.arc(screenX - 3, coin.y + bob - 3, 3, 0, Math.PI * 2); context.fill(); context.strokeStyle = '#b47a2d'; context.lineWidth = 2; context.stroke(); }
}
function drawFuelStations() {
  for (const station of fuelStations) {
    const screenX = station.x - cameraX;
    if (screenX < -60 || screenX > width + 60) continue;
    const stationY = station.y;
    context.globalAlpha = station.used ? .38 : 1;
    context.fillStyle = colors.ink; context.fillRect(screenX - 19, stationY - 45, 38, 45);
    context.fillStyle = colors.orange; context.fillRect(screenX - 26, stationY - 52, 52, 9);
    context.fillStyle = colors.yellow; context.fillRect(screenX - 12, stationY - 35, 24, 19);
    context.fillStyle = colors.ink; context.font = '700 12px Barlow Condensed'; context.textAlign = 'center'; context.fillText('F', screenX, stationY - 21);
    context.fillStyle = colors.green; context.beginPath(); context.arc(screenX + 27, stationY - 31, 6 + Math.sin(elapsed * 4) * 1.5, 0, Math.PI * 2); context.fill();
    context.globalAlpha = 1;
  }
}
function drawParticles() { for (const particle of particles) { context.globalAlpha = Math.max(0, particle.life * 2); context.fillStyle = particle.color; context.beginPath(); context.arc(particle.x - cameraX, particle.y, particle.size, 0, Math.PI * 2); context.fill(); } context.globalAlpha = 1; }
function drawCar() {
  const x = run.x - cameraX; const y = run.y; const ground = terrainHeightAt(run.x);

  context.save();
  context.globalAlpha = .24;
  context.fillStyle = '#263536';
  context.beginPath();
  context.ellipse(x, ground + 4, 63, 9, 0, 0, Math.PI * 2);
  context.fill();
  context.restore();

  context.save();
  context.translate(x, y);
  context.rotate(run.angle);
  context.scale(1.22, 1.22);

  context.fillStyle = '#2a363c';
  context.beginPath();
  context.roundRect(-43, -12, 86, 20, 7);
  context.fill();

  context.fillStyle = colors.orange;
  context.beginPath();
  context.moveTo(-44, -4);
  context.lineTo(-28, -17);
  context.lineTo(18, -17);
  context.lineTo(36, -5);
  context.lineTo(46, 2);
  context.lineTo(-44, 2);
  context.closePath();
  context.fill();

  context.fillStyle = '#d95b31';
  context.fillRect(-35, -1, 70, 4);

  context.fillStyle = '#e6cf9d';
  context.beginPath();
  context.moveTo(-29, -17);
  context.lineTo(-17, -30);
  context.lineTo(11, -29);
  context.lineTo(22, -17);
  context.closePath();
  context.fill();

  context.fillStyle = '#2f4750';
  context.beginPath();
  context.moveTo(-17, -29);
  context.lineTo(-5, -29);
  context.lineTo(-2, -17);
  context.lineTo(-22, -17);
  context.closePath();
  context.fill();

  context.fillStyle = '#3d696f';
  context.beginPath();
  context.moveTo(-2, -29);
  context.lineTo(9, -28);
  context.lineTo(16, -17);
  context.lineTo(1, -17);
  context.closePath();
  context.fill();

  context.strokeStyle = '#f7dd9d';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(-1, -28);
  context.lineTo(0, -17);
  context.stroke();

  context.fillStyle = colors.yellow;
  context.beginPath();
  context.arc(5, -11, 4, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = '#202629';
  context.fillRect(-50, -9, 12, 6);
  context.fillRect(39, -6, 15, 6);
  context.fillStyle = input.brake ? '#fff4c2' : '#f7dd9d';
  context.fillRect(39, 2, 10, 5);
  context.fillStyle = input.brake ? '#f45b3b' : '#d84f2b';
  context.fillRect(-49, 2, 9, 4);

  context.fillStyle = '#202629';
  context.fillRect(-53, 0, 8, 3);
  if (input.gas || input.brake) {
    context.fillStyle = input.brake ? '#c68b56' : '#e2a66c';
    context.globalAlpha = .7;
    context.beginPath();
    context.arc(-58, 2, 3 + Math.sin(elapsed * 18) * 1.2, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
  }

  context.strokeStyle = '#202629';
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(-28, 6);
  context.lineTo(-24, 18);
  context.moveTo(25, 6);
  context.lineTo(21, 18);
  context.stroke();

  context.strokeStyle = 'rgba(255,255,255,0.28)';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(-8, -12);
  context.lineTo(18, -12);
  context.stroke();

  drawWheel(-31, 18, run.wheelSpin);
  drawWheel(31, 18, run.wheelSpin);
  context.restore();
}
function drawWheel(x, y, rotation) {
  context.save();
  context.translate(x, y);
  context.fillStyle = colors.ink;
  context.beginPath(); context.arc(0, 0, 16, 0, Math.PI * 2); context.fill();
  context.rotate(rotation);
  context.fillStyle = '#d9d2c3';
  context.beginPath(); context.arc(0, 0, 7, 0, Math.PI * 2); context.fill();
  context.strokeStyle = '#8a8d83'; context.lineWidth = 2;
  for (let spoke = 0; spoke < 4; spoke += 1) {
    context.rotate(Math.PI / 2);
    context.beginPath(); context.moveTo(0, 0); context.lineTo(0, 6); context.stroke();
  }
  context.fillStyle = colors.orange;
  context.beginPath(); context.arc(0, 0, 3, 0, Math.PI * 2); context.fill();
  context.restore();
}

function gameLoop(timestamp) {
  const delta = (timestamp - lastTime) / 1000 || 0;
  lastTime = timestamp;
  elapsed += delta;
  update(delta);
  draw();
  requestAnimationFrame(gameLoop);
}

function setControl(control, value) {
  input[control] = value;
}

function handleKey(event) {
  const key = event.code || event.key;
  const controlMap = {
    ArrowLeft: 'brake',
    KeyA: 'brake',
    a: 'brake',
    ArrowRight: 'gas',
    KeyD: 'gas',
    d: 'gas',
    KeyR: 'restart'
  };

  const control = controlMap[key] || controlMap[event.key];
  if (!control) return;

  if (event.type === 'keydown') {
    if (control === 'restart') {
      resetGame();
      return;
    }
    setControl(control, true);
    event.preventDefault();
    return;
  }

  if (control === 'restart') return;
  setControl(control, false);
  event.preventDefault();
}

function bindControls() {
  document.addEventListener('keydown', handleKey);
  document.addEventListener('keyup', handleKey);

  if (restartButton) restartButton.addEventListener('click', resetGame);
  if (playAgainButton) playAgainButton.addEventListener('click', resetGame);

  mobileButtons.forEach(button => {
    const control = button.dataset.control;
    const press = event => {
      event.preventDefault();
      setControl(control, true);
      button.classList.add('active');
    };
    const release = event => {
      event.preventDefault();
      setControl(control, false);
      button.classList.remove('active');
    };

    button.addEventListener('pointerdown', press);
    button.addEventListener('pointerup', release);
    button.addEventListener('pointerleave', release);
    button.addEventListener('pointercancel', release);
  });
}

resizeCanvas();
bindControls();
resetGame();
requestAnimationFrame(gameLoop);
