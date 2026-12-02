// Sunspore Garden: every tuning number, crop, season and colour in one place.
// The garden is a fixed 1280x720 logical stage; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const STAGE = { width: 1280, height: 720 };
export const STEP = 1 / 60;

/** A year is four seasons of seven days; the game ends after day 28. */
export const DAYS_PER_SEASON = 7;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const GOAL_COINS = 600;

/** The garden: four beds, six plots each, laid out left to right, top to bottom. */
export const BEDS = 4;
export const PLOTS_PER_BED = 6;
export const PLOT = { w: 136, h: 110, gapX: 16, gapY: 16 };
export const GARDEN = { x: 296, y: 96 };
export const BED_PAD = 14;
export const BED_GAP = 24;

/** Growth stages a crop passes through: seed, sprout, growing, budding, ripe. */
export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Budding', 'Ripe'];

/**
 * Crops. `days` is how many watered days it takes to ripen in a neutral season;
 * `favourite` seasons grow half a day faster per day, `hated` seasons half as
 * fast. `prime` is the season whose harvest sells double. `price` buys one
 * seed, `value` is what one ripe crop sells for.
 */
export const CROPS = [
  {
    id: 'sunpetal', name: 'Sunpetal', key: '1',
    days: 3, price: 3, value: 8,
    favourite: ['Spring'], hated: ['Winter'], prime: 'Spring',
    blurb: 'Quick and cheerful. Loves spring sun.',
    petal: '#ffd23e', core: '#ff8c1a', leaf: '#3f9e4d',
  },
  {
    id: 'moonmelon', name: 'Moonmelon', key: '2',
    days: 5, price: 6, value: 18,
    favourite: ['Summer'], hated: ['Winter'], prime: 'Summer',
    blurb: 'Slow, heavy, worth the wait.',
    petal: '#cfe8b8', core: '#8fc97e', leaf: '#2f7d3a',
  },
  {
    id: 'pepper', name: 'Ember Pepper', key: '3',
    days: 4, price: 5, value: 16,
    favourite: ['Summer'], hated: ['Autumn'], prime: 'Summer',
    blurb: 'Hot in the sun, sulky in the cold.',
    petal: '#ff5a3c', core: '#c22e12', leaf: '#2e7d32',
  },
  {
    id: 'frostberry', name: 'Frostberry', key: '4',
    days: 5, price: 7, value: 22,
    favourite: ['Winter'], hated: ['Summer'], prime: 'Winter',
    blurb: 'Only sweet after a frost.',
    petal: '#7fd4ff', core: '#2b6fd6', leaf: '#3a6ea5',
  },
];

/** Weather rolled each morning: rain waters every bed for free. */
export const WEATHER = [
  { id: 'sunny', name: 'Sunny', chance: 0.5, rain: false },
  { id: 'cloudy', name: 'Cloudy', chance: 0.3, rain: false },
  { id: 'rainy', name: 'Rainy', chance: 0.2, rain: true },
];

/** Tools the player holds. */
export const TOOLS = {
  hand: { id: 'hand', name: 'Hand', key: 'KeyH', hint: 'Plant · Harvest · Shoo pests' },
  can: { id: 'can', name: 'Watering Can', key: 'KeyW', hint: 'Click a plot to water it' },
  trowel: { id: 'trowel', name: 'Trowel', key: 'KeyT', hint: 'Clear a wilted crop' },
};

/** A dry plot a second morning in a row wilts its crop; aphids may visit overnight. */
export const WILT_AFTER_DRY_DAYS = 2;
export const APHID_CHANCE_PER_DAY = 0.16;

/** Starting purse and pouch. */
export const START_COINS = 40;
export const START_SEEDS = { sunpetal: 3, moonmelon: 1, pepper: 1, frostberry: 0 };

export const PALETTE = {
  skySpring: '#bfe8c9', skySummer: '#a8dcf0', skyAutumn: '#f2d3a0', skyWinter: '#cfdce8',
  grass: '#79b657', grassDark: '#5d9c42',
  soil: '#7a5233', soilWet: '#54371f', soilEdge: '#5d3d24',
  bedWood: '#a9743f', bedWoodDark: '#8a5a2e',
  panel: '#fff8e7', panelEdge: '#d9c49a', ink: '#3a2a18', muted: '#8a7355',
  gold: '#e8a91c', red: '#d94f3d', blue: '#3f7fd0', green: '#3f9e4d',
  toast: '#2f3a24',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const TITLE_FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'sunspore-garden.best';
