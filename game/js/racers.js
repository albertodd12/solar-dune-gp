// The eight-kart field: distinct liveries, grid slots, rival AI that follows
// racing lines, brakes for hairpins, uses items and rubber-bands gently.

import { MAX_SPEED, SEG_LEN, segmentAt, wrapZ } from "./track.js";

export const LIVERIES = [
  { name: "YOU",   body: "#ff6b35", trim: "#fff3d6", helmet: "#ffd166", number: 7 },
  { name: "MIRA",  body: "#2ce8f5", trim: "#123a5e", helmet: "#ffffff", number: 3 },
  { name: "KOBO",  body: "#7c4dff", trim: "#ffd166", helmet: "#2ce8f5", number: 9 },
  { name: "PIP",   body: "#38d977", trim: "#0d4d2b", helmet: "#fff3d6", number: 5 },
  { name: "ZARA",  body: "#ff3d7f", trim: "#ffffff", helmet: "#161326", number: 1 },
  { name: "OTTO",  body: "#ffd166", trim: "#b25b1e", helmet: "#ff6b35", number: 8 },
  { name: "NIX",   body: "#4d7cff", trim: "#dbe9ff", helmet: "#ffd166", number: 4 },
  { name: "SOL",   body: "#f2f2f2", trim: "#ff3d3d", helmet: "#ff3d3d", number: 2 },
];

// Grid: two staggered columns behind the gantry. Player starts P3.
export function createGrid() {
  const slots = [
    { ahead: 2350, lane: -0.2 }, { ahead: 2350, lane: 0.2 },
    { ahead: 1650, lane: -0.2 }, { ahead: 1650, lane: 0.2 },
    { ahead: 950,  lane: -0.2 }, { ahead: 950,  lane: 0.2 },
    { ahead: 300,  lane: -0.2 }, { ahead: 300,  lane: 0.2 },
  ];
  const order = [4, 1, 0, 2, 6, 3, 7, 5]; // livery index per slot; player slot 2
  return order.map((livery, slot) => ({
    livery,
    slot,
    z: slots[slot].ahead,
    offset: slots[slot].lane,
    speed: 0,
    progress: slots[slot].ahead,
    lap: 1,
    skill: 0.9 + ((livery * 37) % 10) / 90,
    laneBias: ((livery * 53) % 10) / 10 - 0.5,
    spin: 0,
    shield: 0,
    boost: 0,
    itemTimer: 6 + livery * 2.3,
    finishedAt: 0,
    wobble: livery * 1.7,
  }));
}

export function updateRivalAi(rival, dt, track, playerProgress, time) {
  if (rival.finishedAt) { rival.speed = Math.max(0, rival.speed - MAX_SPEED * 0.2 * dt); }
  const seg = segmentAt(track, rival.z + SEG_LEN * 6);
  const curveAhead = Math.abs(seg.curve);
  let target = MAX_SPEED * (0.86 * rival.skill);
  if (curveAhead > 4.5) target *= 0.62;
  else if (curveAhead > 3) target *= 0.76;
  else if (curveAhead > 1.8) target *= 0.9;
  // Gentle rubber-banding keeps the pack in frame and comebacks possible.
  const gap = rival.progress - playerProgress;
  if (gap > 9000) target *= 0.94;
  if (gap < -9000) target *= 1.05;
  if (rival.spin > 0) { rival.spin -= dt; target = MAX_SPEED * 0.12; }
  if (rival.boost > 0) { rival.boost -= dt; target = MAX_SPEED * 1.18; }
  if (rival.shield > 0) rival.shield -= dt;

  const accel = target > rival.speed ? MAX_SPEED * 0.34 : MAX_SPEED * 0.9;
  rival.speed += Math.sign(target - rival.speed) * Math.min(Math.abs(target - rival.speed), accel * dt);

  // Racing line: lean to the inside of the coming curve, plus personal lane.
  const line = Math.max(-0.78, Math.min(0.78, -seg.curve * 0.11 + rival.laneBias * 0.55));
  const wiggle = Math.sin(time * 0.7 + rival.wobble) * 0.06;
  rival.offset += (line + wiggle - rival.offset) * Math.min(1, dt * 1.6);

  rival.z = wrapZ(track, rival.z + rival.speed * dt);
  rival.progress += rival.speed * dt;
  rival.lap = Math.min(3, 1 + Math.floor(Math.max(0, rival.progress) / track.length));

  // Rivals occasionally fire their own boost or shield.
  rival.itemTimer -= dt;
  if (rival.itemTimer <= 0 && !rival.finishedAt) {
    rival.itemTimer = 9 + ((rival.livery * 29) % 7);
    if (rival.livery % 2 === 0) rival.boost = 1.4; else rival.shield = 4;
  }
}

export function rankRacers(racers) {
  return [...racers].sort((a, b) => b.progress - a.progress);
}

export function ordinal(n) {
  return ["1ST", "2ND", "3RD", "4TH", "5TH", "6TH", "7TH", "8TH"][n - 1] || n + "TH";
}
