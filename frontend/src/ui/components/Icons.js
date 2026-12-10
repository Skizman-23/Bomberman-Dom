import { h } from '../../../framework/src/index.js';

function svg(size, viewBox, children, extraClass = '') {
  return h(
    'svg',
    {
      class: `ab-icon ${extraClass}`.trim(),
      width: String(size),
      height: String(size),
      viewBox,
      fill: 'none',
      xmlns: 'http://www.w3.org/2000/svg',
      'aria-hidden': 'true',
    },
    children,
  );
}

// Heart icon: state = 'full' | 'empty' | 'oneUp'
export function renderHeartIcon(state = 'full', size = 16) {
  const fill = state === 'oneUp' ? '#ec407a' : state === 'full' ? '#ef2d3b' : '#4a3222';
  const stroke = state === 'empty' ? '#6d4c37' : '#2a180d';
  const shine = state !== 'empty';
  return svg(
    size,
    '0 0 24 24',
    [
      h('path', {
        d: 'M12 21.2s-7.4-4.7-9.5-9.2C.9 8.5 3.1 4.5 7.2 4.5c2.2 0 3.8 1.2 4.8 2.6 1-1.4 2.6-2.6 4.8-2.6 4.1 0 6.3 4 4.7 7.5-2.1 4.5-9.5 9.2-9.5 9.2z',
        fill,
        stroke,
        'stroke-width': '2',
        'stroke-linejoin': 'round',
      }),
      shine
        ? h('path', {
            d: 'M7 8.4c.5-.9 1.5-1.4 2.5-1.2',
            stroke: '#ffffff',
            'stroke-width': '2',
            'stroke-linecap': 'round',
            opacity: '0.75',
          })
        : null,
      state === 'oneUp'
        ? h('path', {
            d: 'M12 9.5v5.5M9.25 12.25h5.5',
            stroke: '#ffffff',
            'stroke-width': '2.2',
            'stroke-linecap': 'round',
          })
        : null,
    ],
    `heart-svg heart-${state}`,
  );
}

// Round black cartoon bomb with glowing fuse spark
export function renderBombIcon(size = 32, extraClass = '') {
  return svg(
    size,
    '0 0 40 40',
    [
      // Fuse cord
      h('path', {
        d: 'M24 10c2-4 6-5 9-3',
        stroke: '#d7b377',
        'stroke-width': '3',
        'stroke-linecap': 'round',
      }),
      // Animated spark
      h('g', { class: 'bomb-spark' }, [
        h('circle', { cx: '33', cy: '7', r: '4.5', fill: '#ff9800' }),
        h('circle', { cx: '33', cy: '7', r: '2.4', fill: '#fff59d' }),
        h('path', {
          d: 'M33 1v2.5M33 10.5V13M27 7h2.5M36.5 7H39',
          stroke: '#ffeb3b',
          'stroke-width': '1.6',
          'stroke-linecap': 'round',
        }),
      ]),
      // Collar
      h('rect', {
        x: '16.5',
        y: '9',
        width: '9',
        height: '6',
        rx: '2',
        fill: '#546e7a',
        stroke: '#1b1b1b',
        'stroke-width': '2',
      }),
      // Bomb body
      h('circle', {
        cx: '20',
        cy: '24',
        r: '13',
        fill: '#263238',
        stroke: '#111518',
        'stroke-width': '2.4',
      }),
      // Gloss highlight
      h('ellipse', {
        cx: '15',
        cy: '19',
        rx: '4.2',
        ry: '2.6',
        transform: 'rotate(-32 15 19)',
        fill: '#78909c',
        opacity: '0.65',
      }),
      h('circle', { cx: '12.5', cy: '23.5', r: '1.3', fill: '#cfd8dc', opacity: '0.7' }),
    ],
    `bomb-svg ${extraClass}`.trim(),
  );
}

