// Solar Dune GP — race loop, player physics, collisions, item use,
// screenshot staging (?shot=grid|drift|comeback|finish) and rendering.

import {
  SEG_LEN, ROAD_W, CAM_H, CAM_DEPTH, PLAYER_Z, DRAW_DIST, MAX_SPEED, TOTAL_LAPS,
  buildSolarDuneTrack, buildMinimapPoints, segmentAt, wrapZ, loopDelta,
} from "./track.js";
import { createGrid, updateRivalAi, rankRacers, LIVERIES } from "./racers.js";
import { ITEMS, grantComebackItem, spinKartOnce, updateProjectiles } from "./items.js";
import { createDriftState, updateDriftCharge, DRIFT_SPARK_COLORS } from "./drift-boost.js";
import { drawKartFromBehind, drawItemCrate, drawComet, drawOilSlick } from "./render-karts.js";
import { drawSkyAndMesas, drawRoadSegment, drawScenery, drawGantry, drawShortcutArch, drawRoadSign } from "./render-world.js";
import { drawRaceHud, drawCountdown, drawTitleCard, drawResults, drawConfetti } from "./hud.js";
import { createAudio } from "./audio.js";
import { createInput } from "./input.js";

const W = 1280, H = 720;
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const audio = createAudio();
const track = buildSolarDuneTrack();
// Paint grid slots on the start straight.
for (const [seg, lane] of [[4, -0.42], [4, 0.42], [7, -0.42], [7, 0.42], [10, -0.42], [10, 0.42]])
  track.segments[seg].gridSlot = lane;

const params = new URLSearchParams(location.search);
const shot = params.get("shot");
if (shot) document.body.classList.add("shot");

let state;
function resetRace() {
  const racers = createGrid();
  const player = racers.find((r) => r.livery === 0);
  state = {
    phase: "title", // title | countdown | racing | paused | finished
    racers, player,
    position: 0,               // camera z
    playerX: player.offset,
    speed: 0,
    item: null,
    boostT: 0, spinT: 0, immuneT: 0, shieldT: 0,
    drift: createDriftState(),
    projectiles: [], slicks: [], particles: [],
    toast: "", toastT: 0,
    time: 0, lapStart: 0, bestLap: 0, lastLap: 0,
    countdownT: 0, countStep: -1,
    skyOffset: 0, hillOffset: 0,
    minimap: buildMinimapPoints(track),
    track,
    shake: 0,
    seed: 1234567,
  };
  player.immune = 0;
  for (const seg of track.segments) for (const c of seg.crates) { c.active = true; c.respawn = 0; }
  return state;
}
resetRace();

function rand() {
  state.seed = (state.seed * 1103515245 + 12345) & 0x7fffffff;
  return state.seed / 0x7fffffff;
}

function playerProgress() {
  return state.player.progress;
}
function currentPosition() {
  return rankRacers(state.racers).findIndex((r) => r.livery === 0) + 1;
}
function toast(msg, t = 1.7) { state.toast = msg; state.toastT = t; }

function startRace() {
  audio.unlock();
  if (state.phase === "finished") resetRace();
  if (state.phase === "title" || state.phase === "finished") {
    state.phase = "countdown";
    state.countdownT = 3.6;
    state.countStep = -1;
  } else if (state.phase === "paused") {
    state.phase = "racing";
  }
}

function useItem() {
  audio.unlock();
  if (state.phase !== "racing" || !state.item || state.spinT > 0) return;
  const item = state.item;
  state.item = null;
  const p = state.player;
  if (item === "sunburst") {
    state.boostT = Math.max(state.boostT, 2.0);
    toast("☀ SUNBURST BOOST!");
    audio.boost();
  } else if (item === "shield") {
    state.shieldT = 7;
    p.shield = 7;
    toast("✿ CACTUS SHIELD UP!");
    audio.pickup();
  } else if (item === "slick") {
    state.slicks.push({
      z: wrapZ(track, state.position + PLAYER_Z - 500),
      offset: state.playerX,
      progress: p.progress - 500,
      life: 25, owner: p,
    });
    toast("● OIL SLICK DROPPED!");
  } else if (item === "comet") {
    const ranked = rankRacers(state.racers);
    const myIdx = ranked.findIndex((r) => r.livery === 0);
    const target = ranked[Math.max(0, myIdx - 1)] || ranked[0];
    state.projectiles.push({
      z: wrapZ(track, state.position + PLAYER_Z + 400),
      offset: state.playerX,
      progress: p.progress + 400,
      speed: MAX_SPEED * 1.45,
      life: 6, target,
    });
    toast("★ COMET AWAY!");
    audio.boost();
  }
}

