// Sunpatch Garden — the loop: a canvas, a state, and the wiring between
// the player's keys and mouse and the rules in state.js.
import { VIEW } from './config.js';
import {
  buySeeds, harvest, newGame, plant, plotRects, refillCan, saveBest,
  sellAll, shooSnail, useToolOnPlot, update, water,
} from './state.js';
import { createInput, cycleSeed, hitWhat } from './input.js';
import { render, panelHit } from './render.js';
import { runSelfTest } from './selftest.js';
import { SHOTS } from './shots.js';
import { setMuted, sfx } from './audio.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '20261202');
const shotName = params.get('shot');
const selftest = params.get('selftest') === '1';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

let state;
if (shotName && SHOTS[shotName]) {
  state = SHOTS[shotName](seed);
} else {
  state = newGame(seed);
}

// The playtest handle: the browser drives the real game through this.
window.__garden = { state, plant, water, harvest, sellAll, buySeeds, shooSnail, refillCan };

if (selftest) {
  const result = runSelfTest();
  const pre = document.createElement('pre');
  pre.id = 'selftest-result';
  pre.textContent = JSON.stringify(result, null, 1);
  document.body.appendChild(pre);
}

function playSound(result, kind) {
  if (!result) return;
  if (result.ok) {
    if (kind === 'plant') sfx.plant();
    else if (kind === 'water') sfx.water();
    else if (kind === 'harvest') sfx.harvest();
    else if (kind === 'sell') sfx.coin();
    else sfx.click();
  } else {
    sfx.error();
  }
}

function nearestPlotToGardener() {
  const g = state.gardener;
  const rects = plotRects();
  let best = -1;
  let bestDist = Infinity;
  for (let i = 0; i < rects.length; i += 1) {
    const r = rects[i];
    const d = Math.hypot(r.x + r.width / 2 - g.x, r.y + r.height / 2 - g.y);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  return best;
}

createInput(state, canvas, {
  onEnter() {
    if (state.screen === 'title') {
      state.screen = 'playing';
      sfx.day();
    }
  },
  onPause() {
    if (state.screen === 'playing') {
      state.screen = 'paused';
      saveBest(state);
    } else if (state.screen === 'paused') {
      state.screen = 'playing';
    }
  },
  onMute() {
    state.muted = !state.muted;
    setMuted(state.muted);
  },
  onSpace() {
    if (state.screen !== 'playing') return;
    const best = nearestPlotToGardener();
    if (best >= 0) {
      const kind = state.tool === 'seeds' ? 'plant' : state.tool;
      useToolOnPlot(state, best, (r) => playSound(r, kind));
    }
  },
  onCycleSeed() {
    if (state.screen !== 'playing') return;
    const next = cycleSeed(state, 1);
    state.tool = 'seeds';
    sfx.click();
    state.messages.push({ text: `Seed: ${next.name}`, kind: 'info', at: performance.now() });
  },
  onSell() {
    if (state.screen !== 'playing') return;
    const r = sellAll(state);
    playSound(r, 'sell');
  },
  onTool(tool) {
    if (state.screen !== 'playing') return;
    state.tool = tool;
    sfx.click();
  },
  onRefill() {
    if (state.screen !== 'playing') return;
    const r = refillCan(state);
    playSound(r, 'water');
  },
  onClick(x, y) {
    if (state.screen === 'title') {
      state.screen = 'playing';
      sfx.day();
      return;
    }
    if (state.screen !== 'playing') return;
    // Side panel first: seeds, buying, tools, sell, mute.
    const panel = panelHit(state, x, y);
    if (panel) {
      if (panel.kind === 'seed') {
        state.selectedCrop = panel.crop;
        state.tool = 'seeds';
        sfx.click();
      } else if (panel.kind === 'buy') {
        const r = buySeeds(state, panel.crop, 1);
        playSound(r, 'buy');
      } else if (panel.kind === 'tool') {
        state.tool = panel.tool;
        sfx.click();
      } else if (panel.kind === 'sell') {
        const r = sellAll(state);
        playSound(r, 'sell');
      } else if (panel.kind === 'mute') {
        state.muted = !state.muted;
        setMuted(state.muted);
      }
      return;
    }
    const hit = hitWhat(state, x, y);
    if (hit.kind === 'well') {
      const r = refillCan(state);
      playSound(r, 'water');
      return;
    }
    if (hit.kind === 'plot') {
      // A snail on the plot gets shooed before any tool work.
      if (state.plots[hit.index].snail) {
        const r = shooSnail(state, hit.index);
        playSound(r, 'snail');
        return;
      }
      const kind = state.tool === 'seeds' ? 'plant' : state.tool;
      useToolOnPlot(state, hit.index, (r) => playSound(r, kind));
    }
  },
});

// ---- the frame loop ----
let last = performance.now();
let lastDay = state.day;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  if (!shotName) {
    update(state, dt);
    if (state.day !== lastDay) {
      lastDay = state.day;
      sfx.day();
      saveBest(state);
    }
  }
  // A shot renders one fixed frame; live play renders every frame.
  render(state, ctx, shotName ? 1.0 : t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
