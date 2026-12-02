// A small seeded random number generator (xorshift32): the same seed gives the
// same weather, pests and sprout wobble, which is what makes the screenshot
// scenes repeatable and the game fair to replay.

export function createRandom(seed) {
  let s = (seed | 0) || 0x9e3779b9;
  return function random() {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

/** Pick one entry of `table` by its `chance` weights, using `random`. */
export function weightedPick(table, random) {
  let roll = random();
  for (const entry of table) {
    roll -= entry.chance;
    if (roll <= 0) return entry;
  }
  return table[table.length - 1];
}
