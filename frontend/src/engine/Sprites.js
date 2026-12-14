import { h } from '../../framework/src/index.js';

export const PLAYER_PALETTES = [
  { primary: '#ff2a5f', dark: '#9e1036', light: '#ff7a9c', visor: '#00f0ff', name: 'crimson' },
  { primary: '#00f0ff', dark: '#007887', light: '#9ef9ff', visor: '#ffb800', name: 'cyan' },
  { primary: '#00e676', dark: '#057a42', light: '#8affc4', visor: '#00f0ff', name: 'emerald' },
  { primary: '#ffb800', dark: '#946100', light: '#ffe082', visor: '#ff2a5f', name: 'amber' },
];

let cachedDefs = null;
let cachedWall = null;
let cachedBlock = null;
let cachedBomb = null;
const cachedPlayers = new Map();
const cachedExplosions = new Map();
const cachedPowerUps = new Map();
const cachedHearts = new Map();

export function arenaDefsVNode() {
  if (cachedDefs) return cachedDefs;

  cachedDefs = h('svg', {
    key: 'arena-defs',
    class: 'arena-defs',
    'aria-hidden': 'true',
    width: '0',
    height: '0',
  }, [
    h('defs', {}, [
      h('linearGradient', { id: 'wall-metal', x1: '0%', y1: '0%', x2: '100%', y2: '100%' }, [
        h('stop', { offset: '0%', 'stop-color': '#354056' }),
        h('stop', { offset: '50%', 'stop-color': '#232b3b' }),
        h('stop', { offset: '100%', 'stop-color': '#151a24' }),
      ]),
      h('linearGradient', { id: 'wall-plate', x1: '0%', y1: '0%', x2: '0%', y2: '100%' }, [
        h('stop', { offset: '0%', 'stop-color': '#2d374b' }),
        h('stop', { offset: '100%', 'stop-color': '#1b2230' }),
      ]),
      h('linearGradient', { id: 'crate-wood', x1: '0%', y1: '0%', x2: '100%', y2: '100%' }, [
        h('stop', { offset: '0%', 'stop-color': '#d88b4e' }),
        h('stop', { offset: '55%', 'stop-color': '#a85f30' }),
        h('stop', { offset: '100%', 'stop-color': '#6e3a1a' }),
      ]),
      h('linearGradient', { id: 'crate-inner', x1: '0%', y1: '0%', x2: '0%', y2: '100%' }, [
        h('stop', { offset: '0%', 'stop-color': '#b86c3b' }),
        h('stop', { offset: '100%', 'stop-color': '#7f4320' }),
      ]),
      h('radialGradient', { id: 'bomb-sphere', cx: '35%', cy: '30%', r: '68%' }, [
        h('stop', { offset: '0%', 'stop-color': '#4c5870' }),
        h('stop', { offset: '38%', 'stop-color': '#1d2433' }),
        h('stop', { offset: '82%', 'stop-color': '#0d1018' }),
        h('stop', { offset: '100%', 'stop-color': '#07090e' }),
      ]),
      h('radialGradient', { id: 'blast-core', cx: '50%', cy: '50%', r: '50%' }, [
        h('stop', { offset: '0%', 'stop-color': '#ffffff' }),
        h('stop', { offset: '32%', 'stop-color': '#ffe885' }),
        h('stop', { offset: '65%', 'stop-color': '#ffb800' }),
        h('stop', { offset: '90%', 'stop-color': '#ff2a5f' }),
        h('stop', { offset: '100%', 'stop-color': '#ff2a5f', 'stop-opacity': '0' }),
      ]),
      h('linearGradient', { id: 'blast-beam-h', x1: '0%', y1: '0%', x2: '0%', y2: '100%' }, [
        h('stop', { offset: '0%', 'stop-color': '#ff2a5f', 'stop-opacity': '0' }),
        h('stop', { offset: '18%', 'stop-color': '#ff2a5f', 'stop-opacity': '0.92' }),
        h('stop', { offset: '38%', 'stop-color': '#ffb800' }),
        h('stop', { offset: '50%', 'stop-color': '#ffffff' }),
        h('stop', { offset: '62%', 'stop-color': '#ffb800' }),
        h('stop', { offset: '82%', 'stop-color': '#ff2a5f', 'stop-opacity': '0.92' }),
        h('stop', { offset: '100%', 'stop-color': '#ff2a5f', 'stop-opacity': '0' }),
      ]),
      h('linearGradient', { id: 'blast-beam-v', x1: '0%', y1: '0%', x2: '100%', y2: '0%' }, [
        h('stop', { offset: '0%', 'stop-color': '#ff2a5f', 'stop-opacity': '0' }),
        h('stop', { offset: '18%', 'stop-color': '#ff2a5f', 'stop-opacity': '0.92' }),
        h('stop', { offset: '38%', 'stop-color': '#ffb800' }),
        h('stop', { offset: '50%', 'stop-color': '#ffffff' }),
        h('stop', { offset: '62%', 'stop-color': '#ffb800' }),
        h('stop', { offset: '82%', 'stop-color': '#ff2a5f', 'stop-opacity': '0.92' }),
        h('stop', { offset: '100%', 'stop-color': '#ff2a5f', 'stop-opacity': '0' }),
      ]),
      h('linearGradient', { id: 'pu-bg-bomb', x1: '0%', y1: '0%', x2: '100%', y2: '100%' }, [
        h('stop', { offset: '0%', 'stop-color': '#362709' }),
        h('stop', { offset: '100%', 'stop-color': '#18130a' }),
      ]),
      h('linearGradient', { id: 'pu-bg-flame', x1: '0%', y1: '0%', x2: '100%', y2: '100%' }, [
        h('stop', { offset: '0%', 'stop-color': '#3a0d1c' }),
        h('stop', { offset: '100%', 'stop-color': '#190b12' }),
      ]),
      h('linearGradient', { id: 'pu-bg-speed', x1: '0%', y1: '0%', x2: '100%', y2: '100%' }, [
        h('stop', { offset: '0%', 'stop-color': '#092f3b' }),
        h('stop', { offset: '100%', 'stop-color': '#0b1620' }),
      ]),
    ]),
  ]);

  return cachedDefs;
}

