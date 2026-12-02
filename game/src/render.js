// Sunpatch Garden — everything the player sees, drawn on one canvas:
// the garden, the beds and crops at every stage, the gardener with the
// watering can in hand, and the side panel (seed pouch, harvest basket,
// the season's calendar, the water gauge, the tool belt).
import {
  BOTTOM_BAR, CAN_CAPACITY, COMPOST, CROPS, DAY_SECONDS, GARDEN, MAX_STAGE,
  SEASON_BONUS, SEASON_QUOTA, SIDE_PANEL, STAGE_NAMES, TOP_BAR, VIEW, WELL,
  cropById, seasonOfDay,
} from './config.js';
import { bedRects, dayInSeason, harvestValue, plotRects, season } from './state.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function text(ctx, str, x, y, size, color, weight = 600, align = 'left') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Panel geometry, shared with the click handler (panelHit below).
export const PANEL = {
  seedsY: 150, seedRowH: 46,
  harvestY: 366, harvestRowH: 40,
  sellY: 536, sellH: 34,
  toolsY: 586, toolH: 40,
  waterY: 112,
};

export function panelHit(state, x, y) {
  if (x > SIDE_PANEL - 8) return null;
  // Mute button, top right of the panel.
  if (x >= 206 && x <= 240 && y >= 66 && y <= 92) return { kind: 'mute' };
  // Seed rows: click the name to select, the + to buy one.
  for (let i = 0; i < CROPS.length; i += 1) {
    const rowY = PANEL.seedsY + i * PANEL.seedRowH;
    if (y >= rowY && y < rowY + PANEL.seedRowH) {
      if (x >= 196 && x <= 238) return { kind: 'buy', crop: CROPS[i].id };
      if (x >= 12 && x <= 196) return { kind: 'seed', crop: CROPS[i].id };
    }
  }
  // Sell button.
  if (y >= PANEL.sellY && y <= PANEL.sellY + PANEL.sellH && x >= 12 && x <= 240) {
    return { kind: 'sell' };
  }
  // Tool belt.
  if (y >= PANEL.toolsY && y <= PANEL.toolsY + PANEL.toolH) {
    const w = (240 - 12 - 2 * 8) / 3;
    for (let i = 0; i < 3; i += 1) {
      const bx = 12 + i * (w + 8);
      if (x >= bx && x <= bx + w) return { kind: 'tool', tool: ['seeds', 'water', 'harvest'][i] };
    }
  }
  return null;
}

// ---- crops ----