const input = createInput(canvas, {
  onItem: useItem,
  onStart: startRace,
  onPause() {
    if (state.phase === "racing") state.phase = "paused";
    else if (state.phase === "paused") state.phase = "racing";
  },
  onRestart() { resetRace(); startRace(); },
  onMute() { audio.setMuted(!audio.muted); syncSoundButton(); },
  onCanvasPress(e) {
    audio.unlock();
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) * (W / r.width);
    const y = (e.clientY - r.top) * (H / r.height);
    if (state.phase === "title" && x > W / 2 - 220 && x < W / 2 + 220 && y > H - 200 && y < H - 96) startRace();
    else if (state.phase === "racing" && y < 120 && x > W / 2 - 180 && x < W / 2 + 180) useItem();
  },
});

function syncSoundButton() {
  document.getElementById("btn-sound").textContent = audio.muted ? "🔇 MUTED" : "🔊 SOUND";
}
document.getElementById("btn-start").addEventListener("click", () => { resetRace(); startRace(); });
document.getElementById("btn-item").addEventListener("click", useItem);
document.getElementById("btn-pause").addEventListener("click", () => {
  if (state.phase === "racing") state.phase = "paused";
  else if (state.phase === "paused") state.phase = "racing";
});
document.getElementById("btn-sound").addEventListener("click", () => { audio.unlock(); audio.setMuted(!audio.muted); syncSoundButton(); });

function spawnParticles(x, y, color, n, spread = 3) {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x, y,
      vx: (rand() - 0.5) * 260 * spread / 3,
      vy: -rand() * 190 - 30,
      life: 0.45 + rand() * 0.4,
      color, size: 3 + rand() * 6,
    });
  }
}