export function wallTileSvg() {
  if (cachedWall) return cachedWall;

  cachedWall = h('svg', {
    class: 'sprite sprite-wall',
    viewBox: '0 0 50 50',
    'aria-hidden': 'true',
  }, [
    h('rect', { x: '1.5', y: '1.5', width: '47', height: '47', rx: '6', fill: 'url(#wall-metal)', stroke: '#4a5772', 'stroke-width': '1.5' }),
    h('path', { d: 'M3 46.5 L46.5 46.5 L46.5 3', fill: 'none', stroke: '#0b0e14', 'stroke-width': '2', 'stroke-linecap': 'round' }),
    h('rect', { x: '8', y: '8', width: '34', height: '34', rx: '3.5', fill: 'url(#wall-plate)', stroke: '#3c4962', 'stroke-width': '1' }),
    h('path', { d: 'M9 9.5 H41', stroke: 'rgba(255,255,255,0.22)', 'stroke-width': '1.2', 'stroke-linecap': 'round' }),
    h('line', { x1: '14', y1: '25', x2: '36', y2: '25', stroke: '#121722', 'stroke-width': '1.5' }),
    h('circle', { cx: '11.5', cy: '11.5', r: '1.6', fill: '#5b6b8a' }),
    h('circle', { cx: '38.5', cy: '11.5', r: '1.6', fill: '#5b6b8a' }),
    h('circle', { cx: '11.5', cy: '38.5', r: '1.6', fill: '#404c63' }),
    h('circle', { cx: '38.5', cy: '38.5', r: '1.6', fill: '#404c63' }),
  ]);

  return cachedWall;
}

export function blockTileSvg() {
  if (cachedBlock) return cachedBlock;

  cachedBlock = h('svg', {
    class: 'sprite sprite-block',
    viewBox: '0 0 50 50',
    'aria-hidden': 'true',
  }, [
    h('rect', { x: '2', y: '2', width: '46', height: '46', rx: '6', fill: 'url(#crate-wood)', stroke: '#e8a268', 'stroke-width': '1.5' }),
    h('rect', { x: '7.5', y: '7.5', width: '35', height: '35', rx: '2.5', fill: 'url(#crate-inner)', stroke: '#5c2f14', 'stroke-width': '1.5' }),
    h('path', { d: 'M8 19 H42 M8 31 H42', stroke: 'rgba(65, 30, 10, 0.55)', 'stroke-width': '1.4' }),
    h('path', { d: 'M9 40 L40 9', stroke: '#d88b4e', 'stroke-width': '4.5', 'stroke-linecap': 'round' }),
    h('path', { d: 'M9 40 L40 9', stroke: 'rgba(255, 224, 185, 0.25)', 'stroke-width': '1.2', 'stroke-linecap': 'round' }),
    h('path', { d: 'M4 4 H45', stroke: 'rgba(255, 232, 200, 0.32)', 'stroke-width': '1.4', 'stroke-linecap': 'round' }),
    h('path', { d: 'M4 46.5 H46.5 V4', fill: 'none', stroke: 'rgba(28, 12, 4, 0.55)', 'stroke-width': '1.8', 'stroke-linecap': 'round' }),
  ]);

  return cachedBlock;
}

