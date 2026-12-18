const N_RED = 8;
const game = document.getElementById("game");
const lights = [...document.querySelectorAll(".light")];
const $ = (id) => document.getElementById(id);
const nGreen = lights.length - N_RED;
let reds, lit, locked, won;

function newPuzzle() {
  const idx = lights.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  reds = new Set(idx.slice(0, N_RED));
  clearBoard();
}

function clearBoard() {
  lit = new Set();
  locked = false;
  won = false;
  lights.forEach((l) => l.classList.remove("green", "red"));
  render();
}

function reset() {
  if (won) {
    newPuzzle();
    return;
  }
  if (lit.size === 0 && !locked) return;
  clearBoard();
}

function click(i) {
  if (locked || won || lit.has(i)) return;
  const l = lights[i];
  if (reds.has(i)) {
    l.classList.add("red");
    locked = true;
  } else {
    lit.add(i);
    l.classList.add("green");
    if (lit.size === nGreen) won = true;
  }
  render();
}

function render() {
  game.classList.toggle("locked", locked);
  game.classList.toggle("win", won);
  const pct = (lit.size / nGreen) * 100;
  $("prog").setAttribute("stroke-dasharray", pct + " 100");
  $("prog").style.opacity = lit.size ? 1 : 0;
  $("ring").setAttribute("aria-valuemax", nGreen);
  $("ring").setAttribute("aria-valuenow", lit.size);
}

// Tap targeting: each tap goes to the nearest light (within MAX_D board units),
// so every bulb gets all the space closer to it than to any other bulb.
const board = $("board");
const MAX_D = 30;
const centers = lights.map((l) => {
  const b = l.getBBox();
  return [b.x + b.width / 2, b.y + b.height / 2];
});
const clickable = (i) => !locked && !won && !lit.has(i);
function toBoard(e) {
  const m = board.getScreenCTM();
  return m && new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
}
function nearest(e) {
  const p = toBoard(e);
  if (!p) return -1;
  let best = -1,
    bd = MAX_D;
  centers.forEach(([x, y], i) => {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bd) {
      bd = d;
      best = i;
    }
  });
  return best >= 0 && clickable(best) ? best : -1;
}

// Walking: the player dot walks to each tap along a dotted line, and the
// tapped light or Reset only activates when it arrives.
const SPEED = 508 / 6; // board units per second: about 6s to cross the board
const playerEl = $("player");
const pathEl = $("walkPath");
let player = null, // {x, y} once placed by the first tap
  target = null, // {x, y, light, action}
  lastT = 0,
  raf = 0;
const walkToggle = $("walkToggle");
// Walking Mode is off by default; the user's choice is remembered between visits.
const WALK_KEY = "walkingMode";
try {
  walkToggle.checked = localStorage.getItem(WALK_KEY) === "on";
} catch {}
function drawWalker() {
  playerEl.setAttribute("cx", player.x);
  playerEl.setAttribute("cy", player.y);
  pathEl.toggleAttribute("hidden", !target);
  if (!target) return;
  pathEl.setAttribute("x1", player.x);
  pathEl.setAttribute("y1", player.y);
  pathEl.setAttribute("x2", target.x);
  pathEl.setAttribute("y2", target.y);
}
function setTarget(t) {
  if (target && target.light >= 0)
    lights[target.light].classList.remove("target");
  target = t;
  if (t && t.light >= 0) lights[t.light].classList.add("target");
}
function goTo(x, y, action, light = -1) {
  if (!walkToggle.checked) {
    if (action) action();
    return;
  }
  if (!player) {
    player = { x, y };
    playerEl.removeAttribute("hidden");
    drawWalker();
    if (action) action();
    return;
  }
  const walking = !!target;
  setTarget({ x, y, light, action });
  drawWalker();
  if (!walking) {
    lastT = performance.now();
    raf = requestAnimationFrame(step);
  }
}
function step(t) {
  if (!target) return;
  const dt = Math.min(t - lastT, 100) / 1000;
  lastT = t;
  const dx = target.x - player.x,
    dy = target.y - player.y,
    d = Math.hypot(dx, dy),
    move = SPEED * dt;
  if (d <= move) {
    player.x = target.x;
    player.y = target.y;
    const { action } = target;
    setTarget(null);
    drawWalker();
    if (action) action();
    return;
  }
  player.x += (dx / d) * move;
  player.y += (dy / d) * move;
  drawWalker();
  raf = requestAnimationFrame(step);
}
const lightAction = (i) => () => {
  if (clickable(i)) click(i);
};
const resetCenter = () => {
  const b = $("reset").getBBox();
  return [b.x + b.width / 2, b.y + b.height / 2];
};

let pressed = -1,
  hot = -1;
function setHot(i) {
  if (hot >= 0) lights[hot].classList.remove("hot");
  hot = i;
  if (i >= 0) lights[i].classList.add("hot");
  board.classList.toggle("aim", i >= 0);
}
function release() {
  if (pressed >= 0) lights[pressed].classList.remove("pressed");
  pressed = -1;
}
board.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  board.setPointerCapture(e.pointerId);
  if (e.target.closest("#reset")) return;
  const i = nearest(e);
  if (i < 0) return;
  pressed = i;
  lights[i].classList.add("pressed");
});
board.addEventListener("pointermove", (e) => {
  if (pressed >= 0)
    lights[pressed].classList.toggle("pressed", nearest(e) === pressed);
  else if (e.pointerType === "mouse")
    setHot(e.target.closest("#reset") ? -1 : nearest(e));
});
board.addEventListener("pointerup", (e) => {
  if (e.button !== 0) return;
  const i = pressed;
  release();
  const p = toBoard(e);
  if (p && p.x >= 0 && p.y >= 0 && p.x <= 508 && p.y <= 508) {
    // With pointer capture, e.target is the board; hit-test the release point.
    const under = document.elementFromPoint(e.clientX, e.clientY);
    if (under && under.closest("#reset")) goTo(p.x, p.y, reset);
    else if (i >= 0 && nearest(e) === i) goTo(p.x, p.y, lightAction(i), i);
    else goTo(p.x, p.y, null);
  }
  setHot(e.pointerType === "mouse" ? nearest(e) : -1);
});
board.addEventListener("pointercancel", release);
board.addEventListener("pointerleave", () => {
  if (pressed < 0) setHot(-1);
});
$("reset").addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    goTo(...resetCenter(), reset);
  }
});
$("newBtn").addEventListener("click", newPuzzle);
// Turning Walking Mode off drops any walk in progress and hides the dot;
// turning it back on waits for the next tap to place the dot again.
walkToggle.addEventListener("change", () => {
  try {
    localStorage.setItem(WALK_KEY, walkToggle.checked ? "on" : "off");
  } catch {}
  cancelAnimationFrame(raf);
  setTarget(null);
  player = null;
  playerEl.setAttribute("hidden", "");
  pathEl.setAttribute("hidden", "");
});
newPuzzle();