function updatePlayer(dt) {
  const p = state.player;
  const playerSeg = segmentAt(track, state.position + PLAYER_Z);
  const speedRatio = state.speed / MAX_SPEED;
  const dx = dt * 2.1 * Math.min(1, speedRatio + 0.25);
  const startX = state.playerX;

  let steer = 0;
  if (input.left) steer -= 1;
  if (input.right) steer += 1;
  if (input.mouseDown && Math.abs(input.mouseSteer) > 0.12) steer = input.mouseSteer;
  state.steer = steer;

  // Drift charge / release
  const earned = updateDriftCharge(state.drift, input, speedRatio, dt);
  if (earned > 0) {
    state.boostT = Math.max(state.boostT, earned);
    toast("⚡ DRIFT BOOST!");
    audio.boost();
  }
  const driftFactor = state.drift.drifting ? 1.55 : 1;
  state.playerX += steer * dx * driftFactor;
  // Centrifugal push on curves
  state.playerX -= dx * speedRatio * playerSeg.curve * 0.24;
  state.playerX = Math.max(-1.9, Math.min(1.9, state.playerX));

  const onRoad = Math.abs(state.playerX) <= 1;
  const onShortcut = playerSeg.shortcut && state.playerX > 1.0 && state.playerX < 1.95;
  if (onShortcut && !state.wasShortcut) toast("➡ RIVERBED SHORTCUT!", 1.4);
  state.wasShortcut = onShortcut;

  let maxSpeed = MAX_SPEED;
  if (state.boostT > 0) { state.boostT -= dt; maxSpeed = MAX_SPEED * 1.32; }
  if (!onRoad && !onShortcut) maxSpeed = Math.min(maxSpeed, MAX_SPEED * 0.42);
  if (state.spinT > 0) { state.spinT -= dt; maxSpeed = MAX_SPEED * 0.14; }
  if (state.immuneT > 0) state.immuneT -= dt;
  if (state.shieldT > 0) { state.shieldT -= dt; p.shield = state.shieldT; }

  if (input.up || state.phase === "racing" && !input.down && state.autoDrive) {
    state.speed += MAX_SPEED * 0.62 * dt * (state.boostT > 0 ? 1.7 : 1);
  } else if (input.down) {
    state.speed -= MAX_SPEED * 0.95 * dt;
  } else {
    state.speed -= MAX_SPEED * 0.16 * dt;
  }
  if (state.speed > maxSpeed) state.speed = Math.max(maxSpeed, state.speed - MAX_SPEED * 0.85 * dt);
  state.speed = Math.max(0, Math.min(MAX_SPEED * 1.35, state.speed));

  // Boost pads
  if (playerSeg.boostPad !== null && Math.abs(state.playerX - playerSeg.boostPad) < 0.34 && state.speed > MAX_SPEED * 0.3) {
    if (state.boostT < 0.7) { toast("⚡ BOOST PAD!"); audio.boost(); }
    state.boostT = Math.max(state.boostT, 0.9);
  }

  // Item crates
  for (const crate of playerSeg.crates) {
    if (crate.active && Math.abs(state.playerX - crate.offset) < 0.3) {
      crate.active = false;
      crate.respawn = 9;
      if (!state.item) {
        state.item = grantComebackItem(currentPosition(), rand());
        toast(`${ITEMS[state.item].icon} ${ITEMS[state.item].name}!`);
        audio.pickup();
      }
    }
  }
  for (const seg of track.segments) for (const crate of seg.crates) {
    if (!crate.active) { crate.respawn -= dt; if (crate.respawn <= 0) crate.active = true; }
  }

  // Rival contact: bump, don't pass through
  for (const r of state.racers) {
    if (r.livery === 0) continue;
    const dz = r.progress - p.progress;
    if (Math.abs(dz) < 340 && Math.abs(r.offset - state.playerX) < 0.34) {
      if (dz > 0 && state.speed > r.speed) state.speed = Math.max(r.speed * 0.92, state.speed - MAX_SPEED * 0.5 * dt * 8);
      state.playerX += (state.playerX < r.offset ? -1 : 1) * dt * 1.1;
      state.shake = Math.max(state.shake, 0.14);
    }
  }
  // Oil slicks dropped by rivals (player's own are safe)
  for (const s of state.slicks) {
    if (s.owner === p) continue;
    if (Math.abs(p.progress - s.progress) < 260 && Math.abs(state.playerX - s.offset) < 0.3) {
      const fake = { shield: state.shieldT, spin: state.spinT, immune: state.immuneT };
      const res = spinKartOnce(fake);
      state.shieldT = fake.shield;
      if (res === "spun") { state.spinT = fake.spin; state.immuneT = fake.immune; toast("● OIL SLICK — YOU SPIN!"); audio.spin(); }
      s.life = 0;
    }
  }

  const prevProgress = p.progress;
  state.position = wrapZ(track, state.position + state.speed * dt);
  p.z = wrapZ(track, state.position + PLAYER_Z);
  p.offset = state.playerX;
  p.speed = state.speed;
  p.progress += state.speed * dt;

  // Lap crossing: progress passes a multiple of track length (+gantry offset)
  const lapLine = (lap) => lap * track.length + 14 * SEG_LEN;
  if (prevProgress < lapLine(p.lap) && p.progress >= lapLine(p.lap) && p.lap <= TOTAL_LAPS) {
    const lapTime = state.time - state.lapStart;
    state.lapStart = state.time;
    if (p.lap >= 1 && lapTime > 5) {
      state.lastLap = lapTime;
      if (!state.bestLap || lapTime < state.bestLap) state.bestLap = lapTime;
    }
    p.lap += 1;
    if (p.lap === TOTAL_LAPS) toast("🏁 FINAL LAP!", 2);
    else if (p.lap > TOTAL_LAPS) finishRace();
    else toast(`LAP ${p.lap} / 3`, 1.6);
    audio.count(true);
  }

  state.skyOffset += playerSeg.curve * speedRatio * dt * 90;
  state.hillOffset += playerSeg.curve * speedRatio * dt * 260;
  if (state.shake > 0) state.shake -= dt;
  void startX;
}

