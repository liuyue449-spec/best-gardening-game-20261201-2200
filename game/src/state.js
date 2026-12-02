// Sunpatch Garden — the world: beds, plots, the gardener, the pantry and
// the calendar. Every rule lives here; rendering only reads this state.
import {
  BEDS, CAN_CAPACITY, COMPOST, CROPS, DAY_SECONDS, DAYS_PER_SEASON, GARDEN,
  GARDENER, MAX_STAGE, PLOT, BED_PAD, SEASON_BONUS, SEASON_QUOTA, SNAIL_EAT_DAYS,
  START_COINS, START_SEEDS, WEATHERS, WELL, cropById, seasonOfDay, STAGE_NAMES,
} from './config.js';
import { mulberry32, randInt, weightedPick as pickWeather } from './random.js';

// Plot rectangles, laid out once from the config so render and input agree.
export function bedRects() {
  const rects = [];
  const bedW = PLOT.width * 2 + PLOT.gapX + BED_PAD * 2;
  const bedH = PLOT.height * 2 + PLOT.gapY + BED_PAD * 2;
  const totalW = BEDS.cols * bedW + (BEDS.cols - 1) * 26;
  const totalH = BEDS.rows * bedH + (BEDS.rows - 1) * 26;
  const x0 = GARDEN.x + (GARDEN.width - totalW) / 2;
  const y0 = GARDEN.y + 8;
  for (let row = 0; row < BEDS.rows; row += 1) {
    for (let col = 0; col < BEDS.cols; col += 1) {
      rects.push({
        x: x0 + col * (bedW + 26),
        y: y0 + row * (bedH + 26),
        width: bedW,
        height: bedH,
      });
    }
  }
  return rects;
}

export function plotRects() {
  const rects = [];
  for (const bed of bedRects()) {
    for (let r = 0; r < 2; r += 1) {
      for (let c = 0; c < 2; c += 1) {
        rects.push({
          x: bed.x + BED_PAD + c * (PLOT.width + PLOT.gapX),
          y: bed.y + BED_PAD + r * (PLOT.height + PLOT.gapY),
          width: PLOT.width,
          height: PLOT.height,
        });
      }
    }
  }
  return rects;
}

export function newPlot(index) {
  return {
    index, crop: null, stage: 0, watered: false, progress: 0,
    snail: false, snailDays: 0,
  };
}

export function newGame(seed) {
  const rand = mulberry32(seed);
  const state = {
    seed,
    rand,
    screen: 'title', // title | playing | paused | year
    plots: Array.from({ length: BEDS.cols * BEDS.rows * BEDS.plotsPerBed }, (_, i) => newPlot(i)),
    gardener: {
      x: GARDEN.x + GARDEN.width / 2,
      y: GARDEN.y + GARDEN.height - 60,
      tx: null, ty: null, // walk target (mouse click)
      facing: 1, moving: false,
    },
    tool: 'seeds',
    selectedCrop: 'carrot',
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: { carrot: 0, tomato: 0, pumpkin: 0, starberry: 0 },
    water: CAN_CAPACITY,
    day: 1,
    year: 1,
    dayTime: 0, // seconds into the current day
    weather: 'sunny',
    score: 0,
    earned: 0, // coins earned from sales and bonuses, the score's base
    harvestedTotal: 0,
    harvestedThisSeason: 0,
    seasonBonusPaid: false,
    plantedTotal: 0,
    wateredTotal: 0,
    messages: [],
    dayLog: [],
    muted: false,
    best: 0,
    stats: { planted: 0, watered: 0, harvested: 0, snailsShooed: 0, sold: 0 },
    over: false,
  };
  try {
    state.best = Number(window.localStorage.getItem('sunpatch-best') || 0) || 0;
  } catch { /* storage unavailable: best stays 0 */ }
  return state;
}

export function season(state) {
  return seasonOfDay(state.day);
}

export function dayInSeason(state) {
  return ((state.day - 1) % DAYS_PER_SEASON) + 1;
}

export function toast(state, text, kind = 'info') {
  state.messages.push({ text, kind, at: performance.now() });
  if (state.messages.length > 4) state.messages.shift();
}

// ---- actions: each returns { ok, reason } so the UI can say why not ----

export function plant(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot) return { ok: false, reason: 'no plot' };
  if (plot.crop) return { ok: false, reason: 'already planted' };
  if (plot.snail) return { ok: false, reason: 'a snail sits here' };
  const crop = cropById(state.selectedCrop);
  if (!crop.seasons.includes(season(state).id)) {
    return { ok: false, reason: `${crop.name} will not grow in ${season(state).name}` };
  }
  if ((state.seeds[crop.id] || 0) <= 0) {
    return { ok: false, reason: `no ${crop.name} seeds — buy more with coins` };
  }
  state.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.stage = 0;
  plot.progress = 0;
  plot.watered = false;
  state.plantedTotal += 1;
  state.stats.planted += 1;
  toast(state, `Planted ${crop.name}. Water it!`, 'good');
  return { ok: true };
}

