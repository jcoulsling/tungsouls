// The whole place as data. Swap this file to change the garage: nothing else hard-codes a position.
// x east, z south, metres. Level "P3".
const X = 24, Z = 18, bay = 8 / 3, bx = i => -16 + bay * (i + .5);
export const MAP = {
  name: 'P3', size: { x: X, z: Z }, h: 2.9, beam: { drop: .42, w: .5 },
  exit: { z: -9, w: 3.3, h: 2.05, ramp: 13, rise: 2.6 },            // roller shutter in the east wall
  colSize: .62,
  columns: [-16, -8, 0, 8, 16].flatMap((x, i) => [-12.6, -5.2, 5.2, 12.6].filter(z => !(x === 16 && z === 12.6)).map((z, j) => ({ x, z, tag: 'ABCDE'[i] + [1, 2, 3, 4][[-12.6, -5.2, 5.2, 12.6].indexOf(z)] }))),
  // interior walls: x0,z0,x1,z1 and optional h (default full height)
  walls: [
    { x0: -4, z0: -.13, x1: 4, z1: .13 }, { x0: -16, z0: -.13, x1: -12, z1: .13 },
    // plant room, south east: doorway in its north wall
    { x0: 15.9, z0: 11.9, x1: 16.1, z1: Z }, { x0: 15.9, z0: 11.9, x1: 18.2, z1: 12.1 }, { x0: 19.8, z0: 11.9, x1: X, z1: 12.1 },
    // lift lobby, south west: open toward the aisle
    { x0: -17.1, z0: 12.6, x1: -16.9, z1: Z },
  ],
  lintels: [{ x0: 18.2, z0: 11.9, x1: 19.8, z1: 12.1, y0: 2.15 }],
  // storage cage, north west. The gap is 0.70 m: a person fits, a twin stroller does not.
  fences: [{ x0: -17, z0: -Z, x1: -17, z1: -12 }, { x0: -24, z0: -12, x1: -20.35, z1: -12 }, { x0: -19.65, z0: -12, x1: -17, z1: -12 }],
  bays: [
    { x0: -16, x1: 16, z0: -18, z1: -13, n: 12, open: 1 }, { x0: -16, x1: 16, z0: -5, z1: 0, n: 12, open: -1 },
    { x0: -16, x1: 16, z0: 0, z1: 5, n: 12, open: 1 }, { x0: -16, x1: 13.33, z0: 13, z1: 18, n: 11, open: -1 },
  ],
  arrows: [{ x: -11, z: -9, r: -Math.PI / 2 }, { x: 6, z: -9, r: -Math.PI / 2 }, { x: 11, z: 9, r: Math.PI / 2 }, { x: -6, z: 9, r: Math.PI / 2 }, { x: 20.4, z: 0, r: 0 }, { x: -20.4, z: 0, r: Math.PI }],
  // yaw 0 = nose to -Z
  cars: [
    { id: 'mine', kind: 'wagon', x: bx(1), z: 15.35, yaw: 0, color: '#4b5257', mine: 1, dust: .35 },
    { id: 'c1', kind: 'sedan', x: bx(2), z: 2.9, yaw: Math.PI, color: '#5b1f1c', dust: .75 },
    { id: 'c2', kind: 'van', x: bx(9), z: -2.75, yaw: .02, color: '#3a3d3c', dust: .8 },
    { id: 'c3', kind: 'coupe', x: bx(10) + .1, z: 2.6, yaw: Math.PI + .03, color: '#8b8a80', dust: .95, flat: 1 },
    { id: 'c4', kind: 'sedan', x: bx(4), z: -15.4, yaw: Math.PI, color: '#2d3a3f', dust: .9 },
    { id: 'c5', kind: 'wagon', x: bx(8) - .1, z: -15.5, yaw: Math.PI - .02, color: '#6f6a5a', dust: .7 },
    { id: 'c6', kind: 'van', x: bx(7), z: 15.3, yaw: 0, color: '#77736a', dust: .85 },
  ],
  // strip lights. state: on | flicker | dead | emergency
  lights: [
    { x: -20.5, z: 14.8, r: 0, zone: 'A', s: 'on' }, { x: -20.4, z: 9, r: 0, zone: 'A', s: 'flicker' },
    { x: -12, z: 9, r: 0, zone: 'A', s: 'dead' }, { x: -4, z: 9, r: 0, zone: 'B', s: 'on' }, { x: 4, z: 9, r: 0, zone: 'B', s: 'dead' }, { x: 12, z: 9, r: 0, zone: 'C', s: 'flicker' }, { x: 20.4, z: 9, r: 1, zone: 'C', s: 'dead' },
    { x: 20, z: 15, r: 0, zone: 'C', s: 'emergency' },
    { x: -20.4, z: 0, r: 1, zone: 'D', s: 'dead' }, { x: 20.4, z: 0, r: 1, zone: 'E', s: 'on' }, { x: 8, z: 0, r: 0, zone: 'E', s: 'dead' }, { x: -8, z: 0, r: 0, zone: 'D', s: 'dead' },
    { x: -20.4, z: -9, r: 0, zone: 'D', s: 'on' }, { x: -12, z: -9, r: 0, zone: 'D', s: 'dead' }, { x: -4, z: -9, r: 0, zone: 'D', s: 'flicker' }, { x: 4, z: -9, r: 0, zone: 'E', s: 'dead' }, { x: 12, z: -9, r: 0, zone: 'E', s: 'dead' }, { x: 20.4, z: -9, r: 1, zone: 'E', s: 'emergency' },
    { x: -20.5, z: -15, r: 0, zone: 'D', s: 'flicker' },
  ],
  props: [
    { m: 'lift', x: -23.72, z: 15.2, r: Math.PI / 2 }, { m: 'vending', x: -18, z: 17.4, r: Math.PI, solid: [.55, .42, 1.9] }, { m: 'exting', x: -17.15, z: 12.9, y: .95, r: -Math.PI / 2 },
    { m: 'firedoor', x: -3.2, z: 17.95, r: Math.PI, k: 1.02 }, { m: 'exitsign', x: -3.2, z: 17.86, y: 0, r: Math.PI, k: 1.7 }, { m: 'exitsign', x: 23.62, z: -9, y: .12, r: -Math.PI / 2, k: 1.7 },
    { m: 'ticket', x: 20.6, z: -12.4, r: Math.PI / 2, solid: [.35, .35, 1.5] }, { m: 'cone', x: -10.9, z: -11.6 }, { m: 'cone', x: -9.6, z: -12.1, r: 1 }, { m: 'cone', x: 14.6, z: 5.9, tip: 1, r: 2.1 }, { m: 'cone', x: 17.4, z: -7.2, r: .5 },
    { m: 'bin', x: 13.4, z: -17.3, r: 2.9, solid: [.36, .36, 1.1] }, { m: 'bin', x: 14.2, z: -17.2, r: 3.4, solid: [.36, .36, 1.1] }, { m: 'cart', x: -22.9, z: -13.1, r: .4, solid: [.35, .5, .9] }, { m: 'bin', x: -17.8, z: -17.2, r: 3.1, solid: [.36, .36, 1.1] },
    { m: 'pipestack', x: -21.6, z: -17.1, r: 0, k: .8, solid: [1.65, .6, .7] }, { m: 'cam', x: 15.2, z: -12.2, k: .7 }, { m: 'cam', x: -15.2, z: 12.2, k: .7 },
    { m: 'meter', x: 20.4, z: 17.78, y: 1.0, r: Math.PI, k: 1.25 }, { m: 'meter', x: 21.5, z: 17.8, y: 1.05, r: Math.PI }, { m: 'meter', x: 19.3, z: 17.8, y: 1.05, r: Math.PI }, { m: 'cart', x: 22.8, z: 13.2, r: 1.2, solid: [.5, .45, .9] },
  ],
  pipes: [{ z: -11.4, x0: -23, x1: 23 }, { z: 6.7, x0: -23, x1: 23 }],
  spots: {
    start: { x: -20.4, z: 12.2, yaw: 0 }, monster: { x: 12, z: -14.6 },
    fuse: { x: -22.4, z: -15.4 }, breaker: { x: 20.4, z: 17.0 }, exit: { x: 22.5, z: -9 }, liftBtn: { x: -23, z: 15.2 }, stair: { x: -3.2, z: 17.2 },
  },
  roam: [[-20.4, 9], [-20.4, -9], [-10, -9], [0, -9], [10, -9], [20.4, -9], [20.4, 0], [20.4, 9], [10, 9], [0, 9], [-10, 9], [-20.4, 0], [6, 0], [-9, -15], [2, 15], [9, -15]],
};