export function playerSpriteSvg(colorIndex = 0) {
  const idx = colorIndex % PLAYER_PALETTES.length;
  if (cachedPlayers.has(idx)) return cachedPlayers.get(idx);

  const pal = PLAYER_PALETTES[idx];
  const sprite = h('svg', {
    class: 'sprite sprite-player',
    viewBox: '0 0 40 44',
    'aria-hidden': 'true',
  }, [
    h('ellipse', { class: 'p-shadow', cx: '20', cy: '41', rx: '10', ry: '2.6', fill: 'rgba(0, 0, 0, 0.5)' }),
    h('g', { class: 'p-body' }, [
      h('g', { class: 'p-feet' }, [
        h('rect', { class: 'p-foot p-foot-l', x: '11.5', y: '34', width: '6.5', height: '6.5', rx: '3', fill: pal.dark, stroke: '#0b0e14', 'stroke-width': '1.4' }),
        h('rect', { class: 'p-foot p-foot-r', x: '22', y: '34', width: '6.5', height: '6.5', rx: '3', fill: pal.dark, stroke: '#0b0e14', 'stroke-width': '1.4' }),
      ]),
      h('g', { class: 'p-torso-group' }, [
        h('rect', { x: '11', y: '23.5', width: '18', height: '13', rx: '6', fill: pal.primary, stroke: '#0b0e14', 'stroke-width': '1.5' }),
        h('rect', { x: '12', y: '29.5', width: '16', height: '3', rx: '1.5', fill: '#111622' }),
        h('rect', { x: '17.5', y: '29', width: '5', height: '4', rx: '1.2', fill: pal.visor }),
        h('circle', { class: 'p-hand p-hand-l', cx: '9.5', cy: '29.5', r: '3.2', fill: pal.light, stroke: '#0b0e14', 'stroke-width': '1.3' }),
        h('circle', { class: 'p-hand p-hand-r', cx: '30.5', cy: '29.5', r: '3.2', fill: pal.light, stroke: '#0b0e14', 'stroke-width': '1.3' }),
      ]),
      h('g', { class: 'p-backpack' }, [
        h('rect', { x: '13', y: '21', width: '14', height: '11', rx: '3.5', fill: '#1d2433', stroke: '#0b0e14', 'stroke-width': '1.3' }),
        h('rect', { x: '15.5', y: '23', width: '9', height: '3', rx: '1', fill: pal.visor, opacity: '0.85' }),
      ]),
      h('g', { class: 'p-head' }, [
        h('line', { x1: '20', y1: '8.5', x2: '20', y2: '3.5', stroke: '#cfd8e8', 'stroke-width': '2', 'stroke-linecap': 'round' }),
        h('circle', { class: 'p-beacon', cx: '20', cy: '3', r: '2.6', fill: pal.visor, stroke: '#0b0e14', 'stroke-width': '1' }),
        h('rect', { x: '7.5', y: '8', width: '25', height: '18.5', rx: '9.2', fill: pal.primary, stroke: '#0b0e14', 'stroke-width': '1.6' }),
        h('path', { d: 'M12 11.2 C15 9.4, 25 9.4, 28 11.2', fill: 'none', stroke: 'rgba(255,255,255,0.48)', 'stroke-width': '1.6', 'stroke-linecap': 'round' }),
        h('g', { class: 'p-visor-group' }, [
          h('rect', { class: 'p-faceplate', x: '10.5', y: '13', width: '19', height: '10', rx: '5', fill: '#0b0f18', stroke: pal.dark, 'stroke-width': '1.1' }),
          h('rect', { class: 'p-eye p-eye-l', x: '13.5', y: '15.8', width: '4.2', height: '4.4', rx: '1.8', fill: pal.visor }),
          h('rect', { class: 'p-eye p-eye-r', x: '22.3', y: '15.8', width: '4.2', height: '4.4', rx: '1.8', fill: pal.visor }),
          h('circle', { class: 'p-eye-glint', cx: '14.8', cy: '17', r: '0.9', fill: '#ffffff' }),
          h('circle', { class: 'p-eye-glint', cx: '23.6', cy: '17', r: '0.9', fill: '#ffffff' }),
        ]),
      ]),
    ]),
  ]);

  cachedPlayers.set(idx, sprite);
  return sprite;
}

