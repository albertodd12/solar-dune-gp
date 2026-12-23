// Tiny WebAudio synth: engine hum, pickup chime, boost whoosh, spin wobble.
// No audio files, no network. Starts on first user gesture.

export function createAudio() {
  let ctx = null, engine = null, engineGain = null, muted = false;
  function ensure() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engine = ctx.createOscillator();
      engine.type = "sawtooth";
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass"; filter.frequency.value = 700;
      engine.connect(filter).connect(engineGain).connect(ctx.destination);
      engine.start();
      return true;
    } catch { return false; }
  }
  function tone(freq, dur, type = "sine", vol = 0.16, slide = 0) {
    if (muted || !ensure()) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + dur);
  }
  return {
    unlock: ensure,
    setMuted(m) { muted = m; if (engineGain) engineGain.gain.value = 0; },
    get muted() { return muted; },
    engine(speedRatio, racing) {
      if (!ctx || muted) return;
      engine.frequency.value = 55 + speedRatio * 165;
      engineGain.gain.value = racing ? 0.035 + speedRatio * 0.03 : 0;
    },
    pickup() { tone(880, 0.12, "sine", 0.18); setTimeout(() => tone(1318, 0.16, "sine", 0.18), 70); },
    boost() { tone(220, 0.45, "sawtooth", 0.12, 660); },
    spin() { tone(620, 0.5, "triangle", 0.18, -480); },
    count(final) { tone(final ? 1046 : 523, final ? 0.4 : 0.18, "square", 0.14); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, "triangle", 0.18), i * 130)); },
  };
}
