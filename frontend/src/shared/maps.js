// Map metadata kept in sync with backend/server/game/maps.js.
// `preview` is a tiny 9x7 stylized grid used by the lobby map cards:
//   . = floor, # = indestructible wall, b = destructible crate

export const RANDOM_MAP_ID = 'random';

export const MAPS = [
  {
    id: 'classic',
    name: 'Green Meadows',
    description: 'Classic checkerboard stone pillars on lush grass with wooden crates.',
    theme: 'theme-classic',
    preview: [
      '.........',
      '.#.b.#.#.',
      '..b...b..',
      '.........',
      '..b...b..',
      '.#.#.b.#.',
      '.........',
    ],
  },
  {
    id: 'fortress',
    name: 'Piggy Fortress',
    description: 'A stone castle ring with four entry gates guarding a rich crate vault.',
    theme: 'theme-fortress',
    preview: [
      '.........',
      '..##.##..',
      '..#bbb#..',
      '...bbb...',
      '..#bbb#..',
      '..##.##..',
      '.........',
    ],
  },
  {
    id: 'canyon',
    name: 'Crossroads Canyon',
    description: 'Wide open cross lanes and red-rock corner mazes built for bomb-pushing brawls.',
    theme: 'theme-canyon',
    preview: [
      '.........',
      '.##...##.',
      '.#.....#.',
      '.........',
      '.#.....#.',
      '.##...##.',
      '.........',
    ],
  },
  {
    id: 'ice',
    name: 'Ice Arena',
    description: 'A wide frozen arena dotted with symmetric ice pillars for fast 2v2 and detonator duels.',
    theme: 'theme-ice',
    preview: [
      '.........',
      '..b...b..',
      '..#...#..',
      '.........',
      '..#...#..',
      '..b...b..',
      '.........',
    ],
  },
  {
    id: 'bamboo',
    name: 'Bamboo Maze',
    description: 'A fair symmetric corridor maze with tight choke points for strategic trapping.',
    theme: 'theme-bamboo',
    preview: [
      '.........',
      '..#...#..',
      '..##.##..',
      '....#....',
      '..##.##..',
      '..#...#..',
      '.........',
    ],
  },
];

export const RANDOM_MAP = {
  id: RANDOM_MAP_ID,
  name: 'Random Map',
  description: 'Surprise match — a random map is picked when the game starts.',
  theme: 'theme-random',
  random: true,
  preview: null,
};

export const MAP_OPTIONS = [...MAPS, RANDOM_MAP];
export const MAP_IDS = MAPS.map((map) => map.id);
export const SELECTABLE_MAP_IDS = [...MAP_IDS, RANDOM_MAP_ID];

const MAP_BY_ID = Object.fromEntries(MAPS.map((map) => [map.id, map]));

export function getMapMeta(mapId) {
  if (mapId === RANDOM_MAP_ID) return RANDOM_MAP;
  return MAP_BY_ID[mapId] || MAP_BY_ID.classic;
}

export function getMapThemeClass(mapIdOrTheme) {
  if (!mapIdOrTheme) return 'theme-classic';
  if (String(mapIdOrTheme).startsWith('theme-')) return mapIdOrTheme;
  return getMapMeta(mapIdOrTheme).theme;
}
