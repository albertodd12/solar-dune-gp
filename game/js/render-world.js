// World painting: sunset sky, layered mesas, the pseudo-3D road with
// rumble strips and clear edges, canyon scenery, gantry and shortcut arch.

export function drawSkyAndMesas(ctx, w, h, skyOffset, hillOffset, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
  sky.addColorStop(0, "#2b6cb8");
  sky.addColorStop(0.45, "#56c7d6");
  sky.addColorStop(0.78, "#ffd9a0");
  sky.addColorStop(1, "#ffb35c");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Low sun with halo, left of centre
  const sunX = w * 0.24 - (skyOffset % w) * 0.15, sunY = h * 0.3;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  halo.addColorStop(0, "rgba(255,243,214,0.95)");
  halo.addColorStop(0.25, "rgba(255,209,102,0.55)");
  halo.addColorStop(1, "rgba(255,159,67,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = "#fff3d6";
  ctx.beginPath(); ctx.arc(sunX, sunY, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath(); ctx.arc(sunX, sunY, 38, 0, Math.PI * 2); ctx.fill();

  // Clouds
  ctx.fillStyle = "rgba(255,255,255,0.88)";
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 263 - skyOffset * 0.4 - time * 4) % (w + 320) + w + 320) % (w + 320) - 160;
    const cy = 46 + (i % 3) * 44;
    const s = 0.7 + (i % 4) * 0.22;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 38 * s, cy + 6 * s, 40 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 42 * s, cy + 5 * s, 44 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Birds
  ctx.strokeStyle = "rgba(22,19,38,0.65)"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
  for (let i = 0; i < 5; i++) {
    const bx = ((i * 331 + time * 22) % (w + 120)) - 60;
    const by = 84 + (i % 3) * 30 + Math.sin(time * 3 + i) * 4;
    const flap = Math.sin(time * 9 + i * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap); ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }

  mesaLayer(ctx, w, h, hillOffset * 0.35, h * 0.535, "#a87bb5", 72, 0);
  mesaLayer(ctx, w, h, hillOffset * 0.7, h * 0.59, "#cd855c", 52, 37);
  mesaLayer(ctx, w, h, hillOffset * 1.15, h * 0.63, "#e2a866", 34, 91);
}

