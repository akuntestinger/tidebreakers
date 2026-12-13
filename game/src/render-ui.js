// UI rendering: objective banner, initiative ribbon, unit panel, damage preview, overlays.

import {
  BOARD_X, BOARD_Y, COLORS, COMBO_HINTS, FOOTER_Y, GRID_COLS, GRID_ROWS, PANEL_WIDTH,
  PANEL_X, RIBBON_Y, STATUS_INFO, TERRAIN, TILE_SIZE, VIEW_HEIGHT, VIEW_WIDTH,
} from './config.js';
import { currentUnit, livingHusks, terrainAt, unitById } from './state.js';
import { ABILITIES } from './abilities.js';
import { drawHealthBar, drawUnitShape, shortHuskName } from './render-units.js';
import { unitStatsLine } from './units.js';

const FONT = '"Segoe UI", system-ui, sans-serif';

function text(ctx, value, x, y, size, color = COLORS.ink, align = 'left', weight = 700) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
  ctx.restore();
}

// Shrink-to-fit: reduce font size until the string fits maxWidth (no overflow).
function fitText(ctx, value, x, y, maxWidth, size, color = COLORS.ink, align = 'left', weight = 700) {
  let fitted = size;
  ctx.save();
  ctx.font = `${weight} ${fitted}px ${FONT}`;
  while (fitted > 10 && ctx.measureText(value).width > maxWidth) {
    fitted -= 1;
    ctx.font = `${weight} ${fitted}px ${FONT}`;
  }
  ctx.restore();
  text(ctx, value, x, y, fitted, color, align, weight);
  return fitted;
}

function panelBox(ctx, x, y, w, h, fill = COLORS.panel) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawObjectiveBanner(ctx, state) {
  ctx.save();
  ctx.fillStyle = '#0d1b26';
  ctx.fillRect(0, 0, VIEW_WIDTH, RIBBON_Y - 4);
  text(ctx, '🌊 TIDEBREAKERS', 16, 27, 27, COLORS.amber, 'left', 900);
  text(ctx, 'Hold the Broken Causeway', 16, 47, 13.5, COLORS.muted, 'left', 600);
  const objective = `⚔ DEFEAT ALL HUSKS · Map ${state.mapIndex + 1}/3 · Turn ${state.round}`;
  ctx.font = `900 25px ${FONT}`;
  const width = ctx.measureText(objective).width + 44;
  const x = (VIEW_WIDTH - width) / 2 + 60;
  ctx.fillStyle = '#7c2d20';
  ctx.strokeStyle = COLORS.amber;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, 6, width, 42, 10);
  ctx.fill();
  ctx.stroke();
  text(ctx, objective, x + width / 2, 28, 25, '#ffffff', 'center', 900);
  const husks = livingHusks(state).length;
  text(ctx, `${state.mapDef.name}`, VIEW_WIDTH - 16, 18, 19, COLORS.ink, 'right', 800);
  text(ctx, `Husks left: ${husks}`, VIEW_WIDTH - 16, 41, 17, '#ff9d94', 'right', 800);
  ctx.restore();
}

