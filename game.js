const ctx = document.getElementById('c').getContext('2d');
const hud = document.getElementById('hud');
const pendingArrowLists = [...document.querySelectorAll('.pending-arrows')];
const resultScreen = document.getElementById('result-screen');
const resultTitle = document.getElementById('result-title');
const resultMessage = document.getElementById('result-message');
const pauseButton = document.getElementById('pause');
const muteButton = document.getElementById('mute');
const S = 60, COLS = 10, ROWS = 8;
const COLORS = ['#39a7d7', '#f2b84b', '#a78bfa'];
const DELAYS = [0, 1000, 2000];
const LEVEL_ONE_WALLS = [
  { x: 3, y: 1 }, { x: 4, y: 3 }, { x: 5, y: 5 },
  { x: 8, y: 4 }, { x: 8, y: 6 }
];
const LEVEL_TWO_WALLS = [
  { x: 2, y: 1 }, { x: 2, y: 3 }, { x: 2, y: 5 },
  { x: 8, y: 2 }, { x: 8, y: 4 }, { x: 8, y: 6 }
];
const MOVE_ARROWS = {
  '0,-1': ['↑', 'up'],
  '0,1': ['↓', 'down'],
  '-1,0': ['←', 'left'],
  '1,0': ['→', 'right']
};
const KEY_MOVES = {
  ArrowUp:[0,-1], ArrowDown:[0,1], ArrowLeft:[-1,0], ArrowRight:[1,0],
  w:[0,-1], a:[-1,0], s:[0,1], d:[1,0]
};
const MOVE_SOUND_FREQUENCIES = [440, 554.37, 659.25];
let audioContext = null, muted = false;
let level = 1, boxes, queue, state, timeLeft, score, movesUsed, hazard, last, pauseStartedAt;

function updateMuteButton() {
  muteButton.textContent = muted ? 'Unmute sounds' : 'Mute sounds';
  muteButton.setAttribute('aria-pressed', String(muted));
}

function initializeAudio() {
  if (!window.AudioContext) return;
  if (!audioContext) audioContext = new window.AudioContext();
  if (audioContext.state === 'suspended') {
    audioContext.resume().catch(error => console.error('Unable to resume audio:', error));
  }
}

function playTone(frequency, startAt, duration, type) {
  if (muted || !audioContext) return;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startAt);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(0.08, startAt + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + duration);
}

function playMoveSound(boxIndex) {
  if (!audioContext || muted) return;
  playTone(MOVE_SOUND_FREQUENCIES[boxIndex], audioContext.currentTime, 0.07, 'sine');
}

function playOutcomeSound(won) {
  if (!audioContext || muted) return;
  const notes = won ? [523.25, 659.25, 783.99] : [392, 329.63, 261.63];
  const startAt = audioContext.currentTime;
  notes.forEach((note, i) => playTone(note, startAt + i * 0.14, 0.2, 'triangle'));
}

if (!window.AudioContext) {
  muteButton.disabled = true;
  muteButton.textContent = 'Audio unavailable';
} else {
  updateMuteButton();
}

function reset() {
  boxes = [1, 3, 5].map((y, i) => ({
    x: 1,
    y,
    bx: 1,
    by: y,
    gx: 7,
    gy: y + 1,
    color: COLORS[i]
  }));
  queue = [];
  state = 'play';
  timeLeft = 60;
  score = 0;
  movesUsed = 0;
  hazard = { x: 4, y: 0, dir: 1 };
  pauseStartedAt = null;
}

function queueMove(dx, dy) {
  if (state !== 'play') return;
  movesUsed++;
  const now = performance.now();
  boxes.forEach((b, i) => queue.push({ b, dx, dy, at: now + DELAYS[i] }));
}

addEventListener('keydown', e => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  const move = KEY_MOVES[key];
  if (!move) return;
  e.preventDefault();
  queueMove(move[0], move[1]);
});

document.querySelectorAll('.direction-button').forEach(button => {
  button.addEventListener('click', () => {
    queueMove(Number(button.dataset.dx), Number(button.dataset.dy));
  });
});