// Custom inline SVG icons for all 8 power-ups
export function renderPowerUpIcon(type, size = 24) {
  switch (type) {
    case 'bomb':
      return renderBombIcon(size);

    case 'flame':
      return svg(size, '0 0 24 24', [
        h('path', {
          d: 'M12.6 2c.3 3.4-1.8 5.2-2.2 7.2-.9-.9-1.5-2.1-1.6-3.2C6.2 8.2 5 11.2 5 14c0 4 3.1 7.2 7 7.2s7-3.2 7-7.2c0-4.9-3.2-9-6.4-12z',
          fill: '#ff5722',
          stroke: '#2a180d',
          'stroke-width': '1.8',
          'stroke-linejoin': 'round',
        }),
        h('path', {
          d: 'M12 19.2c-2 0-3.5-1.5-3.5-3.4 0-1.6 1.1-3.1 2.7-4.4.4 1.3 1.2 2 1.8 2.4.7-1.1 1.4-2 1.4-3.3 1.1 1.4 1.6 3.1 1.6 4.7 0 2.2-1.8 4-4 4z',
          fill: '#ffeb3b',
        }),
      ]);

    case 'speed':
      return svg(size, '0 0 24 24', [
        h('path', {
          d: 'M13.5 2L4.5 13h6.2l-1.2 9L19.5 10.5h-6.4L13.5 2z',
          fill: '#ffee58',
          stroke: '#2a180d',
          'stroke-width': '1.8',
          'stroke-linejoin': 'round',
        }),
        h('path', {
          d: 'M12.5 5.5L8 11.5h3.5',
          stroke: '#ffffff',
          'stroke-width': '1.5',
          'stroke-linecap': 'round',
          opacity: '0.75',
        }),
      ]);

    case 'bombPush':
      return svg(size, '0 0 24 24', [
        h('circle', {
          cx: '8.5',
          cy: '12.5',
          r: '5.5',
          fill: '#263238',
          stroke: '#111518',
          'stroke-width': '1.8',
        }),
        h('circle', { cx: '6.8', cy: '10.6', r: '1.3', fill: '#90a4ae', opacity: '0.75' }),
        h('path', {
          d: 'M15.5 12.5h6M18.5 8.5l3.5 4-3.5 4',
          stroke: '#ffffff',
          'stroke-width': '2.4',
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        }),
      ]);

    case 'bombPass':
      return svg(size, '0 0 24 24', [
        h('circle', {
          cx: '12',
          cy: '13',
          r: '6.5',
          fill: '#263238',
          stroke: '#e0f2f1',
          'stroke-width': '1.8',
          'stroke-dasharray': '3 2',
        }),
        h('path', {
          d: 'M3.5 13h17M17 9.5l3.5 3.5L17 16.5',
          stroke: '#ffffff',
          'stroke-width': '2',
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        }),
      ]);

    case 'blockPass':
      return svg(size, '0 0 24 24', [
        h('rect', {
          x: '5',
          y: '5',
          width: '14',
          height: '14',
          rx: '2.2',
          fill: '#a16438',
          stroke: '#fff3e0',
          'stroke-width': '1.8',
          'stroke-dasharray': '3 2',
        }),
        h('path', {
          d: 'M6 6l12 12M18 6L6 18',
          stroke: '#5d341a',
          'stroke-width': '1.5',
          opacity: '0.65',
        }),
        h('path', {
          d: 'M2.5 12h19M18 8.5L21.5 12 18 15.5',
          stroke: '#ffffff',
          'stroke-width': '2',
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
        }),
      ]);

    case 'detonator':
      return svg(size, '0 0 24 24', [
        h('rect', {
          x: '6',
          y: '8',
          width: '12',
          height: '13',
          rx: '3',
          fill: '#37474f',
          stroke: '#111518',
          'stroke-width': '1.8',
        }),
        h('rect', {
          x: '9.5',
          y: '3.5',
          width: '5',
          height: '4.5',
          rx: '1.2',
          fill: '#ef5350',
          stroke: '#2a180d',
          'stroke-width': '1.6',
        }),
        h('path', { d: 'M12 2v1.5M7 3l1.5 1.5M17 3l-1.5 1.5', stroke: '#ffeb3b', 'stroke-width': '1.6', 'stroke-linecap': 'round' }),
        h('circle', { cx: '12', cy: '14.5', r: '3', fill: '#ff5252', stroke: '#fff', 'stroke-width': '1.2' }),
      ]);

    case 'oneUp':
      return renderHeartIcon('oneUp', size);

    default:
      return renderBombIcon(size);
  }
}

