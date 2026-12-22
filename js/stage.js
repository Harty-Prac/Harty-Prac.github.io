"use strict";
/* The stage: one WebGL2 particle system, written without a library.
   The same shards fly from one shape to the next as you scroll. Shapes sit wherever
   the page puts their .visual box, so layout stays in CSS. */
const stage = (() => {
  const canvas = document.getElementById("stage");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const smallScreen = matchMedia("(max-width: 860px)").matches;
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, powerPreference: "high-performance" });
  const state = { paused: reduceMotion, pulse: 0, burn: 0, ghost: false, shock: () => {}, fps: 0, count: 0, onFps: null, setPaused: () => {} };
  const QR = "1fdeef7f,105f9941,1747135d,175a695d,17455e5d,104ab741,1fd5557f,1d3d00,16eaac4b,108fe771,19649066,180f11e1,1bf16cac,6185247,76fbe97,2305712,ed1779a,f3e58ae,1068f5b4,101cf24,f41dffc,1c3d1f,1fd1675a,1052e519,174415f5,175803ba,17530ea5,104ead9a,1fdb4f72".split(",").map(row => parseInt(row, 16));
  state.qr = QR;
  if (!gl) { document.documentElement.classList.add("noGl"); return state; }

  const COUNT = smallScreen ? 13000 : 24000;
  const STRIDE = 12;                     // int16 x, y, z, brightness, then int8 normal x, y, z, spare
  const KIND = { plain: 0, arena: 1, car: 2, bars: 3, ring: 4, eye: 5, phone: 6 };
  state.count = COUNT;

  const vertexSource = `#version 300 es
  precision highp float;
  layout(location=0) in vec4 fromPos; layout(location=1) in vec4 fromNormal;
  layout(location=2) in vec4 toPos;   layout(location=3) in vec4 toNormal;
  layout(location=4) in vec4 seed;
  uniform mat3 fromSpin, toSpin;
  uniform vec4 fromBox, toBox;        // centre x, centre y, scale (px), units
  uniform vec2 kinds, view, pointer;
  uniform vec3 shock;                 // x, y (px), seconds since the hit
  uniform float time, blend, pulse, sweep, blink, burn, dpr, burstSize;
  out float glow; out float angle; out float heat;

  vec4 shape(vec4 a, vec3 n, float kind, mat3 spin, float units) {
    vec3 p = a.xyz * units; float b = a.w;
    if (kind == 1.) {
      if (n.y > .5) {
        p.y += .07 * sin(p.x * 2.1 + time * .9) + .05 * sin(p.z * 3.3 - time * 1.4);
        p.z = mod(p.z + time * .12 + units, units * 2.) - units;
        b *= smoothstep(units, .2, abs(p.x)) * smoothstep(-units, -1., p.z) * smoothstep(2.9, 1.2, p.z);
        return vec4(p, b);
      }
      float r = length(p.xy), t = time * .22 / max(r, .35);
      p.xy = mat2(cos(t), -sin(t), sin(t), cos(t)) * p.xy;
      return vec4(spin * p, b);
    }
    if (kind == 3.) {
      float turn = fract(atan(p.x, p.y) / 6.2831853 + 1.);
      float lit = step(turn, sweep);
      b *= mix(.2, 1.15, lit) + smoothstep(.05, .0, abs(turn - sweep)) * 1.4 * step(sweep, .995);
      p.x += sin(time * 90.) * .006 * step(.995, sweep) * step(sweep, 1.06);
    }
    if (kind == 4.) {
      float a1 = atan(p.z, p.x);
      float level = .14 + .55 * abs(sin(a1 * 5. + time * 2.1) * sin(a1 * 3. - time * 1.3));
      p.y *= level * (.75 + pulse * 1.6);
      p.xz *= 1. + pulse * .12;
      b *= .55 + level + pulse * .6;
    }
    if (kind == 5.) p.y *= mix(1., .06, blink);
    if (kind == 6. && n.y > .5) { p += (seed.yzw - .5) * burn * vec3(2.6, 2.6, 1.6); b *= 1. - burn * .7; }
    p = spin * p;
    if (kind == 2.) b *= smoothstep(-.3, .3, (spin * n).z);
    return vec4(p, b);
  }

  void main() {
    float m = clamp(blend * 1.55 - seed.x * .55, 0., 1.); m = m * m * (3. - 2. * m);
    vec4 a = shape(fromPos, fromNormal.xyz, kinds.x, fromSpin, fromBox.w);
    vec4 b = shape(toPos, toNormal.xyz, kinds.y, toSpin, toBox.w);
    vec3 p = mix(a.xyz, b.xyz, m);
    float burst = sin(m * 3.14159);
    p += (seed.yzw - .5) * burst * burstSize;
    float twist = burst * (seed.x - .5) * 2.2; p.xz = mat2(cos(twist), -sin(twist), sin(twist), cos(twist)) * p.xz;
    p += .006 * sin(time * (1. + seed.y) + seed.z * 40.);
    float depth = 3.4 / max(3.4 - p.z, .4);
    vec2 px = mix(fromBox.xy, toBox.xy, m) + vec2(p.x, -p.y) * mix(fromBox.z, toBox.z, m) * depth;
    vec2 away = px - pointer; float near = exp(-dot(away, away) / (dpr * dpr * 9000.));
    px += normalize(away + .001) * near * 46. * dpr;
    vec2 out2 = px - shock.xy; float ringAt = shock.z * 1100. * dpr, band = (length(out2) - ringAt) / (110. * dpr);
    float hit = exp(-band * band) * exp(-shock.z * 2.1);
    px += normalize(out2 + .001) * hit * 105. * dpr;
    gl_Position = vec4(px / view * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
    float size = mix(1.5, 3.1, seed.y) + step(.985, seed.w) * 4.5;
    gl_PointSize = clamp(size * dpr * depth * 1.7, 2., 40.);
    glow = mix(a.w, b.w, m) * (.55 + .45 * smoothstep(.6, 1.35, depth)) + burst * .18 + near * .5 + hit * .9;
    glow *= .8 + .2 * sin(time * (2. + seed.z * 4.) + seed.w * 30.);
    angle = seed.z * 6.283 + time * (seed.y - .5) * 1.5;
    heat = clamp(glow * .75 + (seed.w - .5) * .35 + near * .5, 0., 1.);
  }`;

  const fragmentSource = `#version 300 es
  precision mediump float;
  in float glow; in float angle; in float heat; out vec4 colour;
  void main() {
    vec2 q = gl_PointCoord * 2. - 1.;
    q = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * q;
    float edge = max(abs(q.x) * .866 + q.y * .5, -q.y) - .34;       // a triangular shard, like the E
    float body = smoothstep(.12, -.04, edge);
    float halo = exp(-dot(q, q) * 3.6) * .3;
    vec3 tint = mix(vec3(.29, .04, .62), vec3(.56, .18, .95), smoothstep(0., .45, heat));
    tint = mix(tint, vec3(.93, .82, 1.), smoothstep(.55, 1., heat));
    colour = vec4(tint * (body + halo) * glow, 0.);                  // alpha 0: adds light to the page
  }`;

  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(program); gl.useProgram(program);
  const uniform = Object.fromEntries(["fromSpin", "toSpin", "fromBox", "toBox", "kinds", "view", "pointer", "time", "blend", "pulse", "sweep", "blink", "burn", "shock", "dpr", "burstSize"].map(name => [name, gl.getUniformLocation(program, name)]));

  /* Shapes */
  const random = Math.random, TAU = Math.PI * 2;
  const pack = plot => {
    const buffer = new ArrayBuffer(COUNT * STRIDE), view = new DataView(buffer);
    for (let i = 0; i < COUNT; i++) {
      const [x, y, z, light = .6, flag = 0] = plot(i / COUNT), at = i * STRIDE;
      [x, y, z, light].forEach((value, k) => view.setInt16(at + k * 2, Math.max(-1, Math.min(1, value)) * 32000, true));
      view.setInt8(at + 9, flag * 127);
    }
    return buffer;
  };
  const upload = data => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return buffer;
  };
  const extrude = (draw, width, height, depth) => {
    const board = new OffscreenCanvas(width, height), pen = board.getContext("2d", { willReadFrequently: true });
    draw(pen);
    const pixels = pen.getImageData(0, 0, width, height).data, filled = [], rim = [];
    const solid = (x, y) => x >= 0 && y >= 0 && x < width && y < height && pixels[(y * width + x) * 4 + 3] > 120;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (solid(x, y)) {
      filled.push(x, y);
      if (!solid(x - 1, y) || !solid(x + 1, y) || !solid(x, y - 1) || !solid(x, y + 1)) rim.push(x, y);
    }
    const span = Math.max(width, height) / 2;
    return pack(() => {
      const onRim = random() < .5, from = onRim ? rim : filled, k = (random() * from.length / 2 | 0) * 2;
      const side = random() < .5 ? -1 : 1;
      const z = onRim ? (random() < .7 ? side : random() * 2 - 1) * depth : side * depth;
      return [(from[k] + random() - width / 2) / span, -(from[k + 1] + random() - height / 2) / span, z, onRim ? .95 : .34 + random() * .2];
    });
  };

  const makers = {
    scatter: () => pack(() => { const a = random() * TAU, z = random() * 2 - 1, r = .5 + random() * .5, s = Math.sqrt(1 - z * z); return [Math.cos(a) * s * r, z * r, Math.sin(a) * s * r, .3]; }),
    arena: () => pack(t => {
      if (t < .5) {
        const line = random() < .5, a = random() * 2 - 1, b = (Math.round(random() * 32) / 16 - 1);
        return [line ? a : b, -.2, line ? b : a, .7, 1];
      }
      const arm = Math.floor(random() * 3) / 3 * TAU, r = .235 + Math.pow(random(), 1.8) * .17, a = arm + r * 17 + (random() - .5) * 1.5;
      return [Math.cos(a) * r, Math.sin(a) * r * 1.12, (random() - .5) * .12, .35 + random() * .5];
    }),
    phone: () => {
      const cells = []; QR.forEach((row, y) => { for (let x = 0; x < 29; x++) if (row >> (28 - x) & 1) cells.push([x, y]); });
      return pack(t => {
        if (t < .36) {                                    // body: a rounded frame with depth
          const w = .5, h = 1, r = .13, z = (random() < .5 ? 1 : -1) * .055;
          let x, y;
          if (random() < .2) { const a = random() * TAU; x = Math.sign(Math.cos(a)) * (w - r) + Math.cos(a) * r; y = Math.sign(Math.sin(a)) * (h - r) + Math.sin(a) * r; }
          else if (random() < .33) { x = (random() * 2 - 1) * (w - r); y = random() < .5 ? h : -h; }
          else { x = random() < .5 ? w : -w; y = (random() * 2 - 1) * (h - r); }
          return [x, y, random() < .25 ? (random() * 2 - 1) * .055 : z, .9];
        }
        if (t < .41) { const a = random() * TAU; return [Math.cos(a) * .035 + (random() - .5) * .16, .86 + Math.sin(a) * .03, .06, .9]; }
        if (t < .47) return [(random() * 2 - 1) * .3, -.58 - Math.floor(random() * 3) * .1, .06, .4];
        const [cx, cy] = cells[random() * cells.length | 0], s = .74 / 29;
        return [(cx + random() - 14.5) * s, -(cy + random() - 14.5) * s + .08, .07 + random() * .035, .55 + random() * .45, 1];
      });
    },
    bars: () => extrude(pen => {
      pen.scale(3, 3); pen.fillStyle = "#fff";
      ["4,26 14,28 14,92 4,94", "22,8 32,10 32,110 22,112", "40,8 50,10 50,110 40,112", "70,10 80,8 80,112 70,110", "88,10 98,8 98,112 88,110", "106,28 116,26 116,94 106,92"].forEach(points => {
        pen.beginPath(); points.split(" ").forEach(point => pen.lineTo(...point.split(","))); pen.fill();
      });
    }, 360, 360, .1),
    eye: () => pack(t => {
      if (t < .34) {                                      // lids
        const u = random() * 2 - 1, side = random() < .5 ? 1 : -1, open = (1 - u * u) * .56;
        return [u, side * open * (random() < .75 ? 1 : 1 + random() * .16), -u * u * .3, .9];
      }
      if (t < .78) {                                      // iris: spokes
        const spoke = Math.floor(random() * 72) / 72 * TAU, r = .17 + Math.sqrt(random()) * .27;
        return [Math.cos(spoke) * r, Math.sin(spoke) * r, .16 - r * .25, .35 + random() * .4];
      }
      if (t < .93) { const a = random() * TAU, r = random() < .5 ? .45 : .165; return [Math.cos(a) * r, Math.sin(a) * r, .1, 1]; }
      const reach = random(), a = (random() - .5) * .5 + (random() < .5 ? 0 : Math.PI);   // scan lines
      return [Math.cos(a) * (.5 + reach * .5), Math.sin(a) * (.5 + reach * .5) * .3, .05, .22];
    }),
    ring: () => pack(() => {
      const bar = Math.floor(random() * 84) / 84 * TAU, inner = random() < .3, r = inner ? .62 : .95, wide = (random() - .5) * .035;
      return [Math.cos(bar + wide) * r, random() * 2 - 1, Math.sin(bar + wide) * r, inner ? .35 : .7];
    }),
    word: () => extrude(pen => {
      pen.fillStyle = "#fff"; pen.textAlign = "center"; pen.textBaseline = "middle"; pen.font = "700 190px 'Chakra Petch'";
      if (smallScreen) { pen.fillText("HARTY", 320, 110); pen.fillText("PRAC", 320, 290); } else pen.fillText("HARTY PRAC", 600, 120);
    }, smallScreen ? 640 : 1200, smallScreen ? 400 : 240, smallScreen ? .06 : .035)
  };

  const scenes = [...document.querySelectorAll("[data-shape]")].map(box => ({ box, name: box.dataset.shape, kind: KIND[box.dataset.kind || "plain"], units: box.dataset.shape === "arena" ? 5 : 1, buffer: null }));
  const scatter = { name: "scatter", kind: 0, units: 2.4, buffer: upload(makers.scatter()) };
  const drag = { yaw: 0, speed: 0, from: null };

  const prepare = async () => {
    for (const scene of scenes) {
      try {
        if (scene.name === "car") {
          const data = await fetch("data/car.bin").then(reply => { if (!reply.ok) throw new Error(reply.status); return reply.arrayBuffer(); });
          scene.buffer = upload(data.slice(0, COUNT * STRIDE));
        } else if (scene.name === "exact") {
          const logo = new Image(); logo.src = "images/exactE.webp"; await logo.decode();
          scene.buffer = upload(extrude(pen => pen.drawImage(logo, 25, 0, 325, 360), 375, 360, .11));
        } else {
          if (scene.name === "word") await document.fonts.load("700 190px 'Chakra Petch'");
          scene.buffer = upload(makers[scene.name]());
        }
      } catch (error) { console.warn("Shape not available:", scene.name, error); scene.buffer = scatter.buffer; }
      await new Promise(done => setTimeout(done));        // let the page breathe between shapes
    }
  };

  const seeds = new Float32Array(COUNT * 4).map(random);
  const seedBuffer = upload(seeds);
  gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 0, 0);
  const attach = (slot, buffer) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(slot); gl.vertexAttribPointer(slot, 4, gl.SHORT, true, STRIDE, 0);
    gl.enableVertexAttribArray(slot + 1); gl.vertexAttribPointer(slot + 1, 4, gl.BYTE, true, STRIDE, 8);
  };
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(0, 0, 0, 0);

  let dpr = 1, width = 0, height = 0;
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, smallScreen ? 1.75 : 1.5);
    width = innerWidth; height = canvas.clientHeight;
    canvas.width = width * dpr; canvas.height = height * dpr;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uniform.view, canvas.width, canvas.height); gl.uniform1f(uniform.dpr, dpr);
  };
  addEventListener("resize", resize); resize();

  const pointer = { x: -9999, y: -9999, turnX: 0, turnY: 0, easeX: 0, easeY: 0 };
  addEventListener("pointermove", event => {
    pointer.x = event.pointerType === "touch" ? -9999 : event.clientX; pointer.y = event.clientY;
    pointer.turnX = event.clientX / width * 2 - 1; pointer.turnY = event.clientY / height * 2 - 1;
    if (drag.from !== null) { drag.speed = (event.clientX - drag.from) * .008; drag.yaw += drag.speed; drag.from = event.clientX; }
  }, { passive: true });
  document.addEventListener("pointerleave", () => { pointer.x = -9999; });
  document.querySelectorAll("[data-shape=car]").forEach(box => box.addEventListener("pointerdown", event => { drag.from = event.clientX; }));
  ["pointerup", "pointercancel"].forEach(name => addEventListener(name, () => { drag.from = null; }));

  const spin = (yaw, pitch) => {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    return [cy, sy * sp, -sy * cp, 0, cp, sp, sy, -cy * sp, cy * cp];
  };
  const pose = (scene, time) => {
    const px = pointer.easeX, py = pointer.easeY;
    switch (scene.name) {
      case "car": return spin(-.75 + time * .22 + drag.yaw, .24 + py * .08);
      case "eye": return state.ghost ? spin(Math.sin(time * .9) * .8 + Math.sin(time * 2.3) * .2, Math.sin(time * 1.3) * .4) : spin(px * .85, py * .55);
      case "ring": return spin(time * .25, .5 + py * .15);
      case "arena": return spin(px * .15, py * .1);
      case "word": return spin(Math.sin(time * .5) * .22 + px * .25, py * .15);
      default: return spin(Math.sin(time * .55) * .5 + px * .3, .08 + py * .15);
    }
  };
  const place = scene => {
    if (!scene.box) return [width / 2 * dpr, height / 2 * dpr, Math.max(width, height) * .5 * dpr, scene.units];
    const box = scene.box.getBoundingClientRect();
    const y = Math.max(-.7 * height, Math.min(1.7 * height, box.top + box.height / 2));
    const scale = scene.name === "arena" ? box.height * .52 : scene.name === "word" ? Math.min(box.width * .47, box.height * (smallScreen ? .6 : 1.4)) : Math.min(box.width * (scene.name === "phone" || scene.name === "exact" ? .4 : .49), box.height * (scene.name === "car" ? .62 : .42));
    return [(box.left + box.width / 2) * dpr, y * dpr, scale * dpr, scene.units];
  };

  const hit = { x: 0, y: 0, at: -9 };
  let burn = 0;
  state.shock = (x, y) => { hit.x = x; hit.y = y; hit.at = clock; };
  document.querySelectorAll(".visual, .hero, .contact").forEach(area => area.addEventListener("pointerdown", event => { if (!event.target.closest("a, button")) state.shock(event.clientX, event.clientY); }));

  // Slow device? Draw fewer shards. Readings under 10 mean the tab or screen is asleep, so they don't count.
  let drawn = COUNT, slow = 0;
  const easeOff = () => {
    slow = state.fps >= 10 && state.fps < 40 ? slow + 1 : 0;
    if (slow >= 4 && drawn > 7000) { drawn = Math.round(drawn * .7); slow = 0; state.count = drawn; state.onCount?.(drawn); }
  };

  let clock = 0, last = 0, entrance = 0, frames = 0, frameTime = 0, bound = "";
  const draw = (now, force) => {
    const step = Math.min((now - last) / 1000, .05); last = now;
    if (!state.paused) clock += step;
    entrance = state.paused ? 1 : Math.min(1, entrance + step / 1.9);
    pointer.easeX += (pointer.turnX - pointer.easeX) * .06; pointer.easeY += (pointer.turnY - pointer.easeY) * .06;
    if (drag.from === null) { drag.yaw += drag.speed; drag.speed *= .94; }
    state.pulse *= Math.pow(.02, step);

    let index = 0, blend = entrance;
    for (let i = scenes.length - 1; i > 0; i--) {
      const box = scenes[i].box.getBoundingClientRect(), progress = (1.12 * height - (box.top + box.height / 2)) / (.52 * height);
      if (progress > 0) { index = i; blend = Math.min(1, progress); break; }
    }
    if (state.paused && index) blend = blend > .5 ? 1 : 0;
    const to = scenes[index], from = index ? scenes[index - 1] : scatter;
    const toBuffer = to.buffer || scatter.buffer, fromBuffer = from.buffer || scatter.buffer;
    const key = index + (to.buffer ? "a" : "b") + (from.buffer ? "a" : "b");
    if (key !== bound) { attach(0, fromBuffer); attach(2, toBuffer); bound = key; }

    burn += (state.burn - burn) * (state.paused ? 1 : Math.min(1, step * 5));
    const fill = clock % 6.4;
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniformMatrix3fv(uniform.fromSpin, false, pose(from, clock)); gl.uniformMatrix3fv(uniform.toSpin, false, pose(to, clock));
    gl.uniform4fv(uniform.fromBox, place(from)); gl.uniform4fv(uniform.toBox, place(to));
    gl.uniform2f(uniform.kinds, from.buffer === scatter.buffer ? 0 : from.kind, to.buffer ? to.kind : 0);
    gl.uniform2f(uniform.pointer, state.ghost ? -99999 : pointer.x * dpr, pointer.y * dpr);
    gl.uniform3f(uniform.shock, hit.x * dpr, hit.y * dpr, clock - hit.at); gl.uniform1f(uniform.burn, burn);
    gl.uniform1f(uniform.time, clock); gl.uniform1f(uniform.blend, blend); gl.uniform1f(uniform.pulse, state.pulse);
    gl.uniform1f(uniform.sweep, state.paused ? 2 : Math.min(fill / 2.6, 1 + Math.max(0, fill - 2.6) * .2));
    gl.uniform1f(uniform.blink, state.paused ? 0 : Math.max(0, 1 - Math.abs((clock % 4.6) - 4.3) / .16));
    gl.uniform1f(uniform.burstSize, index ? .9 : .35);
    gl.drawArrays(gl.POINTS, 0, drawn);
    if (!force) {
      frames++; if (now - frameTime > 500) { state.fps = Math.round(frames * 1000 / (now - frameTime)); frames = 0; frameTime = now; state.onFps?.(state.fps); easeOff(); }
    }
  };
  let running = 0;                       // one loop at a time, however fast someone taps pause
  const loop = now => { running = 0; if (!state.paused) { draw(now); play(); } };
  const play = () => { running ||= requestAnimationFrame(loop); };
  const still = () => requestAnimationFrame(now => { if (state.paused) draw(now, true); });
  addEventListener("scroll", () => { if (state.paused) still(); }, { passive: true });
  addEventListener("resize", () => { if (state.paused) still(); });
  document.addEventListener("visibilitychange", () => { last = frameTime = performance.now(); frames = 0; });
  state.setPaused = paused => { state.paused = paused; last = performance.now(); if (paused) still(); else play(); };
  state.ready = prepare().then(() => { bound = ""; if (state.paused) still(); });
  last = frameTime = performance.now();
  if (state.paused) still(); else play();
  // phones can drop the graphics context in the background: start clean when it returns
  canvas.addEventListener("webglcontextlost", event => { event.preventDefault(); state.paused = true; });
  canvas.addEventListener("webglcontextrestored", () => location.reload());
  return state;
})();
