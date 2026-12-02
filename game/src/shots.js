// The screenshot scenes behind ?shot=spring|watering|harvest|autumn. Each one
// plays the real rules forward from a fresh garden for a fixed number of days
// — planting, watering and ending days through the garden's own API — so the
// frame is what a real game looks like and the same seed always gives the
// same frame. The returned scene tells main.js which tool is in hand, where
// the pointer rests and what the toast says.

import { plotRect, SCREEN_PLAY } from './render.js';

function grantSeeds(garden) {
  // Staging only: a full pouch, so the scene can plant every bed. The
  // planting, watering and growth that follow still run the real rules.
  garden.state.seeds = { sunpetal: 12, moonmelon: 12, pepper: 12, frostberry: 12 };
}

function plantRow(garden, entries) {
  for (const [index, cropId] of entries) garden.plant(index, cropId);
}

function waterAll(garden, skip = new Set()) {
  const { plots } = garden.state;
  for (let index = 0; index < plots.length; index += 1) {
    if (!skip.has(index)) garden.water(index);
  }
}

function waterSome(garden, indices) {
  for (const index of indices) garden.water(index);
}

/** End `days` mornings, watering the beds before each one. */
function runDays(garden, days, skip = new Set()) {
  for (let i = 0; i < days; i += 1) {
    waterAll(garden, skip);
    garden.advanceDay();
  }
}

function spring(garden) {
  garden.reset();
  grantSeeds(garden);
  // A spring morning, day 3: first sowings already blooming, a fresh row just
  // in, and one frostberry left thirsty two mornings running, wilted.
  plantRow(garden, [
    [0, 'sunpetal'], [1, 'sunpetal'], [2, 'sunpetal'],
    [3, 'moonmelon'], [4, 'moonmelon'], [5, 'moonmelon'],
    [6, 'pepper'], [7, 'pepper'], [8, 'pepper'],
    [9, 'frostberry'], [10, 'frostberry'],
    [12, 'sunpetal'], [13, 'sunpetal'],
  ]);
  runDays(garden, 2, new Set([10]));
  plantRow(garden, [[14, 'sunpetal'], [15, 'sunpetal'], [18, 'pepper']]);
  waterSome(garden, [14, 15, 18]);
  return {
    screen: SCREEN_PLAY, best: 0,
    tool: 'can', selectedCrop: 'sunpetal',
    pointer: { x: plotRect(3).x + 68, y: plotRect(3).y + 40, inside: true },
    watering: true,
    toast: 'Spring · Day 3 — the can is in your hand. Water the thirsty beds!',
  };
}

function watering(garden) {
  garden.reset();
  grantSeeds(garden);
  plantRow(garden, [
    [0, 'sunpetal'], [1, 'sunpetal'], [2, 'moonmelon'], [3, 'moonmelon'],
    [4, 'pepper'], [5, 'pepper'],
    [6, 'pepper'], [7, 'frostberry'], [8, 'frostberry'], [9, 'moonmelon'],
    [10, 'moonmelon'], [11, 'pepper'],
    [12, 'sunpetal'], [13, 'sunpetal'], [14, 'pepper'], [15, 'moonmelon'],
    [16, 'moonmelon'], [17, 'pepper'],
    [18, 'frostberry'], [19, 'frostberry'], [20, 'pepper'], [21, 'sunpetal'],
    [22, 'moonmelon'], [23, 'pepper'],
  ]);
  runDays(garden, 8);
  // A summer morning, day 9: the top beds are watered and dark, the bottom
  // beds wait their turn, and the can hovers over a thirsty moonmelon.
  waterSome(garden, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  return {
    screen: SCREEN_PLAY, best: 0,
    tool: 'can', selectedCrop: 'moonmelon',
    pointer: { x: plotRect(15).x + 68, y: plotRect(15).y + 40, inside: true },
    watering: true,
    toast: 'Summer · Day 9 — the lower beds are thirsty. Water them!',
  };
}

function harvest(garden) {
  garden.reset();
  grantSeeds(garden);
  plantRow(garden, [
    [0, 'moonmelon'], [1, 'moonmelon'], [2, 'moonmelon'], [3, 'moonmelon'],
    [4, 'moonmelon'], [5, 'moonmelon'],
    [6, 'pepper'], [7, 'pepper'], [8, 'pepper'], [9, 'pepper'],
    [10, 'pepper'], [11, 'pepper'],
    [12, 'sunpetal'], [13, 'sunpetal'], [14, 'sunpetal'], [15, 'frostberry'],
    [16, 'frostberry'], [17, 'frostberry'],
    [18, 'pepper'], [19, 'pepper'], [20, 'pepper'],
  ]);
  runDays(garden, 13);
  // Autumn, day 15: a second wave goes in while the first is ripe.
  plantRow(garden, [[21, 'moonmelon'], [22, 'moonmelon'], [23, 'frostberry']]);
  runDays(garden, 2);
  // Pick a few for the basket, and leave the rest shining.
  garden.harvest(0);
  garden.harvest(1);
  garden.harvest(6);
  garden.harvest(12);
  return {
    screen: SCREEN_PLAY, best: 120,
    tool: 'hand', selectedCrop: 'moonmelon',
    pointer: { x: plotRect(2).x + 68, y: plotRect(2).y + 40, inside: true },
    watering: false,
    sparkleAt: 2,
    toast: 'Autumn · Day 16 — ripe moonmelons! Click one to pick it.',
  };
}

function autumn(garden) {
  garden.reset();
  grantSeeds(garden);
  plantRow(garden, [
    [0, 'sunpetal'], [1, 'sunpetal'], [2, 'moonmelon'], [3, 'moonmelon'],
    [4, 'pepper'], [5, 'pepper'],
    [6, 'frostberry'], [7, 'frostberry'], [8, 'frostberry'],
    [9, 'pepper'], [10, 'pepper'], [11, 'pepper'],
  ]);
  runDays(garden, 14);
  garden.harvest(0);
  garden.harvest(1);
  plantRow(garden, [
    [12, 'moonmelon'], [13, 'moonmelon'], [14, 'pepper'],
    [15, 'frostberry'], [16, 'frostberry'], [17, 'frostberry'],
    [18, 'sunpetal'], [19, 'sunpetal'], [20, 'moonmelon'],
  ]);
  runDays(garden, 3);
  plantRow(garden, [[21, 'sunpetal'], [22, 'sunpetal'], [23, 'sunpetal']]);
  waterSome(garden, [21, 22, 23]);
  return {
    screen: SCREEN_PLAY, best: 120,
    tool: 'hand', selectedCrop: 'frostberry',
    pointer: { x: plotRect(15).x + 68, y: plotRect(15).y + 40, inside: true },
    watering: false,
    sparkleAt: 15,
    toast: 'Autumn · Day 18 — frostberries love the cold. Their harvest pays double.',
  };
}

/**
 * Set `garden` to the named scene (spring, watering, harvest or autumn; any
 * other name is spring) and return how to draw over it.
 */
export function stageShot(name, garden) {
  if (name === 'watering') return watering(garden);
  if (name === 'harvest') return harvest(garden);
  if (name === 'autumn') return autumn(garden);
  return spring(garden);
}