function mesaLayer(ctx, w, h, offset, baseY, color, height, seed) {
  ctx.fillStyle = color;
  const span = 460;
  const start = -(((offset % span) + span) % span) - span;
  for (let x = start; x < w + span; x += span) {
    const i = Math.round((x + offset) / span) + seed;
    const mw = 300 + ((i * 73) % 130);
    const mh = height * (0.65 + ((i * 41) % 50) / 90);
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.lineTo(x + mw * 0.14, baseY - mh);
    ctx.lineTo(x + mw * 0.8, baseY - mh);
    ctx.lineTo(x + mw, baseY);
    ctx.closePath(); ctx.fill();
    // Sunlit cap
    ctx.fillStyle = "rgba(255,243,214,0.28)";
    ctx.fillRect(x + mw * 0.14, baseY - mh, mw * 0.66, 7);
    ctx.fillStyle = color;
  }
  ctx.fillRect(0, baseY - 2, w, h - baseY + 2);
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

const ROAD = {
  light: { road: "#50505f", grass: "#e9b06c", rumble: "#fff3d6", lane: "#ffe9b8" },
  dark:  { road: "#484856", grass: "#e7ad68", rumble: "#ff3d3d", lane: null },
};

export function drawRoadSegment(ctx, w, seg) {
  const p1 = seg.p1.screen, p2 = seg.p2.screen;
  const c = (Math.floor(seg.index / 3) % 2 === 0) ? ROAD.light : ROAD.dark;
  // Desert floor
  ctx.fillStyle = c.grass;
  ctx.fillRect(0, p2.y, w, p1.y - p2.y);
  // Shortcut riverbed strip on the right shoulder
  if (seg.shortcut) {
    polygon(ctx,
      p1.x + p1.w * 1.02, p1.y, p1.x + p1.w * 1.95, p1.y,
      p2.x + p2.w * 1.95, p2.y, p2.x + p2.w * 1.02, p2.y, "#37b8a6");
    polygon(ctx,
      p1.x + p1.w * 1.42, p1.y, p1.x + p1.w * 1.55, p1.y,
      p2.x + p2.w * 1.55, p2.y, p2.x + p2.w * 1.42, p2.y, "#fff3d6");
  }
  // Rumble strips: the clear track edges
  const r1 = p1.w / 7, r2 = p2.w / 7;
  polygon(ctx, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, c.rumble);
  polygon(ctx, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, c.rumble);
  // Asphalt
  polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, c.road);
  // Lane dashes
  if (c.lane) {
    for (const lane of [-0.34, 0.34]) {
      const l1 = p1.w * 0.018, l2 = p2.w * 0.018;
      polygon(ctx,
        p1.x + p1.w * lane - l1, p1.y, p1.x + p1.w * lane + l1, p1.y,
        p2.x + p2.w * lane + l2, p2.y, p2.x + p2.w * lane - l2, p2.y, c.lane);
    }
  }
  // Boost pad chevrons
  if (seg.boostPad !== null) {
    const cx1 = p1.x + p1.w * seg.boostPad, cx2 = p2.x + p2.w * seg.boostPad;
    polygon(ctx, cx1 - p1.w * 0.17, p1.y, cx1 + p1.w * 0.17, p1.y, cx2 + p2.w * 0.17, p2.y, cx2 - p2.w * 0.17, p2.y, "#2ce8f5");
  }
  // Checkered start/finish line
  if (seg.checkered) {
    const cols = 10;
    for (let i = 0; i < cols; i++) {
      const f1 = -1 + (2 * i) / cols, f2 = -1 + (2 * (i + 1)) / cols;
      polygon(ctx,
        p1.x + p1.w * f1, p1.y, p1.x + p1.w * f2, p1.y,
        p2.x + p2.w * f2, p2.y, p2.x + p2.w * f1, p2.y,
        i % 2 ? "#161326" : "#ffffff");
    }
  }
  // Grid slots painted on the start straight
  if (seg.gridSlot) {
    ctx.strokeStyle = "rgba(255,243,214,0.4)";
    ctx.lineWidth = Math.max(1, p1.w * 0.02);
    ctx.strokeRect(p1.x + p1.w * seg.gridSlot - p1.w * 0.3, p2.y, p1.w * 0.6, p1.y - p2.y);
  }
  if (seg.fog > 0) {
    ctx.fillStyle = `rgba(255,190,120,${seg.fog * 0.75})`;
    ctx.fillRect(0, p2.y, w, p1.y - p2.y);
  }
}

