const ctx = document.getElementById('c').getContext('2d');
const hud = document.getElementById('hud');
const S = 60, COLS = 10, ROWS = 8;
const COLORS = ['#1f77d0', '#e69500', '#7a4fc9'];
const DELAYS = [0, 1000, 2000];
let level = 1, boxes, queue, state, timeLeft, score, hazard, hazardTime, last;

function reset() {
  boxes = [1, 3, 5].map((y, i) => ({ x: 1, y, gx: 7, gy: y + 1, color: COLORS[i] }));
  queue = [];
  state = 'play';
  timeLeft = 60;
  score = 0;
  hazard = { x: 4, y: 0, dir: 1 };
  hazardTime = 0;
}

addEventListener('keydown', e => {
  const moves = { ArrowUp:[0,-1], ArrowDown:[0,1], ArrowLeft:[-1,0], ArrowRight:[1,0] };
  const m = moves[e.key];
  if (!m) return;
  e.preventDefault();
  if (state !== 'play') return;
  const now = performance.now();
  boxes.forEach((b, i) => queue.push({ b, dx: m[0], dy: m[1], at: now + DELAYS[i] }));
});

function update(now, dt) {
  if (state !== 'play') return;
  timeLeft -= dt / 1000;

  queue.filter(q => q.at <= now).forEach(q => {
    q.b.x = Math.max(0, Math.min(COLS - 1, q.b.x + q.dx));
    q.b.y = Math.max(0, Math.min(ROWS - 1, q.b.y + q.dy));
  });
  queue = queue.filter(q => q.at > now);

  if (level === 2) {
    hazardTime += dt;
    if (hazardTime > 800) {
      hazardTime = 0;
      hazard.y += hazard.dir;
      if (hazard.y === 0 || hazard.y === ROWS - 1) hazard.dir *= -1;
    }
    if (boxes.some(b => b.x === hazard.x && b.y === hazard.y)) state = 'lose';
  }

  if (state === 'play' && queue.length === 0 && boxes.every(b => b.x === b.gx && b.y === b.gy)) {
    state = 'win';
    score = Math.ceil(timeLeft) * 10;
  }
  if (state === 'play' && timeLeft <= 0) state = 'lose';
}

function draw() {
  ctx.clearRect(0, 0, 600, 480);
  ctx.strokeStyle = '#c9d9d7';
  for (let x = 0; x < COLS; x++)
    for (let y = 0; y < ROWS; y++) ctx.strokeRect(x * S, y * S, S, S);

  boxes.forEach((b, i) => {
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 4;
    ctx.strokeRect(b.gx * S + 5, b.gy * S + 5, S - 10, S - 10);
    ctx.lineWidth = 1;
    ctx.fillStyle = b.color;
    ctx.fillRect(b.x * S + 10, b.y * S + 10, S - 20, S - 20);
    ctx.fillStyle = '#fff';
    ctx.font = '16px Verdana';
    ctx.textAlign = 'center';
    ctx.fillText(DELAYS[i] / 1000 + 's', b.x * S + S / 2, b.y * S + S / 2 + 6);
  });

  if (level === 2) {
    ctx.fillStyle = '#d62839';
    ctx.beginPath();
    ctx.arc(hazard.x * S + S / 2, hazard.y * S + S / 2, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  if (state === 'win' || state === 'lose') {
    ctx.fillStyle = 'rgba(23,63,74,0.85)';
    ctx.fillRect(0, 180, 600, 120);
    ctx.fillStyle = '#fff';
    ctx.font = '32px Verdana';
    ctx.textAlign = 'center';
    ctx.fillText(state === 'win' ? 'You win! Score: ' + score : 'You lose. Press Restart', 300, 250);
  }
  hud.textContent = `Level ${level} | Time: ${Math.max(0, Math.ceil(timeLeft))} | Score: ${score}`;
}

function loop(now) {
  update(now, Math.min(now - last, 100));
  last = now;
  draw();
  requestAnimationFrame(loop);
}

document.getElementById('restart').onclick = e => {
  if (state !== 'start') reset();
  e.target.blur();
};
document.getElementById('next').onclick = e => {
  if (state !== 'start') {
    level = level === 1 ? 2 : 1;
    reset();
  }
  e.target.blur();
};
document.getElementById('play').onclick = e => {
  reset();
  state = 'play';
  last = performance.now();
  document.getElementById('start-screen').hidden = true;
  e.target.blur();
};

reset();
state = 'start';
last = performance.now();
requestAnimationFrame(loop);