export function renderTrophyIcon(size = 48) {
  return svg(size, '0 0 48 48', [
    h('path', {
      d: 'M14 9h20v12c0 6-4.5 10.5-10 10.5S14 27 14 21V9z',
      fill: '#ffd54f',
      stroke: '#3e2723',
      'stroke-width': '2.8',
      'stroke-linejoin': 'round',
    }),
    h('path', {
      d: 'M14 13H8c0 6.5 2.4 9.5 6.8 10M34 13h6c0 6.5-2.4 9.5-6.8 10',
      stroke: '#f59e0b',
      'stroke-width': '3',
      'stroke-linecap': 'round',
    }),
    h('path', {
      d: 'M24 31.5v6.5M16 39h16',
      stroke: '#3e2723',
      'stroke-width': '3',
      'stroke-linecap': 'round',
    }),
    h('rect', {
      x: '14',
      y: '38',
      width: '20',
      height: '5',
      rx: '2',
      fill: '#8d5524',
      stroke: '#3e2723',
      'stroke-width': '2.2',
    }),
    h('path', {
      d: 'M19 14h4v10',
      stroke: '#fff8e1',
      'stroke-width': '2.4',
      'stroke-linecap': 'round',
      opacity: '0.75',
    }),
  ]);
}

export function renderCrownIcon(size = 18) {
  return svg(size, '0 0 24 24', [
    h('path', {
      d: 'M3 18L4.5 7l5 4.5L12 5l2.5 6.5 5-4.5L21 18H3z',
      fill: '#ffd54f',
      stroke: '#3e2723',
      'stroke-width': '1.8',
      'stroke-linejoin': 'round',
    }),
    h('rect', { x: '3', y: '18', width: '18', height: '2.5', rx: '1', fill: '#f59e0b', stroke: '#3e2723', 'stroke-width': '1.5' }),
  ]);
}

export function renderGhostIcon(size = 16) {
  return svg(size, '0 0 24 24', [
    h('path', {
      d: 'M12 3a7 7 0 0 0-7 7v10l3-2 2.5 2 1.5-2 1.5 2 2.5-2 3 2V10a7 7 0 0 0-7-7z',
      fill: '#e0f7fa',
      stroke: '#263238',
      'stroke-width': '1.8',
      'stroke-linejoin': 'round',
    }),
    h('circle', { cx: '9.5', cy: '11', r: '1.3', fill: '#263238' }),
    h('circle', { cx: '14.5', cy: '11', r: '1.3', fill: '#263238' }),
  ]);
}

export function renderMuteIcon(muted = false, size = 18) {
  return svg(size, '0 0 24 24', [
    h('path', {
      d: 'M4 9.5h4l5-4.2v13.4l-5-4.2H4v-5z',
      fill: 'currentColor',
      stroke: 'currentColor',
      'stroke-width': '1.5',
      'stroke-linejoin': 'round',
    }),
    muted
      ? h('path', {
          d: 'M16.5 9l4.5 6M21 9l-4.5 6',
          stroke: '#ff5252',
          'stroke-width': '2.2',
          'stroke-linecap': 'round',
        })
      : h('path', {
          d: 'M16.5 8.5a4.8 4.8 0 0 1 0 7M19 6a8.2 8.2 0 0 1 0 12',
          stroke: 'currentColor',
          'stroke-width': '2',
          'stroke-linecap': 'round',
        }),
  ]);
}

export function renderTeamShieldIcon(team, size = 14) {
  const color = team === 'blue' ? '#1e88e5' : team === 'pigs' ? '#43a047' : '#e53935';
  return svg(size, '0 0 24 24', [
    h('path', {
      d: 'M12 2.5L4 6v5.8c0 5.1 3.4 9.1 8 10.7 4.6-1.6 8-5.6 8-10.7V6l-8-3.5z',
      fill: color,
      stroke: '#2a180d',
      'stroke-width': '2',
      'stroke-linejoin': 'round',
    }),
  ]);
}

export function renderDpadArrow(dir, size = 22) {
  const rotations = { up: 0, right: 90, down: 180, left: 270 };
  return svg(size, '0 0 24 24', [
    h('g', { transform: `rotate(${rotations[dir] || 0} 12 12)` }, [
      h('path', {
        d: 'M12 4.5l8 12.5H4L12 4.5z',
        fill: 'currentColor',
        stroke: '#2a180d',
        'stroke-width': '1.6',
        'stroke-linejoin': 'round',
      }),
    ]),
  ]);
}

