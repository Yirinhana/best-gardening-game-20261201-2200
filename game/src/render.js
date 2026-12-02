// Sunspore Garden's drawing: the sky and grass by season, four wooden beds
// with soil that darkens when wet, crops drawn by hand at every stage, the
// seed pouch and harvest basket, the season calendar, and the gardener's
// watering can following the pointer. All art is drawn shapes: no images.

import {
  BED_GAP, BED_PAD, BEDS, CROPS, DAYS_PER_SEASON, FONT, GARDEN, GOAL_COINS,
  PALETTE, PLOT, PLOTS_PER_BED, SEASONS, STAGE, STAGE_NAMES, TITLE_FONT,
} from './config.js';
import { cropById, isRipe, seasonOf, stageOf, TOTAL_DAYS } from './garden.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const TOP_H = 64;
const LEFT_W = 280;
const BED_NAMES = ['Bed A', 'Bed B', 'Bed C', 'Bed D'];

const SKIES = { Spring: PALETTE.skySpring, Summer: PALETTE.skySummer, Autumn: PALETTE.skyAutumn, Winter: PALETTE.skyWinter };

function bedWidth() {
  return BED_PAD * 2 + PLOTS_PER_BED / 2 * PLOT.w + (PLOTS_PER_BED / 2 - 1) * PLOT.gapX;
}
function bedHeight() {
  return BED_PAD * 2 + 2 * PLOT.h + PLOT.gapY;
}

/** Pixel rect of a plot, in logical stage coordinates. */
export function plotRect(index) {
  const bed = Math.floor(index / PLOTS_PER_BED);
  const at = index % PLOTS_PER_BED;
  const col = at % 3;
  const row = Math.floor(at / 3);
  const bedX = GARDEN.x + (bed % 2) * (bedWidth() + BED_GAP);
  const bedY = GARDEN.y + Math.floor(bed / 2) * (bedHeight() + BED_GAP);
  return {
    x: bedX + BED_PAD + col * (PLOT.w + PLOT.gapX),
    y: bedY + BED_PAD + row * (PLOT.h + PLOT.gapY),
    w: PLOT.w,
    h: PLOT.h,
  };
}

function seedCardRect(i) {
  return { x: 16, y: 104 + i * 88, w: 248, h: 78 };
}
function buyButtonRect(i) {
  const card = seedCardRect(i);
  return { x: card.x + card.w - 66, y: card.y + card.h - 30, w: 56, h: 22 };
}
function toolButtonRect(i) {
  return { x: 16 + i * 86, y: 592, w: 78, h: 44 };
}
function endDayRect() {
  return { x: 1075, y: 10, w: 189, h: 44 };
}
function muteRect() {
  return { x: 1240, y: 668, w: 28, h: 28 };
}

