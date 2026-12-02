// Sunpatch Garden — keyboard and mouse. The canvas owns every control:
// arrows/WASD walk, 1/2/3 pick a tool, Q cycles the seed, Space uses the
// tool on the nearest plot, S sells the harvest, P pauses, M mutes.
import { CROPS, TOOLS, WELL } from './config.js';
import { plotRects } from './state.js';

export function createInput(state, canvas, callbacks) {
  const keys = { left: false, right: false, up: false, down: false };
  state.keys = keys;

  const keyMap = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
  };

  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function nearestPlot(x, y) {
    const rects = plotRects();
    let best = -1;
    let bestDist = Infinity;
    for (let i = 0; i < rects.length; i += 1) {
      const r = rects[i];
      const cx = r.x + r.width / 2;
      const cy = r.y + r.height / 2;
      const d = Math.hypot(cx - x, cy - y);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    return bestDist < 110 ? best : -1;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const code = event.code;
    if (keyMap[code]) {
      keys[keyMap[code]] = true;
      event.preventDefault();
    }
    if (code === 'Enter') callbacks.onEnter();
    if (code === 'KeyP') callbacks.onPause();
    if (code === 'KeyM') callbacks.onMute();
    if (code === 'Space') {
      callbacks.onSpace();
      event.preventDefault();
    }
    if (code === 'KeyQ') callbacks.onCycleSeed();
    if (code === 'KeyE') callbacks.onSell(); // S is taken by WASD-down, so E sells
    if (code === 'Digit1') callbacks.onTool('seeds');
    if (code === 'Digit2') callbacks.onTool('water');
    if (code === 'Digit3') callbacks.onTool('harvest');
    if (code === 'KeyR') callbacks.onRefill();
  });
  window.addEventListener('keyup', (event) => {
    const dir = keyMap[event.code];
    if (dir) keys[dir] = false;
  });

  canvas.addEventListener('click', (event) => {
    const { x, y } = canvasPos(event);
    callbacks.onClick(x, y);
  });

  canvas.addEventListener('mousemove', (event) => {
    const { x, y } = canvasPos(event);
    state.hover = { x, y };
  });

  return { keys, nearestPlot };
}

// Where the mouse is over: used by the click handler in main.js.
export function hitWhat(state, x, y) {
  // Well?
  const wellDx = x - WELL.x;
  const wellDy = y - WELL.y;
  if (Math.hypot(wellDx, wellDy) < WELL.radius + 10) return { kind: 'well' };
  // A plot?
  const rects = plotRects();
  for (let i = 0; i < rects.length; i += 1) {
    const r = rects[i];
    if (x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height) {
      return { kind: 'plot', index: i };
    }
  }
  return { kind: 'none' };
}

export function cycleSeed(state, dir = 1) {
  const idx = CROPS.findIndex((c) => c.id === state.selectedCrop);
  const next = CROPS[(idx + dir + CROPS.length) % CROPS.length];
  state.selectedCrop = next.id;
  return next;
}

export function toolByKey(key) {
  return TOOLS.find((t) => t.key === key);
}
