// Solar Dune GP track: a closed canyon loop built from road segments.
// Each segment carries its curve, height, scenery, item crates and special
// zones (shortcut riverbed, boost pads, the start/finish gantry).

export const SEG_LEN = 200;
export const ROAD_W = 2100;
export const CAM_H = 1050;
export const CAM_DEPTH = 0.84;
export const PLAYER_Z = CAM_H * CAM_DEPTH;
export const DRAW_DIST = 115;
export const MAX_SPEED = SEG_LEN * 58;
export const TOTAL_LAPS = 3;

const easeIn = (a, b, t) => a + (b - a) * t * t;
const easeInOut = (a, b, t) => a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5);

function lastY(segments) {
  return segments.length === 0 ? 0 : segments[segments.length - 1].y2;
}

function addSegment(segments, curve, y) {
  const n = segments.length;
  segments.push({
    index: n,
    curve,
    y1: lastY(segments),
    y2: y,
    sprites: [],
    crates: [],
    shortcut: false,
    boostPad: null,
    gantry: false,
    arch: false,
    sign: "",
    // projection scratch, rewritten every frame
    looped: false, fog: 0, clip: 0,
    p1: { world: { z: n * SEG_LEN }, camera: {}, screen: {} },
    p2: { world: { z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
  });
}

function addRoad(segments, enter, hold, leave, curve, y) {
  const startY = lastY(segments);
  const endY = startY + y * SEG_LEN;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++)
    addSegment(segments, easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
  for (let n = 0; n < hold; n++)
    addSegment(segments, curve, easeInOut(startY, endY, (enter + n) / total));
  for (let n = 0; n < leave; n++)
    addSegment(segments, easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
}

function addSprite(segments, index, type, offset) {
  const seg = segments[((index % segments.length) + segments.length) % segments.length];
  seg.sprites.push({ type, offset });
}

export function buildSolarDuneTrack() {
  const segments = [];
  // Start/finish straight, gentle S, first climb.
  addRoad(segments, 25, 25, 25, 0, 0);
  addRoad(segments, 30, 30, 30, 2.2, 6);
  addRoad(segments, 30, 30, 30, -3.4, -4);
  // Canyon hairpin: the drift corner.
  addRoad(segments, 35, 40, 35, -6.2, 2);
  addRoad(segments, 25, 25, 25, 1.6, 10);
  // Shortcut straight along the dry riverbed.
  addRoad(segments, 30, 45, 30, 0.6, -8);
  // Mesa esses and the big drop.
  addRoad(segments, 30, 30, 30, 4.6, 12);
  addRoad(segments, 30, 30, 30, -4.8, -14);
  addRoad(segments, 25, 35, 25, 3.0, 4);
  // Final bend back onto the start straight.
  addRoad(segments, 35, 35, 35, -2.6, -8);
  addRoad(segments, 20, 20, 20, 0, 0);

  const N = segments.length;
  const at = (i) => segments[((i % N) + N) % N];

  // Start/finish gantry just ahead of the grid, checkered line beneath it.
  at(14).gantry = true;
  
  at(13).checkered = true;
  at(14).checkered = true;

  // Shortcut zone: paved riverbed on the right shoulder, rock arch entrance.
  const shortcutStart = 455;
  for (let i = shortcutStart; i < shortcutStart + 62; i++) at(i).shortcut = true;
  at(shortcutStart - 2).arch = true;
  at(shortcutStart - 6).sign = "SHORTCUT";
  at(shortcutStart + 30).sign = "RIVERBED";

  // Boost pads on racing lines.
  for (const [i, lane] of [[120, -0.45], [205, 0.4], [300, 0], [455, -0.4], [540, 0.35]])
    at(i).boostPad = lane;

  // Item crate rows: three readable crates across the road.
  for (const i of [23, 96, 168, 248, 356, 430, 505, 575, 700, 845]) {
    for (const lane of [-0.62, 0, 0.62])
      at(i).crates.push({ offset: lane, active: true, respawn: 0 });
  }

  // Scenery: cacti, rocks, lanterns, billboards, flags, mesas.
  const kinds = ["cactus", "rock", "lantern", "cactus", "rock", "flag", "cactus", "rock"];
  for (let i = 26; i < N; i += 3) {
    const side = i % 6 === 0 ? 1 : -1;
    const type = kinds[(i * 7) % kinds.length];
    const off = side * (1.85 + ((i * 13) % 10) / 5);
    if (!(at(i).shortcut && side > 0 && off < 3.4)) addSprite(segments, i, type, off);
    if (i % 9 === 0) addSprite(segments, i + 1, "cactus", -side * 2.3);
    if (i % 15 === 0) addSprite(segments, i + 2, "flag", side * 1.4);
  }
  for (const i of [64, 196, 318, 560, 742, 888]) addSprite(segments, i, "billboard", -3.6);
  for (const i of [128, 402, 646, 820]) addSprite(segments, i, "billboard", 3.6);

  return { segments, length: N * SEG_LEN, count: N, shortcutStart };
}

export function segmentAt(track, z) {
  const i = Math.floor(z / SEG_LEN) % track.count;
  return track.segments[i < 0 ? i + track.count : i];
}

export function wrapZ(track, z) {
  return ((z % track.length) + track.length) % track.length;
}

// Shortest signed distance from a to b along the loop.
export function loopDelta(track, a, b) {
  let d = wrapZ(track, b) - wrapZ(track, a);
  if (d > track.length / 2) d -= track.length;
  if (d < -track.length / 2) d += track.length;
  return d;
}

// Minimap outline: a readable schematic loop; segment fraction maps to it.
export function buildMinimapPoints(track) {
  const pts = [];
  const M = 240;
  for (let i = 0; i < M; i++) {
    const t = (i / M) * Math.PI * 2;
    const r = 0.36 + 0.1 * Math.sin(t * 3 + 0.7) + 0.05 * Math.cos(t * 5);
    pts.push({
      x: 0.5 + Math.cos(t) * r * 1.18,
      y: 0.52 + Math.sin(t) * r * 0.92,
      i: Math.floor((i / M) * track.count),
    });
  }
  return pts;
}
