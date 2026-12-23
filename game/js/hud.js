// Race HUD: huge lap counter and position, item slot, drift/boost meter,
// speedometer, minimap with live kart dots, toasts, countdown and results.

import { ITEMS } from "./items.js";
import { LIVERIES, ordinal } from "./racers.js";
import { DRIFT_SPARK_COLORS } from "./drift-boost.js";

function chip(ctx, x, y, w, h, r = 14) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fillStyle = "rgba(22,19,38,0.86)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,243,214,0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawRaceHud(ctx, w, h, state) {
  const { player, position, item, drift, speedKmh, time, toast, toastT } = state;
  ctx.save();
  ctx.textBaseline = "middle";

  // Lap + position, top-left, readable at thumbnail size
  chip(ctx, 22, 20, 300, 104);
  ctx.fillStyle = "#ffd166";
  ctx.font = `900 25px "Trebuchet MS", sans-serif`;
  ctx.textAlign = "left";
  ctx.fillText(player.lap >= 3 ? "FINAL LAP" : "LAP", 42, 48);
  ctx.fillStyle = "#fff3d6";
  ctx.font = `900 58px "Trebuchet MS", sans-serif`;
  ctx.fillText(`${Math.min(3, player.lap)}/3`, 40, 94);
  ctx.fillStyle = "#2ce8f5";
  ctx.font = `900 44px "Trebuchet MS", sans-serif`;
  ctx.textAlign = "right";
  ctx.fillText(ordinal(position), 302, 66);
  ctx.fillStyle = "#cfc6ea";
  ctx.font = `800 20px "Trebuchet MS", sans-serif`;
  ctx.fillText(`of 8 · ${formatTime(time)}`, 302, 102);

  // Item slot, top-centre
  const iw = 330;
  chip(ctx, w / 2 - iw / 2, 20, iw, 86);
  ctx.textAlign = "center";
  if (item) {
    const def = ITEMS[item];
    ctx.fillStyle = def.color;
    ctx.beginPath(); ctx.arc(w / 2 - iw / 2 + 52, 63, 32, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#161326";
    ctx.font = `900 36px sans-serif`;
    ctx.fillText(def.icon, w / 2 - iw / 2 + 52, 65);
    ctx.fillStyle = "#fff3d6";
    ctx.font = `900 30px "Trebuchet MS", sans-serif`;
    ctx.fillText(def.name, w / 2 + 42, 52);
    ctx.fillStyle = "#ffd166";
    ctx.font = `800 19px "Trebuchet MS", sans-serif`;
    ctx.fillText("SPACE / CLICK TO USE", w / 2 + 42, 84);
  } else {
    ctx.fillStyle = "#8f86b8";
    ctx.font = `900 27px "Trebuchet MS", sans-serif`;
    ctx.fillText("ITEM: —  grab a ? crate", w / 2, 63);
  }

  // Drift / boost meter, bottom-left
  chip(ctx, 22, h - 104, 320, 82);
  ctx.textAlign = "left";
  ctx.fillStyle = drift.drifting ? DRIFT_SPARK_COLORS[drift.tier] : "#ffd166";
  ctx.font = `900 23px "Trebuchet MS", sans-serif`;
  ctx.fillText(state.boostT > 0 ? "⚡ BOOST!" : drift.drifting ? "DRIFTING…" : "DRIFT BOOST", 42, h - 78);
  for (let i = 0; i < 4; i++) {
    const filled = state.boostT > 0 ? 4 : Math.floor(drift.charge * 4 + (drift.charge > 0 ? 0.001 : 0));
    ctx.fillStyle = i < filled ? DRIFT_SPARK_COLORS[Math.min(3, i + (drift.tier ? 0 : 0))] : "rgba(255,243,214,0.18)";
    if (i < filled && drift.tier >= 2) ctx.fillStyle = DRIFT_SPARK_COLORS[drift.tier];
    chip(ctx, 42 + i * 72, h - 58, 62, 24, 7);
    ctx.fillStyle = i < filled ? (drift.tier >= 2 ? DRIFT_SPARK_COLORS[drift.tier] : "#ffd166") : "rgba(255,243,214,0.15)";
    ctx.fill();
  }

  // Speed, bottom-right
  chip(ctx, w - 252, h - 104, 230, 82);
  ctx.textAlign = "right";
  ctx.fillStyle = "#fff3d6";
  ctx.font = `900 52px "Trebuchet MS", sans-serif`;
  ctx.fillText(String(Math.round(speedKmh)), w - 112, h - 60);
  ctx.fillStyle = "#ffd166";
  ctx.font = `900 22px "Trebuchet MS", sans-serif`;
  ctx.fillText("km/h", w - 42, h - 48);

  drawMinimap(ctx, w - 196, 128, 172, 150, state);

  // Centre toast
  if (toast && toastT > 0) {
    ctx.font = `900 46px "Trebuchet MS", sans-serif`;
    const tw = ctx.measureText(toast).width + 56;
    chip(ctx, w / 2 - tw / 2, 132, tw, 72, 16);
    ctx.fillStyle = "#ffd166";
    ctx.textAlign = "center";
    ctx.fillText(toast, w / 2, 170);
  }
  ctx.restore();
}

