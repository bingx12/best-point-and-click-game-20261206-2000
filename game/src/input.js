// Keyboard and pointer input for a point-and-click game. The pointer's logical
// position is tracked on every move; clicks are queued with their logical
// coordinates, so a click between two frames is never lost and never counted
// twice. Tab cycles the hotspots, Enter uses the focused one, 1/2/3 pick an
// inventory item, P or Escape pauses, M mutes, Space confirms on the title and
// ending screens.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_NEXT_HOTSPOT = 8;
export const ACTION_ACTIVATE = 16;

const PAUSE = new Set(['KeyP', 'Escape']);
const CONFIRM = new Set(['Space', 'Enter']);
const MUTE = new Set(['KeyM']);
const NEXT = new Set(['Tab']);

export function createInput(target, toLogical) {
  let actions = 0;
  const pointer = { x: -1, y: -1, inside: false };
  const clicks = [];
  let selectedSlot = -1;

  function updatePointer(event) {
    const logical = toLogical(event.clientX, event.clientY);
    pointer.x = logical.x;
    pointer.y = logical.y;
    pointer.inside = logical.x >= 0 && logical.x <= 1280 && logical.y >= 0 && logical.y <= 720;
  }

  window.addEventListener('keydown', (event) => {
    if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
      event.preventDefault();
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
      event.preventDefault();
    } else if (NEXT.has(event.code)) {
      if (!event.repeat) actions |= ACTION_NEXT_HOTSPOT;
      event.preventDefault();
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM | ACTION_ACTIVATE;
      event.preventDefault();
    } else if (event.code === 'Digit1' || event.code === 'Digit2' || event.code === 'Digit3') {
      if (!event.repeat) selectedSlot = Number(event.code.slice(-1)) - 1;
      event.preventDefault();
    }
  });
  window.addEventListener('blur', () => {
    pointer.inside = false;
  });
  target.addEventListener('pointermove', updatePointer);
  target.addEventListener('pointerdown', (event) => {
    updatePointer(event);
    clicks.push({ x: pointer.x, y: pointer.y });
  });

  return {
    pointer,
    /** The queued clicks since the last call, each with logical x/y. */
    takeClicks() {
      if (clicks.length === 0) return clicks;
      const taken = clicks.slice();
      clicks.length = 0;
      return taken;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The inventory slot (0-based) a digit key picked since the last call, or -1. */
    takeSelectedSlot() {
      const taken = selectedSlot;
      selectedSlot = -1;
      return taken;
    },
  };
}