export function drawInitiativeRibbon(ctx, state) {
  panelBox(ctx, 8, RIBBON_Y, VIEW_WIDTH - 16, 60, '#101e2a');
  text(ctx, 'TURN', 20, RIBBON_Y + 19, 15, COLORS.amber, 'left', 900);
  text(ctx, 'ORDER', 20, RIBBON_Y + 39, 15, COLORS.amber, 'left', 900);
  text(ctx, '▶', 84, RIBBON_Y + 30, 20, COLORS.amber, 'center', 900);
  const ids = state.order.filter((id) => unitById(state, id)?.alive);
  const startX = 104;
  const available = VIEW_WIDTH - startX - 16;
  const chipW = Math.min(88, available / Math.max(1, ids.length));
  ids.forEach((id, i) => {
    const unit = unitById(state, id);
    const x = startX + i * chipW;
    const isCurrent = state.order[state.orderIndex] === id;
    const acted = state.order.indexOf(id) < state.orderIndex;
    ctx.save();
    if (acted) ctx.globalAlpha = 0.42;
    ctx.fillStyle = unit.team === 'crew' ? '#173a3a' : '#3a1e1e';
    ctx.strokeStyle = isCurrent ? COLORS.amber : unit.team === 'crew' ? COLORS.crewRing : COLORS.huskRing;
    ctx.lineWidth = isCurrent ? 4 : 2;
    ctx.beginPath();
    ctx.roundRect(x + 2, RIBBON_Y + 5, chipW - 5, 50, 9);
    ctx.fill();
    ctx.stroke();
    drawUnitShape(ctx, unit, x + chipW / 2 - 2, RIBBON_Y + 24, 0.52, state.time);
    const label = unit.team === 'crew' ? unit.name : shortHuskName(unit);
    text(ctx, label, x + chipW / 2 - 2, RIBBON_Y + 46, 12, '#ffffff', 'center', 800);
    drawHealthBar(ctx, unit, x + 7, RIBBON_Y + 50, chipW - 18);
    if (acted) text(ctx, '✓', x + chipW - 13, RIBBON_Y + 14, 17, COLORS.good, 'center', 900);
    if (isCurrent) {
      ctx.fillStyle = COLORS.amber;
      ctx.beginPath();
      ctx.roundRect(x + chipW / 2 - 20, RIBBON_Y - 3, 40, 15, 6);
      ctx.fill();
      text(ctx, 'NOW', x + chipW / 2, RIBBON_Y + 4.5, 11.5, '#231600', 'center', 900);
    }
    ctx.restore();
  });
}

export function panelButtons(state) {
  const buttons = [];
  const unit = unitById(state, state.selectedId) || currentUnit(state);
  if (unit && unit.team === 'crew') {
    unit.abilities.forEach((abilityId, i) => {
      buttons.push({
        id: `ability:${abilityId}`, abilityId,
        x: PANEL_X + 14, y: 300 + i * 50, w: PANEL_WIDTH - 28, h: 44,
      });
    });
  }
  buttons.push({ id: 'endturn', x: PANEL_X + 14, y: 452, w: 196, h: 46 });
  buttons.push({ id: 'help', x: PANEL_X + 222, y: 452, w: 88, h: 46 });
  buttons.push({ id: 'mute', x: PANEL_X + 322, y: 452, w: 92, h: 46 });
  return buttons;
}

export function overlayButton(state) {
  if (state.phase === 'title') return { id: 'start', x: VIEW_WIDTH / 2 - 200, y: 560, w: 400, h: 64 };
  if (state.phase === 'victory' || state.phase === 'defeat') {
    return { id: 'again', x: VIEW_WIDTH / 2 - 160, y: 548, w: 320, h: 62 };
  }
  if (state.phase === 'mapclear') return { id: 'nextmap', x: VIEW_WIDTH / 2 - 170, y: 520, w: 340, h: 62 };
  return null;
}

function drawButton(ctx, button, label, options = {}) {
  ctx.save();
  ctx.fillStyle = options.active ? '#7c4a12' : options.primary ? '#1e7a5e' : '#22364a';
  ctx.strokeStyle = options.active ? COLORS.amber : options.primary ? COLORS.crewRing : COLORS.panelEdge;
  ctx.lineWidth = options.active ? 3.5 : 2;
  if (options.disabled) ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.roundRect(button.x, button.y, button.w, button.h, 10);
  ctx.fill();
  ctx.stroke();
  fitText(ctx, label, button.x + button.w / 2, button.y + button.h / 2,
    button.w - 28, options.size || 19, '#ffffff', 'center', 850);
  ctx.restore();
}