export function water(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot) return { ok: false, reason: 'no plot' };
  if (!plot.crop) return { ok: false, reason: 'nothing planted here' };
  if (plot.stage >= MAX_STAGE) return { ok: false, reason: 'already ripe — harvest it' };
  if (plot.watered) return { ok: false, reason: 'already watered today' };
  if (state.water <= 0) return { ok: false, reason: 'the can is empty — refill at the well' };
  state.water -= 1;
  plot.watered = true;
  state.wateredTotal += 1;
  state.stats.watered += 1;
  return { ok: true };
}

export function harvest(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot) return { ok: false, reason: 'no plot' };
  if (!plot.crop) return { ok: false, reason: 'nothing planted here' };
  if (plot.snail) return { ok: false, reason: 'shoo the snail first' };
  if (plot.stage < MAX_STAGE) {
    return { ok: false, reason: `not ripe yet — ${STAGE_NAMES[plot.stage].toLowerCase()} stage` };
  }
  const crop = cropById(plot.crop);
  state.harvest[crop.id] += 1;
  state.harvestedTotal += 1;
  state.harvestedThisSeason += 1;
  state.stats.harvested += 1;
  plot.crop = null;
  plot.stage = 0;
  plot.progress = 0;
  plot.watered = false;
  toast(state, `Harvested ${crop.name} (+1 to the basket)`, 'good');
  checkSeasonGoal(state);
  return { ok: true };
}

export function harvestValue(state) {
  let total = 0;
  for (const crop of CROPS) total += (state.harvest[crop.id] || 0) * crop.sellPrice;
  return total;
}

export function sellAll(state) {
  const value = harvestValue(state);
  if (value <= 0) return { ok: false, reason: 'the harvest basket is empty' };
  state.coins += value;
  state.earned += value;
  state.score = state.earned;
  state.stats.sold += value;
  for (const crop of CROPS) state.harvest[crop.id] = 0;
  toast(state, `Sold the harvest for ${value} coins!`, 'good');
  return { ok: true, value };
}

export function buySeeds(state, cropId, count = 1) {
  const crop = cropById(cropId);
  if (!crop) return { ok: false, reason: 'no such crop' };
  const cost = crop.seedPrice * count;
  if (state.coins < cost) return { ok: false, reason: `need ${cost} coins for ${count} ${crop.name} seed(s)` };
  state.coins -= cost;
  state.seeds[crop.id] = (state.seeds[crop.id] || 0) + count;
  return { ok: true, cost };
}

export function refillCan(state) {
  if (state.water >= CAN_CAPACITY) return { ok: false, reason: 'the can is already full' };
  state.water = CAN_CAPACITY;
  toast(state, 'Can refilled at the well.', 'good');
  return { ok: true };
}

export function shooSnail(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot || !plot.snail) return { ok: false, reason: 'no snail here' };
  plot.snail = false;
  plot.snailDays = 0;
  state.stats.snailsShooed += 1;
  toast(state, 'Snail shooed away!', 'good');
  return { ok: true };
}

export function checkSeasonGoal(state) {
  if (!state.seasonBonusPaid && state.harvestedThisSeason >= SEASON_QUOTA) {
    state.seasonBonusPaid = true;
    state.coins += SEASON_BONUS;
    state.earned += SEASON_BONUS;
    state.score = state.earned;
    toast(state, `Season goal met! +${SEASON_BONUS} coins bonus.`, 'good');
  }
}

// ---- the day turning over ----

export function rollWeather(state) {
  const picked = pickWeather(state.rand, WEATHERS);
  state.weather = picked.id;
  return picked.id;
}

export function advanceDay(state) {
  // Growth: a watered plot (or a rainy day) moves one step toward the next stage.
  const rainy = state.weather === 'rainy';
  for (const plot of state.plots) {
    if (!plot.crop) continue;
    const crop = cropById(plot.crop);
    if (plot.snail) {
      plot.snailDays += 1;
      if (plot.snailDays >= SNAIL_EAT_DAYS) {
        // The snail eats the crop and wanders off.
        plot.crop = null;
        plot.stage = 0;
        plot.progress = 0;
        plot.watered = false;
        plot.snail = false;
        plot.snailDays = 0;
        toast(state, 'A snail ate a crop! Click snails to shoo them.', 'bad');
        continue;
      }
    }
    if (plot.stage >= MAX_STAGE) continue;
    if (plot.watered || rainy) {
      plot.progress += 1;
      if (plot.progress >= crop.daysPerStage) {
        plot.progress = 0;
        plot.stage += 1;
      }
    }
    plot.watered = false;
  }

  state.day += 1;
  state.dayTime = 0;
  const newSeason = season(state);
  const dayIn = dayInSeason(state);
  if (dayIn === 1) {
    // A new season begins: the quota resets with it.
    state.harvestedThisSeason = 0;
    state.seasonBonusPaid = false;
    // The year turns after winter.
    if (newSeason.id === 'spring') {
      state.year += 1;
      const bonus = 20;
      state.coins += bonus;
      state.earned += bonus;
      state.score = state.earned;
      state.dayLog.push(`Year ${state.year} begins — +${bonus} coins New Year gift.`);
      toast(state, `Year ${state.year}! A new spring, +${bonus} coins.`, 'good');
    } else {
      state.dayLog.push(`${newSeason.name} begins.`);
      toast(state, `${newSeason.name} begins — check what grows now.`, 'info');
    }
  }
  rollWeather(state);
  if (state.weather === 'rainy') {
    toast(state, 'Rain today — every plot is watered for free.', 'good');
  }
  maybeSpawnSnail(state);
  state.dayLog.push(`Day ${state.day}: ${newSeason.name}, ${state.weather}.`);
}

