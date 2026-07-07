/* ================================================================
   NEON SNAKE — 霓虹贪吃蛇
   Architecture: Constants → Audio → Particles → Food → Snake → Game
   ================================================================ */

// ── Constants ────────────────────────────────────────────────────
const COLS   = 20;
const ROWS   = 20;
const TPS    = [8, 10, 12, 14, 17, 20, 23, 27]; // ticks/sec per level
const POINTS_PER_LEVEL = 80;

const DIR = {
    UP:    { x:  0, y: -1 },
    DOWN:  { x:  0, y:  1 },
    LEFT:  { x: -1, y:  0 },
    RIGHT: { x:  1, y:  0 },
};

const FOOD_TYPES = [
    { key: 'normal', color: '#39ff14', glow: '#39ff14', pts: 10,  weight: 70, shape: 'circle' },
    { key: 'bonus',  color: '#ffd740', glow: '#ffd740', pts: 30,  weight: 15, shape: 'diamond' },
    { key: 'speed',  color: '#ff3050', glow: '#ff3050', pts: 5,   weight: 10, shape: 'triangle', effect: 'speedUp' },
    { key: 'slow',   color: '#448aff', glow: '#448aff', pts: 5,   weight: 5,  shape: 'hexagon',  effect: 'slowDown' },
];

const COMBO_WINDOW_MS = 2500;

// ── DOM refs ─────────────────────────────────────────────────────
const canvas  = document.getElementById('gameCanvas');
const ctx     = canvas.getContext('2d');
const wrapper = document.getElementById('gameWrapper');

const overlays = {
    menu:    document.getElementById('menuOverlay'),
    pause:   document.getElementById('pauseOverlay'),
    gameOver:document.getElementById('gameOverOverlay'),
};

// ── High-DPI ─────────────────────────────────────────────────────
let cellSize, canvasSize;
function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = wrapper.getBoundingClientRect();
    canvasSize = Math.floor(rect.width);
    canvas.width  = canvasSize * dpr;
    canvas.height = canvasSize * dpr;
    cellSize = canvasSize / COLS;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

// ── Audio (lightweight Web Audio beeps) ──────────────────────────
let audioCtx = null;
function initAudio() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
}
function beep(freq, dur, type='square', vol=0.06, glideTo=0) {
    if (!audioCtx) return;
    try {
        const t = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        if (glideTo) osc.frequency.linearRampToValueAtTime(glideTo, t + dur);
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(t); osc.stop(t + dur);
    } catch (_) { /* muted */ }
}
const SFX = {
    eat:      () => beep(660, 0.08, 'square', 0.05, 880),
    bonus:    () => { beep(880, 0.1, 'square', 0.06, 1320); setTimeout(() => beep(1320, 0.08, 'square', 0.05), 60); },
    levelUp:  () => { beep(440, 0.1, 'triangle', 0.07, 660); setTimeout(() => beep(660, 0.1, 'triangle', 0.07, 880), 80); setTimeout(() => beep(880, 0.12, 'triangle', 0.06, 1100), 160); },
    die:      () => beep(120, 0.4, 'sawtooth', 0.08, 40),
    combo:    () => beep(1000, 0.06, 'square', 0.04),
};

