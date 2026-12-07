// The game itself: two painted scenes, a walk-then-act heroine, an inventory and
// a six-step puzzle chain. Clicking a hotspot sends Mara walking to it; when she
// arrives the hotspot's verb runs. Clicking an inventory item selects it, and
// clicking a hotspot with an item selected tries to use the item there. Looking,
// taking, unlocking and lighting each answer with a line of dialogue, and the
// chain ends when the great lamp is lit and the ending screen opens.
//
// Chain: take the lantern → open the desk drawer → take the brass key → unlock
// the oak door → cross to the cliff → take the oil can → oil the lamp → light
// the lamp with the lantern.

import { DIALOGUE_SECONDS, HOTSPOTS, ITEMS, LINES, MARA, STEP } from './config.js';

export const EVENT_END = 1;

const ARRIVE_DISTANCE = 6;

export function createWorld(random) {
  const state = {
    scene: 'cottage',
    time: 0,
    elapsed: 0,
    started: false,
    finished: false,
    mara: { x: MARA.startX, targetX: MARA.startX, walking: false, facing: 1, bob: 0 },
    inventory: [],
    selected: null,
    flags: {
      drawerOpen: false,
      keyTaken: false,
      lanternTaken: false,
      doorUnlocked: false,
      oilTaken: false,
      lampOiled: false,
      lampLit: false,
      catPetted: false,
      bookshelfRead: false,
    },
    dialogue: null,
    hover: null,
    focusIndex: -1,
    puzzlesSolved: 0,
    pendingAction: null,
    lampLitAt: 0,
    log: [],
  };

  function say(speaker, text) {
    state.dialogue = { speaker, text, until: state.time + DIALOGUE_SECONDS };
    state.log.push(`${speaker}: ${text}`);
    if (state.log.length > 40) state.log.shift();
  }

  function reset() {
    state.scene = 'cottage';
    state.time = 0;
    state.elapsed = 0;
    state.started = false;
    state.finished = false;
    state.mara.x = MARA.startX;
    state.mara.targetX = MARA.startX;
    state.mara.walking = false;
    state.mara.facing = 1;
    state.mara.bob = 0;
    state.inventory = [];
    state.selected = null;
    state.flags.drawerOpen = false;
    state.flags.keyTaken = false;
    state.flags.lanternTaken = false;
    state.flags.doorUnlocked = false;
    state.flags.oilTaken = false;
    state.flags.lampOiled = false;
    state.flags.lampLit = false;
    state.flags.catPetted = false;
    state.flags.bookshelfRead = false;
    state.dialogue = null;
    state.hover = null;
    state.focusIndex = -1;
    state.puzzlesSolved = 0;
    state.pendingAction = null;
    state.lampLitAt = 0;
    state.log = [];
  }

  /** The hotspots the player can see and use right now, in the scene's order. */
  function visibleHotspots() {
    return HOTSPOTS[state.scene].filter((hotspot) => {
      if (hotspot.id === 'key') return state.flags.drawerOpen && !state.flags.keyTaken;
      if (hotspot.id === 'lantern') return !state.flags.lanternTaken;
      if (hotspot.id === 'oil') return !state.flags.oilTaken;
      return true;
    });
  }

  function hotspotAt(x, y) {
    const list = visibleHotspots();
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const hotspot = list[i];
      if (x >= hotspot.x && x < hotspot.x + hotspot.w && y >= hotspot.y && y < hotspot.y + hotspot.h) return hotspot;
    }
    return null;
  }

  function takeItem(id) {
    if (!state.inventory.includes(id)) state.inventory.push(id);
    state.selected = id;
  }

  function solve() {
    state.puzzlesSolved += 1;
  }

  /**
   * Run a hotspot's verb. Returns the sound the action makes, so the loop can
   * play it: 'click', 'pickup', 'unlock', 'creak', 'purr', 'pour', 'light' or
   * 'error'.
   */
  function act(hotspot) {
    const flags = state.flags;
    const selected = state.selected;
    const id = hotspot.id;

    // Using a selected item on a hotspot comes before the hotspot's own verb.
    if (selected !== null) {
      if (id === 'door' && selected === 'key' && !flags.doorUnlocked) {
        flags.doorUnlocked = true;
        solve();
        state.selected = null;
        say('Mara', LINES.doorUnlocked);
        return 'unlock';
      }
      if (id === 'lamp' && selected === 'oil' && !flags.lampOiled) {
        flags.lampOiled = true;
        state.inventory = state.inventory.filter((item) => item !== 'oil');
        state.selected = null;
        solve();
        say('Mara', LINES.lampOil);
        return 'pour';
      }
      if (id === 'lamp' && selected === 'lantern' && flags.lampOiled && !flags.lampLit) {
        flags.lampLit = true;
        state.lampLitAt = state.time;
        solve();
        say('Mara', LINES.lampLit);
        return 'light';
      }
      if (id === 'lamp' && selected === 'lantern' && !flags.lampOiled) {
        say('Mara', LINES.lampDry);
        return 'error';
      }
      if (id === 'door' && selected !== 'key' && !flags.doorUnlocked) {
        say('Mara', 'That won’t open it. The lock wants its own key.');
        return 'error';
      }
      // Any other item on any other hotspot: put the item away and carry on.
      state.selected = null;
    }

    switch (id) {
      case 'lantern':
        flags.lanternTaken = true;
        takeItem('lantern');
        solve();
        say('Mara', LINES.lanternTake);
        return 'pickup';
      case 'drawer':
        if (!flags.drawerOpen) {
          flags.drawerOpen = true;
          say('Mara', LINES.drawerOpen);
          return 'creak';
        }
        say('Mara', 'Empty now, but for a smell of cedar and old paper.');
        return 'click';
      case 'key':
        flags.keyTaken = true;
        takeItem('key');
        solve();
        say('Mara', LINES.keyTake);
        return 'pickup';
      case 'door':
        if (!flags.doorUnlocked) {
          say('Mara', state.inventory.includes('key') ? LINES.doorLocked : LINES.doorNoKey);
          return 'error';
        }
        state.scene = 'cliff';
        state.mara.x = 200;
        state.mara.targetX = 200;
        state.focusIndex = -1;
        state.pendingAction = null;
        say('Mara', 'Salt wind, and the tower black against the sky. Up we go.');
        return 'creak';
      case 'fireplace':
        say('Mara', flags.lampLit ? LINES.fireplaceLit : LINES.fireplaceCold);
        return 'click';
      case 'window':
        say('Mara', LINES.windowLook);
        return 'click';
      case 'cat':
        flags.catPetted = true;
        say('Mackerel', 'Mrrp. (She will keep the cottage till dawn.)');
        return 'purr';
      case 'bookshelf':
        if (!flags.bookshelfRead) {
          flags.bookshelfRead = true;
          say('Mara', LINES.bookshelf);
        } else {
          say('Mara', LINES.bookshelf2);
        }
        return 'click';
      case 'oil':
        flags.oilTaken = true;
        takeItem('oil');
        solve();
        say('Mara', LINES.oilTake);
        return 'pickup';
      case 'lamp':
        if (flags.lampLit) {
          say('Mara', LINES.ending);
          return 'click';
        }
        if (!flags.lampOiled) {
          say('Mara', LINES.lampDry);
          return 'error';
        }
        say('Mara', LINES.lampNoFlame);
        return 'error';
      case 'stairs':
        say('Mara', LINES.stairsLook);
        return 'click';
      case 'gull':
        say('Storm Gull', 'Kree! Kree! (Hurry, keeper. Hurry.)');
        return 'click';
      case 'crate':
        say('Mara', LINES.crateLook);
        return 'click';
      case 'sea':
        say('Mara', LINES.seaLook);
        return 'click';
      default:
        return 'click';
    }
  }

  /**
   * A click on a hotspot: Mara walks to it first, and the verb runs when she
   * arrives. The verb's sound comes back from step() as its event.
   */
  function clickHotspot(hotspot) {
    const centre = hotspot.x + hotspot.w / 2;
    state.mara.targetX = Math.max(40, Math.min(1240, centre));
    state.pendingAction = hotspot.id;
    state.focusIndex = visibleHotspots().findIndex((entry) => entry.id === hotspot.id);
    return 'click';
  }

  /** A click on empty floor: Mara walks there, and nothing else happens. */
  function walkTo(x) {
    state.mara.targetX = Math.max(40, Math.min(1240, x));
    state.pendingAction = null;
    return 'click';
  }

  function selectItem(id) {
    if (!state.inventory.includes(id)) return false;
    state.selected = state.selected === id ? null : id;
    return true;
  }

  function selectSlot(index) {
    if (index < 0 || index >= state.inventory.length) return false;
    const id = state.inventory[index];
    state.selected = state.selected === id ? null : id;
    return true;
  }

  /** Advance the world one fixed step. Returns EVENT_END when the ending opens. */
  function step() {
    state.time += STEP;
    if (state.started && !state.finished) state.elapsed += STEP;
    if (state.dialogue && state.time > state.dialogue.until) state.dialogue = null;

    const mara = state.mara;
    const distance = mara.targetX - mara.x;
    if (Math.abs(distance) > ARRIVE_DISTANCE) {
      mara.walking = true;
      mara.facing = distance > 0 ? 1 : -1;
      mara.x += Math.sign(distance) * Math.min(Math.abs(distance), MARA.walkSpeed * STEP);
      mara.bob += STEP * 10;
    } else {
      mara.x = mara.targetX;
      mara.walking = false;
      mara.bob = 0;
      if (state.pendingAction !== null) {
        const id = state.pendingAction;
        state.pendingAction = null;
        const hotspot = HOTSPOTS[state.scene].find((entry) => entry.id === id);
        if (hotspot) {
          // The verb's sound is the step's event, so the loop can play it; the
          // ending takes precedence over it once the lamp has burned a while.
          const sound = act(hotspot);
          if (state.flags.lampLit && !state.finished && state.time - state.lampLitAt > 2.5) {
            state.finished = true;
            return EVENT_END;
          }
          return sound;
        }
      }
    }
    if (state.flags.lampLit && !state.finished && state.time - state.lampLitAt > 2.5) {
      state.finished = true;
      return EVENT_END;
    }
    return null;
  }

  function begin() {
    state.started = true;
    state.elapsed = 0;
    say('Mara', LINES.intro);
  }

  function itemName(id) {
    return ITEMS[id] ? ITEMS[id].name : id;
  }

  return {
    state,
    reset,
    say,
    begin,
    visibleHotspots,
    hotspotAt,
    clickHotspot,
    walkTo,
    selectItem,
    selectSlot,
    step,
    itemName,
  };
}
