// The screenshot scenes behind ?shot=start|play|cliff|end. Each one sets the world
// to a fixed, staged state — the same seed and the same fixed clock always give
// the same frame — so the screenshots are what a real game really looks like at
// that moment, not a mock-up. The clock is pinned so the fire's flicker, the
// moonlight and the beam sweep land identically every time.
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { LINES } from './config.js';

const START_TIME = 42;
const PLAY_TIME = 96;
const CLIFF_TIME = 150;
const END_TIME = 210;

/** Put the world in its opening state: the cottage at dusk, the intro line up. */
function stageStart(world) {
  world.reset();
  world.state.time = START_TIME;
  world.say('Mara', LINES.intro);
  return { screen: SCREEN_TITLE, best: 0 };
}

/**
 * Mid-game, at the puzzle's hinge: the lantern and the brass key are in the
 * inventory, the key is selected, the drawer stands open, and Mara is at the
 * old oak door with its golden outline lit.
 */
function stagePlay(world) {
  world.reset();
  world.begin();
  world.state.time = PLAY_TIME;
  world.state.elapsed = 54;
  world.state.flags.lanternTaken = true;
  world.state.flags.drawerOpen = true;
  world.state.flags.keyTaken = true;
  world.state.inventory = ['lantern', 'key'];
  world.state.selected = 'key';
  world.state.puzzlesSolved = 2;
  world.state.mara.x = 300;
  world.state.mara.targetX = 300;
  world.state.hover = 'door';
  world.state.focusIndex = 0;
  world.say('Mara', LINES.doorLocked);
  return { screen: SCREEN_PLAY, best: 0 };
}

/**
 * On the cliff at night: the lamp is oiled, the oil can is spent, and Mara
 * stands under the great lamp with her lantern raised, one step from lighting it.
 */
function stageCliff(world) {
  world.reset();
  world.begin();
  world.state.time = CLIFF_TIME;
  world.state.elapsed = 132;
  world.state.scene = 'cliff';
  world.state.flags.lanternTaken = true;
  world.state.flags.drawerOpen = true;
  world.state.flags.keyTaken = true;
  world.state.flags.doorUnlocked = true;
  world.state.flags.oilTaken = true;
  world.state.flags.lampOiled = true;
  world.state.inventory = ['lantern'];
  world.state.selected = 'lantern';
  world.state.puzzlesSolved = 4;
  world.state.mara.x = 640;
  world.state.mara.targetX = 640;
  world.state.hover = 'lamp';
  world.say('Mara', LINES.lampNoFlame);
  return { screen: SCREEN_PLAY, best: 0 };
}

/** The ending: the lamp is lit, its beam is sweeping the sea, the light is home. */
function stageEnd(world) {
  world.reset();
  world.begin();
  world.state.time = END_TIME;
  world.state.elapsed = 187;
  world.state.scene = 'cliff';
  world.state.flags.lanternTaken = true;
  world.state.flags.drawerOpen = true;
  world.state.flags.keyTaken = true;
  world.state.flags.doorUnlocked = true;
  world.state.flags.oilTaken = true;
  world.state.flags.lampOiled = true;
  world.state.flags.lampLit = true;
  world.state.flags.finished = true;
  world.state.finished = true;
  world.state.lampLitAt = END_TIME - 1;
  world.state.inventory = ['lantern'];
  world.state.selected = null;
  world.state.puzzlesSolved = 6;
  world.state.mara.x = 640;
  world.state.mara.targetX = 640;
  world.say('Mara', LINES.ending);
  return { screen: SCREEN_OVER, best: 154 };
}

/**
 * Set `world` to the named scene (start, play, cliff or end; any other name is
 * start) and return the screen to draw over it and the best time to show.
 */
export function stageShot(name, world) {
  if (name === 'play') return stagePlay(world);
  if (name === 'cliff') return stageCliff(world);
  if (name === 'end') return stageEnd(world);
  return stageStart(world);
}

export { SCREEN_PAUSED };