export function drawScenery(ctx, type, x, y, w, seed = 0) {
  ctx.save();
  ctx.translate(x, y);
  if (type === "cactus") {
    const h = w * 1.5;
    ctx.fillStyle = "#1e7a4f";
    roundish(ctx, -w * 0.14, -h, w * 0.28, h, w * 0.14); ctx.fill();
    roundish(ctx, -w * 0.52, -h * 0.72, w * 0.2, h * 0.42, w * 0.1); ctx.fill();
    ctx.fillRect(-w * 0.52, -h * 0.42, w * 0.42, h * 0.13);
    roundish(ctx, w * 0.32, -h * 0.86, w * 0.2, h * 0.5, w * 0.1); ctx.fill();
    ctx.fillRect(w * 0.1, -h * 0.5, w * 0.42, h * 0.13);
    ctx.fillStyle = "#ff3d7f";
    ctx.beginPath(); ctx.arc(0, -h - w * 0.05, w * 0.11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(-w * 0.07, -h * 0.96, w * 0.05, h * 0.9);
  } else if (type === "rock") {
    ctx.fillStyle = "#a85f3d";
    ctx.beginPath();
    ctx.moveTo(-w * 0.6, 0); ctx.lineTo(-w * 0.42, -w * 0.55); ctx.lineTo(-w * 0.05, -w * 0.82);
    ctx.lineTo(w * 0.38, -w * 0.6); ctx.lineTo(w * 0.62, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#c97a4a";
    ctx.beginPath();
    ctx.moveTo(-w * 0.42, -w * 0.55); ctx.lineTo(-w * 0.05, -w * 0.82); ctx.lineTo(w * 0.1, -w * 0.2); ctx.lineTo(-w * 0.2, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,243,214,0.5)";
    ctx.fillRect(-w * 0.3, -w * 0.62, w * 0.34, w * 0.07);
  } else if (type === "mesa") {
    const h = w * 0.62;
    ctx.fillStyle = "#c96f4a";
    ctx.beginPath();
    ctx.moveTo(-w * 0.7, 0); ctx.lineTo(-w * 0.45, -h); ctx.lineTo(w * 0.42, -h); ctx.lineTo(w * 0.7, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#e8a05c";
    ctx.fillRect(-w * 0.45, -h, w * 0.87, h * 0.14);
    ctx.fillStyle = "rgba(58,43,74,0.35)";
    ctx.fillRect(-w * 0.5, -h * 0.55, w * 0.95, h * 0.1);
    ctx.fillRect(-w * 0.56, -h * 0.3, w * 1.05, h * 0.09);
  } else if (type === "lantern") {
    ctx.fillStyle = "#3a2b4a";
    ctx.fillRect(-w * 0.04, -w * 1.5, w * 0.08, w * 1.5);
    const glow = ctx.createRadialGradient(0, -w * 1.55, 2, 0, -w * 1.55, w * 0.55);
    glow.addColorStop(0, "rgba(255,209,102,0.9)"); glow.addColorStop(1, "rgba(255,159,67,0)");
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, -w * 1.55, w * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffd166";
    roundish(ctx, -w * 0.16, -w * 1.78, w * 0.32, w * 0.44, w * 0.1); ctx.fill();
    ctx.fillStyle = "#161326";
    ctx.fillRect(-w * 0.2, -w * 1.84, w * 0.4, w * 0.08);
  } else if (type === "flag") {
    ctx.fillStyle = "#fff3d6";
    ctx.fillRect(-2, -w * 1.7, 4, w * 1.7);
    const colors = ["#ff3d3d", "#ffd166", "#2ce8f5", "#38d977"];
    ctx.fillStyle = colors[Math.abs(seed) % 4];
    ctx.beginPath();
    ctx.moveTo(2, -w * 1.7); ctx.lineTo(w * 0.85, -w * 1.5); ctx.lineTo(2, -w * 1.28);
    ctx.closePath(); ctx.fill();
  } else if (type === "billboard") {
    const bw = w * 2.1, bh = w * 1.05, top = -w * 2.0;
    ctx.fillStyle = "#3a2b4a";
    ctx.fillRect(-bw * 0.34, top + bh, w * 0.12, w * 0.95);
    ctx.fillRect(bw * 0.24, top + bh, w * 0.12, w * 0.95);
    const words = [["SOLAR", "DUNE GP"], ["DRIFT!", "BOOST →"], ["ITEMS", "★ ★ ★"], ["SHORTCUT", "RIVERBED →"], ["LAP 3", "FINAL!"]];
    const [a, b] = words[Math.abs(seed) % words.length];
    const bgs = ["#161326", "#ff6b35", "#123a5e", "#0d7a6a", "#7c2d5e"];
    ctx.fillStyle = bgs[Math.abs(seed) % bgs.length];
    roundish(ctx, -bw / 2, top, bw, bh, 10); ctx.fill();
    ctx.strokeStyle = "#fff3d6"; ctx.lineWidth = Math.max(2, w * 0.045); ctx.stroke();
    ctx.fillStyle = "#fff3d6";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = `900 ${bh * 0.36}px "Trebuchet MS", sans-serif`;
    ctx.fillText(a, 0, top + bh * 0.3);
    ctx.fillStyle = "#ffd166";
    ctx.font = `900 ${bh * 0.3}px "Trebuchet MS", sans-serif`;
    ctx.fillText(b, 0, top + bh * 0.72);
  }
  ctx.restore();
}

function roundish(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Full-width start/finish gantry spanning the road.
export function drawGantry(ctx, cx, roadHalfW, groundY, scaleH, label) {
  const topY = groundY - scaleH;
  const pillarW = Math.max(8, roadHalfW * 0.09);
  ctx.save();
  for (const s of [-1, 1]) {
    const px = cx + s * (roadHalfW + pillarW * 0.7);
    ctx.fillStyle = "#241b3f";
    ctx.fillRect(px - pillarW / 2, topY, pillarW, groundY - topY);
    // Checkered pillar wrap
    const rows = 8;
    for (let i = 0; i < rows; i++) {
      ctx.fillStyle = i % 2 ? "#161326" : "#ffffff";
      ctx.fillRect(px - pillarW / 2, topY + ((groundY - topY) * i) / rows, pillarW, (groundY - topY) / rows);
    }
    ctx.fillStyle = "#ff6b35";
    ctx.beginPath(); ctx.arc(px, topY - pillarW * 0.4, pillarW * 0.55, 0, Math.PI * 2); ctx.fill();
  }
  const bw = (roadHalfW + pillarW) * 2, bh = Math.max(34, scaleH * 0.3);
  ctx.fillStyle = "#161326";
  roundish(ctx, cx - bw / 2, topY - bh * 0.25, bw, bh, 12); ctx.fill();
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = Math.max(2, bh * 0.06); ctx.stroke();
  // Checker strip
  const cols = 16;
  for (let i = 0; i < cols; i++) {
    ctx.fillStyle = i % 2 ? "#ffffff" : "#161326";
    ctx.fillRect(cx - bw / 2 + (bw * i) / cols, topY - bh * 0.25 + bh - bh * 0.18, bw / cols, bh * 0.18);
  }
  ctx.fillStyle = "#fff3d6";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.font = `900 ${bh * 0.44}px "Trebuchet MS", sans-serif`;
  ctx.fillText(label, cx, topY - bh * 0.25 + bh * 0.38);
  ctx.restore();
}

// Rock arch over the shortcut entrance.
export function drawShortcutArch(ctx, cx, roadHalfW, groundY, scaleH) {
  ctx.save();
  const x1 = cx + roadHalfW * 0.95, x2 = cx + roadHalfW * 2.05;
  const topY = groundY - scaleH;
  ctx.strokeStyle = "#a85f3d";
  ctx.lineWidth = Math.max(10, scaleH * 0.22);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x1, groundY);
  ctx.quadraticCurveTo((x1 + x2) / 2, topY - scaleH * 0.35, x2, groundY);
  ctx.stroke();
  ctx.strokeStyle = "#c97a4a";
  ctx.lineWidth = Math.max(5, scaleH * 0.1);
  ctx.beginPath();
  ctx.moveTo(x1, groundY);
  ctx.quadraticCurveTo((x1 + x2) / 2, topY - scaleH * 0.38, x2, groundY);
  ctx.stroke();
  ctx.restore();
}

export function drawRoadSign(ctx, x, y, w, text, color = "#0d7a6a") {
  ctx.save();
  ctx.fillStyle = "#3a2b4a";
  ctx.fillRect(x - 3, y - w * 0.9, 6, w * 0.9);
  ctx.font = `900 ${w * 0.34}px "Trebuchet MS", sans-serif`;
  const tw = ctx.measureText(text).width + w * 0.5;
  ctx.fillStyle = color;
  roundish(ctx, x - tw / 2, y - w * 1.55, tw, w * 0.68, 10); ctx.fill();
  ctx.strokeStyle = "#fff3d6"; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = "#fff3d6";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(text, x, y - w * 1.2);
  ctx.restore();
}
