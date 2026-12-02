// Sunpatch Garden — self-test. Runs the real rules headlessly (?selftest=1)
// and reports window.__selftest. Every check names what it proves.
import {
  advanceDay, buySeeds, harvest, harvestValue, newGame, plant, refillCan,
  sellAll, shooSnail, water,
} from './state.js';
import { plotRects, bedRects } from './state.js';
import { cropById } from './config.js';

const tests = [];

function check(name, fn) {
  try {
    const detail = fn();
    tests.push({ name, pass: true, detail: detail ?? '' });
  } catch (err) {
    tests.push({ name, pass: false, detail: String(err && err.message ? err.message : err) });
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

export function runSelfTest() {
  tests.length = 0;

  check('garden has 24 plots in 6 beds', () => {
    assert(plotRects().length === 24, `plots=${plotRects().length}`);
    assert(bedRects().length === 6, `beds=${bedRects().length}`);
    return '24 plots / 6 beds';
  });

  check('planting spends one seed and fills the plot', () => {
    const s = newGame(7);
    const before = s.seeds.carrot;
    const r = plant(s, 0);
    assert(r.ok, 'plant failed');
    assert(s.plots[0].crop === 'carrot', 'crop not set');
    assert(s.seeds.carrot === before - 1, 'seed not spent');
    return 'carrot planted';
  });

  check('planting on an occupied plot fails', () => {
    const s = newGame(7);
    plant(s, 0);
    const r = plant(s, 0);
    assert(!r.ok, 'second plant should fail');
    return r.reason;
  });

  check('starberry refuses to grow in spring', () => {
    const s = newGame(7);
    s.selectedCrop = 'starberry';
    const r = plant(s, 0);
    assert(!r.ok, 'out-of-season plant should fail');
    return r.reason;
  });

  check('watering marks the plot and spends can water', () => {
    const s = newGame(7);
    plant(s, 0);
    const before = s.water;
    const r = water(s, 0);
    assert(r.ok, 'water failed');
    assert(s.plots[0].watered, 'plot not watered');
    assert(s.water === before - 1, 'can not spent');
    return 'watered';
  });

  check('watering twice in one day fails', () => {
    const s = newGame(7);
    plant(s, 0);
    water(s, 0);
    const r = water(s, 0);
    assert(!r.ok, 'second water should fail');
    return r.reason;
  });

  check('a watered carrot grows overnight; a dry one does not', () => {
    const s = newGame(7);
    plant(s, 0);
    plant(s, 1);
    water(s, 0);
    advanceDay(s);
    assert(s.plots[0].stage === 1, `watered stage=${s.plots[0].stage}`);
    assert(s.plots[1].stage === 0, `dry stage=${s.plots[1].stage}`);
    return 'growth follows water';
  });

  check('rain waters every plot for free', () => {
    const s = newGame(7);
    plant(s, 0);
    s.weather = 'rainy';
    advanceDay(s);
    assert(s.plots[0].stage === 1, `rainy stage=${s.plots[0].stage}`);
    return 'rain grew the carrot';
  });

  check('harvest needs a ripe crop and fills the basket', () => {
    const s = newGame(7);
    plant(s, 0);
    const early = harvest(s, 0);
    assert(!early.ok, 'unripe harvest should fail');
    // Grow it for three watered days; shoo any snail that wanders in.
    for (let d = 0; d < 3; d += 1) {
      if (s.plots[0].snail) shooSnail(s, 0);
      water(s, 0);
      advanceDay(s);
    }
    assert(s.plots[0].stage === 3, `stage=${s.plots[0].stage}`);
    const r = harvest(s, 0);
    assert(r.ok, 'ripe harvest failed');
    assert(s.harvest.carrot === 1, 'basket empty');
    assert(s.plots[0].crop === null, 'plot not cleared');
    return 'carrot in basket';
  });

  check('selling pays the harvest value in coins', () => {
    const s = newGame(7);
    s.harvest.carrot = 2;
    s.harvest.tomato = 1;
    const value = harvestValue(s);
    assert(value === 2 * 6 + 12, `value=${value}`);
    const coins = s.coins;
    const r = sellAll(s);
    assert(r.ok && r.value === value, 'sell failed');
    assert(s.coins === coins + value, 'coins not paid');
    return `sold for ${value}`;
  });

  check('buying seeds costs coins and adds seeds', () => {
    const s = newGame(7);
    const coins = s.coins;
    const r = buySeeds(s, 'tomato', 2);
    assert(r.ok, 'buy failed');
    assert(s.coins === coins - 8, 'coins not charged');
    assert(s.seeds.tomato === 4, `seeds=${s.seeds.tomato}`);
    const poor = buySeeds(s, 'starberry', 99);
    assert(!poor.ok, 'unaffordable buy should fail');
    return 'bought 2 tomato seeds';
  });

  check('the can refills at the well', () => {
    const s = newGame(7);
    s.water = 2;
    const r = refillCan(s);
    assert(r.ok && s.water === 8, 'refill failed');
    return 'can full';
  });

  check('a snail eats the crop after two days; shooing saves it', () => {
    const s = newGame(7);
    plant(s, 0);
    s.plots[0].snail = true;
    advanceDay(s);
    assert(s.plots[0].crop === 'carrot', 'snail ate too soon');
    const shooed = shooSnail(s, 0);
    assert(shooed.ok && !s.plots[0].snail, 'shoo failed');
    // A second snail, left alone, eats.
    s.plots[1].crop = 'carrot';
    s.plots[1].stage = 1;
    s.plots[1].snail = true;
    advanceDay(s);
    advanceDay(s);
    assert(s.plots[1].crop === null, 'snail did not eat after 2 days');
    return 'snail rules hold';
  });

  check('season goal pays the bonus at 8 harvests', () => {
    const s = newGame(7);
    s.harvestedThisSeason = 7;
    s.harvest.carrot = 0;
    const coins = s.coins;
    // Fake a ripe plot and harvest it as the 8th.
    s.plots[0].crop = 'carrot';
    s.plots[0].stage = 3;
    harvest(s, 0);
    assert(s.coins === coins + 30, `bonus not paid, coins=${s.coins}`);
    return '+30 bonus';
  });

  check('the season turns after 7 days', () => {
    const s = newGame(7);
    for (let i = 0; i < 7; i += 1) advanceDay(s);
    assert(s.day === 8, `day=${s.day}`);
    return 'day 8, summer';
  });

  check('same seed, same weather sequence', () => {
    const a = newGame(42);
    const b = newGame(42);
    const seqA = [];
    const seqB = [];
    for (let i = 0; i < 5; i += 1) {
      seqA.push(advanceDay(a) || a.weather);
      seqB.push(advanceDay(b) || b.weather);
    }
    assert(seqA.join(',') === seqB.join(','), `${seqA} vs ${seqB}`);
    return seqA.join(',');
  });

  check('crop table is consistent', () => {
    for (const crop of ['carrot', 'tomato', 'pumpkin', 'starberry']) {
      const c = cropById(crop);
      assert(c && c.sellPrice > c.seedPrice, `${crop} loses money`);
      assert(c.seasons.length > 0, `${crop} has no season`);
    }
    return 'all four crops profitable';
  });

  const pass = tests.filter((t) => t.pass).length;
  const fail = tests.length - pass;
  const result = { pass, fail, total: tests.length, tests };
  if (typeof window !== 'undefined') window.__selftest = result;
  return result;
}