export function bombSpriteSvg() {
  if (cachedBomb) return cachedBomb;

  cachedBomb = h('svg', {
    class: 'sprite sprite-bomb',
    viewBox: '0 0 50 50',
    'aria-hidden': 'true',
  }, [
    h('ellipse', { class: 'b-shadow', cx: '25', cy: '43.5', rx: '13', ry: '3.2', fill: 'rgba(0, 0, 0, 0.55)' }),
    h('g', { class: 'b-shell' }, [
      h('path', { d: 'M27 14 C28 9.5, 32 9, 36.5 9.5', fill: 'none', stroke: '#9aa7bf', 'stroke-width': '2.4', 'stroke-linecap': 'round' }),
      h('rect', { x: '20.5', y: '11.5', width: '9', height: '5', rx: '2', fill: '#354056', stroke: '#0c0f17', 'stroke-width': '1.2' }),
      h('circle', { cx: '25', cy: '28', r: '14.5', fill: 'url(#bomb-sphere)', stroke: '#3c4861', 'stroke-width': '1.3' }),
      h('path', { d: 'M16.5 21.5 A10 10 0 0 1 25 16.5', fill: 'none', stroke: 'rgba(255, 255, 255, 0.42)', 'stroke-width': '2', 'stroke-linecap': 'round' }),
      h('circle', { class: 'b-core', cx: '25', cy: '28', r: '4.4', fill: '#ff2a5f', stroke: '#10060c', 'stroke-width': '1' }),
      h('circle', { class: 'b-core-hot', cx: '25', cy: '28', r: '1.8', fill: '#ffdbe5' }),
    ]),
    h('g', { class: 'b-spark' }, [
      h('polygon', {
        points: '37,3 38.6,7.4 43,9 38.6,10.6 37,15 35.4,10.6 31,9 35.4,7.4',
        fill: '#ffb800',
      }),
      h('circle', { cx: '37', cy: '9', r: '2.1', fill: '#ffffff' }),
    ]),
  ]);

  return cachedBomb;
}

export function explosionSpriteSvg(kind = 'center') {
  if (cachedExplosions.has(kind)) return cachedExplosions.get(kind);

  let children;
  if (kind === 'center') {
    children = [
      h('circle', { cx: '25', cy: '25', r: '23', fill: 'url(#blast-core)' }),
      h('polygon', {
        points: '25,2 31,17 48,25 31,33 25,48 19,33 2,25 19,17',
        fill: '#ffb800',
        opacity: '0.85',
      }),
      h('polygon', {
        points: '25,8 29,20 42,25 29,30 25,42 21,30 8,25 21,20',
        fill: '#ffffff',
        opacity: '0.92',
      }),
      h('circle', { cx: '25', cy: '25', r: '9', fill: '#ffffff' }),
    ];
  } else if (kind === 'arm-h') {
    children = [
      h('rect', { x: '0', y: '4', width: '50', height: '42', fill: 'url(#blast-beam-h)' }),
      h('rect', { x: '0', y: '18', width: '50', height: '14', fill: '#fff8dc', opacity: '0.88' }),
    ];
  } else if (kind === 'arm-v') {
    children = [
      h('rect', { x: '4', y: '0', width: '42', height: '50', fill: 'url(#blast-beam-v)' }),
      h('rect', { x: '18', y: '0', width: '14', height: '50', fill: '#fff8dc', opacity: '0.88' }),
    ];
  } else {
    const rotations = {
      'tip-right': '0 25 25',
      'tip-down': '90 25 25',
      'tip-left': '180 25 25',
      'tip-up': '270 25 25',
    };
    children = [
      h('g', { transform: `rotate(${rotations[kind] || '0 25 25'})` }, [
        h('path', {
          d: 'M0,5 L32,8 Q48,14 48,25 Q48,36 32,42 L0,45 Z',
          fill: 'url(#blast-beam-h)',
        }),
        h('path', {
          d: 'M0,18 L28,19.5 Q40,22 40,25 Q40,28 28,30.5 L0,32 Z',
          fill: '#fff8dc',
          opacity: '0.9',
        }),
      ]),
    ];
  }

  const sprite = h('svg', {
    class: `sprite sprite-explosion sprite-explosion-${kind}`,
    viewBox: '0 0 50 50',
    'aria-hidden': 'true',
  }, children);

  cachedExplosions.set(kind, sprite);
  return sprite;
}

