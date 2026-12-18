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
function nearest(e) {
  const m = board.getScreenCTM();
  if (!m) return -1;
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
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
  if (e.button !== 0 || e.target.closest("#reset")) return;
  const i = nearest(e);
  if (i < 0) return;
  pressed = i;
  lights[i].classList.add("pressed");
  board.setPointerCapture(e.pointerId);
});
board.addEventListener("pointermove", (e) => {
  if (pressed >= 0)
    lights[pressed].classList.toggle("pressed", nearest(e) === pressed);
  else if (e.pointerType === "mouse")
    setHot(e.target.closest("#reset") ? -1 : nearest(e));
});
board.addEventListener("pointerup", (e) => {
  const i = pressed;
  release();
  if (i >= 0 && nearest(e) === i) click(i);
  setHot(e.pointerType === "mouse" ? nearest(e) : -1);
});
board.addEventListener("pointercancel", release);
board.addEventListener("pointerleave", () => {
  if (pressed < 0) setHot(-1);
});
const svgReset = $("reset");
svgReset.addEventListener("click", reset);
svgReset.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    reset();
  }
});
$("newBtn").addEventListener("click", newPuzzle);
newPuzzle();