function update(now, dt) {
  if (state !== 'play') return;
  timeLeft -= dt / 1000;

  queue.filter(q => q.at <= now).forEach(q => {
    const nextX = Math.max(0, Math.min(COLS - 1, q.b.x + q.dx));
    const nextY = Math.max(0, Math.min(ROWS - 1, q.b.y + q.dy));
    const walls = level === 1 ? LEVEL_ONE_WALLS : LEVEL_TWO_WALLS;
    const blocked = walls.some(wall => wall.x === nextX && wall.y === nextY);
    if (!blocked) {
      const moved = nextX !== q.b.x || nextY !== q.b.y;
      q.b.x = nextX;
      q.b.y = nextY;
      if (moved) playMoveSound(boxes.indexOf(q.b));
    }
  });
  queue = queue.filter(q => q.at > now);

  if (level === 2) {
    hazard.y += hazard.dir * dt / 800;
    if (hazard.y >= ROWS - 1) {
      hazard.y = ROWS - 1;
      hazard.dir = -1;
    } else if (hazard.y <= 0) {
      hazard.y = 0;
      hazard.dir = 1;
    }
    const hazardCellY = Math.round(hazard.y);
    if (boxes.some(b => b.x === hazard.x && b.y === hazardCellY)) {
      state = 'lose';
      playOutcomeSound(false);
    }
  }

  if (state === 'play' && queue.length === 0 && boxes.every(b => b.x === b.gx && b.y === b.gy)) {
    state = 'win';
    score = Math.max(0, Math.ceil(timeLeft) * 10 - movesUsed);
    playOutcomeSound(true);
  }
  if (state === 'play' && timeLeft <= 0) {
    state = 'lose';
    playOutcomeSound(false);
  }
}

function renderPendingMoves() {
  pendingArrowLists.forEach((list, i) => {
    const moves = state === 'play' || state === 'paused'
      ? queue.filter(move => move.b === boxes[i]).map(move => MOVE_ARROWS[`${move.dx},${move.dy}`])
      : [];
    list.textContent = moves.length ? moves.map(([arrow]) => arrow).join(' ') : '—';
    list.setAttribute(
      'aria-label',
      moves.length ? `Pending moves: ${moves.map(([, direction]) => direction).join(', ')}` : 'No pending moves'
    );
  });
}

function renderResultScreen() {
  const finished = state === 'win' || state === 'lose';
  resultScreen.hidden = !finished;
  if (!finished) return;

  const title = state === 'win' ? 'Level complete!' : 'Level over';
  const message = state === 'win'
    ? `Score: ${score} | Moves: ${movesUsed}`
    : `Moves used: ${movesUsed}. Retry or continue to the next level.`;
  if (resultTitle.textContent !== title) resultTitle.textContent = title;
  if (resultMessage.textContent !== message) resultMessage.textContent = message;
}

function togglePause() {
  if (state === 'play') {
    state = 'paused';
    pauseStartedAt = performance.now();
  } else if (state === 'paused') {
    const pausedDuration = performance.now() - pauseStartedAt;
    queue.forEach(move => { move.at += pausedDuration; });
    state = 'play';
    pauseStartedAt = null;
    last = performance.now();
  }
}

