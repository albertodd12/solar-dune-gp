// Items that create comebacks: trailing racers draw stronger gear.
// Sunburst boost, Cactus Shield, Oil Slick, and the homing Comet that
// spins its target exactly once (shield blocks it, brief immunity after).

export const ITEMS = {
  sunburst: { name: "SUNBURST", icon: "☀", color: "#ffd166", blurb: "BOOST!" },
  shield:   { name: "CACTUS SHIELD", icon: "✿", color: "#38d977", blurb: "SHIELDED" },
  slick:    { name: "OIL SLICK", icon: "●", color: "#4d7cff", blurb: "SLICK DROPPED" },
  comet:    { name: "COMET", icon: "★", color: "#ff3d3d", blurb: "COMET AWAY!" },
};

export function grantComebackItem(position, roll) {
  // roll in [0,1). Leaders get defence; the back of the pack gets teeth.
  if (position <= 2) return roll < 0.55 ? "shield" : roll < 0.85 ? "slick" : "sunburst";
  if (position <= 5) return roll < 0.4 ? "sunburst" : roll < 0.65 ? "comet" : roll < 0.85 ? "shield" : "slick";
  return roll < 0.5 ? "comet" : roll < 0.85 ? "sunburst" : "shield";
}

export function spinKartOnce(kart) {
  if (kart.shield > 0) { kart.shield = 0; return "blocked"; }
  if (kart.spin > 0 || kart.immune > 0) return "immune";
  kart.spin = 0.9;
  kart.immune = 2.2;
  return "spun";
}

// Projectiles and dropped slicks live in track space (z + lane offset).
export function updateProjectiles(state, dt, track) {
  const { projectiles, slicks, racers, player } = state;
  for (const p of projectiles) {
    p.z += p.speed * dt;
    p.life -= dt;
    const target = p.target;
    if (target) {
      let dz = target.progress - p.progress;
      p.progress += p.speed * dt;
      p.offset += (target.offset - p.offset) * Math.min(1, dt * 5);
      if (dz < 500 && dz > -300 && p.life > 0) {
        p.life = 0;
        p.hit = spinKartOnce(target);
        state.toast = p.hit === "spun" ? "COMET HIT — SPIN!" : "COMET BLOCKED!";
        state.toastT = 1.6;
      }
    }
    p.z = ((p.z % track.length) + track.length) % track.length;
  }
  state.projectiles = projectiles.filter((p) => p.life > 0);

  for (const s of slicks) {
    s.life -= dt;
    for (const r of racers) {
      if (r === s.owner || r.finishedAt) continue;
      const dz = Math.abs(r.progress - s.progress);
      if (dz < 260 && Math.abs(r.offset - s.offset) < 0.3) {
        if (spinKartOnce(r) === "spun" && r.livery === 0) {
          state.toast = "OIL SLICK — YOU SPIN!";
          state.toastT = 1.6;
        }
        s.life = 0;
      }
    }
    if (player && s.owner !== player) { /* player is racers[slot of YOU] */ }
  }
  state.slicks = slicks.filter((s) => s.life > 0);
}
