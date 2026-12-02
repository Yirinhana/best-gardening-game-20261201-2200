// Sunspore Garden's rules and state, with no drawing and no browser in it:
// plots, planting, watering, growth, weather, pests, the seed pouch, the
// harvest basket and the purse. advanceDay() moves the garden one morning
// forward and returns what happened as bit flags, so the caller can react
// without the garden knowing about screens or sound. Nothing here allocates
// after createGarden returns.

import {
  APHID_CHANCE_PER_DAY, BEDS, CROPS, DAYS_PER_SEASON, GOAL_COINS,
  PLOTS_PER_BED, SEASONS, START_COINS, START_SEEDS, WEATHER, WILT_AFTER_DRY_DAYS,
} from './config.js';
import { weightedPick } from './random.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_BUY = 8;
export const EVENT_SHOO = 16;
export const EVENT_CLEAR = 32;
export const EVENT_DENIED = 64;
export const EVENT_DAY = 128;
export const EVENT_SEASON = 256;
export const EVENT_WILT = 512;
export const EVENT_PEST = 1024;
export const EVENT_RAIN = 2048;
export const EVENT_END = 4096;

export const TOTAL_DAYS = DAYS_PER_SEASON * SEASONS.length;

export function seasonOf(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function cropById(id) {
  return CROPS.find((crop) => crop.id === id) ?? null;
}

/** Growth per watered day: 1.5 in a favourite season, 0.5 in a hated one, else 1. */
export function growthRate(crop, season) {
  if (crop.favourite.includes(season)) return 1.5;
  if (crop.hated.includes(season)) return 0.5;
  return 1;
}

/** 0 seed, 1 sprout, 2 growing, 3 budding, 4 ripe. */
export function stageOf(plot) {
  if (!plot.cropId) return -1;
  const crop = cropById(plot.cropId);
  return Math.min(4, Math.floor((plot.progress / crop.days) * 5));
}

export function isRipe(plot) {
  if (!plot.cropId) return false;
  return plot.progress >= cropById(plot.cropId).days;
}

/** A ripe crop picked in its prime season sells double. */
export function harvestValue(plot, season) {
  const crop = cropById(plot.cropId);
  return crop.value * (crop.prime === season ? 2 : 1);
}

export function createGarden(random) {
  const plots = [];
  for (let index = 0; index < BEDS * PLOTS_PER_BED; index += 1) {
    plots.push({
      cropId: null, progress: 0, watered: false,
      dryDays: 0, pest: false, wilted: false,
      wobble: random(),
    });
  }

  const state = {
    plots,
    day: 1,
    season: 'Spring',
    weather: WEATHER[0],
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: { sunpetal: 0, moonmelon: 0, pepper: 0, frostberry: 0 },
    earned: 0,
    harvestedCount: 0,
    plantedCount: 0,
    wateredCount: 0,
    over: false,
    won: false,
  };

  function reset() {
    for (const plot of plots) {
      plot.cropId = null;
      plot.progress = 0;
      plot.watered = false;
      plot.dryDays = 0;
      plot.pest = false;
      plot.wilted = false;
    }
    state.day = 1;
    state.season = 'Spring';
    state.weather = WEATHER[0];
    state.coins = START_COINS;
    state.seeds = { ...START_SEEDS };
    state.harvest = { sunpetal: 0, moonmelon: 0, pepper: 0, frostberry: 0 };
    state.earned = 0;
    state.harvestedCount = 0;
    state.plantedCount = 0;
    state.wateredCount = 0;
    state.over = false;
    state.won = false;
  }

  function plotAt(index) {
    return plots[index] ?? null;
  }

  function plant(index, cropId) {
    const plot = plotAt(index);
    const crop = cropById(cropId);
    if (!plot || !crop || plot.cropId || (state.seeds[cropId] ?? 0) <= 0) return EVENT_DENIED;
    plot.cropId = cropId;
    plot.progress = 0;
    plot.watered = false;
    plot.dryDays = 0;
    plot.pest = false;
    plot.wilted = false;
    state.seeds[cropId] -= 1;
    state.plantedCount += 1;
    return EVENT_PLANT;
  }

  function water(index) {
    const plot = plotAt(index);
    if (!plot || !plot.cropId || plot.wilted) return EVENT_DENIED;
    if (plot.watered) return 0;
    plot.watered = true;
    state.wateredCount += 1;
    return EVENT_WATER;
  }

  function harvest(index) {
    const plot = plotAt(index);
    if (!plot || !isRipe(plot)) return EVENT_DENIED;
    const value = harvestValue(plot, state.season);
    state.coins += value;
    state.earned += value;
    state.harvest[plot.cropId] += 1;
    state.harvestedCount += 1;
    plot.cropId = null;
    plot.progress = 0;
    plot.watered = false;
    plot.dryDays = 0;
    plot.pest = false;
    plot.wilted = false;
    return EVENT_HARVEST;
  }

  function buySeed(cropId) {
    const crop = cropById(cropId);
    if (!crop || state.coins < crop.price) return EVENT_DENIED;
    state.coins -= crop.price;
    state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
    return EVENT_BUY;
  }

  function shooPest(index) {
    const plot = plotAt(index);
    if (!plot || !plot.pest) return EVENT_DENIED;
    plot.pest = false;
    return EVENT_SHOO;
  }

  function clearPlot(index) {
    const plot = plotAt(index);
    if (!plot || !plot.cropId || !plot.wilted) return EVENT_DENIED;
    plot.cropId = null;
    plot.progress = 0;
    plot.watered = false;
    plot.dryDays = 0;
    plot.pest = false;
    plot.wilted = false;
    return EVENT_CLEAR;
  }

  /**
   * One morning: roll the weather, grow watered crops, wilt the long-dry,
   * invite aphids, then move to the next day. Rain waters every bed.
   * Returns bit flags plus a short diary of what happened.
   */
  function advanceDay() {
    if (state.over) return { events: 0, diary: [] };
    let events = EVENT_DAY;
    const diary = [];
    const season = state.season;

    state.weather = weightedPick(WEATHER, random);
    if (state.weather.rain) {
      events |= EVENT_RAIN;
      for (const plot of plots) if (plot.cropId && !plot.wilted) plot.watered = true;
      diary.push('Rain watered every bed.');
    }

    for (const plot of plots) {
      if (!plot.cropId || plot.wilted) continue;
      const wasWatered = plot.watered;
      plot.watered = false;
      if (plot.pest) continue;
      if (wasWatered) {
        plot.progress += growthRate(cropById(plot.cropId), season);
        plot.dryDays = 0;
      } else {
        plot.dryDays += 1;
        if (plot.dryDays >= WILT_AFTER_DRY_DAYS) {
          plot.wilted = true;
          events |= EVENT_WILT;
          diary.push(`A ${cropById(plot.cropId).name} wilted from thirst.`);
        }
      }
    }

    // Aphids visit one planted bed, sometimes.
    if (random() < APHID_CHANCE_PER_DAY) {
      const planted = plots.filter((plot) => plot.cropId && !plot.wilted && !plot.pest);
      if (planted.length > 0) {
        planted[Math.floor(random() * planted.length)].pest = true;
        events |= EVENT_PEST;
        diary.push('Aphids moved into a bed!');
      }
    }

    state.day += 1;
    if (state.day > TOTAL_DAYS) {
      state.over = true;
      state.won = state.coins >= GOAL_COINS;
      events |= EVENT_END;
      diary.push(state.won ? 'Harvest festival! Goal reached.' : 'The year is over.');
      return { events, diary };
    }
    const nextSeason = seasonOf(state.day);
    if (nextSeason !== season) {
      state.season = nextSeason;
      events |= EVENT_SEASON;
      diary.push(`${nextSeason} begins.`);
    }
    return { events, diary };
  }

  function grade() {
    if (state.coins >= 900) return 'S';
    if (state.coins >= GOAL_COINS) return 'A';
    if (state.coins >= 400) return 'B';
    if (state.coins >= 200) return 'C';
    return 'D';
  }

  reset();
  return {
    state, reset, plant, water, harvest, buySeed, shooPest, clearPlot,
    advanceDay, plotAt, grade,
  };
}