export function drawUnitPanel(ctx, state, ui) {
  panelBox(ctx, PANEL_X, BOARD_Y, PANEL_WIDTH, GRID_ROWS * TILE_SIZE);
  const unit = unitById(state, state.selectedId) || currentUnit(state);
  const current = currentUnit(state);
  if (!unit) return;
  ctx.save();
  ctx.fillStyle = unit.team === 'crew' ? '#173a3a' : '#3a1e1e';
  ctx.strokeStyle = unit.team === 'crew' ? COLORS.crewRing : COLORS.huskRing;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(PANEL_X + 12, BOARD_Y + 10, PANEL_WIDTH - 24, 112, 12);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  drawUnitShape(ctx, unit, PANEL_X + 58, BOARD_Y + 58, 1.25, state.time);
  const nameLabel = unit.team === 'crew' ? unit.name : unit.name;
  fitText(ctx, nameLabel, PANEL_X + 112, BOARD_Y + 30, PANEL_WIDTH - 128, 27, '#ffffff', 'left', 900);
  fitText(ctx, unit.role, PANEL_X + 112, BOARD_Y + 56, PANEL_WIDTH - 128, 17, COLORS.amber, 'left', 700);
  fitText(ctx, unitStatsLine(unit), PANEL_X + 112, BOARD_Y + 80, PANEL_WIDTH - 128, 17.5, COLORS.ink, 'left', 750);
  const statusText = Object.entries(unit.status)
    .filter(([, turns]) => turns > 0)
    .map(([status]) => `${STATUS_INFO[status].icon} ${STATUS_INFO[status].label}`)
    .join('  ');
  const turnText = current && current.id === unit.id
    ? (unit.team === 'crew' ? '▶ YOUR MOVE — move + act, any order' : '▶ HUSK TURN')
    : statusText || unit.blurb;
  fitText(ctx, turnText, PANEL_X + 16, BOARD_Y + 108, PANEL_WIDTH - 32, 16.5,
    current && current.id === unit.id ? COLORS.good : COLORS.muted, 'left', 700);
  if (statusText && current && current.id === unit.id) {
    text(ctx, statusText, PANEL_X + PANEL_WIDTH - 16, BOARD_Y + 30, 16, '#7ce7ff', 'right', 800);
  }

  const buttons = panelButtons(state);
  if (unit.team === 'crew') {
    text(ctx, 'ABILITIES  (keys 1–3)', PANEL_X + 16, 282, 17, COLORS.amber, 'left', 900);
    for (const button of buttons.filter((b) => b.abilityId)) {
      const def = ABILITIES[button.abilityId];
      const isCurrentUnit = current && current.id === unit.id;
      const spent = isCurrentUnit && unit.hasActed;
      drawButton(ctx, button, `${def.icon} ${def.name}`, {
        active: state.abilityMode === button.abilityId && isCurrentUnit,
        disabled: !isCurrentUnit || spent,
        size: 20,
      });
      const keyIndex = unit.abilities.indexOf(button.abilityId) + 1;
      text(ctx, `${keyIndex}`, button.x + 20, button.y + button.h / 2, 16, COLORS.muted, 'center', 800);
    }
  } else {
    text(ctx, 'HUSK ABILITIES', PANEL_X + 16, 282, 17, '#ff9d94', 'left', 900);
    unit.abilities.forEach((abilityId, i) => {
      const def = ABILITIES[abilityId];
      panelBox(ctx, PANEL_X + 14, 300 + i * 50, PANEL_WIDTH - 28, 44, '#2a1c22');
      fitText(ctx, `${def.icon} ${def.name} — ${def.blurb}`, PANEL_X + 26, 322 + i * 50, PANEL_WIDTH - 52, 16, COLORS.ink, 'left', 650);
    });
    if (ui.threatUnit && ui.threatUnit.id === unit.id) {
      text(ctx, `⚠ Threat: ${unit.damage} dmg · range ${unit.rangeMax} · move ${unit.move}`,
        PANEL_X + 16, 420, 18, '#ffb27a', 'left', 850);
    }
  }
  for (const button of buttons.filter((b) => !b.abilityId)) {
    const label = button.id === 'endturn' ? '⏭ End Turn (Space)'
      : button.id === 'help' ? 'H Help' : state.muted ? '🔇 Muted' : '🔊 Sound';
    drawButton(ctx, button, label, {
      primary: button.id === 'endturn',
      disabled: button.id === 'endturn' && !(current && current.team === 'crew'),
      size: button.id === 'endturn' ? 19 : 17,
    });
  }
  drawPreviewPanel(ctx, state, ui);
  drawCombatLog(ctx, state);
}