export function powerUpSpriteSvg(type = 'bomb') {
  if (cachedPowerUps.has(type)) return cachedPowerUps.get(type);

  const themes = {
    bomb: { stroke: '#ffb800', bg: 'url(#pu-bg-bomb)', glow: 'rgba(255, 184, 0, 0.32)' },
    flame: { stroke: '#ff2a5f', bg: 'url(#pu-bg-flame)', glow: 'rgba(255, 42, 95, 0.35)' },
    speed: { stroke: '#00f0ff', bg: 'url(#pu-bg-speed)', glow: 'rgba(0, 240, 255, 0.32)' },
  };
  const t = themes[type] || themes.bomb;

  let glyph;
  if (type === 'bomb') {
    glyph = [
      h('path', { d: 'M26 16 C27 13, 29.5 12.5, 32 13', fill: 'none', stroke: '#ffe082', 'stroke-width': '1.8', 'stroke-linecap': 'round' }),
      h('circle', { cx: '32.5', cy: '13', r: '1.8', fill: '#ffffff' }),
      h('circle', { cx: '24', cy: '27', r: '8.2', fill: '#ffb800', stroke: '#120d04', 'stroke-width': '1.2' }),
      h('path', { d: 'M21 27 H27 M24 24 V30', stroke: '#120d04', 'stroke-width': '2.2', 'stroke-linecap': 'round' }),
    ];
  } else if (type === 'flame') {
    glyph = [
      h('path', {
        d: 'M25 13 C28 18, 33 21.5, 33 27.5 C33 32.5, 29.4 36, 25 36 C20.6 36, 17 32.5, 17 27.5 C17 23.5, 19.5 20.5, 21.5 18.5 C21.5 21.5, 23 22.5, 24 22.5 C23 19, 24 15.5, 25 13 Z',
        fill: '#ff2a5f',
        stroke: '#ff9ebb',
        'stroke-width': '1.2',
      }),
      h('path', {
        d: 'M25 22 C27 24.5, 28.8 26.5, 28.8 29.5 C28.8 32, 27.1 33.8, 25 33.8 C22.9 33.8, 21.2 32, 21.2 29.5 C21.2 27.2, 23 24.8, 25 22 Z',
        fill: '#ffb800',
      }),
    ];
  } else {
    glyph = [
      h('polygon', {
        points: '27.5,13 17.5,26.5 24,26.5 21.5,37 32.5,23 25.8,23',
        fill: '#00f0ff',
        stroke: '#ffffff',
        'stroke-width': '1.1',
        'stroke-linejoin': 'round',
      }),
    ];
  }

  const sprite = h('svg', {
    class: `sprite sprite-powerup sprite-powerup-${type}`,
    viewBox: '0 0 50 50',
    'aria-hidden': 'true',
  }, [
    h('polygon', {
      points: '25,4 43,14.5 43,35.5 25,46 7,35.5 7,14.5',
      fill: t.bg,
      stroke: t.stroke,
      'stroke-width': '2',
      'stroke-linejoin': 'round',
    }),
    h('polygon', {
      points: '25,8.5 39,16.5 39,33.5 25,41.5 11,33.5 11,16.5',
      fill: 'none',
      stroke: t.glow,
      'stroke-width': '1.2',
    }),
    ...glyph,
  ]);

  cachedPowerUps.set(type, sprite);
  return sprite;
}