function finishRace() {
  state.phase = "finished";
  state.player.finishedAt = state.time;
  for (const r of state.racers) if (!r.finishedAt && r.progress >= TOTAL_LAPS * track.length) r.finishedAt = state.time;
  audio.fanfare();
  toast(currentPosition() === 1 ? "🏆 1ST PLACE FINISH!" : "🏁 FINISH!", 3);
}

function update(dt) {
  if (state.toastT > 0) state.toastT -= dt;
  for (const part of state.particles) {
    part.x += part.vx * dt; part.y += part.vy * dt; part.vy += 520 * dt; part.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  if (state.phase === "countdown") {
    state.countdownT -= dt;
    const step = Math.ceil(state.countdownT - 0.6);
    if (step !== state.countStep && step >= 0) { state.countStep = step; audio.count(step === 0); }
    if (state.countdownT <= 0) { state.phase = "racing"; state.lapStart = 0; toast("GO! GO! GO!", 1.2); }
    return;
  }
  if (state.phase !== "racing") { audio.engine(0, false); return; }

  state.time += dt;
  updatePlayer(dt);
  for (const r of state.racers) {
    if (r.livery === 0) continue;
    if (r.immune > 0) r.immune -= dt;
    updateRivalAi(r, dt, track, playerProgress(), state.time);
    if (!r.finishedAt && r.progress >= TOTAL_LAPS * track.length + 14 * SEG_LEN) r.finishedAt = state.time;
  }
  updateProjectiles(state, dt, track);
  audio.engine(state.speed / MAX_SPEED, true);
}

// ---------- rendering ----------
function project(p, cameraX, cameraY, cameraZ) {
  const dz = p.world.z - cameraZ;
  p.camera.z = dz;
  p.screen.scale = CAM_DEPTH / Math.max(1, dz);
  p.screen.x = Math.round(W / 2 + p.screen.scale * (0 - cameraX) * (W / 2));
  p.screen.y = Math.round(H / 2 - p.screen.scale * ((p.world.y || 0) - cameraY) * (H / 2));
  p.screen.w = Math.round(p.screen.scale * ROAD_W * (W / 2));
}

function render(time) {
  const camPos = state.position - (state.camPullback || 0);
  const baseSeg = segmentAt(track, camPos);
  const basePct = ((camPos % SEG_LEN) + SEG_LEN) % SEG_LEN / SEG_LEN;
  const playerSeg = segmentAt(track, state.position + PLAYER_Z);
  const playerPct = ((state.position + PLAYER_Z) % SEG_LEN) / SEG_LEN;
  const playerY = playerSeg.y1 + (playerSeg.y2 - playerSeg.y1) * playerPct;

  drawSkyAndMesas(ctx, W, H, state.skyOffset, state.hillOffset, time);

  let maxy = H;
  let x = 0, dx = -(baseSeg.curve * basePct);
  const drawn = [];
  for (let n = 0; n < DRAW_DIST; n++) {
    const seg = track.segments[(baseSeg.index + n) % track.count];
    seg.looped = seg.index < baseSeg.index;
    seg.fog = Math.pow(n / DRAW_DIST, 2.2) * 0.85;
    seg.clip = maxy;
    const camZ = camPos - (seg.looped && camPos > 0 ? track.length : 0) + (camPos < 0 && seg.index > track.count / 2 ? -track.length : 0);
    seg.p1.world.y = seg.y1; seg.p2.world.y = seg.y2;
    project(seg.p1, state.playerX * ROAD_W - x, CAM_H + playerY, camZ);
    project(seg.p2, state.playerX * ROAD_W - x - dx, CAM_H + playerY, camZ);
    x += dx; dx += seg.curve;
    if (seg.p1.camera.z <= CAM_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxy) continue;
    drawRoadSegment(ctx, W, seg);
    drawn.push(seg);
    maxy = seg.p1.screen.y;
  }

  // Sprites, crates, karts back-to-front
  for (let n = drawn.length - 1; n >= 0; n--) {
    const seg = drawn[n];
    const clipY = seg.clip;
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, clipY); ctx.clip();

    for (const spr of seg.sprites) {
      const scale = seg.p1.screen.scale;
      const destX = seg.p1.screen.x + scale * spr.offset * ROAD_W * (W / 2);
      const destY = seg.p1.screen.y;
      const widths = { cactus: 620, rock: 900, lantern: 420, flag: 380, billboard: 1150, mesa: 3400 };
      const destW = (widths[spr.type] || 700) * scale * (W / 2);
      if (destW > 4 && destW < 620 && destX > -destW * 1.6 && destX < W + destW * 1.6)
        drawScenery(ctx, spr.type, destX, destY, destW, seg.index);
    }
    if (seg.sign) {
      const scale = seg.p1.screen.scale;
      const destX = seg.p1.screen.x + scale * 1.55 * ROAD_W * (W / 2);
      const destW = 900 * scale * (W / 2);
      if (destW > 26 && destW < 340) drawRoadSign(ctx, destX, seg.p1.screen.y, destW, seg.sign === "FINISH" ? "🏁 FINISH" : seg.sign + " ➡");
    }
    if (seg.arch) {
      drawShortcutArch(ctx, seg.p1.screen.x, seg.p1.screen.w, seg.p1.screen.y, seg.p1.screen.w * 0.6);
    }
    if (seg.gantry) {
      drawGantry(ctx, seg.p1.screen.x, seg.p1.screen.w, seg.p1.screen.y, seg.p1.screen.w * 0.66, "🏁 SOLAR DUNE GP · FINISH");
    }
    for (const crate of seg.crates) {
      if (!crate.active) continue;
      const scale = seg.p1.screen.scale;
      const destX = seg.p1.screen.x + scale * crate.offset * ROAD_W * (W / 2);
      const destW = 540 * scale * (W / 2);
      if (destW > 6) drawItemCrate(ctx, destX, seg.p1.screen.y - destW * 0.55, destW, time, seg.index + crate.offset * 3);
    }
    for (const s of state.slicks) {
      if (segmentAt(track, s.z).index !== seg.index) continue;
      const scale = seg.p1.screen.scale;
      const destX = seg.p1.screen.x + scale * s.offset * ROAD_W * (W / 2);
      drawOilSlick(ctx, destX, seg.p1.screen.y, 620 * scale * (W / 2));
    }
    for (const p of state.projectiles) {
      if (segmentAt(track, p.z).index !== seg.index) continue;
      const scale = seg.p1.screen.scale;
      const destX = seg.p1.screen.x + scale * p.offset * ROAD_W * (W / 2);
      drawComet(ctx, destX, seg.p1.screen.y - 130 * scale * (W / 2), 360 * scale * (W / 2), time);
    }
    for (const r of state.racers) {
      if (r.livery === 0) continue;
      if (segmentAt(track, r.z).index !== seg.index) continue;
      const dz = loopDelta(track, camPos + PLAYER_Z, r.z);
      if (dz < -600 || dz > DRAW_DIST * SEG_LEN) continue;
      const pct = (r.z % SEG_LEN) / SEG_LEN;
      const scale = seg.p1.screen.scale + (seg.p2.screen.scale - seg.p1.screen.scale) * pct;
      const destX = seg.p1.screen.x + (seg.p2.screen.x - seg.p1.screen.x) * pct + scale * r.offset * ROAD_W * (W / 2);
      const destY = seg.p1.screen.y + (seg.p2.screen.y - seg.p1.screen.y) * pct;
      const destW = 560 * scale * (W / 2);
      if (destW > 8) {
        drawKartFromBehind(ctx, destX, destY, destW, r.livery, {
          tilt: Math.sin(time * 6 + r.wobble) * 0.02,
          boost: r.boost > 0, shield: r.shield > 0,
          spin: r.spin > 0 ? (0.9 - r.spin) : 0,
          flame: Math.sin(time * 40 + r.livery) * 0.5 + 0.5,
          nameplate: destW > 115 && dz < 9000,
        });
      }
    }
    ctx.restore();
  }

  // Player kart, big at bottom centre
  const speedRatio = state.speed / MAX_SPEED;
  const bounce = Math.sin(time * 26) * 2.2 * speedRatio + (Math.abs(state.playerX) > 1 && !playerSeg.shortcut ? Math.sin(time * 60) * 3.5 * speedRatio : 0);
  const kartW = 350 * (state.playerKartScale || 1);
  const kartX = W / 2 + (state.steer || 0) * 26 + (state.shake > 0 ? (rand() - 0.5) * 14 : 0);
  const kartY = H - 26 + bounce;
  // Drift smoke + sparks
  if (state.drift.drifting || state.boostT > 0) {
    const color = state.boostT > 0 ? "#2ce8f5" : DRIFT_SPARK_COLORS[state.drift.tier];
    spawnParticles(kartX - 120, kartY - 14, color, 3);
    spawnParticles(kartX + 120, kartY - 14, color, 3);
    if (state.drift.drifting) spawnParticles(kartX, kartY - 8, "rgba(255,255,255,0.85)", 2, 2);
  }
  for (const part of state.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, part.life * 2));
    ctx.fillStyle = part.color;
    ctx.beginPath(); ctx.arc(part.x, part.y, part.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawKartFromBehind(ctx, kartX, kartY, kartW, 0, {
    tilt: (state.steer || 0) * (state.drift.drifting ? 0.17 : 0.1),
    boost: state.boostT > 0,
    shield: state.shieldT > 0,
    spin: state.spinT > 0 ? (0.9 - state.spinT) : 0,
    flame: Math.sin(time * 42) * 0.5 + 0.5,
    bounce: 0,
  });
  if (state.drift.drifting) {
    ctx.save();
    ctx.font = `900 34px "Trebuchet MS", sans-serif`;
    ctx.textAlign = "center";
    ctx.lineWidth = 7; ctx.strokeStyle = "#161326";
    const label = `DRIFT ${"●".repeat(state.drift.tier + 1)}${"○".repeat(3 - state.drift.tier)}`;
    ctx.strokeText(label, kartX, kartY - 300);
    ctx.fillStyle = DRIFT_SPARK_COLORS[state.drift.tier];
    ctx.fillText(label, kartX, kartY - 300);
    ctx.restore();
  }

  // Speed lines at boost
  if (state.boostT > 0 && speedRatio > 0.7) {
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.4)"; ctx.lineWidth = 3; ctx.lineCap = "round";
    for (let i = 0; i < 14; i++) {
      const y = (i * 173 + time * 900) % H;
      const left = i % 2 === 0;
      const x0 = left ? 30 + (i * 37) % 180 : W - 30 - (i * 41) % 180;
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + (left ? -46 : 46), y + 8); ctx.stroke();
    }
    ctx.restore();
  }

  drawRaceHud(ctx, W, H, {
    player: state.player,
    position: currentPosition(),
    item: state.item,
    drift: state.drift,
    boostT: state.boostT,
    speedKmh: speedRatio * 148,
    time: state.time,
    toast: state.toast, toastT: state.toastT,
    racers: state.racers, minimap: state.minimap, track,
  });

  if (state.phase === "title") drawTitleCard(ctx, W, H);
  if (state.phase === "countdown") {
    const label = state.countdownT > 0.6 ? String(Math.min(3, Math.ceil(state.countdownT - 0.6))) : "GO!";
    drawCountdown(ctx, W, H, label);
  }
  if (state.phase === "paused") {
    ctx.save();
    ctx.fillStyle = "rgba(22,19,38,0.55)"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#fff3d6"; ctx.textAlign = "center";
    ctx.font = `900 72px "Trebuchet MS", sans-serif`;
    ctx.fillText("⏸ PAUSED", W / 2, H / 2 - 20);
    ctx.font = `800 28px "Trebuchet MS", sans-serif`;
    ctx.fillText("P to resume · R to restart", W / 2, H / 2 + 40);
    ctx.restore();
  }
  if (state.phase === "finished") {
    drawConfetti(ctx, W, H, time);
    drawResults(ctx, W, H, state, rankRacers(state.racers));
  }
  if (shot === "finish") drawConfetti(ctx, W, H, 1.35);
}

