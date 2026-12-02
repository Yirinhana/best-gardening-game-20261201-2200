// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between four screens: title, play, paused and year over.
//
// ?seed=N fixes the weather and pests. ?shot=spring|watering|harvest|autumn
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, CROPS, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  createGarden, EVENT_BUY, EVENT_CLEAR, EVENT_DENIED, EVENT_END, EVENT_HARVEST,
  EVENT_PEST, EVENT_PLANT, EVENT_RAIN, EVENT_SEASON, EVENT_SHOO, EVENT_WATER,
  EVENT_WILT, cropById, isRipe,
} from './garden.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import {
  createRenderer, hitAt, plotRect, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY,
  SCREEN_TITLE,
} from './render.js';
import { stageShot } from './shots.js';
import { createAudio } from './audio.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;
const TOAST_MS = 5000;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const garden = createGarden(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

/** Handle on the live game, for play-testing from the console. */
window.__sunspore = { garden, seed };

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, garden);
  const view = {
    garden, screen: scene.screen, best: scene.best,
    tool: scene.tool, selectedCrop: scene.selectedCrop,
    pointer: scene.pointer, hover: null,
    toast: scene.toast, dt: 0, time: 1200, wateringFlash: scene.watering ? 1 : 0,
  };
  if (scene.watering) renderer.spawnWater(scene.pointer.x + 30, scene.pointer.y + 10);
  if (scene.sparkleAt !== undefined) {
    const rect = plotRect(scene.sparkleAt);
    renderer.spawnSparkle(rect.x + rect.w / 2, rect.y + rect.h / 2);
  }
  let painted = 0;
  function paint() {
    view.time += 16;
    renderer.draw(view);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, 1280, 720);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let selectedCrop = 'sunpetal';
  let tool = 'hand';
  // Read-only peek at the live screen, for play-testing from the console.
  window.__sunspore.debug = {
    screen: () => screen,
    tool: () => tool,
    selectedCrop: () => selectedCrop,
  };
  let toast = 'Welcome to Sunspore Garden!';
  let toastUntil = performance.now() + TOAST_MS;
  let wateringFlash = 0;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function say(message, ms = TOAST_MS) {
    toast = message;
    toastUntil = performance.now() + ms;
  }

  function startYear() {
    garden.reset();
    selectedCrop = 'sunpetal';
    tool = 'hand';
    screen = SCREEN_PLAY;
    say('Spring · Day 1 — plant your first seeds!');
    announce('Playing. Spring, day 1. Plant seeds, water them, harvest before day 28.');
  }

  function endYear() {
    screen = SCREEN_OVER;
    if (garden.state.coins > best) {
      best = garden.state.coins;
      saveBest(best);
    }
    if (garden.state.won) audio.win();
    announce(`The year is over. ${garden.state.coins} coins. Grade ${garden.grade()}.`);
  }

  function endDay() {
    const { events, diary } = garden.advanceDay();
    audio.day();
    const bits = [];
    if (events & EVENT_RAIN) bits.push('Rain watered every bed');
    if (events & EVENT_WILT) bits.push('a crop wilted');
    if (events & EVENT_PEST) bits.push('aphids moved in');
    if (events & EVENT_SEASON) bits.push(`${garden.state.season} begins`);
    const head = diary.length > 0 ? diary[diary.length - 1] : `Day ${garden.state.day} dawns.`;
    say(bits.length > 0 ? `${head} ${bits.join(' · ')}.` : head);
    if (events & EVENT_END) endYear();
    else announce(`Day ${garden.state.day}, ${garden.state.season}. ${diary.join(' ')}`);
  }

  function usePlot(hit) {
    const plot = garden.state.plots[hit.index];
    if (tool === 'can') {
      const result = garden.water(hit.index);
      if (result & EVENT_WATER) {
        audio.water();
        wateringFlash = 0.6;
        const rect = plotRect(hit.index);
        renderer.spawnWater(rect.x + rect.w / 2, rect.y + rect.h - 20);
      } else {
        audio.denied();
        say(plot.cropId ? 'Already watered — it will drink tonight.' : 'Nothing planted here to water.');
      }
      return;
    }
    if (tool === 'trowel') {
      if (garden.clearPlot(hit.index) & EVENT_CLEAR) {
        say('Cleared the wilted crop. The soil is ready again.');
      } else {
        audio.denied();
        say('The trowel is only for wilted crops.');
      }
      return;
    }
    // Hand: shoo a pest, pick a ripe crop, or plant the selected seed.
    if (plot.pest) {
      if (garden.shooPest(hit.index) & EVENT_SHOO) {
        audio.shoo();
        say('Shooed the aphids away!');
      }
      return;
    }
    if (plot.cropId && isRipe(plot)) {
      const before = garden.state.coins;
      if (garden.harvest(hit.index) & EVENT_HARVEST) {
        audio.harvest();
        const rect = plotRect(hit.index);
        renderer.spawnSparkle(rect.x + rect.w / 2, rect.y + rect.h / 2);
        renderer.spawnFloat(rect.x + rect.w / 2, rect.y + 10, `+${garden.state.coins - before}¢`, '#e8a91c');
        say(`Harvested! +${garden.state.coins - before}¢.`);
      }
      return;
    }
    if (!plot.cropId) {
      const result = garden.plant(hit.index, selectedCrop);
      if (result & EVENT_PLANT) {
        audio.plant();
        say(`Planted ${cropById(selectedCrop).name}. Water it before the day ends!`);
      } else {
        audio.denied();
        say(`No ${cropById(selectedCrop).name} seeds left — buy more in the pouch.`);
      }
      return;
    }
    if (plot.wilted) {
      audio.denied();
      say('Wilted. Clear it with the trowel (T), then replant.');
      return;
    }
    say(`${cropById(plot.cropId).name} is still growing — water it with the can (W).`);
  }

  function handleClick(hit) {
    if (!hit) return;
    if (hit.kind === 'endday') {
      if (screen === SCREEN_PLAY) endDay();
      return;
    }
    if (hit.kind === 'mute') {
      const muted = audio.toggleMuted();
      say(muted ? 'Sound off.' : 'Sound on.');
      return;
    }
    if (hit.kind === 'seed') {
      if ((garden.state.seeds[hit.cropId] ?? 0) > 0) {
        selectedCrop = hit.cropId;
        tool = 'hand';
        say(`${cropById(hit.cropId).name} in hand — click a bare plot to plant.`);
      } else {
        audio.denied();
        say(`No ${cropById(hit.cropId).name} seeds — buy one first.`);
      }
      return;
    }
    if (hit.kind === 'buy') {
      if (garden.buySeed(hit.cropId) & EVENT_BUY) {
        audio.buy();
        say(`Bought a ${cropById(hit.cropId).name} seed for ${cropById(hit.cropId).price}¢.`);
      } else {
        audio.denied();
        say('Not enough coins for that seed.');
      }
      return;
    }
    if (hit.kind === 'tool') {
      tool = hit.toolId;
      say(tool === 'can' ? 'Watering can in hand — click a plot to water it.'
        : tool === 'trowel' ? 'Trowel in hand — click a wilted crop to clear it.'
        : 'Hand ready — plant, harvest, shoo pests.');
      return;
    }
    if (hit.kind === 'plot' && screen === SCREEN_PLAY) usePlot(hit);
  }

  function handleKeys() {
    for (const code of input.takeKeys()) {
      if (code === 'KeyB') {
        if (garden.buySeed(selectedCrop) & EVENT_BUY) {
          audio.buy();
          say(`Bought a ${cropById(selectedCrop).name} seed.`);
        } else {
          audio.denied();
          say('Not enough coins for that seed.');
        }
      } else if (code === 'KeyH') tool = 'hand';
      else if (code === 'KeyW') tool = 'can';
      else if (code === 'KeyT') tool = 'trowel';
      else if (code.startsWith('Digit')) {
        const crop = CROPS[Number(code.slice(5)) - 1];
        if (crop) {
          selectedCrop = crop.id;
          tool = 'hand';
        }
      }
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMuted();
      say(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startYear();
      else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      } else if (screen === SCREEN_PLAY) endDay();
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    accumulator += dt;
    handleActions();
    handleKeys();
    const pointer = input.pointer;
    const hover = pointer.inside ? hitAt(pointer.x, pointer.y) : null;
    for (const click of input.takeClicks()) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startYear();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
      else handleClick(hitAt(click.x, click.y));
    }
    while (accumulator >= STEP) {
      if (wateringFlash > 0) wateringFlash = Math.max(0, wateringFlash - STEP);
      accumulator -= STEP;
    }
    renderer.draw({
      garden, screen, best,
      tool, selectedCrop,
      pointer, hover,
      toast: now < toastUntil ? toast : '',
      dt, time: now, wateringFlash,
    });
  }

  // Leaving the tab pauses a running game rather than letting a day end unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunspore Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
