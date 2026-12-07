// The Lightkeeper's Lantern — every tuning number, colour, line of dialogue and
// hotspot in one place. The playfield is a fixed 1280x720 logical area; the
// renderer scales it to the window, so no rule below depends on the screen size.
// The scene paints the top of the frame; the dialogue bar and the inventory strip
// overlay the bottom 192 pixels, so hotspots live above y = 520.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Where the best (fastest) finish is kept between visits (this browser only). */
export const BEST_KEY = 'lightkeepers-lantern.best-seconds';

export const MARA = {
  height: 168,
  width: 64,
  walkSpeed: 260,
  groundY: 512,
  startX: 640,
};

export const UI = {
  dialogueTop: 528,
  dialogueHeight: 96,
  inventoryTop: 624,
  inventoryHeight: 96,
  slotSize: 56,
  slotGap: 14,
  firstSlotX: 24,
};

export const PALETTE = {
  backdrop: '#0b0e1a',
  // Cottage dusk.
  cottageWall: '#4a3226',
  cottageWallDark: '#3a271d',
  cottageFloor: '#2e2018',
  cottageFloorLight: '#3d2c1f',
  fireGlow: '#ff9a3c',
  ember: '#ff6b2c',
  windowDusk: '#5a4a8a',
  windowDuskDeep: '#2e2350',
  star: '#ffe9a8',
  wood: '#6b4423',
  woodDark: '#54331a',
  brass: '#e8b64c',
  brassDark: '#a67c2e',
  doorGreen: '#2f4f3e',
  doorGreenDark: '#223a2d',
  rug: '#7a2e2e',
  rugGold: '#c9a227',
  bookRed: '#8e2f32',
  bookBlue: '#2f4d6e',
  bookGreen: '#3d6b4f',
  cat: '#d98a3d',
  catDark: '#a8662a',
  // Cliff night.
  cliffSky: '#0d1230',
  cliffSkyDeep: '#05060f',
  moon: '#f4ead0',
  sea: '#12233d',
  seaLight: '#1d3a5f',
  cliffRock: '#232838',
  cliffRockLight: '#323a52',
  tower: '#e8ddc8',
  towerDark: '#b8ab90',
  towerRoof: '#8e2f32',
  lampGlass: '#ffd97a',
  beam: '#ffe9a8',
  // Mara.
  cloak: '#1f4d4a',
  cloakDark: '#143431',
  cloakTrim: '#c9a227',
  skin: '#e8b98d',
  hair: '#2e1d12',
  // Interface.
  panel: 'rgba(12, 14, 26, 0.88)',
  panelEdge: '#c9a227',
  text: '#f2ead8',
  muted: '#b8ad94',
  hotspot: '#ffd97a',
  hotspotDim: 'rgba(255, 217, 122, 0.55)',
  selected: '#ffd97a',
  danger: '#e5534b',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** How long a dialogue line stays up before it fades, in seconds. */
export const DIALOGUE_SECONDS = 6;

/** The pulse of a hotspot's golden outline, in seconds per full cycle. */
export const HOTSPOT_PULSE_SECONDS = 1.6;

export const ITEMS = {
  lantern: { name: 'Brass Lantern', key: '1' },
  key: { name: 'Brass Key', key: '2' },
  oil: { name: 'Oil Can', key: '3' },
};

export const LINES = {
  intro: 'The storm is coming in from the east. The light must be lit before dark.',
  lanternTake: 'The lantern’s flame is steady. Good — the night will need it.',
  lanternLook: 'Brass, dented, loved. It has lit this cottage for twenty winters.',
  drawerLocked: 'The drawer sticks. One good tug — there. Something glints inside.',
  drawerOpen: 'Inside, wrapped in oilcloth: a brass key, cold as the sea.',
  keyTake: 'The key is shaped like a gull in flight. It must fit the old door.',
  doorLocked: 'Locked. The keyhole is shaped like a gull — the same as the key.',
  doorNoKey: 'Locked fast. The key must be somewhere in this room.',
  doorUnlocked: 'The lock turns with a sound like a sigh. The cliff path is open.',
  fireplaceCold: 'Cold ashes. The fire went out hours ago, and the room keeps its chill.',
  fireplaceLit: 'The hearth is dark. The only fire that matters tonight is up in the tower.',
  windowLook: 'Black water, blacker clouds. Somewhere out there, ships are running blind.',
  catPet: 'Mackerel purrs and headbutts your hand. She will keep the cottage till dawn.',
  catLook: 'Mackerel, keeper of the rug, unimpressed by storms.',
  bookshelf: 'Logbook, last page: “Oil the lamp before you light it. A dry wick only smokes.”',
  bookshelf2: 'Charts of every wreck this coast ever kept. You know them by heart.',
  stairsLook: 'The stairs wind up into the dark, one hundred and twelve steps.',
  seaLook: 'The ships are out there, blind in the storm. They are counting on the light.',
  crateLook: 'Spare wicks, rags, and a dented oil can.',
  oilTake: 'The oil can is heavy and full. The lamp will drink gladly.',
  lampDry: 'The lamp is dry as bone. It needs oil before it will burn.',
  lampNoFlame: 'The wick is oiled. It needs a flame — the lantern, maybe.',
  lampOil: 'You oil the wick. It drinks the oil gladly.',
  lampLit: 'The flame catches — and the great lens wakes, throwing its arm across the sea.',
  gullTalk: 'The gull screams once, as if to say: hurry.',
  gullLook: 'A gull on the post, feathers flat against the wind.',
  walkTo: 'Mara crosses the room.',
  ending: 'The light is lit. Out on the black water, a ship turns toward home.',
};

/** Hotspot geometry. x/y/w/h are logical pixels; label is the caption under the hotspot. */
export const HOTSPOTS = {
  cottage: [
    { id: 'door', x: 96, y: 168, w: 148, h: 344, label: 'Oak Door', verb: 'Open' },
    { id: 'window', x: 316, y: 96, w: 168, h: 208, label: 'Window', verb: 'Look' },
    { id: 'bookshelf', x: 1088, y: 120, w: 152, h: 392, label: 'Bookshelf', verb: 'Look' },
    { id: 'fireplace', x: 556, y: 296, w: 168, h: 216, label: 'Fireplace', verb: 'Look' },
    { id: 'cat', x: 452, y: 452, w: 104, h: 60, label: 'Mackerel the Cat', verb: 'Pet' },
    { id: 'drawer', x: 836, y: 420, w: 132, h: 92, label: 'Desk Drawer', verb: 'Open' },
    { id: 'key', x: 872, y: 424, w: 88, h: 48, label: 'Brass Key', verb: 'Take', hidden: true },
    { id: 'lantern', x: 962, y: 330, w: 88, h: 96, label: 'Brass Lantern', verb: 'Take' },
  ],
  cliff: [
    { id: 'lamp', x: 556, y: 44, w: 168, h: 176, label: 'The Great Lamp', verb: 'Light' },
    { id: 'stairs', x: 600, y: 356, w: 80, h: 156, label: 'Tower Stairs', verb: 'Look' },
    { id: 'gull', x: 896, y: 268, w: 96, h: 84, label: 'Storm Gull', verb: 'Talk' },
    { id: 'crate', x: 300, y: 420, w: 128, h: 92, label: 'Supply Crate', verb: 'Look' },
    { id: 'oil', x: 180, y: 428, w: 88, h: 84, label: 'Oil Can', verb: 'Take' },
    { id: 'sea', x: 980, y: 400, w: 300, h: 84, label: 'The Black Sea', verb: 'Look' },
  ],
};
