// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin filled
// with the backdrop colour. Two painted scenes — a lamplit cottage at dusk and
// a cliff with its lighthouse at night — a walking keeper, golden hotspot
// outlines with name tags, a dialogue bar and an inventory strip. Text that
// holds a number is rebuilt only when the number changes, so a frame allocates
// nothing.
import { FIELD, FONT, FONT_UI, HOTSPOTS, HOTSPOT_PULSE_SECONDS, LINES, MARA, PALETTE, UI } from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 640, top: 150, line: 34, bottom: 76 };

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

/** Wrap `value` to lines of at most `maxWidth` pixels in the current font. */
function wrapText(context, value, maxWidth) {
  const words = value.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (context.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const timeLabel = cachedLabel('');
  const bestLabel = cachedLabel('Best ');
  const puzzlesLabel = cachedLabel('');
  const fonts = new Map();

  // Painted texture: a fixed scatter of faint specks, seeded so every load
  // paints the same grain.
  const grainRandom = createRandom(20261206);
  const grain = [];
  for (let i = 0; i < 420; i += 1) {
    grain.push({
      x: grainRandom() * FIELD.width,
      y: grainRandom() * FIELD.height,
      r: 0.6 + grainRandom() * 1.6,
      light: grainRandom() > 0.5,
    });
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, font = FONT) {
    const key = `${size}|${font}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, radius) {
    context.beginPath();
    context.moveTo(x + radius, y);
    context.arcTo(x + w, y, x + w, y + h, radius);
    context.arcTo(x + w, y + h, x, y + h, radius);
    context.arcTo(x, y + h, x, y, radius);
    context.arcTo(x, y, x + w, y, radius);
    context.closePath();
  }

  function verticalGradient(top, bottom, colorTop, colorBottom) {
    const gradient = context.createLinearGradient(0, top, 0, bottom);
    gradient.addColorStop(0, colorTop);
    gradient.addColorStop(1, colorBottom);
    return gradient;
  }

  function drawStars(count, top, bottom, seed) {
    const random = createRandom(seed);
    for (let i = 0; i < count; i += 1) {
      const x = random() * FIELD.width;
      const y = top + random() * (bottom - top);
      const r = 0.8 + random() * 1.4;
      context.globalAlpha = 0.35 + random() * 0.6;
      context.fillStyle = PALETTE.star;
      context.beginPath();
      context.arc(x, y, r, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawMoon(x, y, radius) {
    context.save();
    context.shadowColor = PALETTE.moon;
    context.shadowBlur = 36;
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
    context.restore();
    context.fillStyle = 'rgba(180, 165, 120, 0.5)';
    context.beginPath();
    context.arc(x - radius * 0.3, y - radius * 0.2, radius * 0.18, 0, Math.PI * 2);
    context.arc(x + radius * 0.25, y + radius * 0.3, radius * 0.13, 0, Math.PI * 2);
    context.fill();
  }

  function drawCottage(state) {
    // Plank walls, floorboards and a warm dusk gloom.
    context.fillStyle = verticalGradient(0, 560, PALETTE.cottageWall, PALETTE.cottageWallDark);
    context.fillRect(0, 0, FIELD.width, 560);
    context.fillStyle = 'rgba(0, 0, 0, 0.18)';
    for (let y = 52; y < 560; y += 56) context.fillRect(0, y, FIELD.width, 3);
    context.fillStyle = verticalGradient(520, 720, PALETTE.cottageFloorLight, PALETTE.cottageFloor);
    context.fillRect(0, 520, FIELD.width, 200);
    context.fillStyle = 'rgba(0, 0, 0, 0.22)';
    for (let x = 80; x < FIELD.width; x += 160) context.fillRect(x, 520, 3, 200);

    drawWindow(state);
    drawFireplace(state);
    drawBookshelf();
    drawDoor(state);
    drawDesk(state);
    drawRug(state);
    drawCat(state);
  }

  function drawWindow(state) {
    const x = 316;
    const y = 96;
    const w = 168;
    const h = 208;
    context.fillStyle = PALETTE.woodDark;
    context.fillRect(x - 10, y - 10, w + 20, h + 20);
    const sky = context.createLinearGradient(0, y, 0, y + h);
    sky.addColorStop(0, PALETTE.windowDuskDeep);
    sky.addColorStop(1, PALETTE.windowDusk);
    context.fillStyle = sky;
    context.fillRect(x, y, w, h);
    context.fillStyle = PALETTE.star;
    const stars = [[340, 130], [420, 110], [392, 170], [352, 200], [452, 150], [330, 260]];
    for (const [sx, sy] of stars) {
      context.beginPath();
      context.arc(sx, sy, 2, 0, Math.PI * 2);
      context.fill();
    }
    context.save();
    context.shadowColor = PALETTE.moon;
    context.shadowBlur = 18;
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(440, 140, 18, 0, Math.PI * 2);
    context.fill();
    context.restore();
    // Rain streaks on the glass.
    context.strokeStyle = 'rgba(200, 210, 255, 0.25)';
    context.lineWidth = 1.5;
    for (let i = 0; i < 7; i += 1) {
      const rx = x + 14 + i * 22;
      context.beginPath();
      context.moveTo(rx, y + 20 + (i % 3) * 12);
      context.lineTo(rx - 6, y + 60 + (i % 3) * 12);
      context.stroke();
    }
    context.fillStyle = PALETTE.wood;
    context.fillRect(x + w / 2 - 4, y, 8, h);
    context.fillRect(x, y + h / 2 - 4, w, 8);
    context.fillStyle = 'rgba(255, 154, 60, 0.10)';
    context.fillRect(x, y, w, h);
  }

  function drawFireplace(state) {
    const x = 556;
    const y = 296;
    const w = 168;
    const h = 216;
    context.fillStyle = '#5a5148';
    roundRect(x - 14, y - 10, w + 28, h + 22, 10);
    context.fill();
    context.fillStyle = '#2a2118';
    roundRect(x + 18, y + 60, w - 36, h - 70, 8);
    context.fill();
    context.fillStyle = '#1c150f';
    context.fillRect(x + 30, y + 150, w - 60, 12);
    // Cold ashes with two last embers, still warm enough to see.
    context.fillStyle = '#3d3630';
    context.beginPath();
    context.ellipse(x + w / 2, y + h - 18, 42, 10, 0, 0, Math.PI * 2);
    context.fill();
    const flicker = 0.6 + 0.4 * Math.sin(state.time * 3);
    context.save();
    context.shadowColor = PALETTE.ember;
    context.shadowBlur = 14 * flicker;
    context.fillStyle = PALETTE.ember;
    context.beginPath();
    context.arc(x + w / 2 - 14, y + h - 20, 5 * flicker + 2, 0, Math.PI * 2);
    context.arc(x + w / 2 + 12, y + h - 18, 4 * flicker + 2, 0, Math.PI * 2);
    context.fill();
    context.restore();
    context.fillStyle = PALETTE.wood;
    context.fillRect(x - 14, y + h - 8, w + 28, 14);
  }

  function drawBookshelf() {
    const x = 1088;
    const y = 120;
    const w = 152;
    const h = 392;
    context.fillStyle = PALETTE.woodDark;
    context.fillRect(x - 8, y - 8, w + 16, h + 16);
    const books = [PALETTE.bookRed, PALETTE.bookBlue, PALETTE.bookGreen, PALETTE.brassDark, '#5a3a6e', '#6e4a2f'];
    for (let shelf = 0; shelf < 4; shelf += 1) {
      const sy = y + 16 + shelf * 92;
      context.fillStyle = '#241a12';
      context.fillRect(x, sy, w, 76);
      for (let i = 0; i < 6; i += 1) {
        const bw = 18 + ((i * 7 + shelf * 3) % 9);
        context.fillStyle = books[(i + shelf) % books.length];
        context.fillRect(x + 6 + i * 23, sy + 76 - (52 + ((i * 11) % 18)), bw, 52 + ((i * 11) % 18));
      }
      context.fillStyle = PALETTE.wood;
      context.fillRect(x, sy + 76, w, 8);
    }
  }

  function drawDoor(state) {
    const x = 96;
    const y = 168;
    const w = 148;
    const h = 344;
    context.fillStyle = PALETTE.woodDark;
    roundRect(x - 10, y - 12, w + 20, h + 12, 12);
    context.fill();
    context.fillStyle = state.flags.doorUnlocked ? PALETTE.doorGreen : PALETTE.doorGreenDark;
    roundRect(x, y, w, h, 8);
    context.fill();
    context.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    context.lineWidth = 3;
    for (let i = 1; i < 4; i += 1) {
      context.beginPath();
      context.moveTo(x, y + (h / 4) * i);
      context.lineTo(x + w, y + (h / 4) * i);
      context.stroke();
    }
    context.beginPath();
    context.moveTo(x + w / 2, y);
    context.lineTo(x + w / 2, y + h);
    context.stroke();
    // The gull-shaped keyhole, and a brass knob.
    context.fillStyle = PALETTE.brassDark;
    context.beginPath();
    context.arc(x + w / 2, y + 210, 9, 0, Math.PI * 2);
    context.fill();
    context.fillRect(x + w / 2 - 3, y + 210, 6, 14);
    context.save();
    context.shadowColor = PALETTE.brass;
    context.shadowBlur = 10;
    context.fillStyle = PALETTE.brass;
    context.beginPath();
    context.arc(x + w - 26, y + 220, 10, 0, Math.PI * 2);
    context.fill();
    context.restore();
    if (state.flags.doorUnlocked) {
      context.fillStyle = 'rgba(255, 217, 122, 0.9)';
      text('OPEN', x + w / 2, y - 22, 20, PALETTE.brass, 'center', FONT_UI);
    }
  }

  function drawDesk(state) {
    const x = 820;
    const y = 400;
    // Desk top and legs.
    context.fillStyle = PALETTE.wood;
    context.fillRect(x, y, 240, 18);
    context.fillRect(x + 10, y + 18, 16, 94);
    context.fillRect(x + 214, y + 18, 16, 94);
    // Drawer: shut, or open with the key glinting inside.
    context.fillStyle = state.flags.drawerOpen ? '#1c130c' : PALETTE.woodDark;
    context.fillRect(x + 16, y + 20, 132, 72);
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 3;
    context.strokeRect(x + 16, y + 20, 132, 72);
    if (state.flags.drawerOpen) {
      context.fillStyle = '#241a12';
      context.fillRect(x + 16, y + 92, 132, 10);
      if (!state.flags.keyTaken) {
        context.save();
        context.shadowColor = PALETTE.brass;
        context.shadowBlur = 16;
        drawKeyIcon(x + 56, y + 44, 1);
        context.restore();
      }
    } else {
      context.save();
      context.shadowColor = PALETTE.brass;
      context.shadowBlur = 6;
      context.fillStyle = PALETTE.brass;
      context.beginPath();
      context.arc(x + 82, y + 56, 7, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    // The lantern on the desk, while it is still there, standing on the top.
    if (!state.flags.lanternTaken) {
      const lx = 990;
      const ly = 352;
      context.save();
      context.shadowColor = PALETTE.fireGlow;
      context.shadowBlur = 34;
      context.fillStyle = '#ffd97a';
      context.beginPath();
      context.arc(lx, ly + 46, 16, 0, Math.PI * 2);
      context.fill();
      context.restore();
      drawLanternIcon(lx - 22, ly, 44);
    }
  }

  function drawRug(state) {
    const x = 400;
    const y = 470;
    context.fillStyle = PALETTE.rug;
    roundRect(x, y, 360, 44, 8);
    context.fill();
    context.strokeStyle = PALETTE.rugGold;
    context.lineWidth = 3;
    roundRect(x + 10, y + 8, 340, 28, 6);
    context.stroke();
    context.fillStyle = PALETTE.rugGold;
    for (let i = 0; i < 5; i += 1) {
      context.beginPath();
      context.arc(x + 50 + i * 65, y + 22, 5, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawCat(state) {
    const x = 452;
    const y = 452;
    const purr = state.flags.catPetted ? Math.sin(state.time * 6) * 2 : 0;
    context.fillStyle = PALETTE.cat;
    context.beginPath();
    context.ellipse(x + 52, y + 44 + purr, 52, 22, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(x + 92, y + 18 + purr, 20, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(x + 78, y + 4 + purr);
    context.lineTo(x + 84, y - 12 + purr);
    context.lineTo(x + 92, y + 4 + purr);
    context.closePath();
    context.moveTo(x + 96, y + 2 + purr);
    context.lineTo(x + 104, y - 12 + purr);
    context.lineTo(x + 110, y + 4 + purr);
    context.closePath();
    context.fill();
    // Tail, curled round.
    context.strokeStyle = PALETTE.catDark;
    context.lineWidth = 8;
    context.beginPath();
    context.arc(x + 12, y + 40, 18, Math.PI * 0.4, Math.PI * 1.6);
    context.stroke();
    context.fillStyle = '#1c150f';
    context.beginPath();
    context.arc(x + 98, y + 16 + purr, 2.5, 0, Math.PI * 2);
    context.fill();
    if (state.flags.catPetted) {
      text('♥', x + 96, y - 18, 22, '#ff8fa3', 'center', FONT_UI);
    }
  }

  function drawCliff(state) {
    // Night sky, moon, sea and the tower.
    context.fillStyle = verticalGradient(0, 430, PALETTE.cliffSky, PALETTE.cliffSkyDeep);
    context.fillRect(0, 0, FIELD.width, 440);
    drawStars(70, 10, 260, 777);
    drawMoon(1120, 110, 34);
    context.fillStyle = verticalGradient(400, 560, PALETTE.seaLight, PALETTE.sea);
    context.fillRect(0, 400, FIELD.width, 160);
    // Moonlight on the water.
    context.save();
    context.globalAlpha = 0.5;
    context.fillStyle = PALETTE.moon;
    for (let i = 0; i < 8; i += 1) {
      const w = 60 - i * 5;
      context.fillRect(1120 - w / 2 + Math.sin(state.time * 0.7 + i) * 8, 420 + i * 16, w, 5);
    }
    context.restore();
    context.strokeStyle = 'rgba(120, 160, 220, 0.35)';
    context.lineWidth = 2;
    for (let i = 0; i < 6; i += 1) {
      context.beginPath();
      for (let x = 0; x <= FIELD.width; x += 40) {
        const y = 430 + i * 20 + Math.sin(x * 0.02 + state.time * 1.2 + i * 2) * 4;
        if (x === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.stroke();
    }
    // The cliff the tower stands on.
    context.fillStyle = PALETTE.cliffRock;
    context.beginPath();
    context.moveTo(0, 560);
    context.lineTo(0, 430);
    context.lineTo(180, 452);
    context.lineTo(420, 430);
    context.lineTo(760, 470);
    context.lineTo(1000, 440);
    context.lineTo(1280, 480);
    context.lineTo(1280, 560);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.cliffRockLight;
    context.beginPath();
    context.moveTo(180, 452);
    context.lineTo(240, 470);
    context.lineTo(210, 520);
    context.lineTo(150, 510);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.cottageFloor;
    context.fillRect(0, 520, FIELD.width, 200);
    drawTower(state);
    drawCrate(state);
    drawGull(state);
  }

  function drawTower(state) {
    const x = 556;
    // The tapered tower.
    context.fillStyle = verticalGradient(220, 520, PALETTE.tower, PALETTE.towerDark);
    context.beginPath();
    context.moveTo(x + 24, 520);
    context.lineTo(x + 44, 220);
    context.lineTo(x + 124, 220);
    context.lineTo(x + 144, 520);
    context.closePath();
    context.fill();
    context.fillStyle = 'rgba(142, 47, 50, 0.85)';
    context.beginPath();
    context.moveTo(x + 34, 420);
    context.lineTo(x + 40, 330);
    context.lineTo(x + 128, 330);
    context.lineTo(x + 134, 420);
    context.closePath();
    context.fill();
    // Stairs door at the tower foot.
    context.fillStyle = PALETTE.woodDark;
    roundRect(x + 60, 380, 48, 140, 6);
    context.fill();
    context.fillStyle = PALETTE.brass;
    context.beginPath();
    context.arc(x + 100, 450, 5, 0, Math.PI * 2);
    context.fill();
    // The lamp room: gallery, glass, roof.
    context.fillStyle = '#2a2f3a';
    context.fillRect(x + 28, 196, 112, 26);
    const lit = state.flags.lampLit;
    const glow = lit ? 1 : state.flags.lampOiled ? 0.45 : 0.18;
    context.save();
    context.shadowColor = PALETTE.lampGlass;
    context.shadowBlur = lit ? 60 : 18;
    context.fillStyle = lit ? '#ffe9a8' : `rgba(255, 217, 122, ${glow})`;
    context.fillRect(x + 40, 96, 88, 100);
    context.restore();
    context.strokeStyle = '#1c1f28';
    context.lineWidth = 6;
    context.strokeRect(x + 40, 96, 88, 100);
    context.beginPath();
    context.moveTo(x + 84, 96);
    context.lineTo(x + 84, 196);
    context.moveTo(x + 40, 146);
    context.lineTo(x + 128, 146);
    context.stroke();
    context.fillStyle = PALETTE.towerRoof;
    context.beginPath();
    context.moveTo(x + 28, 96);
    context.lineTo(x + 84, 44);
    context.lineTo(x + 140, 96);
    context.closePath();
    context.fill();
    if (lit) drawBeam(state);
  }

  function drawBeam(state) {
    const originX = 640;
    const originY = 146;
    // The beam sweeps slowly, the way a real light turns.
    const angle = -0.12 + Math.sin(state.time * 0.25) * 0.1;
    context.save();
    context.translate(originX, originY);
    context.rotate(angle);
    const beam = context.createLinearGradient(0, 0, 640, 0);
    beam.addColorStop(0, 'rgba(255, 233, 168, 0.55)');
    beam.addColorStop(1, 'rgba(255, 233, 168, 0)');
    context.fillStyle = beam;
    context.beginPath();
    context.moveTo(0, -14);
    context.lineTo(640, -90);
    context.lineTo(640, 90);
    context.lineTo(0, 14);
    context.closePath();
    context.fill();
    context.restore();
    context.save();
    context.shadowColor = PALETTE.beam;
    context.shadowBlur = 40;
    context.fillStyle = 'rgba(255, 233, 168, 0.9)';
    context.beginPath();
    context.arc(originX, originY, 10, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawCrate(state) {
    const x = 300;
    const y = 420;
    context.fillStyle = PALETTE.wood;
    context.fillRect(x, y, 128, 92);
    context.strokeStyle = PALETTE.woodDark;
    context.lineWidth = 4;
    context.strokeRect(x, y, 128, 92);
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + 128, y + 92);
    context.moveTo(x + 128, y);
    context.lineTo(x, y + 92);
    context.stroke();
    // The oil can, while it is still sitting on the crate.
    if (!state.flags.oilTaken) {
      drawOilIcon(x - 118, y + 8, 88);
    }
  }

  function drawGull(state) {
    const x = 896;
    const y = 268;
    context.strokeStyle = PALETTE.woodDark;
    context.lineWidth = 8;
    context.beginPath();
    context.moveTo(x + 48, y + 84);
    context.lineTo(x + 48, y + 160);
    context.stroke();
    context.fillStyle = '#e8e4da';
    context.beginPath();
    context.ellipse(x + 48, y + 56, 34, 18, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(x + 74, y + 42, 12, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#e8a33d';
    context.beginPath();
    context.moveTo(x + 84, y + 40);
    context.lineTo(x + 98, y + 45);
    context.lineTo(x + 84, y + 49);
    context.closePath();
    context.fill();
    context.fillStyle = '#1c150f';
    context.beginPath();
    context.arc(x + 76, y + 40, 2.5, 0, Math.PI * 2);
    context.fill();
    // Wings, flat against the wind.
    context.strokeStyle = '#c9c4b8';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(x + 30, y + 50);
    context.quadraticCurveTo(x + 48, y + 30, x + 70, y + 48);
    context.stroke();
  }

  function drawMara(state) {
    const mara = state.mara;
    const bob = mara.walking ? Math.abs(Math.sin(mara.bob)) * 5 : 0;
    const feetY = MARA.groundY - bob;
    const x = mara.x;
    const top = feetY - MARA.height;
    const facing = mara.facing;
    // Cloak.
    context.fillStyle = PALETTE.cloak;
    context.beginPath();
    context.moveTo(x - 30, feetY);
    context.quadraticCurveTo(x - 34, top + 60, x - 16, top + 26);
    context.lineTo(x + 16, top + 26);
    context.quadraticCurveTo(x + 34, top + 60, x + 30, feetY);
    context.closePath();
    context.fill();
    context.strokeStyle = PALETTE.cloakTrim;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(x - 30, feetY - 4);
    context.lineTo(x + 30, feetY - 4);
    context.stroke();
    context.beginPath();
    context.moveTo(x - 16, top + 26);
    context.lineTo(x + 16, top + 26);
    context.stroke();
    // Head and hair.
    context.fillStyle = PALETTE.skin;
    context.beginPath();
    context.arc(x + facing * 2, top + 14, 15, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.hair;
    context.beginPath();
    context.arc(x + facing * 2, top + 8, 15, Math.PI, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(x - facing * 6, top - 2, 7, 0, Math.PI * 2);
    context.fill();
    // Her hand holds the lantern once she has taken it.
    if (state.inventory.includes('lantern')) {
      const handX = x + facing * 34;
      const handY = top + 96;
      context.save();
      context.shadowColor = PALETTE.fireGlow;
      context.shadowBlur = 26;
      context.fillStyle = '#ffd97a';
      context.beginPath();
      context.arc(handX, handY - 8, 9, 0, Math.PI * 2);
      context.fill();
      context.restore();
      drawLanternIcon(handX - 12, handY - 26, 24);
    }
    // A soft shadow under her feet.
    context.fillStyle = 'rgba(0, 0, 0, 0.35)';
    context.beginPath();
    context.ellipse(x, MARA.groundY + 4, 36, 7, 0, 0, Math.PI * 2);
    context.fill();
  }

  function drawLanternIcon(x, y, size) {
    const s = size / 44;
    context.save();
    context.translate(x, y);
    context.scale(s, s);
    context.strokeStyle = PALETTE.brassDark;
    context.lineWidth = 3;
    context.strokeRect(8, 12, 28, 26);
    context.fillStyle = 'rgba(255, 217, 122, 0.85)';
    context.fillRect(11, 15, 22, 20);
    context.fillStyle = PALETTE.brass;
    context.fillRect(6, 8, 32, 6);
    context.fillRect(6, 38, 32, 4);
    context.beginPath();
    context.arc(22, 8, 7, Math.PI, 0);
    context.stroke();
    context.restore();
  }

  function drawKeyIcon(x, y, scale) {
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);
    context.strokeStyle = PALETTE.brass;
    context.lineWidth = 4;
    context.beginPath();
    context.arc(8, 8, 7, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.moveTo(14, 8);
    context.lineTo(34, 8);
    context.moveTo(28, 8);
    context.lineTo(28, 16);
    context.moveTo(34, 8);
    context.lineTo(34, 14);
    context.stroke();
    context.restore();
  }

  function drawOilIcon(x, y, size) {
    const s = size / 88;
    context.save();
    context.translate(x, y);
    context.scale(s, s);
    context.fillStyle = '#7a7f8a';
    roundRect(10, 30, 56, 44, 8);
    context.fill();
    context.fillStyle = '#5a5f6a';
    context.fillRect(58, 18, 22, 14);
    context.beginPath();
    context.moveTo(78, 18);
    context.lineTo(88, 6);
    context.lineTo(88, 30);
    context.closePath();
    context.fill();
    context.strokeStyle = '#3d414c';
    context.lineWidth = 4;
    context.beginPath();
    context.arc(38, 30, 12, Math.PI, 0);
    context.stroke();
    context.fillStyle = PALETTE.brass;
    context.beginPath();
    context.arc(38, 52, 7, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawItemIcon(id, x, y, size) {
    if (id === 'lantern') drawLanternIcon(x, y, size);
    else if (id === 'key') drawKeyIcon(x, y, size / 44);
    else if (id === 'oil') drawOilIcon(x, y, size);
  }

  function drawHotspots(state, screen) {
    if (screen !== SCREEN_PLAY) return;
    const list = HOTSPOTS[state.scene].filter((hotspot) => {
      if (hotspot.id === 'key') return state.flags.drawerOpen && !state.flags.keyTaken;
      if (hotspot.id === 'lantern') return !state.flags.lanternTaken;
      if (hotspot.id === 'oil') return !state.flags.oilTaken;
      return true;
    });
    const pulse = 0.55 + 0.45 * Math.sin((state.time / HOTSPOT_PULSE_SECONDS) * Math.PI * 2);
    for (const hotspot of list) {
      const active = state.hover === hotspot.id || (state.focusIndex >= 0 && list[state.focusIndex] && list[state.focusIndex].id === hotspot.id);
      context.save();
      // Every usable hotspot wears a golden dashed outline; only the one under
      // the mouse or the keyboard focus carries its name tag, above the outline,
      // so the tags never collide with each other or the dialogue bar.
      context.globalAlpha = active ? 1 : 0.4 + pulse * 0.25;
      context.strokeStyle = PALETTE.hotspot;
      context.lineWidth = active ? 3.5 : 2;
      context.setLineDash([8, 6]);
      roundRect(hotspot.x, hotspot.y, hotspot.w, hotspot.h, 10);
      context.stroke();
      context.setLineDash([]);
      if (active) {
        const label = state.flags.doorUnlocked && hotspot.id === 'door' ? 'Cliff Path' : hotspot.label;
        const verb = state.selected ? `Use ${state.selected === 'key' ? 'Brass Key' : state.selected === 'oil' ? 'Oil Can' : 'Brass Lantern'} on ` : `${hotspot.verb} `;
        const tag = `${verb}${label}`;
        context.font = `600 17px ${FONT_UI}`;
        const tagWidth = context.measureText(tag).width + 24;
        const tagX = Math.max(8, Math.min(FIELD.width - tagWidth - 8, hotspot.x + hotspot.w / 2 - tagWidth / 2));
        const tagY = Math.max(8, hotspot.y - 34);
        context.globalAlpha = 0.92;
        context.fillStyle = 'rgba(12, 14, 26, 0.92)';
        roundRect(tagX, tagY, tagWidth, 26, 8);
        context.fill();
        context.strokeStyle = PALETTE.hotspot;
        context.lineWidth = 1.5;
        roundRect(tagX, tagY, tagWidth, 26, 8);
        context.stroke();
        text(tag, tagX + tagWidth / 2, tagY + 19, 17, PALETTE.hotspot, 'center', FONT_UI);
      }
      context.restore();
    }
  }

  function drawDialogue(state) {
    if (!state.dialogue) return;
    const x = 24;
    const y = UI.dialogueTop;
    const w = FIELD.width - 48;
    const h = UI.dialogueHeight;
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, w, h, 10);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(x, y, w, h, 10);
    context.stroke();
    context.font = `600 17px ${FONT_UI}`;
    context.fillStyle = PALETTE.brass;
    context.textAlign = 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(state.dialogue.speaker, x + 20, y + 28);
    context.font = `italic 21px ${FONT}`;
    context.fillStyle = PALETTE.text;
    const lines = wrapText(context, `“${state.dialogue.text}”`, w - 40);
    lines.forEach((line, index) => {
      context.fillText(line, x + 20, y + 58 + index * 26);
    });
  }

  function drawInventory(state) {
    const y = UI.inventoryTop;
    context.fillStyle = 'rgba(8, 10, 20, 0.92)';
    context.fillRect(0, y, FIELD.width, UI.inventoryHeight);
    context.fillStyle = PALETTE.panelEdge;
    context.fillRect(0, y, FIELD.width, 2);
    text('INVENTORY', UI.firstSlotX, y + 30, 15, PALETTE.muted, 'left', FONT_UI);
    state.inventory.forEach((id, index) => {
      const slotX = 150 + index * (UI.slotSize + UI.slotGap);
      const slotY = y + 10;
      const selected = state.selected === id;
      context.fillStyle = selected ? 'rgba(255, 217, 122, 0.25)' : 'rgba(255, 255, 255, 0.06)';
      roundRect(slotX, slotY, UI.slotSize, UI.slotSize, 8);
      context.fill();
      context.strokeStyle = selected ? PALETTE.selected : 'rgba(255, 255, 255, 0.25)';
      context.lineWidth = selected ? 3 : 1.5;
      roundRect(slotX, slotY, UI.slotSize, UI.slotSize, 8);
      context.stroke();
      drawItemIcon(id, slotX + 10, slotY + 10, 36);
      const name = id === 'lantern' ? 'Lantern' : id === 'key' ? 'Brass Key' : 'Oil Can';
      text(name, slotX + UI.slotSize / 2, slotY + UI.slotSize + 14, 13, selected ? PALETTE.selected : PALETTE.muted, 'center', FONT_UI);
      text(String(index + 1), slotX + UI.slotSize - 8, slotY + 16, 12, PALETTE.muted, 'right', FONT_UI);
    });
    const emptyText = state.inventory.length === 0
      ? 'Nothing yet — click the lantern, the drawer, the door…'
      : `${state.puzzlesSolved} of 6 tasks done · Tab cycles hotspots · P pauses · M mutes`;
    text(emptyText, FIELD.width - 24, y + 30, 15, PALETTE.muted, 'right', FONT_UI);
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, PANEL.width, height, 12);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(x, y, PANEL.width, height, 12);
    context.stroke();
    text(title, FIELD.width / 2, y + 78, 46, PALETTE.text, 'center');
    lines.forEach((line, index) => {
      text(line, FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    });
    text(prompt, FIELD.width / 2, y + height - 38, 22, PALETTE.brass, 'center');
  }

  function drawGrainAndVignette() {
    for (const speck of grain) {
      context.globalAlpha = speck.light ? 0.05 : 0.06;
      context.fillStyle = speck.light ? '#ffffff' : '#000000';
      context.beginPath();
      context.arc(speck.x, speck.y, speck.r, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    const vignette = context.createRadialGradient(
      FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.45,
      FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.95,
    );
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(0, 0, 0, 0.38)');
    context.fillStyle = vignette;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function formatTime(seconds) {
    const total = Math.floor(seconds);
    const minutes = Math.floor(total / 60);
    const rest = total % 60;
    return `${minutes}:${String(rest).padStart(2, '0')}`;
  }

  /** Paint one frame: the scene, the keeper, the hotspots, then the interface. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (state.scene === 'cliff') drawCliff(state);
    else drawCottage(state);
    drawHotspots(state, screen);
    drawMara(state);
    drawGrainAndVignette();
    if (screen === SCREEN_TITLE) {
      const lines = [
        'A point-and-click tale of one keeper, one storm, one light.',
        'Click a golden hotspot to walk there. Take, unlock, oil, light.',
        `Click hotspots or press Tab + Enter · 1/2/3 use the inventory · P pauses`,
      ];
      if (best > 0) lines.push(`Fastest lighting: ${formatTime(best)}`);
      drawPanel('The Lightkeeper’s Lantern', lines, 'Click or press Space to begin');
      return;
    }
    drawDialogue(state);
    drawInventory(state);
    // The scene name and the clock, top corners.
    text(state.scene === 'cliff' ? 'The Cliff — Night' : 'The Cottage — Dusk', 24, 36, 19, PALETTE.muted, 'left', FONT_UI);
    text(timeLabel(formatTime(state.elapsed)), FIELD.width - 24, 36, 19, PALETTE.text, 'right', FONT_UI);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The storm will wait for you.'], 'Press P to keep playing');
    } else if (screen === SCREEN_OVER) {
      const lines = [
        LINES.ending,
        `Lit in ${formatTime(state.elapsed)} · ${state.puzzlesSolved} of 6 tasks done`,
        best > 0 ? `Fastest lighting: ${formatTime(best)}` : '',
      ].filter((line) => line !== '');
      drawPanel('The Light Is Lit', lines, 'Press Space or click to play again');
    }
  }

  /** Convert a client (mouse) position to logical playfield coordinates. */
  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = FIELD.width / rect.width;
    const scaleY = FIELD.height / rect.height;
    const scale = Math.min(scaleX, scaleY);
    const offsetX = (rect.width - FIELD.width / scale) / 2;
    const offsetY = (rect.height - FIELD.height / scale) / 2;
    return {
      x: (clientX - rect.left - offsetX) * scale,
      y: (clientY - rect.top - offsetY) * scale,
    };
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toLogical };
}
