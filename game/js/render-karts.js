// Kart, crate and projectile painting. Karts are drawn from behind with
// big rear tyres, spoiler, helmet stripe and number roundel so each of the
// eight liveries reads instantly, even shrunk into a contact sheet.

import { LIVERIES } from "./racers.js";

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawKartFromBehind(ctx, x, y, w, liveryIndex, opts = {}) {
  const L = LIVERIES[liveryIndex];
  const h = w * 0.66;
  const tilt = opts.tilt || 0;
  const spin = opts.spin || 0;
  ctx.save();
  ctx.translate(x, y);
  // Ground shadow
  ctx.fillStyle = "rgba(22,19,38,0.35)";
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.52, w * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(tilt + (spin ? Math.sin(spin * 14) * 0.5 : 0));
  ctx.translate(0, -h * 0.06 + (opts.bounce || 0));

  // Exhaust flames when boosting
  if (opts.boost) {
    for (const s of [-1, 1]) {
      const fx = s * w * 0.2, fy = -h * 0.16;
      const grad = ctx.createLinearGradient(fx, fy, fx, fy + h * 0.55);
      grad.addColorStop(0, "#fff3d6"); grad.addColorStop(0.4, "#ffd166"); grad.addColorStop(1, "rgba(255,61,61,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(fx - w * 0.07, fy); ctx.lineTo(fx + w * 0.07, fy); ctx.lineTo(fx, fy + h * (0.45 + (opts.flame || 0) * 0.2));
      ctx.closePath(); ctx.fill();
    }
  }

  // Rear tyres with tread and hub
  for (const s of [-1, 1]) {
    const tx = s * w * 0.38, tw = w * 0.24, th = h * 0.52;
    ctx.fillStyle = "#1c1c26";
    roundRect(ctx, tx - tw / 2, -th, tw, th, tw * 0.28); ctx.fill();
    ctx.fillStyle = "#2e2e3d";
    for (let i = 0; i < 3; i++) ctx.fillRect(tx - tw / 2 + 2, -th + th * (0.18 + i * 0.28), tw - 4, th * 0.1);
    ctx.fillStyle = L.trim;
    ctx.beginPath(); ctx.arc(tx, -th * 0.42, tw * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#161326";
    ctx.beginPath(); ctx.arc(tx, -th * 0.42, tw * 0.09, 0, Math.PI * 2); ctx.fill();
  }

  // Body shell
  const bodyGrad = ctx.createLinearGradient(0, -h, 0, 0);
  bodyGrad.addColorStop(0, L.body); bodyGrad.addColorStop(1, shade(L.body, -38));
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = "rgba(22,19,38,0.85)"; ctx.lineWidth = Math.max(1.5, w * 0.012);
  ctx.beginPath();
  ctx.moveTo(-w * 0.42, -h * 0.1);
  ctx.quadraticCurveTo(-w * 0.46, -h * 0.52, -w * 0.3, -h * 0.6);
  ctx.lineTo(w * 0.3, -h * 0.6);
  ctx.quadraticCurveTo(w * 0.46, -h * 0.52, w * 0.42, -h * 0.1);
  ctx.quadraticCurveTo(0, h * 0.04, -w * 0.42, -h * 0.1);
  ctx.closePath(); ctx.fill(); ctx.stroke();

  // Trim stripe + number roundel
  ctx.fillStyle = L.trim;
  ctx.fillRect(-w * 0.42, -h * 0.34, w * 0.84, h * 0.09);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(0, -h * 0.42, w * 0.13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#161326"; ctx.lineWidth = Math.max(1.2, w * 0.01); ctx.stroke();
  ctx.fillStyle = "#161326";
  ctx.font = `900 ${w * 0.17}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(String(L.number), 0, -h * 0.41);

  // Exhaust pipes
  for (const s of [-1, 1]) {
    ctx.fillStyle = "#9aa3b2";
    roundRect(ctx, s * w * 0.2 - w * 0.045, -h * 0.24, w * 0.09, h * 0.14, w * 0.03); ctx.fill();
    ctx.fillStyle = "#3a3f4a";
    ctx.beginPath(); ctx.ellipse(s * w * 0.2, -h * 0.11, w * 0.038, h * 0.035, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Seat back and driver torso
  ctx.fillStyle = "#241b3f";
  roundRect(ctx, -w * 0.2, -h * 0.78, w * 0.4, h * 0.3, w * 0.07); ctx.fill();
  ctx.fillStyle = shade(L.body, 24);
  roundRect(ctx, -w * 0.16, -h * 0.8, w * 0.32, h * 0.26, w * 0.09); ctx.fill();
  // Arms to the wheel
  ctx.strokeStyle = shade(L.body, -10); ctx.lineWidth = w * 0.075; ctx.lineCap = "round";
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(s * w * 0.15, -h * 0.72); ctx.lineTo(s * w * 0.26, -h * 0.58); ctx.stroke();
  }

  // Helmet with stripe and visor hint
  const hr = w * 0.185, hy = -h * 0.92;
  const helmGrad = ctx.createRadialGradient(-hr * 0.4, hy - hr * 0.5, hr * 0.2, 0, hy, hr * 1.25);
  helmGrad.addColorStop(0, shade(L.helmet, 42)); helmGrad.addColorStop(1, L.helmet);
  ctx.fillStyle = helmGrad;
  ctx.beginPath(); ctx.arc(0, hy, hr, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(22,19,38,0.8)"; ctx.lineWidth = Math.max(1.2, w * 0.01); ctx.stroke();
  ctx.fillStyle = L.body;
  ctx.fillRect(-hr * 0.34, hy - hr, hr * 0.68, hr * 1.55);
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.beginPath(); ctx.ellipse(-hr * 0.45, hy - hr * 0.45, hr * 0.3, hr * 0.16, -0.6, 0, Math.PI * 2); ctx.fill();

  // Spoiler on struts
  ctx.fillStyle = "#161326";
  ctx.fillRect(-w * 0.3, -h * 0.72, w * 0.05, h * 0.2);
  ctx.fillRect(w * 0.25, -h * 0.72, w * 0.05, h * 0.2);
  ctx.fillStyle = L.trim;
  roundRect(ctx, -w * 0.48, -h * 0.84, w * 0.96, h * 0.11, h * 0.05); ctx.fill();
  ctx.strokeStyle = "rgba(22,19,38,0.85)"; ctx.stroke();
  ctx.fillStyle = L.body;
  ctx.font = `900 ${h * 0.085}px "Trebuchet MS", sans-serif`;
  if (w > 90) ctx.fillText(L.name, 0, -h * 0.782);

  // Shield bubble
  if (opts.shield) {
    ctx.strokeStyle = "rgba(56,217,119,0.95)"; ctx.lineWidth = Math.max(2, w * 0.02);
    ctx.fillStyle = "rgba(56,217,119,0.14)";
    ctx.beginPath(); ctx.arc(0, -h * 0.52, w * 0.58, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  // Spin stars
  if (spin) {
    ctx.fillStyle = "#ffd166";
    ctx.font = `${w * 0.16}px sans-serif`;
    for (let i = 0; i < 3; i++) {
      const a = spin * 9 + i * 2.1;
      ctx.fillText("★", Math.cos(a) * w * 0.34, -h * 1.12 + Math.sin(a) * h * 0.08);
    }
  }
  ctx.restore();

  // Nameplate above rivals
  if (opts.nameplate && w > 46) {
    ctx.save();
    ctx.font = `800 ${Math.max(13, w * 0.11)}px "Trebuchet MS", sans-serif`;
    const tw = ctx.measureText(L.name).width + 16;
    ctx.fillStyle = "rgba(22,19,38,0.82)";
    roundRect(ctx, x - tw / 2, y - h * 1.42, tw, Math.max(20, w * 0.16), 8); ctx.fill();
    ctx.fillStyle = L.body;
    ctx.fillRect(x - tw / 2, y - h * 1.42, 6, Math.max(20, w * 0.16));
    ctx.fillStyle = "#fff3d6"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(L.name, x + 3, y - h * 1.42 + Math.max(20, w * 0.16) / 2 + 1);
    ctx.restore();
  }
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

// Floating amber item crate with a glowing question sun.
export function drawItemCrate(ctx, x, y, w, time, seed = 0) {
  const bob = Math.sin(time * 3 + seed) * w * 0.08;
  const h = w * 0.92;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = "rgba(22,19,38,0.3)";
  ctx.beginPath(); ctx.ellipse(0, h * 0.55 - bob, w * 0.5, w * 0.11, 0, 0, Math.PI * 2); ctx.fill();
  const glow = ctx.createRadialGradient(0, 0, w * 0.1, 0, 0, w * 0.95);
  glow.addColorStop(0, "rgba(255,209,102,0.55)"); glow.addColorStop(1, "rgba(255,209,102,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, w * 0.95, 0, Math.PI * 2); ctx.fill();
  // Cube faces
  ctx.fillStyle = "#ff9f43";
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h * 0.28); ctx.lineTo(0, -h / 2); ctx.lineTo(w / 2, -h * 0.28); ctx.lineTo(0, -h * 0.06);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e86a17";
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h * 0.28); ctx.lineTo(0, -h * 0.06); ctx.lineTo(0, h / 2); ctx.lineTo(-w / 2, h * 0.28);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffb35c";
  ctx.beginPath();
  ctx.moveTo(w / 2, -h * 0.28); ctx.lineTo(0, -h * 0.06); ctx.lineTo(0, h / 2); ctx.lineTo(w / 2, h * 0.28);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#7a3c0d"; ctx.lineWidth = Math.max(1.5, w * 0.03);
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h * 0.28); ctx.lineTo(0, -h / 2); ctx.lineTo(w / 2, -h * 0.28);
  ctx.lineTo(w / 2, h * 0.28); ctx.lineTo(0, h / 2); ctx.lineTo(-w / 2, h * 0.28); ctx.closePath(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -h * 0.06); ctx.lineTo(0, h / 2); ctx.stroke();
  ctx.fillStyle = "#fff3d6";
  ctx.font = `900 ${w * 0.52}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("?", 0, h * 0.08);
  ctx.restore();
}

export function drawComet(ctx, x, y, w, time) {
  ctx.save();
  ctx.translate(x, y);
  const grad = ctx.createLinearGradient(0, 0, 0, w * 2.2);
  grad.addColorStop(0, "rgba(255,243,214,0.95)");
  grad.addColorStop(0.35, "rgba(255,159,67,0.8)");
  grad.addColorStop(1, "rgba(255,61,61,0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-w * 0.32, 0); ctx.lineTo(w * 0.32, 0); ctx.lineTo(0, w * (2 + Math.sin(time * 30) * 0.3));
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ff3d3d";
  ctx.beginPath(); ctx.arc(0, 0, w * 0.42, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffd166";
  ctx.font = `${w * 0.62}px sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("★", 0, 1);
  ctx.restore();
}

export function drawOilSlick(ctx, x, y, w) {
  ctx.save();
  ctx.fillStyle = "rgba(18,24,48,0.88)";
  ctx.beginPath(); ctx.ellipse(x, y, w * 0.55, w * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(44,232,245,0.5)";
  ctx.beginPath(); ctx.ellipse(x - w * 0.15, y - w * 0.03, w * 0.22, w * 0.05, -0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,61,127,0.45)";
  ctx.beginPath(); ctx.ellipse(x + w * 0.18, y + w * 0.02, w * 0.16, w * 0.04, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