// ── Particle System ──────────────────────────────────────────────
const particles = [];
function spawnParticles(x, y, color, count=12) {
    for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
        const speed = 1.5 + Math.random() * 3;
        particles.push({
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 0.35 + Math.random() * 0.45,
            maxLife: 0.5,
            color,
            size: 1.5 + Math.random() * 3,
        });
    }
}
function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt * 60;
        p.y += p.vy * dt * 60;
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
    }
}
function drawParticles() {
    for (const p of particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 6;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// ── Floating Texts ───────────────────────────────────────────────
const floatTexts = [];
function spawnFloatText(x, y, text, color) {
    floatTexts.push({ x, y, text, color, life: 0.8, maxLife: 0.8 });
}
function updateFloatTexts(dt) {
    for (let i = floatTexts.length - 1; i >= 0; i--) {
        const ft = floatTexts[i];
        ft.y -= 1.2 * dt * 60;
        ft.life -= dt;
        if (ft.life <= 0) floatTexts.splice(i, 1);
    }
}
function drawFloatTexts() {
    for (const ft of floatTexts) {
        const alpha = Math.max(0, ft.life / ft.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `bold ${cellSize * 0.7}px "Segoe UI","PingFang SC",sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillStyle = ft.color;
        ctx.shadowColor = ft.color;
        ctx.shadowBlur = 10;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
    }
}

// ── State ────────────────────────────────────────────────────────
let gameState   = 'MENU';   // MENU | PLAYING | PAUSED | GAME_OVER
let snake       = [];
let direction   = { ...DIR.RIGHT };
let nextDir     = { ...DIR.RIGHT };
let foods       = [];
let score       = 0;
let level       = 1;
let comboCount  = 0;
let maxCombo    = 0;
let lastEatTime = 0;
let tickAccum   = 0;
let gameTime    = 0;
let effectTimer = 0;  // for temporary speed/slow effects
let effectMult  = 1;
let highScore   = parseInt(localStorage.getItem('neonSnakeHighScore')) || 0;

// ── Helpers ──────────────────────────────────────────────────────
function posKey(x, y) { return `${x},${y}`; }
function occupiedSet() {
    const s = new Set();
    for (const seg of snake) s.add(posKey(seg.x, seg.y));
    for (const f of foods) s.add(posKey(f.x, f.y));
    return s;
}
function randomCell(occupied) {
    const free = [];
    for (let x = 0; x < COLS; x++)
        for (let y = 0; y < ROWS; y++)
            if (!occupied.has(posKey(x, y))) free.push({ x, y });
    if (free.length === 0) return null;
    return free[Math.floor(Math.random() * free.length)];
}
function pickFoodType() {
    const total = FOOD_TYPES.reduce((s, t) => s + t.weight, 0);
    let r = Math.random() * total;
    for (const t of FOOD_TYPES) {
        r -= t.weight;
        if (r <= 0) return t;
    }
    return FOOD_TYPES[0];
}
function currentTPS() {
    const base = TPS[Math.min(level - 1, TPS.length - 1)];
    return base * effectMult;
}

// ── Food Spawning ────────────────────────────────────────────────
function spawnFood() {
    const occ = occupiedSet();
    // Always ensure at least 1 normal food
    const hasNormal = foods.some(f => f.type.key === 'normal');
    if (!hasNormal) {
        const cell = randomCell(occ);
        if (cell) {
            occ.add(posKey(cell.x, cell.y));
            foods.push({ ...cell, type: FOOD_TYPES[0], spawnTime: gameTime });
        }
    }
    // Maybe spawn bonus (max 1 bonus + special)
    const bonusCount = foods.filter(f => f.type.key !== 'normal').length;
    if (bonusCount < 1 && Math.random() < 0.003) {
        const cell = randomCell(occ);
        if (cell) {
            const specials = FOOD_TYPES.filter(ft => ft.key !== 'normal');
            const st = specials[Math.floor(Math.random() * specials.length)];
            foods.push({ ...cell, type: st, spawnTime: gameTime, expiresAt: gameTime + 8 });
        }
    }
}
function removeExpiredFoods() {
    for (let i = foods.length - 1; i >= 0; i--) {
        if (foods[i].expiresAt && gameTime >= foods[i].expiresAt) {
            foods.splice(i, 1);
        }
    }
}

// ── Snake Init ───────────────────────────────────────────────────
function initSnake() {
    const cx = Math.floor(COLS / 2);
    const cy = Math.floor(ROWS / 2);
    snake = [
        { x: cx,     y: cy },
        { x: cx - 1, y: cy },
        { x: cx - 2, y: cy },
    ];
    direction = { ...DIR.RIGHT };
    nextDir   = { ...DIR.RIGHT };
}

// ── Game Init / Reset ────────────────────────────────────────────
function resetGame() {
    snake       = [];
    foods       = [];
    score       = 0;
    level       = 1;
    comboCount  = 0;
    maxCombo    = 0;
    lastEatTime = 0;
    tickAccum   = 0;
    gameTime    = 0;
    effectTimer = 0;
    effectMult  = 1;
    particles.length = 0;
    floatTexts.length = 0;
    initSnake();
    spawnFood();
}
function startGame() {
    initAudio();
    resetGame();
    gameState = 'PLAYING';
    overlays.menu.classList.remove('active');
    overlays.pause.classList.remove('active');
    overlays.gameOver.classList.remove('active');
}
function togglePause() {
    if (gameState === 'PLAYING') {
        gameState = 'PAUSED';
        overlays.pause.classList.add('active');
    } else if (gameState === 'PAUSED') {
        gameState = 'PLAYING';
        overlays.pause.classList.remove('active');
    }
}

// ── Input ────────────────────────────────────────────────────────
function setDirection(d) {
    // Prevent reversing
    if (direction.x + d.x === 0 && direction.y + d.y === 0) return;
    nextDir = d;
}
document.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp'    || e.key === 'w' || e.key === 'W') { e.preventDefault(); setDirection(DIR.UP);    return; }
    if (e.key === 'ArrowDown'  || e.key === 's' || e.key === 'S') { e.preventDefault(); setDirection(DIR.DOWN);  return; }
    if (e.key === 'ArrowLeft'  || e.key === 'a' || e.key === 'A') { e.preventDefault(); setDirection(DIR.LEFT);  return; }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); setDirection(DIR.RIGHT); return; }
    if (e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        if (gameState === 'PLAYING' || gameState === 'PAUSED') togglePause();
        return;
    }
    if (e.key === 'Enter' || e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        if (gameState === 'MENU') startGame();
        else if (gameState === 'GAME_OVER') startGame();
        return;
    }
});

// Touch swipe
let touchStart = null;
canvas.addEventListener('touchstart', e => {
    e.preventDefault();
    const t = e.touches[0];
    touchStart = { x: t.clientX, y: t.clientY };
}, { passive: false });
canvas.addEventListener('touchend', e => {
    if (!touchStart) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStart.x;
    const dy = t.clientY - touchStart.y;
    const threshold = 25;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > threshold) {
        setDirection(dx > 0 ? DIR.RIGHT : DIR.LEFT);
    } else if (Math.abs(dy) > threshold) {
        setDirection(dy > 0 ? DIR.DOWN : DIR.UP);
    }
    touchStart = null;
});

// D-pad buttons
document.querySelectorAll('.dpad button').forEach(btn => {
    btn.addEventListener('pointerdown', e => {
        e.preventDefault();
        if (btn.classList.contains('up'))  setDirection(DIR.UP);
        if (btn.classList.contains('dn'))  setDirection(DIR.DOWN);
        if (btn.classList.contains('lt'))  setDirection(DIR.LEFT);
        if (btn.classList.contains('rt'))  setDirection(DIR.RIGHT);
    });
});

// Overlay buttons
document.getElementById('btnStart').addEventListener('click', startGame);
document.getElementById('btnResume').addEventListener('click', togglePause);
document.getElementById('btnRestart').addEventListener('click', startGame);

// ── Update ───────────────────────────────────────────────────────
function update(dt) {
    if (gameState !== 'PLAYING') return;
    gameTime += dt;

    // Effect timer
    if (effectTimer > 0) {
        effectTimer -= dt;
        if (effectTimer <= 0) effectMult = 1;
    }

    // Tick timing
    const tps = currentTPS();
    tickAccum += dt;
    const tickInterval = 1 / tps;

    while (tickAccum >= tickInterval) {
        tickAccum -= tickInterval;
        gameTick();
    }

    // Update visuals
    updateParticles(dt);
    updateFloatTexts(dt);
    removeExpiredFoods();
}

function gameTick() {
    // Apply queued direction
    direction = { ...nextDir };

    // Move head
    const head = snake[0];
    const newHead = { x: head.x + direction.x, y: head.y + direction.y };

    // Wall collision
    if (newHead.x < 0 || newHead.x >= COLS || newHead.y < 0 || newHead.y >= ROWS) {
        die();
        return;
    }

    // Self collision (check against all except tail, which will move away unless growing)
    const willGrow = foods.some(f => f.x === newHead.x && f.y === newHead.y);
    const checkLen = willGrow ? snake.length : snake.length - 1;
    for (let i = 0; i < checkLen; i++) {
        if (snake[i].x === newHead.x && snake[i].y === newHead.y) {
            die();
            return;
        }
    }

    // Add new head
    snake.unshift(newHead);

    // Check food
    const eatenIdx = foods.findIndex(f => f.x === newHead.x && f.y === newHead.y);
    if (eatenIdx >= 0) {
        const eaten = foods[eatenIdx];
        foods.splice(eatenIdx, 1);

        // Combo
        if (gameTime - lastEatTime < COMBO_WINDOW_MS / 1000) {
            comboCount++;
            if (comboCount > maxCombo) maxCombo = comboCount;
        } else {
            comboCount = 1;
            if (comboCount > maxCombo) maxCombo = comboCount;
        }
        lastEatTime = gameTime;

        const comboBonus = Math.min(comboCount - 1, 8) * 2;
        const pts = eaten.type.pts + comboBonus;

        score += pts;

        // Effects
        if (eaten.type.effect === 'speedUp') { effectMult = 1.6; effectTimer = 5; }
        if (eaten.type.effect === 'slowDown') { effectMult = 0.6; effectTimer = 6; }

        // Level
        const newLevel = Math.floor(score / POINTS_PER_LEVEL) + 1;
        if (newLevel > level) {
            level = newLevel;
            SFX.levelUp();
            spawnParticles(newHead.x * cellSize + cellSize / 2, newHead.y * cellSize + cellSize / 2, '#ffffff', 24);
            spawnFloatText(newHead.x * cellSize + cellSize / 2, newHead.y * cellSize, `Level ${level}!`, '#ffffff');
        }

        // VFX
        const cx = eaten.x * cellSize + cellSize / 2;
        const cy = eaten.y * cellSize + cellSize / 2;
        spawnParticles(cx, cy, eaten.type.glow, eaten.type.key === 'bonus' ? 22 : 14);
        spawnFloatText(cx, cy - cellSize / 2,
            comboCount > 1 ? `+${pts} x${comboCount}` : `+${pts}`,
            eaten.type.key === 'bonus' ? eaten.type.color : eaten.type.glow);

        // SFX
        if (eaten.type.key === 'bonus') SFX.bonus();
        else if (comboCount >= 3) { SFX.eat(); SFX.combo(); }
        else SFX.eat();

        spawnFood();
    } else {
        // Remove tail (no growth)
        snake.pop();
    }

    // Ensure food exists
    if (foods.length === 0) spawnFood();
    spawnFood(); // chance for bonus
}

function die() {
    gameState = 'GAME_OVER';
    SFX.die();

    // Explosion at head
    const h = snake[0];
    spawnParticles(h.x * cellSize + cellSize / 2, h.y * cellSize + cellSize / 2, '#ff3050', 30);

    // High score
    let isNewBest = false;
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('neonSnakeHighScore', highScore);
        isNewBest = true;
    }

    // Update overlay
    document.getElementById('goScore').textContent = score;
    document.getElementById('goCombo').textContent = maxCombo;
    document.getElementById('goLevel').textContent = level;
    document.getElementById('goNewBest').style.display = isNewBest ? 'block' : 'none';

    overlays.gameOver.classList.add('active');
}

// ── Render ───────────────────────────────────────────────────────
function drawGrid() {
    ctx.strokeStyle = 'rgba(0,240,255,0.06)';
    ctx.lineWidth = 0.5;
    for (let x = 0; x <= COLS; x++) {
        ctx.beginPath();
        ctx.moveTo(x * cellSize, 0);
        ctx.lineTo(x * cellSize, canvasSize);
        ctx.stroke();
    }
    for (let y = 0; y <= ROWS; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * cellSize);
        ctx.lineTo(canvasSize, y * cellSize);
        ctx.stroke();
    }
    // Intersection dots
    const dotR = Math.max(0.6, cellSize * 0.04);
    ctx.fillStyle = 'rgba(0,240,255,0.12)';
    for (let x = 0; x <= COLS; x++) {
        for (let y = 0; y <= ROWS; y++) {
            ctx.beginPath();
            ctx.arc(x * cellSize, y * cellSize, dotR, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

function drawSnake() {
    if (snake.length === 0) return;

    // Trail glow behind head
    if (snake.length > 1) {
        const h = snake[0];
        ctx.save();
        ctx.globalAlpha = 0.06;
        ctx.fillStyle = '#00f0ff';
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 14;
        const s = cellSize * 0.5;
        ctx.fillRect(h.x * cellSize + cellSize / 2 - s / 2, h.y * cellSize + cellSize / 2 - s / 2, s, s);
        ctx.restore();
    }

    // Body (tail → head, gradient)
    const pad = cellSize * 0.1;
    for (let i = snake.length - 1; i >= 0; i--) {
        const seg = snake[i];
        const t = snake.length > 1 ? i / (snake.length - 1) : 0;

        // Color: magenta tail → cyan head
        const r = Math.round(224 * t + 0   * (1 - t));
        const g = Math.round(64  * t + 240 * (1 - t));
        const b = Math.round(251 * t + 255 * (1 - t));
        const color = `rgb(${r},${g},${b})`;

        // Segment size: smaller at tail
        const shrink = 0.7 + 0.3 * (1 - t);
        const segPad = pad + (1 - shrink) * cellSize * 0.3;

        ctx.save();
        ctx.fillStyle = color;

        if (i === 0) {
            // Head — brighter glow
            ctx.shadowColor = '#00f0ff';
            ctx.shadowBlur = 12 + Math.sin(gameTime * 8) * 3;
            const headPad = cellSize * 0.08;
            roundRect(seg.x * cellSize + headPad, seg.y * cellSize + headPad,
                      cellSize - headPad * 2, cellSize - headPad * 2, cellSize * 0.3);
            ctx.fill();

            // Eyes
            drawEyes(seg);
        } else {
            ctx.shadowColor = color;
            ctx.shadowBlur = 4;
            roundRect(seg.x * cellSize + segPad, seg.y * cellSize + segPad,
                      cellSize - segPad * 2, cellSize - segPad * 2, cellSize * 0.25);
            ctx.fill();
        }
        ctx.restore();
    }
}

function drawEyes(head) {
    const cx = head.x * cellSize + cellSize / 2;
    const cy = head.y * cellSize + cellSize / 2;
    const eyeR = cellSize * 0.12;
    const pupilR = cellSize * 0.06;
    let ex1, ey1, ex2, ey2;

    if (direction.x === 1) {       // right
        ex1 = cx + cellSize * 0.2; ey1 = cy - cellSize * 0.2;
        ex2 = cx + cellSize * 0.2; ey2 = cy + cellSize * 0.2;
    } else if (direction.x === -1) { // left
        ex1 = cx - cellSize * 0.2; ey1 = cy - cellSize * 0.2;
        ex2 = cx - cellSize * 0.2; ey2 = cy + cellSize * 0.2;
    } else if (direction.y === -1) { // up
        ex1 = cx - cellSize * 0.2; ey1 = cy - cellSize * 0.2;
        ex2 = cx + cellSize * 0.2; ey2 = cy - cellSize * 0.2;
    } else {                         // down
        ex1 = cx - cellSize * 0.2; ey1 = cy + cellSize * 0.2;
        ex2 = cx + cellSize * 0.2; ey2 = cy + cellSize * 0.2;
    }

    ctx.fillStyle = '#fff';
    ctx.shadowColor = '#fff';
    ctx.shadowBlur = 4;
    ctx.beginPath(); ctx.arc(ex1, ey1, eyeR, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(ex2, ey2, eyeR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#050510';
    ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.arc(ex1, ey1, pupilR, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(ex2, ey2, pupilR, 0, Math.PI * 2); ctx.fill();
}

function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

function drawFoods() {
    const t = gameTime;
    for (const food of foods) {
        const cx = food.x * cellSize + cellSize / 2;
        const cy = food.y * cellSize + cellSize / 2;
        const pulse = 1 + Math.sin(t * 5 + food.x + food.y) * 0.12;
        const baseR = cellSize * 0.3;
        const r = baseR * pulse;

        ctx.save();
        ctx.fillStyle = food.type.color;
        ctx.shadowColor = food.type.glow;
        ctx.shadowBlur = 10 + Math.sin(t * 4) * 4;

        switch (food.type.shape) {
            case 'circle':
                ctx.beginPath();
                ctx.arc(cx, cy, r, 0, Math.PI * 2);
                ctx.fill();
                break;
            case 'diamond':
                ctx.beginPath();
                ctx.moveTo(cx, cy - r * 1.2);
                ctx.lineTo(cx + r * 1.2, cy);
                ctx.lineTo(cx, cy + r * 1.2);
                ctx.lineTo(cx - r * 1.2, cy);
                ctx.closePath();
                ctx.fill();
                // Sparkle ring
                ctx.strokeStyle = food.type.glow;
                ctx.lineWidth = 1;
                ctx.globalAlpha = 0.5;
                ctx.stroke();
                break;
            case 'triangle':
                ctx.beginPath();
                ctx.moveTo(cx, cy - r * 1.1);
                ctx.lineTo(cx + r * 1.1, cy + r * 0.7);
                ctx.lineTo(cx - r * 1.1, cy + r * 0.7);
                ctx.closePath();
                ctx.fill();
                break;
            case 'hexagon':
                ctx.beginPath();
                for (let i = 0; i < 6; i++) {
                    const a = (Math.PI / 3) * i - Math.PI / 6;
                    const px = cx + r * Math.cos(a);
                    const py = cy + r * Math.sin(a);
                    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
                }
                ctx.closePath();
                ctx.fill();
                break;
            default:
                ctx.beginPath();
                ctx.arc(cx, cy, r, 0, Math.PI * 2);
                ctx.fill();
        }
        ctx.restore();

        // Expiring food blinks
        if (food.expiresAt) {
            const remaining = food.expiresAt - gameTime;
            if (remaining < 2 && Math.floor(remaining * 8) % 2 === 0) {
                ctx.save();
                ctx.fillStyle = 'rgba(255,255,255,0.5)';
                ctx.shadowBlur = 16;
                ctx.shadowColor = '#fff';
                ctx.globalAlpha = 0.5;
                ctx.beginPath();
                ctx.arc(cx, cy, r * 0.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }
    }
}

function drawHUD() {
    // Score
    ctx.save();
    ctx.font = `bold ${cellSize * 0.85}px "Segoe UI","PingFang SC",sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#39ff14';
    ctx.shadowColor = '#39ff14';
    ctx.shadowBlur = 8;
    ctx.fillText(`${score}`, cellSize * 0.4, cellSize * 1.0);

    // Level
    ctx.font = `${cellSize * 0.55}px "Segoe UI","PingFang SC",sans-serif`;
    ctx.fillStyle = '#c8ccd4';
    ctx.shadowBlur = 0;
    ctx.fillText(`Lv.${level}`, cellSize * 0.4, cellSize * 1.7);

    // Combo
    if (comboCount >= 2 && gameState === 'PLAYING') {
        const sinceEat = gameTime - lastEatTime;
        if (sinceEat < COMBO_WINDOW_MS / 1000) {
            ctx.textAlign = 'right';
            ctx.font = `bold ${cellSize * 0.65}px "Segoe UI","PingFang SC",sans-serif`;
            ctx.fillStyle = '#ffd740';
            ctx.shadowColor = '#ffd740';
            ctx.shadowBlur = 8;
            ctx.fillText(`COMBO x${comboCount}`, canvasSize - cellSize * 0.4, cellSize * 1.3);
        }
    }

    // Effect indicator
    if (effectTimer > 0 && effectMult !== 1) {
        ctx.textAlign = 'right';
        ctx.font = `${cellSize * 0.5}px "Segoe UI","PingFang SC",sans-serif`;
        ctx.fillStyle = effectMult > 1 ? '#ff3050' : '#448aff';
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = 6;
        const label = effectMult > 1 ? '⚡ SPEED' : '❄ SLOW';
        ctx.fillText(`${label} ${effectTimer.toFixed(1)}s`, canvasSize - cellSize * 0.4, cellSize * 1.0);
    }

    // High score on menu/game
    if (gameState === 'MENU') {
        ctx.textAlign = 'center';
        ctx.font = `${cellSize * 0.6}px "Segoe UI","PingFang SC",sans-serif`;
        ctx.fillStyle = '#ffd740';
        ctx.shadowColor = '#ffd740';
        ctx.shadowBlur = 6;
        ctx.fillText(`最高分: ${highScore}`, canvasSize / 2, canvasSize * 0.82);
    }

    ctx.restore();
}

function render() {
    ctx.clearRect(0, 0, canvasSize, canvasSize);

    // Background
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, canvasSize, canvasSize);

    drawGrid();
    drawFoods();

    // Draw particles behind snake body
    drawParticles();

    drawSnake();
    drawFloatTexts();
    drawHUD();
}

// ── Game Loop ────────────────────────────────────────────────────
let lastTime = 0;
function loop(timestamp) {
    const rawDt = lastTime ? (timestamp - lastTime) / 1000 : 0;
    const dt = Math.min(rawDt, 0.15); // cap to prevent spiral
    lastTime = timestamp;

    resize(); // re-measure on every frame for responsive
    update(dt);
    render();

    // Update menu high score
    if (highScore > 0) {
        document.getElementById('menuHighScore').textContent = `🏆 最高分: ${highScore}`;
    }

    requestAnimationFrame(loop);
}

// ── Start ────────────────────────────────────────────────────────
document.getElementById('menuHighScore').textContent = highScore > 0 ? `🏆 最高分: ${highScore}` : '';
overlays.menu.classList.add('active');
requestAnimationFrame(loop);