export function drawPreviewPanel(ctx, state, ui) {
  const x = PANEL_X + 12;
  const y = 508;
  const w = PANEL_WIDTH - 24;
  const preview = state.preview;
  if (!preview) {
    panelBox(ctx, x, y, w, 104, '#12242f');
    text(ctx, 'COMBOS WIN FIGHTS', x + 14, y + 20, 17, COLORS.amber, 'left', 900);
    COMBO_HINTS.forEach((hint, i) => {
      text(ctx, hint, x + 14, y + 45 + i * 17, 15.5, COLORS.ink, 'left', 650);
    });
    return;
  }
  panelBox(ctx, x, y, w, 104, '#2e1a12');
  ctx.save();
  ctx.strokeStyle = COLORS.amber;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 104, 12);
  ctx.stroke();
  ctx.restore();
  fitText(ctx, preview.title, x + 14, y + 19, w - 28, 19, '#ffffff', 'left', 900);
  const dmg = preview.damageLow === preview.damageHigh
    ? `DMG ${preview.damageLow}` : `DMG ${preview.damageLow}–${preview.damageHigh}`;
  text(ctx, dmg, x + 14, y + 48, 25, '#ffe27a', 'left', 900);
  text(ctx, `HIT ${preview.hitChance}%`, x + w - 14, y + 48, 27,
    preview.hitChance >= 80 ? COLORS.good : preview.hitChance >= 55 ? COLORS.amber : COLORS.bad,
    'right', 900);
  const breakdown = preview.breakdownLines.map((line) => line.label).join('  ');
  fitText(ctx, breakdown, x + 14, y + 72, w - 28, 16.5, COLORS.ink, 'left', 700);
  const extra = preview.comboLines[0] || preview.statusLine
    || (preview.critChance ? `Crit ${preview.critChance}% ×1.5` : '');
  if (extra) fitText(ctx, extra, x + 14, y + 93, w - 160, 16.5, '#7ce7ff', 'left', 800);
  if (preview.counter) {
    text(ctx, `⚠ Counter ${preview.counter.damage}`, x + w - 14, y + 93, 16, '#ff9d94', 'right', 800);
  }
}

export function drawCombatLog(ctx, state) {
  const x = PANEL_X + 12;
  const y = 622;
  panelBox(ctx, x, y, PANEL_WIDTH - 24, 84, '#0e1a24');
  text(ctx, 'COMBAT LOG', x + 14, y + 15, 14, COLORS.muted, 'left', 900);
  const lines = state.log.slice(-3);
  lines.forEach((line, i) => {
    fitText(ctx, truncate(line, 52), x + 14, y + 36 + i * 17, PANEL_WIDTH - 52, 15.5, COLORS.ink, 'left', 600);
  });
}