function maybeSpawnSnail(state) {
  const snails = state.plots.filter((p) => p.snail).length;
  if (snails >= 2) return;
  if (state.rand() > 0.35) return;
  const candidates = state.plots.filter((p) => p.crop && p.stage >= 1);
  if (candidates.length === 0) return;
  const pick = candidates[randInt(state.rand, 0, candidates.length - 1)];
  pick.snail = true;
  pick.snailDays = 0;
  toast(state, 'A snail has appeared on a crop!', 'bad');
}

// ---- per-frame update ----

export function update(state, dt) {
  if (state.screen !== 'playing') return;
  state.dayTime += dt;
  if (state.dayTime >= DAY_SECONDS) advanceDay(state);

  // Gardener movement: keyboard velocity, or walking to a clicked target.
  const g = state.gardener;
  const keys = state.keys || {};
  let vx = 0;
  let vy = 0;
  if (keys.left) vx -= 1;
  if (keys.right) vx += 1;
  if (keys.up) vy -= 1;
  if (keys.down) vy += 1;
  if (vx !== 0 || vy !== 0) {
    g.tx = null;
    g.ty = null;
    const len = Math.hypot(vx, vy);
    g.x += (vx / len) * GARDENER.speed * dt;
    g.y += (vy / len) * GARDENER.speed * dt;
    g.facing = vx < 0 ? -1 : vx > 0 ? 1 : g.facing;
    g.moving = true;
  } else if (g.tx !== null && g.ty !== null) {
    const dx = g.tx - g.x;
    const dy = g.ty - g.y;
    const dist = Math.hypot(dx, dy);
    const step = GARDENER.speed * dt;
    if (dist <= step + 2) {
      g.x = g.tx;
      g.y = g.ty;
      g.tx = null;
      g.ty = null;
      g.moving = false;
      if (g.pendingAction) {
        const action = g.pendingAction;
        g.pendingAction = null;
        action();
      }
    } else {
      g.x += (dx / dist) * step;
      g.y += (dy / dist) * step;
      g.facing = dx < 0 ? -1 : 1;
      g.moving = true;
    }
  } else {
    g.moving = false;
  }
  // Keep the gardener inside the garden.
  g.x = Math.max(GARDEN.x + 16, Math.min(GARDEN.x + GARDEN.width - 16, g.x));
  g.y = Math.max(GARDEN.y + 16, Math.min(GARDEN.y + GARDEN.height - 16, g.y));

  // The can slowly refills itself at the well when the gardener stands close.
  const wellDx = g.x - WELL.x;
  const wellDy = g.y - WELL.y;
  if (Math.hypot(wellDx, wellDy) < WELL.radius + 26 && state.water < CAN_CAPACITY) {
    state.water = Math.min(CAN_CAPACITY, state.water + dt * 2);
  }
}

// Use the selected tool on a plot the gardener can reach: walk there first.
export function useToolOnPlot(state, plotIndex, onDone) {
  const rects = plotRects();
  const rect = rects[plotIndex];
  if (!rect) return;
  const g = state.gardener;
  const cx = rect.x + rect.width / 2;
  const cy = rect.y + rect.height + 26;
  const dist = Math.hypot(cx - g.x, cy - g.y);
  const apply = () => {
    let result;
    if (state.tool === 'seeds') result = plant(state, plotIndex);
    else if (state.tool === 'water') result = water(state, plotIndex);
    else result = harvest(state, plotIndex);
    if (!result.ok) toast(state, result.reason, 'bad');
    if (onDone) onDone(result);
  };
  if (dist < 90) {
    apply();
  } else {
    g.tx = cx;
    g.ty = cy;
    g.pendingAction = apply;
  }
}

export function saveBest(state) {
  if (state.score <= state.best) return;
  state.best = state.score;
  try {
    window.localStorage.setItem('sunpatch-best', String(state.best));
  } catch { /* storage unavailable */ }
}
