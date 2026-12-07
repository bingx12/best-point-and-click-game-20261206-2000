// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play, paused
// and ending. Clicks on the inventory strip select an item; clicks on a hotspot
// send Mara walking to it; clicks on empty floor just walk.
//
// ?seed=N fixes the grain and the flicker. ?shot=start|play|cliff|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP, UI } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_END } from './world.js';
import { createAudio } from './audio.js';
import {
  ACTION_ACTIVATE,
  ACTION_CONFIRM,
  ACTION_MUTE,
  ACTION_NEXT_HOTSPOT,
  ACTION_PAUSE,
  createInput,
} from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

const SOUNDS = {
  click: 'click',
  pickup: 'pickup',
  unlock: 'unlockDoor',
  creak: 'creak',
  purr: 'purr',
  pour: 'pour',
  light: 'light',
  error: 'error',
};

function playSound(name) {
  if (name && SOUNDS[name]) audio[SOUNDS[name]]();
}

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
    // Storage can be off (private windows): the best time then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer.toLogical);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each line.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    world.begin();
    screen = SCREEN_PLAY;
    accumulator = 0;
    announce('Playing. The storm is coming. Light the lamp before dark.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    const seconds = Math.floor(world.state.elapsed);
    if (best === 0 || seconds < best) {
      best = seconds;
      saveBest(best);
    }
    audio.fanfare();
    announce(`The light is lit. Finished in ${seconds} seconds. Best ${best}.`);
  }

  /** Which inventory slot, if any, a logical point falls in; -1 for none. */
  function slotAt(x, y) {
    if (y < UI.inventoryTop + 10 || y > UI.inventoryTop + 10 + UI.slotSize) return -1;
    for (let index = 0; index < world.state.inventory.length; index += 1) {
      const slotX = 150 + index * (UI.slotSize + UI.slotGap);
      if (x >= slotX && x < slotX + UI.slotSize) return index;
    }
    return -1;
  }

  function handleClicks() {
    const clicks = input.takeClicks();
    for (const click of clicks) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
        playSound('click');
        startGame();
        continue;
      }
      if (screen !== SCREEN_PLAY) continue;
      const slot = slotAt(click.x, click.y);
      if (slot >= 0) {
        const id = world.state.inventory[slot];
        world.selectSlot(slot);
        playSound('click');
        announce(world.state.selected ? `${world.itemName(id)} selected. Click a hotspot to use it.` : `${world.itemName(id)} put away.`);
        continue;
      }
      const hotspot = world.hotspotAt(click.x, click.y);
      if (hotspot) {
        playSound(world.clickHotspot(hotspot));
        announce(`Mara walks to the ${hotspot.label}.`);
      } else if (click.y < UI.dialogueTop) {
        playSound(world.walkTo(click.x));
      }
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_NEXT_HOTSPOT && screen === SCREEN_PLAY) {
      const list = world.visibleHotspots();
      if (list.length > 0) {
        world.state.focusIndex = (world.state.focusIndex + 1) % list.length;
        world.state.hover = list[world.state.focusIndex].id;
        announce(`${list[world.state.focusIndex].verb} the ${list[world.state.focusIndex].label}.`);
      }
    }
    if (actions & ACTION_ACTIVATE && screen === SCREEN_PLAY) {
      const list = world.visibleHotspots();
      const index = world.state.focusIndex >= 0 ? world.state.focusIndex : 0;
      if (list.length > 0) {
        playSound(world.clickHotspot(list[index]));
        announce(`Mara walks to the ${list[index].label}.`);
      }
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      audio.unlock();
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    const slot = input.takeSelectedSlot();
    if (slot >= 0 && screen === SCREEN_PLAY) {
      if (world.selectSlot(slot)) {
        playSound('click');
        const id = world.state.inventory[slot];
        announce(world.state.selected ? `${world.itemName(id)} selected.` : `${world.itemName(id)} put away.`);
      }
    }
  }

  function updateHover() {
    if (screen !== SCREEN_PLAY) return;
    const pointer = input.pointer;
    if (!pointer.inside) return;
    if (pointer.y >= UI.inventoryTop) {
      world.state.hover = null;
      canvas.style.cursor = slotAt(pointer.x, pointer.y) >= 0 ? 'pointer' : 'default';
      return;
    }
    const hotspot = world.hotspotAt(pointer.x, pointer.y);
    if (hotspot) {
      world.state.hover = hotspot.id;
      canvas.style.cursor = 'pointer';
    } else {
      // Keep a keyboard-focused hotspot lit even when the mouse is elsewhere.
      const list = world.visibleHotspots();
      const focused = world.state.focusIndex >= 0 ? list[world.state.focusIndex] : null;
      world.state.hover = focused ? focused.id : null;
      canvas.style.cursor = 'default';
    }
  }

  function step() {
    const event = world.step();
    if (event === EVENT_END) endGame();
    else if (typeof event === 'string') {
      playSound(event);
      if (world.state.dialogue) announce(`${world.state.dialogue.speaker}: ${world.state.dialogue.text}`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleClicks();
    handleActions();
    updateHover();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY || screen === SCREEN_OVER) {
      while (accumulator >= STEP) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the storm wait unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  // A read-only hook for the local play-test: the phase, the scene, the puzzle
  // state and the last dialogue line, nothing the game itself needs.
  window.__game = {
    get phase() { return screen; },
    get scene() { return world.state.scene; },
    get inventory() { return world.state.inventory.slice(); },
    get selected() { return world.state.selected; },
    get puzzlesSolved() { return world.state.puzzlesSolved; },
    get elapsed() { return world.state.elapsed; },
    get flags() { return { ...world.state.flags }; },
    get dialogue() { return world.state.dialogue ? `${world.state.dialogue.speaker}: ${world.state.dialogue.text}` : null; },
    get maraX() { return Math.round(world.state.mara.x); },
    get hotspots() { return world.visibleHotspots().map((hotspot) => hotspot.id); },
  };

  announce('The Lightkeeper’s Lantern. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