function truncate(value, max) {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

export function drawFooter(ctx, state, ui) {
  panelBox(ctx, 8, FOOTER_Y, VIEW_WIDTH - 16, VIEW_HEIGHT - FOOTER_Y - 8, '#101e2a');
  text(ctx, 'Click unit · Tab next · 1–3 abilities · Space end turn · H help · M mute · R restart',
    18, FOOTER_Y + 20, 17, COLORS.ink, 'left', 700);
  const hoverTerrain = state.hover ? terrainAt(state, state.hover.x, state.hover.y) : null;
  const legend = hoverTerrain
    ? `${TERRAIN[hoverTerrain].name}: ${TERRAIN[hoverTerrain].blurb}`
    : '▲ high +10% · 🛡 reef cover −30% · ~ shallows soak/drown · 🛢 oil burns';
  text(ctx, legend, 18, FOOTER_Y + 48, 16, COLORS.muted, 'left', 600);
  if (ui.threatUnit) {
    text(ctx, `⚠ Threat: ${ui.threatUnit.name} ${ui.threatUnit.damage} dmg · range ${ui.threatUnit.rangeMax}`,
      VIEW_WIDTH - 18, FOOTER_Y + 20, 17, '#ffb27a', 'right', 850);
  }
  text(ctx, `Combos landed: ${state.stats.combos} · Accuracy ${accuracyText(state)}`,
    VIEW_WIDTH - 18, FOOTER_Y + 48, 16, COLORS.muted, 'right', 650);
}

export function accuracyText(state) {
  if (state.stats.shots === 0) return '—';
  return `${Math.round((state.stats.hits / state.stats.shots) * 100)}%`;
}

export function drawTurnBanner(ctx, state) {
  if (!state.banner || state.time > state.bannerUntil) return;
  const remaining = state.bannerUntil - state.time;
  const alpha = remaining > 1.6 ? 1 : Math.min(1, remaining * 2, (1.6 - remaining) * 4 + 0.2);
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.font = `900 40px ${FONT}`;
  const width = ctx.measureText(state.banner).width + 64;
  const x = BOARD_X + (GRID_COLS * TILE_SIZE - width) / 2;
  ctx.fillStyle = 'rgba(13,27,38,0.92)';
  ctx.strokeStyle = COLORS.amber;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, BOARD_Y + 14, width, 58, 14);
  ctx.fill();
  ctx.stroke();
  text(ctx, state.banner, x + width / 2, BOARD_Y + 44, 40, '#ffffff', 'center', 900);
  ctx.restore();
}

export function drawThreatTooltip(ctx, state, ui) {
  if (!ui.threatUnit || !state.hover) return;
  const unit = ui.threatUnit;
  const label = `⚠ Threat: ${unit.damage} dmg · range ${unit.rangeMax} · move ${unit.move}`;
  ctx.save();
  ctx.font = `800 17px ${FONT}`;
  const width = ctx.measureText(label).width + 28;
  const x = BOARD_X + 8;
  const y = BOARD_Y + GRID_ROWS * TILE_SIZE - 44;
  ctx.fillStyle = 'rgba(46,20,14,0.95)';
  ctx.strokeStyle = '#ff8a3d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, width, 36, 9);
  ctx.fill();
  ctx.stroke();
  text(ctx, label, x + width / 2, y + 19, 17, '#ffd9c2', 'center', 800);
  ctx.restore();
}