function inside(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

/** What lives under a pointer: a plot, a seed card, a buy button, a tool, the End Day button, or nothing. */
export function hitAt(x, y) {
  if (y < TOP_H) {
    if (inside(endDayRect(), x, y)) return { kind: 'endday' };
    return null;
  }
  if (x < LEFT_W) {
    for (let i = 0; i < CROPS.length; i += 1) {
      if (inside(buyButtonRect(i), x, y)) return { kind: 'buy', cropId: CROPS[i].id };
      if (inside(seedCardRect(i), x, y)) return { kind: 'seed', cropId: CROPS[i].id };
    }
    const tools = ['hand', 'can', 'trowel'];
    for (let i = 0; i < tools.length; i += 1) {
      if (inside(toolButtonRect(i), x, y)) return { kind: 'tool', toolId: tools[i] };
    }
    if (inside(muteRect(), x, y)) return { kind: 'mute' };
    return null;
  }
  for (let index = 0; index < BEDS * PLOTS_PER_BED; index += 1) {
    if (inside(plotRect(index), x, y)) return { kind: 'plot', index };
  }
  return null;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, angle, len, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCropIcon(ctx, crop, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 24;
  ctx.scale(s, s);
  if (crop.id === 'sunpetal') {
    ctx.fillStyle = crop.petal;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ellipse(ctx, Math.cos(a) * 7, Math.sin(a) * 7, 5, 5);
    }
    ctx.fillStyle = crop.core;
    ellipse(ctx, 0, 0, 6, 6);
  } else if (crop.id === 'moonmelon') {
    ctx.fillStyle = crop.petal;
    ellipse(ctx, -3, 2, 8, 7);
    ellipse(ctx, 6, 4, 6, 5);
    ctx.fillStyle = crop.leaf;
    leaf(ctx, 0, -6, -0.6, 12, crop.leaf);
  } else if (crop.id === 'pepper') {
    ctx.fillStyle = crop.leaf;
    leaf(ctx, 0, 0, -0.9, 16, crop.leaf);
    leaf(ctx, 0, 0, 0.9, 16, crop.leaf);
    ctx.fillStyle = crop.petal;
    ellipse(ctx, -5, 8, 4, 6);
    ellipse(ctx, 5, 9, 4, 6);
  } else {
    ctx.fillStyle = crop.leaf;
    leaf(ctx, 0, -2, -0.7, 16, crop.leaf);
    leaf(ctx, 0, -2, 0.7, 16, crop.leaf);
    ctx.fillStyle = crop.petal;
    ellipse(ctx, -5, 6, 3.5, 3.5);
    ellipse(ctx, 3, 8, 3.5, 3.5);
    ellipse(ctx, 7, 2, 3, 3);
    ctx.fillStyle = '#ffffff';
    ellipse(ctx, -5, 5, 1.2, 1.2);
    ellipse(ctx, 3, 7, 1.2, 1.2);
  }
  ctx.restore();
}

/** The crop itself, at its stage, rooted in the middle of its plot. */
function drawCrop(ctx, crop, stage, cx, baseY, wobble, time, wilted, pest) {
  ctx.save();
  ctx.translate(cx, baseY);
  if (wilted) {
    ctx.strokeStyle = '#8a7a5a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(14 * (wobble - 0.5), -14, 22 * (wobble - 0.5), -6);
    ctx.stroke();
    leaf(ctx, 20 * (wobble - 0.5), -6, 0.4, 12, '#a08b62');
    ctx.restore();
    return;
  }
  if (stage === 0) {
    ctx.fillStyle = '#4a3018';
    ellipse(ctx, -6, -2, 3, 2);
    ellipse(ctx, 4, -3, 3, 2);
    ellipse(ctx, 0, -1, 2.5, 2);
    ctx.restore();
    return;
  }
  const sway = Math.sin(time / 900 + wobble * 6) * 2;
  const height = stage === 1 ? 14 : stage === 2 ? 30 : stage === 3 ? 42 : 52;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = stage >= 3 ? 4 : 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(sway, -height / 2, sway * 1.4, -height);
  ctx.stroke();
  const tipX = sway * 1.4;
  const tipY = -height;
  if (stage === 1) {
    leaf(ctx, -2, -8, -2.4, 12, crop.leaf);
    leaf(ctx, 2, -8, -0.7, 12, crop.leaf);
  } else {
    leaf(ctx, -2, -height * 0.45, -2.2, 16, crop.leaf);
    leaf(ctx, 2, -height * 0.6, -0.9, 16, crop.leaf);
    if (stage === 2) leaf(ctx, 0, -height * 0.8, -1.6, 12, crop.leaf);
  }
  if (stage === 3) {
    ctx.fillStyle = crop.petal;
    ellipse(ctx, tipX, tipY - 4, 6, 6);
    ctx.fillStyle = crop.core;
    ellipse(ctx, tipX, tipY - 4, 3, 3);
  }
  if (stage === 4) {
    if (crop.id === 'sunpetal') {
      ctx.fillStyle = crop.petal;
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        ellipse(ctx, tipX + Math.cos(a) * 11, tipY - 8 + Math.sin(a) * 11, 7, 7);
      }
      ctx.fillStyle = crop.core;
      ellipse(ctx, tipX, tipY - 8, 8, 8);
      ctx.fillStyle = '#7a4a08';
      ellipse(ctx, tipX - 3, tipY - 10, 1.5, 1.5);
      ellipse(ctx, tipX + 3, tipY - 7, 1.5, 1.5);
    } else if (crop.id === 'moonmelon') {
      ctx.fillStyle = crop.petal;
      ellipse(ctx, tipX - 16, -8, 13, 11);
      ellipse(ctx, tipX + 14, -6, 11, 9);
      ctx.strokeStyle = '#6aa86a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tipX - 16, -14);
      ctx.quadraticCurveTo(tipX - 8, -22, tipX, -18);
      ctx.stroke();
    } else if (crop.id === 'pepper') {
      leaf(ctx, tipX, tipY - 6, -1.2, 20, crop.leaf);
      leaf(ctx, tipX, tipY - 6, 1.2, 20, crop.leaf);
      ctx.fillStyle = crop.petal;
      ellipse(ctx, tipX - 10, tipY + 2, 6, 9);
      ellipse(ctx, tipX + 9, tipY + 4, 6, 9);
      ellipse(ctx, tipX, tipY + 10, 6, 9);
      ctx.fillStyle = '#ff8a70';
      ellipse(ctx, tipX - 12, tipY - 1, 2, 3);
    } else {
      leaf(ctx, tipX, tipY - 4, -1.1, 20, crop.leaf);
      leaf(ctx, tipX, tipY - 4, 1.1, 20, crop.leaf);
      ctx.fillStyle = crop.petal;
      ellipse(ctx, tipX - 11, tipY + 2, 5, 5);
      ellipse(ctx, tipX + 10, tipY + 4, 5, 5);
      ellipse(ctx, tipX - 1, tipY + 10, 5, 5);
      ctx.fillStyle = '#ffffff';
      ellipse(ctx, tipX - 12, tipY + 1, 1.6, 1.6);
      ellipse(ctx, tipX + 9, tipY + 3, 1.6, 1.6);
      ellipse(ctx, tipX - 2, tipY + 9, 1.6, 1.6);
    }
  }
  if (pest) {
    ctx.fillStyle = '#2b2b2b';
    const jig = Math.sin(time / 160 + wobble * 9) * 2;
    ellipse(ctx, -12 + jig, -height * 0.5, 2.5, 2);
    ellipse(ctx, 10 - jig, -height * 0.7, 2.5, 2);
    ellipse(ctx, 2 + jig, -height * 0.35, 2.5, 2);
  }
  ctx.restore();
}