// Local offline SVG fallback if a sprite PNG ever fails to load
export function renderBirdFallbackSvg(kind = 'red', size = 38) {
  const fillMap = {
    red: '#e53935',
    chuck: '#fdd835',
    bomb: '#37474f',
    blue: '#29b6f6',
    pig: '#5cb85c',
  };
  const fill = fillMap[kind] || '#e53935';

  if (kind === 'pig') {
    return svg(size, '0 0 40 40', [
      h('circle', { cx: '20', cy: '21', r: '15', fill, stroke: '#1b4d1e', 'stroke-width': '2.4' }),
      h('ellipse', { cx: '20', cy: '22', rx: '7', ry: '5', fill: '#a5d6a7', stroke: '#1b4d1e', 'stroke-width': '2' }),
      h('circle', { cx: '17.5', cy: '22', r: '1.5', fill: '#1b4d1e' }),
      h('circle', { cx: '22.5', cy: '22', r: '1.5', fill: '#1b4d1e' }),
      h('circle', { cx: '11.5', cy: '16.5', r: '3.2', fill: '#fff', stroke: '#1b4d1e', 'stroke-width': '1.5' }),
      h('circle', { cx: '28.5', cy: '16.5', r: '3.2', fill: '#fff', stroke: '#1b4d1e', 'stroke-width': '1.5' }),
      h('circle', { cx: '11.5', cy: '16.5', r: '1.4', fill: '#111' }),
      h('circle', { cx: '28.5', cy: '16.5', r: '1.4', fill: '#111' }),
    ]);
  }

  return svg(size, '0 0 40 40', [
    kind === 'chuck'
      ? h('polygon', { points: '20,4 37,34 3,34', fill, stroke: '#3e2723', 'stroke-width': '2.4', 'stroke-linejoin': 'round' })
      : h('circle', { cx: '20', cy: '21', r: '15', fill, stroke: '#2a180d', 'stroke-width': '2.4' }),
    h('circle', { cx: '15', cy: '19', r: '3.8', fill: '#fff', stroke: '#111', 'stroke-width': '1.5' }),
    h('circle', { cx: '25', cy: '19', r: '3.8', fill: '#fff', stroke: '#111', 'stroke-width': '1.5' }),
    h('circle', { cx: '15.5', cy: '19', r: '1.6', fill: '#111' }),
    h('circle', { cx: '24.5', cy: '19', r: '1.6', fill: '#111' }),
    h('path', { d: 'M10 13.5l10 3.5 10-3.5', stroke: '#111', 'stroke-width': '3', 'stroke-linecap': 'round' }),
    h('polygon', { points: '20,21 26,25 20,29 14,25', fill: '#ffb300', stroke: '#2a180d', 'stroke-width': '1.5' }),
  ]);
}

export function renderHelpIcon(size = 18) {
  return svg(size, '0 0 24 24', [
    h('circle', {
      cx: '12',
      cy: '12',
      r: '9.5',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2.4',
    }),
    h('path', {
      d: 'M9.2 9.4a2.9 2.9 0 0 1 5.6 1c0 1.8-2.2 2.4-2.5 3.8',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2.4',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    }),
    h('circle', { cx: '12', cy: '17.3', r: '1.4', fill: 'currentColor' }),
  ]);
}

export function renderFullscreenIcon(active = false, size = 18) {
  const d = active
    ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5'
    : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5';
  return svg(size, '0 0 24 24', [
    h('path', {
      d,
      stroke: 'currentColor',
      'stroke-width': '2.4',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    }),
  ]);
}

export function renderRotatePhoneIcon(size = 56) {
  return svg(size, '0 0 64 64', [
    h('rect', {
      x: '20',
      y: '10',
      width: '24',
      height: '44',
      rx: '5',
      fill: '#fff8ea',
      stroke: '#2a180d',
      'stroke-width': '3.5',
    }),
    h('rect', {
      x: '24',
      y: '16',
      width: '16',
      height: '28',
      rx: '2',
      fill: '#6ab536',
      stroke: '#2a180d',
      'stroke-width': '2',
    }),
    h('circle', { cx: '32', cy: '49', r: '2.2', fill: '#2a180d' }),
    h('path', {
      d: 'M12 36a22 22 0 0 1 10-22',
      fill: 'none',
      stroke: '#f5a600',
      'stroke-width': '3.5',
      'stroke-linecap': 'round',
    }),
    h('path', {
      d: 'M7 31l5 7 6-5',
      fill: 'none',
      stroke: '#f5a600',
      'stroke-width': '3.5',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    }),
  ]);
}