export function drawEndOverlay(ctx, state) {
  if (!['victory', 'defeat', 'mapclear', 'title'].includes(state.phase)) return;
  ctx.save();
  ctx.fillStyle = state.phase === 'title' ? 'rgba(6,24,34,0.88)' : 'rgba(6,18,26,0.72)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  const cardW = 680;
  const cardX = (VIEW_WIDTH - cardW) / 2;
  panelBox(ctx, cardX, 120, cardW, 540, '#12222f');
  ctx.strokeStyle = COLORS.amber;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(cardX, 120, cardW, 540, 16);
  ctx.stroke();
  if (state.phase === 'title') {
    fitText(ctx, '🌊 TIDEBREAKERS', VIEW_WIDTH / 2, 205, cardW - 48, 62, COLORS.amber, 'center', 900);
    fitText(ctx, 'Hold the Broken Causeway', VIEW_WIDTH / 2, 255, cardW - 48, 30, '#ffffff', 'center', 800);
    const lines = [
      'A storm drowned the causeway — and the tide brought back Husks.',
      'Lead 5 lighthouse crew across 3 maps and relight the beacon.',
      '',
      '⚔ Interleaved initiative — every unit acts in ribbon order',
      '💧→⚡ Soak then Shock · Oil then Ignite · Shove to drown',
      '◎ Mark for crits · reef cover, high ground and oil change every plan',
      '',
      'Mouse + keyboard · H help · defeat every Husk per map',
    ];
    lines.forEach((line, i) => {
      fitText(ctx, line, VIEW_WIDTH / 2, 315 + i * 30, cardW - 56, 20, COLORS.ink, 'center', 650);
    });
  } else {
    const victory = state.phase === 'victory';
    const mapclear = state.phase === 'mapclear';
    const title = victory ? '🔆 BEACON RELIT — VICTORY!'
      : mapclear ? `✓ ${state.mapDef.name.toUpperCase()} CLEARED!`
        : '🌊 THE TIDE TAKES THE CAUSEWAY';
    fitText(ctx, title, VIEW_WIDTH / 2, 215, cardW - 48, victory ? 46 : 42,
      victory || mapclear ? COLORS.amber : '#ff9d94', 'center', 900);
    const subtitle = victory
      ? 'The Drowned Captain sinks. The lighthouse burns bright again.'
      : mapclear
        ? 'The crew rests, fully healed, and pushes on.'
        : 'Every crew member is down. The beacon goes dark… this time.';
    fitText(ctx, subtitle, VIEW_WIDTH / 2, 262, cardW - 48, 21, COLORS.ink, 'center', 650);
    const crewStanding = state.units.filter((u) => u.team === 'crew' && u.alive).length;
    const stats = [
      ['Maps cleared', victory ? '3 / 3' : `${state.mapIndex + (mapclear ? 1 : 0)} / 3`],
      ['Rounds fought', `${state.stats.roundsTotal + state.round}`],
      ['Crew standing', `${crewStanding} / 5`],
      ['Combos landed', `${state.stats.combos}`],
      ['Husks sunk', `${state.stats.kills}`],
      ['Accuracy', accuracyText(state)],
    ];
    stats.forEach(([label, value], i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = cardX + 40 + col * 208;
      const y = 340 + row * 92;
      panelBox(ctx, x, y, 184, 76, '#0e1a24');
      text(ctx, value, x + 92, y + 28, 32, '#ffffff', 'center', 900);
      text(ctx, label, x + 92, y + 58, 16, COLORS.muted, 'center', 700);
    });
  }
  const button = overlayButton(state);
  if (button) {
    const label = button.id === 'start' ? '▶  START — MAP 1: THE BROKEN SPAN'
      : button.id === 'nextmap' ? `▶  NEXT MAP (${state.mapIndex + 2} OF 3)` : '↻  PLAY AGAIN';
    drawButton(ctx, button, label, { primary: true, size: 23 });
  }
  ctx.restore();
}

export function drawHelpOverlay(ctx, state) {
  if (!state.showHelp) return;
  ctx.save();
  ctx.fillStyle = 'rgba(6,18,26,0.82)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  panelBox(ctx, 240, 90, 800, 620, '#12222f');
  fitText(ctx, 'HOW TO PLAY — TIDEBREAKERS', VIEW_WIDTH / 2, 140, 740, 34, COLORS.amber, 'center', 900);
  const lines = [
    'Goal: defeat every Husk on each of the 3 causeway maps.',
    'Turn order: units act one by one in the initiative ribbon (top).',
    'On your unit\'s turn: move once + act once, in any order.',
    '',
    'Mouse: click a blue tile to move · hover a Husk for the damage preview',
    '        click the Husk again to confirm · right-click / Esc cancels',
    'Keys:  Arrows/WASD cursor · Enter confirm · Tab inspect crew',
    '        1–3 abilities · Space end turn · H help · M mute · R restart map',
    '',
    'Combos: 💧 Soak → ⚡ Shock chains · 🛢 Oil → 🔥 Ignite',
    '           Shove/Pull into shallows = drown · ◎ Mark = 50% crits',
    'Terrain: ▲ high ground +10% hit · reef cover −30% · shallows soak',
    'Hover any Husk to see its threat zone (orange brackets).',
    '',
    'Press H or Esc to close.',
  ];
  lines.forEach((line, i) => {
    fitText(ctx, line, 300, 195 + i * 31, 740, 20, COLORS.ink, 'left', 650);
  });
  ctx.restore();
}
