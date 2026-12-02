// Sunpatch Garden — screenshot scenes. Each one plays the real rules
// forward from a fresh world for a fixed script of actions, so the frame
// is what a short game really looks like and the same seed always gives
// the same frame. No pixels are faked: the render below is the game.
import { CROPS } from './config.js';
import {
  advanceDay, buySeeds, harvest, newGame, plant, sellAll, shooSnail, water,
} from './state.js';

// Plant `cropId` on `plot` and water it, through the real rules.
function plantAndWater(state, plot, cropId) {
  state.selectedCrop = cropId;
  state.tool = 'seeds';
  plant(state, plot);
  state.tool = 'water';
  water(state, plot);
}

function waterPlot(state, plot) {
  state.tool = 'water';
  water(state, plot);
}

// Run one full day: shoo any snails, water every planted plot, then let the
// night pass. (Shots keep their scripted garden: snails never eat it.)
function tendAndSleep(state) {
  for (const plot of state.plots) {
    if (plot.snail) shooSnail(state, plot.index);
  }
  for (let i = 0; i < state.plots.length; i += 1) {
    if (state.plots[i].crop && state.plots[i].stage < 3) waterPlot(state, i);
  }
  if (state.water < 8) state.water = 8; // the gardener refills at the well overnight
  advanceDay(state);
}

function placeGardener(state, x, y, tool) {
  state.gardener.x = x;
  state.gardener.y = y;
  state.gardener.tx = null;
  state.gardener.ty = null;
  state.tool = tool;
}

// Title: a young spring garden, sprouts and growing plants, title on top.
export function shotTitle(seed) {
  const state = newGame(seed);
  state.screen = 'title';
  plantAndWater(state, 0, 'carrot');
  plantAndWater(state, 1, 'carrot');
  plantAndWater(state, 4, 'tomato');
  plantAndWater(state, 5, 'tomato');
  plantAndWater(state, 8, 'carrot');
  plantAndWater(state, 9, 'carrot');
  tendAndSleep(state); // day 2: sprouts and growing plants
  buySeeds(state, 'carrot', 2);
  buySeeds(state, 'tomato', 1);
  plantAndWater(state, 2, 'carrot');
  plantAndWater(state, 6, 'tomato');
  placeGardener(state, 760, 600, 'water');
  return state;
}

// Morning: day 4 of spring — ripe carrots, growing carrots, sprouting
// tomatoes, fresh seeds, the gardener holding the watering can.
export function shotMorning(seed) {
  const state = newGame(seed);
  state.screen = 'playing';
  plantAndWater(state, 0, 'carrot');
  plantAndWater(state, 1, 'carrot');
  plantAndWater(state, 4, 'tomato');
  plantAndWater(state, 5, 'tomato');
  plantAndWater(state, 9, 'carrot');
  tendAndSleep(state); // day 2
  plantAndWater(state, 3, 'carrot'); // planted day 2: still growing on day 4
  buySeeds(state, 'carrot', 2);
  buySeeds(state, 'tomato', 2);
  plantAndWater(state, 2, 'carrot');
  plantAndWater(state, 6, 'tomato');
  tendAndSleep(state); // day 3
  buySeeds(state, 'carrot', 2);
  plantAndWater(state, 7, 'tomato');
  plantAndWater(state, 10, 'carrot');
  plantAndWater(state, 11, 'carrot');
  tendAndSleep(state); // day 4: carrots ripe, tomatoes growing
  // One seed planted this morning and left dry, to show the dry soil.
  buySeeds(state, 'tomato', 1);
  state.selectedCrop = 'tomato';
  state.tool = 'seeds';
  plant(state, 14);
  state.selectedCrop = 'tomato';
  state.tool = 'water';
  state.water = 5;
  placeGardener(state, 520, 600, 'water');
  return state;
}

// Harvest: day 14 of summer (summer's last day) — ripe pumpkins and
// carrots, starberries growing, a basket holding the season's pickings.
export function shotHarvest(seed) {
  const state = newGame(seed);
  state.screen = 'playing';
  plantAndWater(state, 0, 'carrot');
  plantAndWater(state, 1, 'carrot');
  plantAndWater(state, 4, 'tomato');
  plantAndWater(state, 5, 'tomato');
  tendAndSleep(state);
  tendAndSleep(state);
  tendAndSleep(state); // day 4: carrots ripe, tomatoes growing
  state.tool = 'harvest';
  harvest(state, 0);
  harvest(state, 1);
  sellAll(state); // +12 coins for the first carrots
  buySeeds(state, 'pumpkin', 2);
  buySeeds(state, 'starberry', 2);
  plantAndWater(state, 2, 'carrot');
  plantAndWater(state, 3, 'carrot');
  tendAndSleep(state);
  tendAndSleep(state);
  tendAndSleep(state); // day 7: carrots and tomatoes ripe
  state.tool = 'harvest';
  harvest(state, 2);
  harvest(state, 3);
  harvest(state, 4);
  harvest(state, 5); // the basket now holds 2 carrots + 2 tomatoes
  tendAndSleep(state); // day 8: summer begins
  // Pumpkins only grow from summer on, and the carrot pouch is empty:
  // buy two more carrot seeds before planting the summer beds.
  buySeeds(state, 'carrot', 2);
  plantAndWater(state, 8, 'pumpkin');
  plantAndWater(state, 9, 'pumpkin');
  plantAndWater(state, 12, 'starberry');
  plantAndWater(state, 13, 'starberry');
  plantAndWater(state, 14, 'carrot');
  plantAndWater(state, 15, 'carrot');
  tendAndSleep(state);
  tendAndSleep(state);
  tendAndSleep(state);
  tendAndSleep(state);
  tendAndSleep(state);
  tendAndSleep(state); // day 14: pumpkins and carrots ripe, starberries growing
  state.tool = 'harvest';
  state.selectedCrop = 'starberry';
  placeGardener(state, 900, 600, 'harvest');
  return state;
}

// Rain: a rainy summer day — starberry sprouts, a snail on a ripe
// tomato, the gardener by the well with the can.
export function shotRain(seed) {
  const state = newGame(seed);
  state.screen = 'playing';
  plantAndWater(state, 0, 'carrot');
  plantAndWater(state, 4, 'tomato');
  plantAndWater(state, 5, 'tomato');
  tendAndSleep(state);
  tendAndSleep(state);
  tendAndSleep(state); // day 4
  tendAndSleep(state);
  tendAndSleep(state);
  tendAndSleep(state);
  tendAndSleep(state); // day 8: summer begins, tomatoes ripe
  buySeeds(state, 'starberry', 2);
  plantAndWater(state, 8, 'pumpkin'); // pumpkins only grow from summer on
  plantAndWater(state, 12, 'starberry');
  plantAndWater(state, 13, 'starberry');
  tendAndSleep(state);
  tendAndSleep(state);
  tendAndSleep(state); // day 11: starberries sprouting
  state.weather = 'rainy'; // the morning's roll, fixed for the shot
  state.plots[4].snail = true; // a snail on the ripe tomato
  state.plots[4].snailDays = 0;
  state.tool = 'water';
  state.water = 8;
  state.selectedCrop = 'starberry';
  placeGardener(state, 1120, 560, 'water');
  return state;
}

export const SHOTS = { title: shotTitle, morning: shotMorning, harvest: shotHarvest, rain: shotRain };
export const SHOT_NAMES = Object.keys(SHOTS);