function drawWeatherIcon(ctx, weather, x, y) {
  ctx.save();
  ctx.translate(x, y);
  if (weather.id === 'sunny') {
    ctx.fillStyle = '#ffcf3d';
    ellipse(ctx, 0, 0, 10, 10);
    ctx.strokeStyle = '#ffcf3d';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 13, Math.sin(a) * 13);
      ctx.lineTo(Math.cos(a) * 17, Math.sin(a) * 17);
      ctx.stroke();
    }
  } else if (weather.id === 'cloudy') {
    ctx.fillStyle = '#e8eef2';
    ellipse(ctx, -6, 2, 9, 7);
    ellipse(ctx, 5, 0, 10, 8);
    ellipse(ctx, 0, -4, 8, 6);
    ctx.fillStyle = '#c8d2da';
    ellipse(ctx, -4, 6, 8, 3);
  } else {
    ctx.fillStyle = '#dfe9f2';
    ellipse(ctx, -6, -2, 9, 7);
    ellipse(ctx, 5, -4, 10, 8);
    ctx.fillStyle = '#5aa0e0';
    ellipse(ctx, -8, 8, 2, 3);
    ellipse(ctx, 0, 10, 2, 3);
    ellipse(ctx, 8, 8, 2, 3);
  }
  ctx.restore();
}

