// Keyboard + mouse input. Hold the mouse to steer toward the pointer;
// click (or SPACE) fires the held item.

export function createInput(canvas, hooks) {
  const input = { up: false, down: false, left: false, right: false, drift: false, mouseSteer: 0, mouseDown: false };
  const keys = {
    ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
    ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
    ShiftLeft: "drift", ShiftRight: "drift",
  };
  addEventListener("keydown", (e) => {
    if (keys[e.code]) { input[keys[e.code]] = true; e.preventDefault(); }
    if (e.code === "Space") { e.preventDefault(); hooks.onItem(); }
    if (e.code === "Enter") hooks.onStart();
    if (e.code === "KeyP" || e.code === "Escape") hooks.onPause();
    if (e.code === "KeyR") hooks.onRestart();
    if (e.code === "KeyM") hooks.onMute();
  });
  addEventListener("keyup", (e) => { if (keys[e.code]) input[keys[e.code]] = false; });
  canvas.addEventListener("pointerdown", (e) => {
    input.mouseDown = true;
    hooks.onCanvasPress(e);
  });
  addEventListener("pointerup", () => { input.mouseDown = false; input.mouseSteer = 0; });
  canvas.addEventListener("pointermove", (e) => {
    if (!input.mouseDown) return;
    const r = canvas.getBoundingClientRect();
    input.mouseSteer = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2.4));
  });
  return input;
}
