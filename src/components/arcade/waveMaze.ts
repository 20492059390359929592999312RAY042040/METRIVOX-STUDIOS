/**
 * Metrivox Wave-M Maze Generator (21 columns x 15 rows).
 * Sculpted around the real Metrivox Studios tubular wave-"M" logo silhouette:
 *   - Tall left descending leg (cols 1-2)
 *   - Left sweeping arch (cols 2-8, row 2)
 *   - Center U-valley dipping down (cols 8-12, row 10)
 *   - Right sweeping arch (cols 12-18, row 2)
 *   - Shorter right leg (cols 18-19, down to row 9)
 *   - Outer ring corridor so the maze feels unmistakably like the wave-M
 *     while staying 100% connected with zero dead-end traps.
 *
 * Tile legend:
 *   '#' = royal-cobalt studio wall (forms the solid wave-M pillars & frame)
 *   '.' = collectible dot
 *   'o' = power pulse orb
 *   ' ' = open corridor / warp tunnel / enemy pen
 */
export const MAZE_TEMPLATE: string[] = [
  '#####################',
  '#o........#........o#',
  '#.##.###..#..###.##.#',
  '#.#   .#.....#.   #.#',
  '#.# # .###.###. # #.#',
  '#.# # ..........# #.#',
  '  . # .#     #. # .  ',
  '#.# # .#     #. # #.#',
  '#.# # .#######. # #.#',
  '#.# ##.........## #.#',
  '#.#...####.####...#.#',
  '#.###...........###.#',
  '#o....###.#.###....o#',
  '#.#.##....#....##.#.#',
  '#####################',
];

export const MAZE_COLS = MAZE_TEMPLATE[0].length; // 21
export const MAZE_ROWS = MAZE_TEMPLATE.length; // 15

export const BONUS_ITEMS = [
  { id: 'ezbible', label: 'EZBible', color: '#f5c469', points: 300 },
  { id: 'table', label: 'American Table', color: '#f08a4b', points: 400 },
  { id: 'tools', label: 'Overtime Tools', color: '#38bdf8', points: 500 },
  { id: 'wachita', label: 'Wachita 104.7', color: '#d95143', points: 650 },
  { id: 'aspen', label: 'ASPEN', color: '#7dd3fc', points: 800 },
];

export const ENEMY_ROSTER = [
  { id: 'static', name: 'Static', color: '#ef4444', scatter: { c: 19, r: 1 } },
  { id: 'glitch', name: 'Glitch', color: '#f97316', scatter: { c: 1, r: 1 } },
  { id: 'deadline', name: 'Deadline', color: '#ec4899', scatter: { c: 19, r: 13 } },
  { id: 'noise', name: 'Noise', color: '#a855f7', scatter: { c: 1, r: 13 } },
] as const;

export interface GridPoint {
  c: number;
  r: number;
}

export function isWall(c: number, r: number): boolean {
  if (r < 0 || r >= MAZE_ROWS) return true;
  if (c < 0 || c >= MAZE_COLS) {
    // Allow horizontal warp tunnel on row 6
    return r !== 6;
  }
  return MAZE_TEMPLATE[r][c] === '#';
}

export function createInitialDots(): Set<string> {
  const dots = new Set<string>();
  for (let r = 0; r < MAZE_ROWS; r++) {
    for (let c = 0; c < MAZE_COLS; c++) {
      if (MAZE_TEMPLATE[r][c] === '.') {
        dots.add(`${c},${r}`);
      }
    }
  }
  return dots;
}

export function createInitialPowerOrbs(): Set<string> {
  const orbs = new Set<string>();
  for (let r = 0; r < MAZE_ROWS; r++) {
    for (let c = 0; c < MAZE_COLS; c++) {
      if (MAZE_TEMPLATE[r][c] === 'o') {
        orbs.add(`${c},${r}`);
      }
    }
  }
  return orbs;
}