function drawCrop(ctx, crop, stage, cx, cy, scale = 1) {
  const s = scale;
  ctx.save();
  ctx.translate(cx, cy);
  if (stage === 0) {
    // Seeds: three pale dots in the soil, ringed dark so they read at a glance.
    for (const [dx, dy] of [[-14, 2], [0, -4], [14, 3]]) {
      ctx.fillStyle = '#efe3c2';
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, 4.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6b4a2f';
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, 2 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 1) {
    // Sprout: two small leaves.
    ctx.strokeStyle = '#2f8f3e';
    ctx.lineWidth = 2.5 * s;
    ctx.beginPath();
    ctx.moveTo(0, 6 * s);
    ctx.quadraticCurveTo(-12 * s, -8 * s, -16 * s, -14 * s);
    ctx.moveTo(0, 6 * s);
    ctx.quadraticCurveTo(12 * s, -8 * s, 16 * s, -14 * s);
    ctx.stroke();
    ctx.fillStyle = '#57b25e';
    ctx.beginPath();
    ctx.ellipse(-13 * s, -12 * s, 7 * s, 4 * s, -0.6, 0, Math.PI * 2);
    ctx.ellipse(13 * s, -12 * s, 7 * s, 4 * s, 0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 2) {
    // Growing: a bushy plant, no fruit yet.
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, r] of [[-12, -6, 11], [0, -14, 13], [12, -6, 11], [0, -2, 12]]) {
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#2f6b2f';
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(0, 8 * s);
    ctx.lineTo(0, -6 * s);
    ctx.stroke();
  } else {
    // Ripe: leaves plus the crop's own fruit.
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, r] of [[-16, -4, 12], [0, -14, 14], [16, -4, 12]]) {
      ctx.beginPath();
      ctx.arc(dx * s, dy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.fruit;
    if (crop.id === 'carrot') {
      // Orange roots peeking out of the soil.
      for (const dx of [-12, 0, 12]) {
        ctx.beginPath();
        ctx.moveTo(dx * s - 5 * s, 2 * s);
        ctx.lineTo(dx * s + 5 * s, 2 * s);
        ctx.lineTo(dx * s, 14 * s);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#3f9e4d';
      for (const dx of [-12, 0, 12]) {
        ctx.beginPath();
        ctx.ellipse(dx * s, -6 * s, 4 * s, 9 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (crop.id === 'tomato') {
      for (const [dx, dy] of [[-11, 0], [9, -8], [2, 6]]) {
        ctx.beginPath();
        ctx.arc(dx * s, dy * s, 8 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath();
        ctx.arc((dx - 2.5) * s, (dy - 2.5) * s, 2.5 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = crop.fruit;
      }
    } else if (crop.id === 'pumpkin') {
      ctx.beginPath();
      ctx.ellipse(0, 2 * s, 17 * s, 13 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c96a10';
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.moveTo(0, -10 * s);
      ctx.lineTo(0, 14 * s);
      ctx.stroke();
      ctx.strokeStyle = '#4a7d33';
      ctx.beginPath();
      ctx.moveTo(0, -10 * s);
      ctx.quadraticCurveTo(6 * s, -18 * s, 12 * s, -16 * s);
      ctx.stroke();
    } else {
      // Starberry: purple berries with a star sparkle.
      for (const [dx, dy] of [[-12, 2], [10, -6], [0, 8]]) {
        ctx.beginPath();
        ctx.arc(dx * s, dy * s, 6.5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffe66d';
      drawStar(ctx, 12 * s, -16 * s, 5 * s);
    }
  }
  ctx.restore();
}

function drawStar(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const ang = (Math.PI / 5) * i - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(ang) * rad;
    const py = y + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawSnail(ctx, x, y, t) {
  const bob = Math.sin(t * 2 + x) * 1.5;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = '#c98f5f';
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a3b';
  ctx.beginPath();
  ctx.arc(-2, -8, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5d3a22';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(-2, -8, 4.5, 0, Math.PI * 1.4);
  ctx.stroke();
  ctx.strokeStyle = '#c98f5f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(10, -4);
  ctx.lineTo(14, -10);
  ctx.moveTo(10, -4);
  ctx.lineTo(13, -11);
  ctx.stroke();
  ctx.restore();
}

// ---- the gardener, watering can in hand when that tool is picked ----

function drawGardener(ctx, state, t) {
  const g = state.gardener;
  const bob = g.moving ? Math.sin(t * 10) * 2 : Math.sin(t * 2) * 0.8;
  ctx.save();
  ctx.translate(g.x, g.y + bob * 0.3);
  const f = g.facing;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 16, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = '#5b4a8a';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  const step = g.moving ? Math.sin(t * 10) * 5 : 0;
  ctx.beginPath();
  ctx.moveTo(-4, 2);
  ctx.lineTo(-4 + step, 16);
  ctx.moveTo(4, 2);
  ctx.lineTo(4 - step, 16);
  ctx.stroke();
  // Apron body.
  ctx.fillStyle = '#3f7d44';
  roundRect(ctx, -11, -12, 22, 18, 6);
  ctx.fill();
  ctx.fillStyle = '#f2e3c6';
  ctx.fillRect(-11, -4, 22, 4);
  // Head + straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -20, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.ellipse(0, -26, 15, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(0, -27, 7.5, Math.PI, 0);
  ctx.fill();
  // The tool in hand, on the facing side.
  const hx = 13 * f;
  if (state.tool === 'water') {
    // Blue watering can with a spout.
    ctx.fillStyle = '#3a7bd5';
    roundRect(ctx, hx - 7, -10, 14, 11, 3);
    ctx.fill();
    ctx.strokeStyle = '#2c5ea8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hx + 6 * f, -6);
    ctx.lineTo(hx + 15 * f, -12);
    ctx.stroke();
    ctx.fillStyle = '#7fb2e8';
    ctx.beginPath();
    ctx.arc(hx + 16 * f, -12, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2c5ea8';
    ctx.beginPath();
    ctx.arc(hx - 8, -8, 5, Math.PI * 0.6, Math.PI * 1.5);
    ctx.stroke();
  } else if (state.tool === 'seeds') {
    // Seed packet.
    ctx.fillStyle = '#f6e27a';
    ctx.save();
    ctx.translate(hx, -6);
    ctx.rotate(0.3 * f);
    ctx.fillRect(-5, -8, 10, 15);
    ctx.fillStyle = '#7ec850';
    ctx.beginPath();
    ctx.arc(0, -2, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    // Harvest basket.
    ctx.strokeStyle = '#8a5a3b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(hx, -2, 9, 6, 0, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#a06a42';
    ctx.beginPath();
    ctx.ellipse(hx, -2, 9, 5, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#e23b2e';
    ctx.beginPath();
    ctx.arc(hx - 3, -5, 3, 0, Math.PI * 2);
    ctx.arc(hx + 3, -6, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---- the frame ----

export function render(state, ctx, t) {
  const s = season(state);
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawTopBar(state, ctx, s, t);
  drawSidePanel(state, ctx, s);
  drawGarden(state, ctx, s, t);
  drawBottomBar(state, ctx);
  if (state.screen === 'title') drawTitle(state, ctx, t);
  if (state.screen === 'paused') drawPaused(ctx);
}

function drawTopBar(state, ctx, s, t) {
  ctx.fillStyle = '#2e4a2f';
  ctx.fillRect(0, 0, VIEW.width, TOP_BAR);
  ctx.fillStyle = '#7ec850';
  ctx.fillRect(0, TOP_BAR - 3, VIEW.width, 3);
  text(ctx, '🌻 Sunpatch Garden', 18, 36, 22, '#f6e27a', 800);
  // The season's calendar, centre.
  const dayIn = dayInSeason(state);
  const seasonLabel = `${s.name} · Day ${dayIn} of 7 · Year ${state.year}`;
  text(ctx, seasonLabel, 620, 24, 16, '#ffffff', 700, 'center');
  // Season progress: 7 day-dots.
  for (let i = 0; i < 7; i += 1) {
    ctx.fillStyle = i < dayIn ? s.color : 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.arc(620 - 66 + i * 22, 40, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Day progress (sun arc) + weather, right of the calendar.
  const dayFrac = state.screen === 'playing' ? state.dayTime / DAY_SECONDS : 0;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 770, 32, 120, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  roundRect(ctx, 770, 32, 120 * dayFrac, 10, 5);
  ctx.fill();
  const weatherIcon = state.weather === 'rainy' ? '🌧️' : state.weather === 'cloudy' ? '⛅' : '☀️';
  text(ctx, `${weatherIcon} ${state.weather}`, 902, 42, 14, '#e8f5d8', 600);
  // Coins and score, far right.
  text(ctx, `🪙 ${state.coins}`, VIEW.width - 18, 24, 17, '#ffd94d', 800, 'right');
  text(ctx, `Score ${state.score} · Best ${state.best}`, VIEW.width - 18, 44, 13, '#cfe8c0', 600, 'right');
}

function drawSidePanel(state, ctx, s) {
  ctx.fillStyle = '#f4ecd8';
  ctx.fillRect(0, TOP_BAR, SIDE_PANEL, VIEW.height - TOP_BAR - BOTTOM_BAR);
  ctx.fillStyle = '#d9c9a3';
  ctx.fillRect(SIDE_PANEL - 3, TOP_BAR, 3, VIEW.height - TOP_BAR - BOTTOM_BAR);

  // Water gauge.
  text(ctx, '💧 Watering can', 12, 88, 14, '#4a6b3a', 800);
  const wFrac = state.water / CAN_CAPACITY;
  ctx.fillStyle = '#cfe0f5';
  roundRect(ctx, 12, 96, 228, 14, 7);
  ctx.fill();
  ctx.fillStyle = wFrac > 0.25 ? '#3a7bd5' : '#d55a3a';
  roundRect(ctx, 12, 96, 228 * wFrac, 14, 7);
  ctx.fill();
  text(ctx, `${Math.floor(state.water)} / ${CAN_CAPACITY}  — refill at the well`, 12, 128, 11, '#6b7a5a', 600);

  // Seed pouch.
  text(ctx, '🌱 Seed pouch', 12, PANEL.seedsY - 8, 15, '#4a6b3a', 800);
  for (let i = 0; i < CROPS.length; i += 1) {
    const crop = CROPS[i];
    const y = PANEL.seedsY + i * PANEL.seedRowH;
    const selected = state.tool === 'seeds' && state.selectedCrop === crop.id;
    const inSeason = crop.seasons.includes(s.id);
    ctx.fillStyle = selected ? '#dcefb9' : i % 2 === 0 ? '#efe6cc' : '#f4ecd8';
    roundRect(ctx, 12, y, 228, PANEL.seedRowH - 6, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#5a8f3c';
      ctx.lineWidth = 2;
      roundRect(ctx, 12, y, 228, PANEL.seedRowH - 6, 8);
      ctx.stroke();
    }
    drawCrop(ctx, crop, 3, 34, y + 22, 0.55);
    text(ctx, crop.name, 56, y + 17, 13, inSeason ? '#3a4a2a' : '#9a8a70', 700);
    text(ctx, `${crop.seedPrice}🪙`, 168, y + 17, 12, '#8a6d1f', 700);
    text(ctx, `×${state.seeds[crop.id] || 0}`, 56, y + 34, 12, '#6b7a5a', 600);
    if (!inSeason) text(ctx, 'out of season', 96, y + 34, 11, '#b06a3a', 600);
    ctx.fillStyle = state.coins >= crop.seedPrice ? '#3a7bd5' : '#b0a890';
    roundRect(ctx, 196, y + 8, 36, 24, 6);
    ctx.fill();
    text(ctx, '+ buy', 214, y + 25, 11, '#ffffff', 700, 'center');
  }

  // Harvest basket.
  text(ctx, '🧺 Harvest basket', 12, PANEL.harvestY - 8, 15, '#4a6b3a', 800);
  for (let i = 0; i < CROPS.length; i += 1) {
    const crop = CROPS[i];
    const y = PANEL.harvestY + i * PANEL.harvestRowH;
    ctx.fillStyle = i % 2 === 0 ? '#efe6cc' : '#f4ecd8';
    roundRect(ctx, 12, y, 228, PANEL.harvestRowH - 6, 8);
    ctx.fill();
    drawCrop(ctx, crop, 3, 34, y + 19, 0.5);
    text(ctx, crop.name, 56, y + 16, 13, '#3a4a2a', 700);
    text(ctx, `×${state.harvest[crop.id] || 0}  ·  ${crop.sellPrice}🪙 each`, 56, y + 33, 12, '#6b7a5a', 600);
  }

  // Sell button.
  const value = harvestValue(state);
  ctx.fillStyle = value > 0 ? '#e8a020' : '#b0a890';
  roundRect(ctx, 12, PANEL.sellY, 228, PANEL.sellH, 8);
  ctx.fill();
  text(ctx, value > 0 ? `Sell harvest — ${value}🪙  (E)` : 'Sell harvest  (E)', 126, PANEL.sellY + 22, 14, '#ffffff', 800, 'center');

  // Tool belt.
  text(ctx, '🛠️ Tools  (1 / 2 / 3)', 12, PANEL.toolsY - 8, 13, '#4a6b3a', 800);
  const labels = ['🌱 Seeds', '💧 Water', '🧺 Pick'];
  const ids = ['seeds', 'water', 'harvest'];
  const w = (228 - 16) / 3;
  for (let i = 0; i < 3; i += 1) {
    const bx = 12 + i * (w + 8);
    const selected = state.tool === ids[i];
    ctx.fillStyle = selected ? '#5a8f3c' : '#d9c9a3';
    roundRect(ctx, bx, PANEL.toolsY, w, PANEL.toolH, 8);
    ctx.fill();
    text(ctx, labels[i], bx + w / 2, PANEL.toolsY + 25, 13, selected ? '#ffffff' : '#5a4a2a', 700, 'center');
  }

  // Season goal + mute.
  text(ctx, `🎯 Season goal: harvest ${SEASON_QUOTA} in a season`, 12, 642, 12, '#4a6b3a', 700);
  text(ctx, `(${state.harvestedThisSeason}/${SEASON_QUOTA}) → +${SEASON_BONUS} coins bonus`, 12, 660, 12, '#4a6b3a', 700);
  text(ctx, state.muted ? '🔇 muted (M)' : '🔊 sound (M)', 206, 88, 11, '#6b7a5a', 600, 'right');
}

function drawGarden(state, ctx, s, t) {
  // Grass, tinted by season.
  ctx.fillStyle = s.ground;
  ctx.fillRect(GARDEN.x, TOP_BAR, GARDEN.width, VIEW.height - TOP_BAR - BOTTOM_BAR);
  // Soft grass tufts.
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let i = 0; i < 40; i += 1) {
    const gx = GARDEN.x + ((i * 173) % GARDEN.width);
    const gy = TOP_BAR + 20 + ((i * 97) % (VIEW.height - TOP_BAR - BOTTOM_BAR - 40));
    ctx.beginPath();
    ctx.ellipse(gx, gy, 14, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fence around the beds.
  ctx.strokeStyle = '#a9805a';
  ctx.lineWidth = 4;
  ctx.strokeRect(GARDEN.x + 8, TOP_BAR + 8, GARDEN.width - 16, VIEW.height - TOP_BAR - BOTTOM_BAR - 16);

  // Beds and plots.
  const beds = bedRects();
  const rects = plotRects();
  for (const bed of beds) {
    ctx.fillStyle = '#8a5a3b';
    roundRect(ctx, bed.x, bed.y, bed.width, bed.height, 10);
    ctx.fill();
    ctx.fillStyle = '#a06a42';
    roundRect(ctx, bed.x + 3, bed.y + 3, bed.width - 6, bed.height - 6, 8);
    ctx.fill();
  }
  const hover = state.hover;
  for (let i = 0; i < rects.length; i += 1) {
    const r = rects[i];
    const plot = state.plots[i];
    // Soil: dark when watered, pale when dry.
    ctx.fillStyle = plot.watered ? '#5d3a22' : '#7d5a3a';
    roundRect(ctx, r.x, r.y, r.width, r.height, 8);
    ctx.fill();
    if (!plot.watered && plot.crop) {
      // Dry cracks on a thirsty plot.
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(r.x + 20, r.y + 18);
      ctx.lineTo(r.x + 40, r.y + 30);
      ctx.moveTo(r.x + 90, r.y + 60);
      ctx.lineTo(r.x + 70, r.y + 72);
      ctx.stroke();
    }
    if (plot.watered) {
      ctx.fillStyle = 'rgba(120,180,255,0.5)';
      ctx.beginPath();
      ctx.arc(r.x + 20, r.y + 16, 3, 0, Math.PI * 2);
      ctx.arc(r.x + 100, r.y + 70, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (plot.crop) {
      const crop = cropById(plot.crop);
      drawCrop(ctx, crop, plot.stage, r.x + r.width / 2, r.y + r.height / 2 + 8, 1);
      if (plot.stage < MAX_STAGE) {
        text(ctx, STAGE_NAMES[plot.stage], r.x + r.width / 2, r.y + 16, 10, 'rgba(255,255,255,0.85)', 700, 'center');
      } else {
        text(ctx, 'RIPE!', r.x + r.width / 2, r.y + 16, 11, '#ffe66d', 800, 'center');
      }
    }
    if (plot.snail) drawSnail(ctx, r.x + r.width / 2, r.y + r.height - 18, t);
    if (hover && state.screen === 'playing' && hover.x >= r.x && hover.x <= r.x + r.width && hover.y >= r.y && hover.y <= r.y + r.height) {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 2.5;
      roundRect(ctx, r.x, r.y, r.width, r.height, 8);
      ctx.stroke();
    }
  }

  drawWell(ctx, state, t);
  drawCompost(ctx);
  drawGardener(ctx, state, t);

  // Rain streaks on a rainy day.
  if (state.weather === 'rainy' && state.screen !== 'title') {
    ctx.strokeStyle = 'rgba(160,190,230,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 60; i += 1) {
      const rx = GARDEN.x + ((i * 211 + t * 320) % GARDEN.width);
      const ry = TOP_BAR + ((i * 137 + t * 520) % (VIEW.height - TOP_BAR - BOTTOM_BAR));
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
      ctx.stroke();
    }
  }
  // Winter: a light dusting over everything.
  if (s.id === 'winter' && state.screen !== 'title') {
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(GARDEN.x, TOP_BAR, GARDEN.width, VIEW.height - TOP_BAR - BOTTOM_BAR);
  }
}

function drawWell(ctx, state, t) {
  const { x, y, radius } = WELL;
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.beginPath();
  ctx.ellipse(x, y + radius - 6, radius + 4, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // Stone ring.
  ctx.fillStyle = '#9a9a92';
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c4a6b';
  ctx.beginPath();
  ctx.arc(x, y, radius - 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(x - 8, y - 8, 8, 4, -0.5, 0, Math.PI * 2);
  ctx.fill();
  // Roof posts + little roof.
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - radius + 6, y - 6);
  ctx.lineTo(x - radius + 6, y - radius - 16);
  ctx.moveTo(x + radius - 6, y - 6);
  ctx.lineTo(x + radius - 6, y - radius - 16);
  ctx.stroke();
  ctx.fillStyle = '#b0503a';
  ctx.beginPath();
  ctx.moveTo(x - radius - 4, y - radius - 14);
  ctx.lineTo(x, y - radius - 34);
  ctx.lineTo(x + radius + 4, y - radius - 14);
  ctx.closePath();
  ctx.fill();
  text(ctx, 'WELL', x, y + radius + 16, 11, '#3a4a2a', 800, 'center');
}

function drawCompost(ctx) {
  const { x, y, radius } = COMPOST;
  ctx.fillStyle = '#6b4a2f';
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7ec850';
  for (const [dx, dy] of [[-8, -6], [6, -10], [0, 2]]) {
    ctx.beginPath();
    ctx.ellipse(x + dx, y + dy, 6, 3, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, 'COMPOST', x, y + radius + 14, 10, '#3a4a2a', 700, 'center');
}

function drawBottomBar(state, ctx) {
  ctx.fillStyle = '#2e4a2f';
  ctx.fillRect(0, VIEW.height - BOTTOM_BAR, VIEW.width, BOTTOM_BAR);
  const hint = state.screen === 'playing'
    ? (state.tool === 'seeds' ? 'Click a plot to plant · Q changes seed · 1/2/3 tools · E sells · P pauses'
      : state.tool === 'water' ? 'Click a plot to water · stand by the well to refill · 1/2/3 tools · E sells · P pauses'
      : 'Click a ripe crop to harvest · click snails to shoo them · 1/2/3 tools · E sells · P pauses')
    : 'Press Enter to play';
  const last = state.messages[state.messages.length - 1];
  text(ctx, hint, 14, VIEW.height - 12, 13, '#cfe8c0', 600);
  if (last) text(ctx, last.text, VIEW.width - 14, VIEW.height - 12, 13, last.kind === 'bad' ? '#ff9a8a' : '#ffe66d', 700, 'right');
}

function drawTitle(state, ctx, t) {
  ctx.fillStyle = 'rgba(20,40,20,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const cx = VIEW.width / 2;
  const bobY = Math.sin(t * 1.5) * 4;
  text(ctx, '🌻', cx, 190 + bobY, 64, '#ffffff', 800, 'center');
  text(ctx, 'Sunpatch Garden', cx, 250 + bobY, 54, '#f6e27a', 800, 'center');
  text(ctx, 'Plant it. Water it. Pick it. Sell it. One year, four seasons.', cx, 292, 18, '#ffffff', 600, 'center');
  const lines = [
    'WASD / arrows — walk the gardener · Mouse — click a plot to use your tool',
    '1 Seeds · 2 Watering can · 3 Harvest basket · Q cycles the seed · E sells the harvest',
    'Watered crops grow overnight. Rain waters everything. Snails eat crops — click them!',
    'Each season has its crops: tomatoes love spring, pumpkins love autumn, starberries only summer.',
    `Season goal: harvest ${SEASON_QUOTA} crops in a season for +${SEASON_BONUS} coins.`,
  ];
  lines.forEach((line, i) => text(ctx, line, cx, 340 + i * 28, 15, '#e8f5d8', 600, 'center'));
  const pulse = 0.6 + 0.4 * Math.sin(t * 3);
  ctx.globalAlpha = pulse;
  text(ctx, '▶  Press Enter to start  ◀', cx, 510, 24, '#ffe66d', 800, 'center');
  ctx.globalAlpha = 1;
  text(ctx, `Best score: ${state.best}`, cx, 550, 14, '#cfe8c0', 600, 'center');
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(20,40,20,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, '⏸ Paused', VIEW.width / 2, 340, 44, '#ffffff', 800, 'center');
  text(ctx, 'Press P to keep gardening', VIEW.width / 2, 390, 18, '#e8f5d8', 600, 'center');
}
