"use strict";
/* The world tiles: one small live scene per project, drawn on canvas only while it is on screen. */
(() => {
  const TAU = Math.PI * 2, BRAND = "#8e2de2", LIGHT = "#c58bff", DEEP = "#4a0a7a";
  const ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
  const BARS = ["4,26 14,28 14,92 4,94", "22,8 32,10 32,110 22,112", "40,8 50,10 50,110 40,112", "70,10 80,8 80,112 70,110", "88,10 98,8 98,112 88,110", "106,28 116,26 116,94 106,92"].map(p => p.split(" ").map(q => q.split(",").map(Number)));

  const scenes = {
    drive(pen, w, h, t) {
      const horizon = h * .5, r = Math.min(w, h) * .27, sun = pen.createLinearGradient(0, horizon - r, 0, horizon);
      sun.addColorStop(0, "#e7c6ff"); sun.addColorStop(1, "#6a0dad");
      pen.fillStyle = sun; pen.beginPath(); pen.arc(w / 2, horizon, r, Math.PI, 0); pen.fill();
      pen.fillStyle = "#0b0418"; for (let i = 0; i < 5; i++) pen.fillRect(w / 2 - r, horizon - r * .1 - i * r * .16, r * 2, 1 + (5 - i) * .7);
      pen.strokeStyle = BRAND; pen.globalAlpha = .75; pen.beginPath();
      for (let i = -12; i <= 12; i++) { pen.moveTo(w / 2 + i * w / 60, horizon); pen.lineTo(w / 2 + i * w / 5, h); }
      for (let i = 0; i < 14; i++) { const p = (i + t * .9 % 1) / 14, y = horizon + (h - horizon) * p * p; pen.moveTo(0, y); pen.lineTo(w, y); }
      pen.stroke();
    },
    verify(pen, w, h, t) {
      const n = 13, size = Math.min(w, h * .62) * .72 / n, x0 = w / 2 - n * size / 2, y0 = h * .42 - n * size / 2;
      const beat = Math.floor(t / 2.4), part = t / 2.4 % 1;
      const on = (x, y, k) => { const s = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5; return s - Math.floor(s) > .5; };
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const corner = (x < 4 && y < 4) || (x > n - 5 && y < 4) || (x < 4 && y > n - 5);
        if (corner) continue;
        const swap = Math.max(0, Math.min(1, part * 3 - (x + y) / n * 1.2)), lit = on(x, y, swap > .5 ? beat + 1 : beat), s = Math.abs(swap * 2 - 1);
        if (lit) { pen.fillStyle = (x * 7 + y) % 5 ? BRAND : LIGHT; pen.fillRect(x0 + (x + .5 - s / 2) * size, y0 + y * size, size * s * .92, size * .92); }
      }
      pen.strokeStyle = LIGHT; pen.lineWidth = size * .7;
      [[0, 0], [n - 3.5, 0], [0, n - 3.5]].forEach(([x, y]) => { pen.strokeRect(x0 + (x + .35) * size, y0 + (y + .35) * size, size * 2.8, size * 2.8); pen.fillStyle = LIGHT; pen.fillRect(x0 + (x + 1.25) * size, y0 + (y + 1.25) * size, size, size); });
      pen.lineWidth = 2; pen.strokeStyle = BRAND; pen.beginPath(); pen.arc(w / 2, h * .42, n * size * .82, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - part)); pen.stroke();
    },
    boot(pen, w, h, t) {
      const s = Math.min(w * .7, h * .5) / 120, fill = Math.min(1, t % 5 / 2.6), cx = w / 2, cy = h * .42;
      const trace = () => { pen.beginPath(); BARS.forEach(bar => { bar.forEach(([x, y], i) => pen[i ? "lineTo" : "moveTo"](cx + (x - 60) * s, cy + (y - 60) * s)); pen.closePath(); }); };
      trace(); pen.strokeStyle = BRAND; pen.lineWidth = 1.4; pen.stroke();
      pen.save(); pen.beginPath(); pen.moveTo(cx, cy); pen.arc(cx, cy, 120 * s, -Math.PI / 2, -Math.PI / 2 + TAU * fill); pen.closePath(); pen.clip();
      trace(); pen.fillStyle = LIGHT; pen.shadowColor = BRAND; pen.shadowBlur = 24; pen.fill(); pen.restore();
    },
    stealth(pen, w, h, t) {
      const guards = [[.28, .22, 0], [.74, .4, 2.1], [.3, .62, 4.2]];
      const path = u => [w * (.5 + .34 * Math.sin(u * TAU)), h * (.42 + .3 * Math.sin(u * TAU * 2))];
      guards.forEach(([gx, gy, phase]) => {
        const x = w * gx, y = h * gy, a = Math.sin(t * .8 + phase) * 1.3 + phase, r = Math.min(w, h) * .42, cone = pen.createRadialGradient(x, y, 0, x, y, r);
        cone.addColorStop(0, "rgb(142 45 226/.75)"); cone.addColorStop(1, "rgb(142 45 226/0)");
        pen.fillStyle = cone; pen.beginPath(); pen.moveTo(x, y); pen.arc(x, y, r, a - .38, a + .38); pen.fill();
        pen.fillStyle = LIGHT; pen.beginPath(); pen.arc(x, y, 4, 0, TAU); pen.fill();
      });
      for (let i = 0; i < 26; i++) { const [x, y] = path((t * .07 - i * .006 + 1) % 1); pen.globalAlpha = (1 - i / 26) * .9; pen.fillStyle = "#fff"; pen.beginPath(); pen.arc(x, y, 3.4 * (1 - i / 34), 0, TAU); pen.fill(); }
    },
    build(pen, w, h, t) {
      const pw = Math.min(w * .74, h * .5), ph = pw * 1.02, x0 = w / 2 - pw / 2, y0 = h * .42 - ph / 2, k = t % 6;
      const blocks = [[0, 0, 1, .12], [0, .16, 1, .32], [0, .52, .31, .24], [.345, .52, .31, .24], [.69, .52, .31, .24], [0, .8, 1, .2]];
      pen.strokeStyle = DEEP; pen.setLineDash([5, 5]); pen.strokeRect(x0 - 8, y0 - 8, pw + 16, ph + 16); pen.setLineDash([]);
      blocks.forEach(([x, y, bw, bh], i) => {
        const p = ease(Math.max(0, Math.min(1, (k - i * .42) / .6))) * (1 - ease(Math.max(0, Math.min(1, (k - 5.2) / .6))));
        if (!p) return;
        const from = i % 2 ? w * 1.1 : -w * .4, bx = from + (x0 + x * pw - from) * p;
        pen.globalAlpha = p; pen.fillStyle = i === 1 ? BRAND : i > 1 && i < 5 ? "#5a16a0" : DEEP; pen.fillRect(bx, y0 + y * ph, bw * pw, bh * ph);
        pen.fillStyle = LIGHT; pen.fillRect(bx + 8, y0 + y * ph + 8, Math.min(bw * pw * .5, 60), 3);
      });
    },
    sound(pen, w, h, t) {
      const n = Math.max(12, Math.floor(w / 13)), gap = w / n;
      for (let i = 0; i < n; i++) {
        const u = i / n, a = (.12 + .88 * Math.abs(Math.sin(u * 9 + t * 1.7) * Math.sin(u * 4 - t * 1.1) * Math.sin(u * Math.PI))) * h * .46;
        const g = pen.createLinearGradient(0, h * .42 - a / 2, 0, h * .42 + a / 2); g.addColorStop(0, LIGHT); g.addColorStop(1, "#6a0dad");
        pen.fillStyle = g; pen.fillRect(i * gap + gap * .22, h * .42 - a / 2, gap * .56, a);
      }
    }
  };

  const tiles = [...document.querySelectorAll(".world canvas")].map(canvas => ({ canvas, pen: canvas.getContext("2d"), draw: scenes[canvas.dataset.scene], visible: false }));
  const paint = (tile, time) => {
    const { canvas, pen } = tile, ratio = Math.min(devicePixelRatio || 1, 1.5), w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w) return;
    const cw = Math.round(w * ratio), ch = Math.round(h * ratio);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    pen.setTransform(ratio, 0, 0, ratio, 0, 0); pen.clearRect(0, 0, w, h); pen.globalAlpha = 1; pen.lineWidth = 1;
    tile.draw(pen, w, h, time);
  };
  let running = false;
  const loop = now => {
    const active = tiles.filter(tile => tile.visible);
    active.forEach(tile => paint(tile, now / 1000 + 2));
    running = active.length > 0 && !stage.paused;
    if (running) requestAnimationFrame(loop);
  };
  const wake = () => { if (!running) { running = true; requestAnimationFrame(loop); } };
  const watcher = new IntersectionObserver(entries => { entries.forEach(entry => { tiles.find(tile => tile.canvas === entry.target).visible = entry.isIntersecting; }); wake(); });
  tiles.forEach(tile => watcher.observe(tile.canvas));
  addEventListener("resize", wake); addEventListener("motionchange", wake);
})();