function draw(dt) {
  ctx.clearRect(0, 0, 600, 480);
  ctx.fillStyle = '#eef5f3';
  ctx.fillRect(0, 0, 600, 480);

  ctx.fillStyle = '#e3eeeb';
  for (let y = 0; y < ROWS; y++)
    for (let x = (y % 2); x < COLS; x += 2)
      ctx.fillRect(x * S, y * S, S, S);

  ctx.strokeStyle = '#bfd0cc';
  ctx.lineWidth = 1;
  for (let x = 0; x <= COLS; x++) {
    ctx.beginPath();
    ctx.moveTo(x * S + 0.5, 0);
    ctx.lineTo(x * S + 0.5, 480);
    ctx.stroke();
  }
  for (let y = 0; y <= ROWS; y++) {
    ctx.beginPath();
    ctx.moveTo(0, y * S + 0.5);
    ctx.lineTo(600, y * S + 0.5);
    ctx.stroke();
  }

  const walls = level === 1 ? LEVEL_ONE_WALLS : LEVEL_TWO_WALLS;
  walls.forEach(wall => {
    const x = wall.x * S + 7, y = wall.y * S + 7;
    ctx.fillStyle = '#42656c';
    ctx.strokeStyle = '#789397';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, S - 14, S - 14, 7);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(238,245,243,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 18);
    ctx.lineTo(x + S - 22, y + 18);
    ctx.moveTo(x + 8, y + 34);
    ctx.lineTo(x + S - 22, y + 34);
    ctx.stroke();
  });

  if (level === 2) {
    const pathX = hazard.x * S + S / 2;
    ctx.strokeStyle = 'rgba(143,61,70,0.18)';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pathX, S / 2);
    ctx.lineTo(pathX, (ROWS - 0.5) * S);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(143,61,70,0.3)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 9]);
    ctx.beginPath();
    ctx.moveTo(pathX, S / 2);
    ctx.lineTo(pathX, (ROWS - 0.5) * S);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineCap = 'butt';
  }

  boxes.forEach((b, i) => {
    const ease = 1 - Math.exp(-dt / 55);
    b.bx += (b.x - b.bx) * ease;
    b.by += (b.y - b.by) * ease;

    const isOnGoal = b.x === b.gx && b.y === b.gy;
    if (isOnGoal) {
      ctx.fillStyle = b.color;
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.roundRect(b.gx * S + 8, b.gy * S + 8, S - 16, S - 16, 8);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.strokeStyle = b.color;
    ctx.lineWidth = isOnGoal ? 5 : 3;
    ctx.setLineDash(isOnGoal ? [] : [8, 5]);
    ctx.beginPath();
    ctx.roundRect(b.gx * S + 8, b.gy * S + 8, S - 16, S - 16, 8);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.roundRect(b.bx * S + 9, b.by * S + 9, S - 18, S - 18, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(23,63,74,0.28)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.font = '16px Verdana';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(DELAYS[i] / 1000 + 's', b.bx * S + S / 2, b.by * S + S / 2 + 6);
  });

  if (level === 2) {
    const hazardX = hazard.x * S + S / 2;
    const hazardY = hazard.y * S + S / 2;
    ctx.shadowColor = 'rgba(143,61,70,0.55)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#ff6b6b';
    ctx.strokeStyle = '#8f3d46';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(hazardX, hazardY, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.arc(hazardX - 6, hazardY - 6, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  const pauseStatus = state === 'paused' ? ' | Paused' : '';
  hud.textContent = `Level ${level} | Time: ${Math.max(0, Math.ceil(timeLeft))} | Moves: ${movesUsed} | Score: ${score}${pauseStatus}`;
  pauseButton.textContent = state === 'paused' ? 'Resume' : 'Pause';
  pauseButton.disabled = state !== 'play' && state !== 'paused';
}

function loop(now) {
  const dt = Math.max(0, Math.min(now - last, 100));
  update(now, dt);
  renderPendingMoves();
  renderResultScreen();
  last = now;
  draw(state === 'paused' ? 0 : dt);
  requestAnimationFrame(loop);
}

document.getElementById('restart').onclick = e => {
  if (state !== 'start') reset();
  e.target.blur();
};
pauseButton.onclick = e => {
  togglePause();
  e.target.blur();
};
muteButton.onclick = e => {
  muted = !muted;
  updateMuteButton();
  if (!muted) initializeAudio();
  e.target.blur();
};
function changeLevel() {
  level = level === 1 ? 2 : 1;
  reset();
  document.getElementById('level-one-tutorial').hidden = level !== 1;
  document.getElementById('level-two-tutorial').hidden = level !== 2;
}

document.getElementById('next').onclick = e => {
  if (state !== 'start') changeLevel();
  e.target.blur();
};
document.getElementById('retry').onclick = e => {
  reset();
  e.target.blur();
};
document.getElementById('result-next').onclick = e => {
  changeLevel();
  e.target.blur();
};
document.getElementById('play').onclick = e => {
  initializeAudio();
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