export function heartSvg(filled = true) {
  if (cachedHearts.has(filled)) return cachedHearts.get(filled);

  const icon = h('svg', {
    class: `hud-heart${filled ? ' is-filled' : ' is-empty'}`,
    viewBox: '0 0 20 18',
    'aria-hidden': 'true',
  }, [
    h('path', {
      d: 'M10 16.4 L8.6 15.1 C3.8 10.8 1 8.2 1 5 C1 2.4 3 0.5 5.6 0.5 C7.1 0.5 8.6 1.2 10 2.5 C11.4 1.2 12.9 0.5 14.4 0.5 C17 0.5 19 2.4 19 5 C19 8.2 16.2 10.8 11.4 15.1 Z',
      fill: filled ? '#ff2a5f' : 'rgba(255, 255, 255, 0.08)',
      stroke: filled ? '#ff85a3' : 'rgba(148, 180, 235, 0.28)',
      'stroke-width': '1.3',
    }),
  ]);

  cachedHearts.set(filled, icon);
  return icon;
}

export function chatIconSvg() {
  return h('svg', {
    class: 'ui-icon',
    viewBox: '0 0 20 20',
    'aria-hidden': 'true',
  }, [
    h('path', {
      d: 'M3 4.5 C3 3.4 3.9 2.5 5 2.5 H15 C16.1 2.5 17 3.4 17 4.5 V12 C17 13.1 16.1 14 15 14 H8 L4 17.2 V14 H5 C3.9 14 3 13.1 3 12 Z',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '1.7',
      'stroke-linejoin': 'round',
    }),
    h('line', { x1: '6.5', y1: '7', x2: '13.5', y2: '7', stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linecap': 'round' }),
    h('line', { x1: '6.5', y1: '10', x2: '11', y2: '10', stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linecap': 'round' }),
  ]);
}

export function leaveIconSvg() {
  return h('svg', {
    class: 'ui-icon',
    viewBox: '0 0 20 20',
    'aria-hidden': 'true',
  }, [
    h('path', {
      d: 'M9 3 H4.5 C3.7 3 3 3.7 3 4.5 V15.5 C3 16.3 3.7 17 4.5 17 H9',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '1.7',
      'stroke-linecap': 'round',
    }),
    h('path', {
      d: 'M12.5 6.5 L16.5 10 L12.5 13.5 M7.5 10 H16',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '1.7',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    }),
  ]);
}

export function bombBtnSvg() {
  return h('svg', {
    class: 'bomb-btn-svg',
    viewBox: '0 0 28 28',
    'aria-hidden': 'true',
  }, [
    h('path', { d: 'M15.5 7.5 C16.2 5, 18.5 4.8, 21 5', fill: 'none', stroke: '#fff3e0', 'stroke-width': '1.8', 'stroke-linecap': 'round' }),
    h('circle', { cx: '21.5', cy: '5', r: '1.6', fill: '#ffb800' }),
    h('rect', { x: '11.5', y: '6.5', width: '5', height: '2.8', rx: '1', fill: '#2a1218' }),
    h('circle', { cx: '14', cy: '16.5', r: '8', fill: '#161b26', stroke: '#fff3e0', 'stroke-width': '1.4' }),
    h('circle', { cx: '14', cy: '16.5', r: '2.5', fill: '#ff2a5f' }),
  ]);
}

export function gameOverIconSvg(variant = 'lose') {
  if (variant === 'win') {
    return h('svg', { class: 'game-over-svg', viewBox: '0 0 40 40', 'aria-hidden': 'true' }, [
      h('path', { d: 'M12 8 H28 V17 C28 22.5 24.5 26 20 26 C15.5 26 12 22.5 12 17 Z', fill: '#ffb800', stroke: '#fff2c2', 'stroke-width': '1.6' }),
      h('path', { d: 'M12 11 H7.5 C7.5 16.5 9.5 19 12 19 M28 11 H32.5 C32.5 16.5 30.5 19 28 19', fill: 'none', stroke: '#ffb800', 'stroke-width': '2', 'stroke-linecap': 'round' }),
      h('rect', { x: '18', y: '26', width: '4', height: '5', fill: '#ffb800' }),
      h('rect', { x: '13', y: '31', width: '14', height: '3.5', rx: '1.5', fill: '#ffe082' }),
    ]);
  }
  return h('svg', { class: 'game-over-svg', viewBox: '0 0 40 40', 'aria-hidden': 'true' }, [
    h('polygon', {
      points: '20,4 24.5,14 35,10 28,19.5 37,25 26,27.5 28,37 20,30.5 12,37 14,27.5 3,25 12,19.5 5,10 15.5,14',
      fill: '#ff2a5f',
      stroke: '#ffb800',
      'stroke-width': '1.5',
      'stroke-linejoin': 'round',
    }),
    h('circle', { cx: '20', cy: '21', r: '5', fill: '#ffffff' }),
  ]);
}