function drawWateringCan(ctx, x, y, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = '#4a90c2';
  rr(ctx, -16, -12, 30, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#3a78a8';
  rr(ctx, -16, -12, 30, 7, 6);
  ctx.fill();
  ctx.strokeStyle = '#3a78a8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(14, -6);
  ctx.lineTo(30, -14);
  ctx.stroke();
  ctx.fillStyle = '#6db3dd';
  ctx.beginPath();
  ctx.moveTo(28, -18);
  ctx.lineTo(38, -14);
  ctx.lineTo(38, -6);
  ctx.lineTo(28, -10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2f6488';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(-16, 0, 9, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const particles = [];

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(canvas.width / STAGE.width, 0, 0, canvas.height / STAGE.height, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  function spawnWater(x, y) {
    for (let i = 0; i < 14; i += 1) {
      particles.push({
        kind: 'drop', x: x + (Math.random() - 0.5) * 30, y: y - 6,
        vx: (Math.random() - 0.5) * 20, vy: 60 + Math.random() * 60,
        life: 0.6, maxLife: 0.6, color: '#5aa0e0',
      });
    }
  }
  function spawnSparkle(x, y) {
    for (let i = 0; i < 10; i += 1) {
      particles.push({
        kind: 'spark', x: x + (Math.random() - 0.5) * 60, y: y + (Math.random() - 0.5) * 30,
        vx: (Math.random() - 0.5) * 12, vy: -14 - Math.random() * 18,
        life: 0.9, maxLife: 0.9, color: '#ffd23e',
      });
    }
  }
  function spawnFloat(x, y, text, color) {
    particles.push({ kind: 'text', x, y, vx: 0, vy: -34, life: 1.2, maxLife: 1.2, color, text });
  }
  function stepParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  function drawTopBar(state, hoverEndDay) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, STAGE.width, TOP_H);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, TOP_H - 2, STAGE.width, 2);

    ctx.fillStyle = PALETTE.ink;
    ctx.font = `bold 26px ${TITLE_FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('Sunspore Garden', 16, 30);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText('Grow · Water · Harvest', 16, 50);

    // Season calendar: 28 cells, four seasons of seven days.
    const cellW = 17;
    const cellX0 = 320;
    const cellY = 22;
    ctx.font = `bold 10px ${FONT}`;
    ctx.textAlign = 'center';
    for (let s = 0; s < SEASONS.length; s += 1) {
      const x = cellX0 + s * 7 * (cellW + 2);
      ctx.fillStyle = state.season === SEASONS[s] ? PALETTE.ink : PALETTE.muted;
      ctx.fillText(SEASONS[s], x + 3.5 * (cellW + 2), 15);
    }
    for (let d = 1; d <= TOTAL_DAYS; d += 1) {
      const x = cellX0 + (d - 1) * (cellW + 2);
      const season = seasonOf(d);
      const isToday = d === state.day;
      const isPast = d < state.day;
      ctx.fillStyle = isToday ? PALETTE.gold : isPast ? '#e6dcc4' : SKIES[season];
      rr(ctx, x, cellY, cellW, 24, 4);
      ctx.fill();
      if (isToday) {
        ctx.strokeStyle = PALETTE.ink;
        ctx.lineWidth = 2;
        rr(ctx, x, cellY, cellW, 24, 4);
        ctx.stroke();
      }
      ctx.fillStyle = isPast ? '#b3a582' : PALETTE.ink;
      ctx.font = `bold 10px ${FONT}`;
      ctx.fillText(String(d), x + cellW / 2, cellY + 16);
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `11px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`Day ${state.day} of 28 · ${state.season}`, cellX0, 62);

    drawWeatherIcon(ctx, state.weather, 890, 26);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `13px ${FONT}`;
    ctx.fillText(state.weather.name, 908, 30);

    ctx.fillStyle = PALETTE.gold;
    ellipse(ctx, 978, 26, 11, 11);
    ctx.fillStyle = '#a86f00';
    ctx.font = 'bold 13px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('¢', 978, 31);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `bold 20px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(String(state.coins), 996, 33);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `11px ${FONT}`;
    ctx.fillText(`goal ${GOAL_COINS}`, 996, 50);

    const btn = endDayRect();
    ctx.fillStyle = hoverEndDay ? '#4da34d' : PALETTE.green;
    rr(ctx, btn.x, btn.y, btn.w, btn.h, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 17px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('End Day  ▸', btn.x + btn.w / 2, btn.y + 28);
    ctx.font = `10px ${FONT}`;
    ctx.fillStyle = '#d8f0d8';
    ctx.fillText('(Space)', btn.x + btn.w / 2, btn.y + 41);
  }

  function drawLeftPanel(state, selectedCrop, tool, hover) {
    ctx.fillStyle = '#f3ead2';
    ctx.fillRect(0, TOP_H, LEFT_W, STAGE.height - TOP_H);

    ctx.fillStyle = PALETTE.ink;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('Seed Pouch', 16, 92);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `11px ${FONT}`;
    ctx.fillText('Click a seed, then a bare plot.', 110, 92);

    for (let i = 0; i < CROPS.length; i += 1) {
      const crop = CROPS[i];
      const card = seedCardRect(i);
      const owned = state.seeds[crop.id] ?? 0;
      const selected = selectedCrop === crop.id;
      const isHover = hover && hover.kind === 'seed' && hover.cropId === crop.id;
      ctx.fillStyle = selected ? '#fff3c4' : isHover ? '#fbf3dd' : PALETTE.panel;
      rr(ctx, card.x, card.y, card.w, card.h, 10);
      ctx.fill();
      ctx.strokeStyle = selected ? PALETTE.gold : PALETTE.panelEdge;
      ctx.lineWidth = selected ? 2.5 : 1.5;
      rr(ctx, card.x, card.y, card.w, card.h, 10);
      ctx.stroke();
      drawCropIcon(ctx, crop, card.x + 30, card.y + 30, 34);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `bold 14px ${FONT}`;
      ctx.fillText(crop.name, card.x + 56, card.y + 22);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `11px ${FONT}`;
      ctx.fillText(crop.blurb, card.x + 56, card.y + 38);
      ctx.fillStyle = owned > 0 ? PALETTE.ink : PALETTE.red;
      ctx.font = `bold 13px ${FONT}`;
      ctx.fillText(`× ${owned} seeds`, card.x + 56, card.y + 58);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `10px ${FONT}`;
      ctx.fillText(`${crop.value}¢ · ${crop.days}d${crop.prime === state.season ? ' ×2!' : ''}`, card.x + 124, card.y + 58);
      const buy = buyButtonRect(i);
      const afford = state.coins >= crop.price;
      ctx.fillStyle = afford ? '#e8a91c' : '#d8cbb0';
      rr(ctx, buy.x, buy.y, buy.w, buy.h, 6);
      ctx.fill();
      ctx.fillStyle = afford ? '#4a3010' : '#9a8a6a';
      ctx.font = `bold 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`+ Buy ${crop.price}¢`, buy.x + buy.w / 2, buy.y + 15);
      ctx.textAlign = 'left';
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `bold 11px ${FONT}`;
      ctx.fillText(crop.key, card.x + card.w - 16, card.y + 16);
    }

    ctx.fillStyle = PALETTE.ink;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText('Harvest Basket', 16, 482);
    let hx = 16;
    for (const crop of CROPS) {
      drawCropIcon(ctx, crop, hx + 12, 500, 22);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `bold 13px ${FONT}`;
      ctx.fillText(`× ${state.harvest[crop.id] ?? 0}`, hx + 26, 505);
      hx += 62;
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText(`Harvested ${state.harvestedCount} crops · earned ${state.earned}¢`, 16, 530);

    ctx.fillStyle = PALETTE.ink;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText('Tools', 16, 578);
    const toolDefs = [
      { id: 'hand', name: 'Hand', key: 'H' },
      { id: 'can', name: 'Can', key: 'W' },
      { id: 'trowel', name: 'Trowel', key: 'T' },
    ];
    for (let i = 0; i < toolDefs.length; i += 1) {
      const def = toolDefs[i];
      const rect = toolButtonRect(i);
      const active = tool === def.id;
      const isHover = hover && hover.kind === 'tool' && hover.toolId === def.id;
      ctx.fillStyle = active ? '#d9ecff' : isHover ? '#fbf3dd' : PALETTE.panel;
      rr(ctx, rect.x, rect.y, rect.w, rect.h, 8);
      ctx.fill();
      ctx.strokeStyle = active ? PALETTE.blue : PALETTE.panelEdge;
      ctx.lineWidth = active ? 2.5 : 1.5;
      rr(ctx, rect.x, rect.y, rect.w, rect.h, 8);
      ctx.stroke();
      if (def.id === 'can') drawWateringCan(ctx, rect.x + 24, rect.y + 22, -0.3);
      else if (def.id === 'trowel') {
        ctx.strokeStyle = '#7a5233';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(rect.x + 18, rect.y + 30);
        ctx.lineTo(rect.x + 30, rect.y + 16);
        ctx.stroke();
        ctx.fillStyle = '#b9b9b9';
        ctx.beginPath();
        ctx.moveTo(rect.x + 30, rect.y + 12);
        ctx.lineTo(rect.x + 40, rect.y + 18);
        ctx.lineTo(rect.x + 33, rect.y + 26);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = '#e8b98a';
        rr(ctx, rect.x + 16, rect.y + 16, 16, 18, 5);
        ctx.fill();
        for (let f = 0; f < 4; f += 1) ellipse(ctx, rect.x + 18 + f * 4, rect.y + 15, 2, 3.5);
      }
      ctx.fillStyle = PALETTE.ink;
      ctx.font = `bold 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(def.name, rect.x + 52, rect.y + 20);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `10px ${FONT}`;
      ctx.fillText(`[${def.key}]`, rect.x + 52, rect.y + 34);
      ctx.textAlign = 'left';
    }

    const goalFrac = Math.min(1, state.coins / GOAL_COINS);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText(`Festival goal: ${GOAL_COINS}¢ by Day 28`, 16, 664);
    ctx.fillStyle = '#e0d3b4';
    rr(ctx, 16, 672, 248, 12, 6);
    ctx.fill();
    ctx.fillStyle = goalFrac >= 1 ? PALETTE.green : PALETTE.gold;
    if (goalFrac > 0) {
      rr(ctx, 16, 672, Math.max(12, 248 * goalFrac), 12, 6);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `10px ${FONT}`;
    ctx.fillText('1–4 seeds · B buy · H/W/T tools · Space ends day', 16, 706);
  }

  function drawGarden(state, hover, time, selectedCrop, tool) {
    ctx.fillStyle = SKIES[state.season];
    ctx.fillRect(LEFT_W, TOP_H, STAGE.width - LEFT_W, STAGE.height - TOP_H);
    ctx.fillStyle = PALETTE.grass;
    rr(ctx, GARDEN.x - 16, GARDEN.y - 14, bedWidth() * 2 + BED_GAP + 32, bedHeight() * 2 + BED_GAP + 28, 18);
    ctx.fill();
    ctx.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 26; i += 1) {
      const gx = GARDEN.x - 8 + ((i * 137) % (bedWidth() * 2 + BED_GAP + 16));
      const gy = GARDEN.y - 6 + ((i * 89) % (bedHeight() * 2 + BED_GAP + 12));
      ellipse(ctx, gx, gy, 3, 2);
    }

    for (let bed = 0; bed < BEDS; bed += 1) {
      const bedX = GARDEN.x + (bed % 2) * (bedWidth() + BED_GAP);
      const bedY = GARDEN.y + Math.floor(bed / 2) * (bedHeight() + BED_GAP);
      ctx.fillStyle = PALETTE.bedWood;
      rr(ctx, bedX, bedY, bedWidth(), bedHeight(), 10);
      ctx.fill();
      ctx.fillStyle = PALETTE.bedWoodDark;
      ctx.font = `bold 11px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(BED_NAMES[bed], bedX + 8, bedY + bedHeight() - 4);
      for (let at = 0; at < PLOTS_PER_BED; at += 1) {
        const index = bed * PLOTS_PER_BED + at;
        const plot = state.plots[index];
        const rect = plotRect(index);
        const isHover = hover && hover.kind === 'plot' && hover.index === index;
        ctx.fillStyle = plot.watered ? PALETTE.soilWet : PALETTE.soil;
        rr(ctx, rect.x, rect.y, rect.w, rect.h, 8);
        ctx.fill();
        ctx.strokeStyle = isHover ? '#ffffff' : PALETTE.soilEdge;
        ctx.lineWidth = isHover ? 3 : 1.5;
        rr(ctx, rect.x, rect.y, rect.w, rect.h, 8);
        ctx.stroke();
        if (plot.watered) {
          ctx.fillStyle = 'rgba(120,180,230,0.5)';
          ellipse(ctx, rect.x + 18, rect.y + rect.h - 12, 7, 3);
          ellipse(ctx, rect.x + rect.w - 24, rect.y + rect.h - 16, 6, 3);
        }
        if (plot.cropId) {
          const crop = cropById(plot.cropId);
          const stage = stageOf(plot);
          drawCrop(ctx, crop, stage, rect.x + rect.w / 2, rect.y + rect.h - 14, plot.wobble, time, plot.wilted, plot.pest);
          if (isRipe(plot) && !plot.wilted) {
            ctx.fillStyle = '#ffd23e';
            const tw = Math.sin(time / 300 + plot.wobble * 8) * 0.5 + 0.5;
            ctx.globalAlpha = 0.5 + tw * 0.5;
            ellipse(ctx, rect.x + rect.w - 16, rect.y + 14, 4, 4);
            ctx.globalAlpha = 1;
          }
          if (plot.pest) {
            ctx.fillStyle = '#fff3c4';
            ctx.font = `bold 11px ${FONT}`;
            ctx.textAlign = 'center';
            ctx.fillText('APHIDS!', rect.x + rect.w / 2, rect.y + 16);
            ctx.textAlign = 'left';
          }
          if (plot.wilted) {
            ctx.fillStyle = '#fff3c4';
            ctx.font = `bold 11px ${FONT}`;
            ctx.textAlign = 'center';
            ctx.fillText('WILTED', rect.x + rect.w / 2, rect.y + 16);
            ctx.textAlign = 'left';
          }
        } else if (isHover && tool === 'hand' && selectedCrop) {
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.font = `bold 12px ${FONT}`;
          ctx.textAlign = 'center';
          ctx.fillText(`Plant ${cropById(selectedCrop).name}`, rect.x + rect.w / 2, rect.y + rect.h / 2);
          ctx.textAlign = 'left';
        }
      }
    }

    // Tooltip for the hovered plot.
    if (hover && hover.kind === 'plot') {
      const plot = state.plots[hover.index];
      const rect = plotRect(hover.index);
      let lines = [];
      if (!plot.cropId) lines = ['Bare soil', tool === 'hand' && selectedCrop ? `Click to plant ${cropById(selectedCrop).name}` : 'Pick a seed, then click'];
      else {
        const crop = cropById(plot.cropId);
        const stage = stageOf(plot);
        lines = [`${crop.name} · ${STAGE_NAMES[stage]}`];
        if (plot.wilted) lines.push('Wilted — clear it with the trowel');
        else if (plot.pest) lines.push('Aphids! Click with the hand to shoo them');
        else if (isRipe(plot)) lines.push(`Ripe! Click to harvest ${crop.value * (crop.prime === state.season ? 2 : 1)}¢${crop.prime === state.season ? ' (prime season ×2)' : ''}`);
        else lines.push(plot.watered ? 'Watered — growing tonight' : 'Thirsty — water it with the can');
      }
      const tw = Math.max(...lines.map((l) => l.length)) * 7 + 20;
      const tx = Math.min(rect.x, STAGE.width - tw - 8);
      const ty = rect.y + rect.h + 6 > 700 ? rect.y - 44 : rect.y + rect.h + 6;
      ctx.fillStyle = 'rgba(47,58,36,0.94)';
      rr(ctx, tx, ty, tw, 20 + (lines.length - 1) * 15, 7);
      ctx.fill();
      ctx.fillStyle = '#fff8e7';
      ctx.font = `12px ${FONT}`;
      lines.forEach((line, i) => ctx.fillText(line, tx + 10, ty + 15 + i * 15));
    }
  }

  function drawParticles() {
    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      if (p.kind === 'drop') {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ellipse(ctx, p.x, p.y, 3, 4.5);
        ctx.globalAlpha = 1;
      } else if (p.kind === 'spark') {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 6);
        ctx.fillRect(-2.5, -2.5, 5, 5);
        ctx.restore();
        ctx.globalAlpha = 1;
      } else if (p.kind === 'text') {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.font = `bold 18px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(p.text, p.x, p.y);
        ctx.textAlign = 'left';
        ctx.globalAlpha = 1;
      }
    }
  }

  function drawToast(text) {
    if (!text) return;
    ctx.fillStyle = 'rgba(47,58,36,0.92)';
    const w = Math.min(900, text.length * 7.5 + 28);
    rr(ctx, GARDEN.x, STAGE.height - 34, w, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#fff8e7';
    ctx.font = `13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(text, GARDEN.x + 14, STAGE.height - 16);
  }

  function drawHandCursor(view) {
    const pointer = view.pointer;
    if (!pointer || !pointer.inside || view.screen !== SCREEN_PLAY) return;
    if (view.tool === 'can') {
      const tilt = view.wateringFlash > 0 ? -0.9 : -0.35;
      drawWateringCan(ctx, pointer.x, pointer.y - 8, tilt);
      if (view.wateringFlash > 0) {
        ctx.fillStyle = '#5aa0e0';
        for (let i = 0; i < 5; i += 1) {
          ellipse(ctx, pointer.x + 26 + i * 3, pointer.y + 8 + i * 7, 2.5, 3.5);
        }
      }
    } else if (view.tool === 'trowel') {
      ctx.strokeStyle = '#7a5233';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pointer.x - 8, pointer.y + 10);
      ctx.lineTo(pointer.x + 6, pointer.y - 6);
      ctx.stroke();
      ctx.fillStyle = '#c9c9c9';
      ctx.beginPath();
      ctx.moveTo(pointer.x + 6, pointer.y - 10);
      ctx.lineTo(pointer.x + 18, pointer.y - 2);
      ctx.lineTo(pointer.x + 10, pointer.y + 8);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#e8b98a';
      ellipse(ctx, pointer.x, pointer.y, 8, 9);
      ctx.fillStyle = '#c98d5a';
      ellipse(ctx, pointer.x, pointer.y + 7, 6, 3);
    }
  }

  function overlayPanel(title, lines, footnote) {
    ctx.fillStyle = 'rgba(30,35,20,0.55)';
    ctx.fillRect(0, 0, STAGE.width, STAGE.height);
    const w = 560;
    const h = 120 + lines.length * 30 + (footnote ? 34 : 0);
    const x = (STAGE.width - w) / 2;
    const y = (STAGE.height - h) / 2;
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, x, y, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    rr(ctx, x, y, w, h, 16);
    ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `bold 30px ${TITLE_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(title, STAGE.width / 2, y + 52);
    ctx.font = `15px ${FONT}`;
    lines.forEach((line, i) => ctx.fillText(line, STAGE.width / 2, y + 92 + i * 30));
    if (footnote) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `13px ${FONT}`;
      ctx.fillText(footnote, STAGE.width / 2, y + h - 18);
    }
    ctx.textAlign = 'left';
  }

  function draw(view) {
    const { state } = view.garden;
    stepParticles(view.dt);
    ctx.clearRect(0, 0, STAGE.width, STAGE.height);
    drawTopBar(state, view.hover && view.hover.kind === 'endday');
    drawLeftPanel(state, view.selectedCrop, view.tool, view.hover);
    drawGarden(state, view.hover, view.time, view.selectedCrop, view.tool);
    drawParticles();
    drawToast(view.toast);
    drawHandCursor(view);

    if (view.screen === SCREEN_TITLE) {
      overlayPanel('Sunspore Garden', [
        'Plant seeds, water them, and harvest before the year ends.',
        'Crops grow faster in their favourite season — and a prime-season',
        'harvest sells double. Rain waters for free; aphids and thirst',
        'can ruin a bed, so check every plot before you end the day.',
        `Reach ${GOAL_COINS}¢ by Day 28 to win the harvest festival.`,
      ], 'Click or press Space to start  ·  1–4 seeds · W watering can · Space end day');
    } else if (view.screen === SCREEN_PAUSED) {
      overlayPanel('Paused', ['The garden waits for you.'], 'Press P or Space to keep gardening');
    } else if (view.screen === SCREEN_OVER) {
      const grade = view.garden.grade();
      overlayPanel(
        state.won ? 'Harvest Festival!' : 'The Year Is Over',
        [
          `You finished with ${state.coins}¢ — goal ${GOAL_COINS}¢ — grade ${grade}.`,
          `Planted ${state.plantedCount} seeds · harvested ${state.harvestedCount} crops · watered ${state.wateredCount} times.`,
          state.won ? 'The village feasts on your harvest. Well grown!' : 'A lean year. The soil remembers — try again!',
        ],
        `Best: ${view.best}¢  ·  Press Space to plant a new year`,
      );
    }
  }

  return {
    draw, resize, spawnWater, spawnSparkle, spawnFloat,
    plotRect, seedCardRect, toolButtonRect, endDayRect,
  };
}