// ---------- screenshot staging: real game state, frozen for the camera ----------
function stageShot(name) {
  resetRace();
  const p = state.player;
  const place = (livery, progressAhead, offset, opts = {}) => {
    const r = state.racers.find((k) => k.livery === livery);
    r.progress = p.progress + progressAhead;
    r.z = wrapZ(track, p.z + progressAhead);
    r.offset = offset;
    Object.assign(r, opts);
    return r;
  };
  const setPlayer = (segIndex, lane, lap, progress) => {
    state.position = wrapZ(track, segIndex * SEG_LEN - PLAYER_Z);
    state.playerX = lane;
    p.z = wrapZ(track, state.position + PLAYER_Z);
    p.offset = lane;
    p.lap = lap;
    p.progress = progress;
  };

  if (name === "grid") {
    // Cover: full 8-kart grid under the finish gantry, crates beyond.
    setPlayer(0, -0.2, 1, 1650);
    state.phase = "racing";
    state.camPullback = 2600;
    state.playerKartScale = 0.8;
    state.speed = MAX_SPEED * 0.3;
    state.item = "comet";
    state.time = 0;
    place(4, 950, -0.2); place(1, 950, 0.2);
    place(2, 0, 0.2);
    place(6, -950, -0.2); place(3, -950, 0.2);
    place(7, -1900, -0.2); place(5, -1900, 0.2);
    toast("GO! GO! GO!", 9);
  } else if (name === "drift") {
    // Hairpin drift, lap 2, P2, sparks flying, rivals on both lines.
    setPlayer(292, 0.25, 2, track.length + 292 * SEG_LEN);
    state.phase = "racing";
    state.speed = MAX_SPEED * 0.82;
    state.steer = -1;
    state.drift = { drifting: true, charge: 0.82, tier: 3, direction: -1 };
    state.item = "sunburst";
    state.time = 47.3;
    place(1, 2100, -0.5);
    place(4, -1100, 0.45); place(2, -2300, -0.5);
    place(6, -3600, 0.1); place(3, -5000, 0.55); place(7, -6500, -0.2); place(5, -8200, 0);
    for (let i = 0; i < 46; i++) {
      const side = i % 2 ? 1 : -1;
      state.particles.push({
        x: W / 2 + side * (90 + (i * 37) % 150), y: H - 60 - (i * 53) % 90,
        vx: side * 60, vy: -40, life: 0.9,
        color: i % 3 ? "#2ce8f5" : "#ffd166", size: 3 + (i % 5),
      });
    }
    toast("⚡ DRIFT BOOST CHARGED!", 9);
  } else if (name === "comeback") {
    // Lap 2 comeback P5: comet spins the leader once, shortcut arch right.
    setPlayer(448, -0.15, 2, track.length + 448 * SEG_LEN);
    state.phase = "racing";
    state.speed = MAX_SPEED * 0.9;
    state.item = "shield";
    state.time = 63.8;
    const leader = place(4, 2350, 0.38, { spin: 0.55 });
    place(1, 1750, 0.5); place(2, 950, -0.55); place(6, 420, 1.45);
    place(3, -1100, 0.4); place(7, -2600, 0.2); place(5, -4200, -0.4);
    state.projectiles.push({
      z: wrapZ(track, leader.z - 600), offset: 0.3,
      progress: leader.progress - 650, speed: MAX_SPEED * 1.45, life: 5, target: leader,
    });
    state.slicks.push({ z: wrapZ(track, p.z + 1300), offset: 0.55, progress: p.progress + 1300, life: 20, owner: state.racers[0] });
    toast("★ COMET HIT — SPIN!", 9);
  } else if (name === "finish") {
    // Final lap P1: boost toward the checkered line under the gantry.
    setPlayer(7, -0.1, 3, 2 * track.length + 7 * SEG_LEN);
    state.phase = "racing";
    state.speed = MAX_SPEED * 1.05;
    state.boostT = 1.2;
    state.item = "sunburst";
    state.time = 96.4;
    place(1, -650, 0.42); place(4, -1600, -0.5); place(2, -2700, 0.2);
    place(6, -3900, 0.55); place(3, -5200, -0.3); place(7, -6600, -0.45); place(5, -8100, 0.1);
    state.toast = "";
  }
  state.toastT = 9;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (shot) {
    render(2.4);
  } else {
    update(dt);
    render(now / 1000);
  }
  requestAnimationFrame(frame);
}

if (shot) stageShot(shot);
else if (params.get("auto") === "1") { state.autoDrive = true; startRace(); }
requestAnimationFrame(frame);

// Test hooks for headless verification.
window.__solarDune = { state: () => state, track, startRace, useItem, stageShot, LIVERIES };
