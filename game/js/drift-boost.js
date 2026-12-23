// Drift with intent: hold SHIFT while steering at speed to charge four
// boost segments; release to fire the boost. Sparks change colour per tier.

export function createDriftState() {
  return { drifting: false, charge: 0, tier: 0, direction: 0 };
}

export function updateDriftCharge(drift, input, speedRatio, dt) {
  const steering = input.left ? -1 : input.right ? 1 : 0;
  if (!drift.drifting && input.drift && steering !== 0 && speedRatio > 0.38) {
    drift.drifting = true;
    drift.direction = steering;
    drift.charge = 0;
  }
  if (drift.drifting) {
    if (!input.drift || speedRatio < 0.3) return releaseDriftBoost(drift);
    drift.charge = Math.min(1, drift.charge + dt * 0.55);
    drift.tier = drift.charge >= 0.75 ? 3 : drift.charge >= 0.5 ? 2 : drift.charge >= 0.25 ? 1 : 0;
    if (steering !== 0) drift.direction = steering;
  }
  return 0;
}

export function releaseDriftBoost(drift) {
  const tier = drift.tier;
  drift.drifting = false;
  drift.charge = 0;
  drift.tier = 0;
  // Seconds of boost earned: only a held drift pays out.
  return tier >= 3 ? 1.9 : tier === 2 ? 1.3 : tier === 1 ? 0.8 : 0;
}

export const DRIFT_SPARK_COLORS = ["#ffffff", "#ffd166", "#ff9f43", "#2ce8f5"];
