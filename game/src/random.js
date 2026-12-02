// Sunpatch Garden — a small seeded RNG so a shot preset and a self-test
// always play the same garden. Mulberry32, written from the algorithm's
// well-known form (a public-domain one-liner shape, not copied code).
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick one entry of `items` by its `chance` weights, using `rand`.
export function weightedPick(rand, items) {
  let total = 0;
  for (const item of items) total += item.chance;
  let roll = rand() * total;
  for (const item of items) {
    roll -= item.chance;
    if (roll <= 0) return item;
  }
  return items[items.length - 1];
}

// An integer in [min, max] from `rand`.
export function randInt(rand, min, max) {
  return min + Math.floor(rand() * (max - min + 1));
}