export function drawMinimap(ctx, x, y, w, h, state) {
  const pts = state.minimap;
  chip(ctx, x - 12, y - 34, w + 24, h + 48, 14);
  ctx.fillStyle = "#ffd166";
  ctx.font = `900 19px "Trebuchet MS", sans-serif`;
  ctx.textAlign = "left"; ctx.textBaseline = "middle";
  ctx.fillText("SOLAR DUNE GP", x, y - 16);
  ctx.strokeStyle = "#fff3d6";
  ctx.lineWidth = 7; ctx.lineJoin = "round";
  ctx.beginPath();
  pts.forEach((p, i) => {
    const px = x + p.x * w, py = y + p.y * h;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  });
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = "#454552"; ctx.lineWidth = 3.4; ctx.stroke();
  // Finish notch
  const f = pts[Math.floor((14 / state.track.count) * pts.length) % pts.length];
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x + f.x * w - 6, y + f.y * h - 6, 12, 12);
  ctx.fillStyle = "#161326";
  ctx.fillRect(x + f.x * w - 6, y + f.y * h - 6, 6, 6);
  ctx.fillRect(x + f.x * w, y + f.y * h, 6, 6);
  // Kart dots
  for (const r of state.racers) {
    const idx = Math.floor((((r.z / 200) % state.track.count) / state.track.count) * pts.length) % pts.length;
    const p = pts[(idx + pts.length) % pts.length];
    ctx.fillStyle = LIVERIES[r.livery].body;
    ctx.strokeStyle = r.livery === 0 ? "#ffffff" : "#161326";
    ctx.lineWidth = r.livery === 0 ? 3 : 1.6;
    ctx.beginPath();
    ctx.arc(x + p.x * w, y + p.y * h, r.livery === 0 ? 8 : 6, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
}

export function formatTime(t) {
  const m = Math.floor(t / 60), s = Math.floor(t % 60), cs = Math.floor((t % 1) * 100);
  return `${m}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

export function drawCountdown(ctx, w, h, label) {
  ctx.save();
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = `900 ${label === "GO!" ? 150 : 190}px "Trebuchet MS", sans-serif`;
  ctx.lineWidth = 18; ctx.strokeStyle = "#161326";
  ctx.strokeText(label, w / 2, h * 0.4);
  ctx.fillStyle = label === "GO!" ? "#38d977" : "#ffd166";
  ctx.fillText(label, w / 2, h * 0.4);
  ctx.restore();
}

export function drawTitleCard(ctx, w, h) {
  ctx.save();
  ctx.fillStyle = "rgba(22,19,38,0.42)";
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = `900 96px "Trebuchet MS", sans-serif`;
  ctx.lineWidth = 16; ctx.strokeStyle = "#161326";
  ctx.strokeText("SOLAR DUNE GP", w / 2, 150);
  const grad = ctx.createLinearGradient(0, 100, 0, 200);
  grad.addColorStop(0, "#fff3d6"); grad.addColorStop(0.55, "#ffd166"); grad.addColorStop(1, "#ff6b35");
  ctx.fillStyle = grad;
  ctx.fillText("SOLAR DUNE GP", w / 2, 150);
  ctx.font = `900 34px "Trebuchet MS", sans-serif`;
  ctx.fillStyle = "#ffffff";
  ctx.strokeText("8 karts · 3 laps · drift, items & a riverbed shortcut", w / 2, 222);
  ctx.fillText("8 karts · 3 laps · drift, items & a riverbed shortcut", w / 2, 222);
  // Start button
  const bw = 420, bh = 84, bx = w / 2 - bw / 2, by = h - 190;
  ctx.fillStyle = "#ff6b35";
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 42); ctx.fill();
  ctx.strokeStyle = "#fff3d6"; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = `900 42px "Trebuchet MS", sans-serif`;
  ctx.fillText("▶  START RACE", w / 2, by + bh / 2 + 2);
  ctx.font = `800 23px "Trebuchet MS", sans-serif`;
  ctx.fillStyle = "#fff3d6";
  ctx.fillText("WASD / arrows drive · SHIFT drift · SPACE item · mouse hold steers", w / 2, by + bh + 36);
  ctx.restore();
  return { x: bx, y: by, w: bw, h: bh };
}

export function drawResults(ctx, w, h, state, ranked) {
  ctx.save();
  ctx.fillStyle = "rgba(22,19,38,0.55)";
  ctx.fillRect(0, 0, w, h);
  const pw = 640, ph = 520, px = w / 2 - pw / 2, py = h / 2 - ph / 2;
  chip(ctx, px, py, pw, ph, 22);
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffd166";
  ctx.font = `900 58px "Trebuchet MS", sans-serif`;
  const pos = ranked.findIndex((r) => r.livery === 0) + 1;
  ctx.fillText(pos === 1 ? "🏆 YOU WIN!" : `FINISH — ${ordinal(pos)}`, w / 2, py + 62);
  ctx.fillStyle = "#cfc6ea";
  ctx.font = `800 24px "Trebuchet MS", sans-serif`;
  ctx.fillText(`3 laps in ${formatTime(state.time)} · best lap ${formatTime(state.bestLap || state.time)}`, w / 2, py + 108);
  ranked.forEach((r, i) => {
    const y = py + 158 + i * 40;
    const L = LIVERIES[r.livery];
    if (r.livery === 0) { ctx.fillStyle = "rgba(255,107,53,0.3)"; ctx.fillRect(px + 26, y - 18, pw - 52, 36); }
    ctx.textAlign = "left";
    ctx.fillStyle = "#fff3d6";
    ctx.font = `900 26px "Trebuchet MS", sans-serif`;
    ctx.fillText(`${i + 1}.`, px + 48, y);
    ctx.fillStyle = L.body;
    ctx.beginPath(); ctx.arc(px + 112, y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff3d6";
    ctx.fillText(L.name, px + 140, y);
    ctx.textAlign = "right";
    ctx.fillStyle = "#cfc6ea";
    ctx.font = `800 23px "Trebuchet MS", sans-serif`;
    ctx.fillText(r.finishedAt ? formatTime(r.finishedAt) : "—", px + pw - 48, y);
  });
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd166";
  ctx.font = `900 27px "Trebuchet MS", sans-serif`;
  ctx.fillText("Press R or START to race again", w / 2, py + ph - 34);
  ctx.restore();
}

export function drawConfetti(ctx, w, h, time) {
  const colors = ["#ff6b35", "#ffd166", "#2ce8f5", "#38d977", "#ff3d7f", "#ffffff"];
  for (let i = 0; i < 130; i++) {
    const x = ((i * 197.3) % w) + Math.sin(time * 2 + i) * 18;
    const y = ((i * 131.7 + time * 150) % (h + 60)) - 30;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * 3 + i);
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(-6, -3, 12, 6);
    ctx.restore();
  }
}
