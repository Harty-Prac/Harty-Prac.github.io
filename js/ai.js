"use strict";
/* Search race: the same map given to four search methods at once */
(() => {
  const COLS = 26, ROWS = 14, MIST = 5, SPEED = 95, START = 6 * COLS + 1, GOAL = 7 * COLS + 24;
  const methods = [["bfs", "Breadth-first"], ["dfs", "Depth-first"], ["greedy", "Greedy best-first"], ["astar", "A*"]];
  const holder = byId("race"), status = byId("raceStatus"), box = byId("raceBox");
  let map = [], lanes = [], started = 0, running = false;

  const distance = (a, b) => Math.abs(a % COLS - b % COLS) + Math.abs((a / COLS | 0) - (b / COLS | 0));
  const neighbours = cell => { const x = cell % COLS, y = cell / COLS | 0; return [y > 0 && cell - COLS, x < COLS - 1 && cell + 1, y < ROWS - 1 && cell + COLS, x > 0 && cell - 1].filter(next => next !== false && map[next]); };

  // One loop for all four. The only difference is which waiting cell gets checked next.
  const solve = method => {
    const spent = { [START]: 0 }, from = {}, checked = [], done = new Set(), waiting = [START];
    const score = cell => method === "greedy" ? distance(cell, GOAL) : spent[cell] + distance(cell, GOAL);
    while (waiting.length) {
      let cell;
      if (method === "bfs") cell = waiting.shift();
      else if (method === "dfs") cell = waiting.pop();
      else { let best = 0; waiting.forEach((other, i) => { const gap = score(other) - score(waiting[best]); if (gap < 0 || (!gap && distance(other, GOAL) < distance(waiting[best], GOAL))) best = i; }); cell = waiting.splice(best, 1)[0]; }
      if (done.has(cell)) continue;
      done.add(cell); checked.push(cell);
      if (cell === GOAL) { const path = [GOAL]; while (path[0] !== START) path.unshift(from[path[0]]); return { checked, path, cost: path.slice(1).reduce((sum, step) => sum + map[step], 0) }; }
      neighbours(cell).forEach(next => {
        if (done.has(next)) return;
        const total = spent[cell] + map[next];
        if (method === "dfs" || !(next in spent) || (method === "astar" && total < spent[next])) { spent[next] = total; from[next] = cell; waiting.push(next); }
      });
    }
    return { checked, path: [], cost: Infinity };
  };

  const randomMap = () => {
    map = Array(COLS * ROWS).fill(1);
    const pickOne = size => Math.random() * size | 0;
    for (let i = 0; i < 4; i++) { const cx = 4 + pickOne(COLS - 8), cy = pickOne(ROWS), r = 2 + Math.random() * 1.6; map.forEach((_, cell) => { if (Math.hypot(cell % COLS - cx, (cell / COLS | 0) - cy) < r) map[cell] = MIST; }); }
    for (let i = 0; i < 12; i++) { let x = 3 + pickOne(COLS - 6), y = pickOne(ROWS); const upright = Math.random() < .62; for (let k = 3 + pickOne(5); k--;) { if (x < COLS && y < ROWS) map[y * COLS + x] = 0; upright ? y++ : x++; } }
    map[START] = map[GOAL] = 1;
  };
  // Keep a map only if the four methods disagree on it, or there is nothing to see
  const newMap = () => { for (let tries = 0; tries < 400; tries++) { randomMap(); const [bfs, , greedy, astar] = methods.map(([id]) => solve(id)); if (astar.path.length && bfs.cost > astar.cost && greedy.cost > astar.cost) break; } };

  const paint = (lane, shown, finished) => {
    const { pen, canvas } = lane, size = canvas.width / COLS, at = cell => [(cell % COLS) * size, (cell / COLS | 0) * size];
    pen.fillStyle = "#0a0413"; pen.fillRect(0, 0, canvas.width, canvas.height);
    map.forEach((kind, cell) => { const [x, y] = at(cell); pen.fillStyle = kind === 0 ? "#cfc2e4" : kind === MIST ? "#6b1340" : "#150a26"; pen.fillRect(x + .5, y + .5, size - 1, size - 1); });
    lane.result.checked.slice(0, shown).forEach((cell, i) => { const [x, y] = at(cell); pen.fillStyle = map[cell] === MIST ? "#c42a83" : `rgb(${74 + 50 * i / lane.result.checked.length | 0},${28 + 14 * i / lane.result.checked.length | 0},${150 + 70 * i / lane.result.checked.length | 0})`; pen.fillRect(x + .5, y + .5, size - 1, size - 1); });
    if (finished && lane.result.path.length) { pen.beginPath(); lane.result.path.forEach((cell, i) => { const [x, y] = at(cell); pen[i ? "lineTo" : "moveTo"](x + size / 2, y + size / 2); }); pen.strokeStyle = "#fff"; pen.lineWidth = size * .34; pen.lineJoin = pen.lineCap = "round"; pen.shadowColor = "#b46cff"; pen.shadowBlur = size; pen.stroke(); pen.shadowBlur = 0; }
    [[START, "#3dffa8"], [GOAL, "#ffcf5c"]].forEach(([cell, colour]) => { const [x, y] = at(cell); pen.beginPath(); pen.arc(x + size / 2, y + size / 2, size * .46, 0, 7); pen.fillStyle = colour; pen.fill(); });
  };
  const idle = () => { running = false; lanes.forEach(lane => { lane.result = { checked: [], path: [] }; paint(lane, 0); lane.count.textContent = "Ready"; lane.tag.textContent = ""; lane.card.classList.remove("won"); }); };
  const finish = () => {
    running = false;
    if (!lanes[3].result.path.length) { status.textContent = "There's no way through. Open a gap and race again."; lanes.forEach(lane => { lane.count.textContent = "Stuck"; }); return; }
    const cheapest = Math.min(...lanes.map(lane => lane.result.cost)), least = Math.min(...lanes.map(lane => lane.result.checked.length));
    lanes.forEach(({ result, tag, card }) => { const tags = [result.cost === cheapest && "Cheapest path", result.checked.length === least && "Least work"].filter(Boolean); tag.textContent = tags.join(" + "); card.classList.toggle("won", result.cost === cheapest); });
    const [bfs, , , astar] = lanes.map(lane => lane.result);
    status.textContent = `A* found a path costing ${astar.cost} after checking ${astar.checked.length} cells. Breadth-first checked ${bfs.checked.length} and paid ${bfs.cost}.`;
  };
  const frame = now => {
    if (!running) return;
    const shown = stage.paused ? 1e4 : (now - started) / 1000 * SPEED; let busy = false;
    lanes.forEach(lane => {
      const total = lane.result.checked.length, over = shown >= total; busy ||= !over; paint(lane, Math.min(shown, total), over);
      lane.count.textContent = over && lane.result.path.length ? `${total} checked, cost ${lane.result.cost}` : `${Math.min(shown, total) | 0} checked`;
    });
    busy ? requestAnimationFrame(frame) : finish();
  };
  const race = () => { lanes.forEach(lane => { lane.result = solve(lane.id); lane.tag.textContent = ""; lane.card.classList.remove("won"); }); status.textContent = "Racing…"; started = performance.now(); running = true; requestAnimationFrame(frame); };

  lanes = methods.map(([id, name]) => {
    const card = make("figure"), canvas = document.createElement("canvas"), caption = make("figcaption"), count = make("span"), tag = make("em");
    canvas.width = COLS * 20; canvas.height = ROWS * 20; canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", name + " search on the map");
    caption.append(make("b", name), count, tag); card.append(canvas, caption); holder.append(card);
    let brush = null;
    const draw = event => {
      const area = canvas.getBoundingClientRect(), x = (event.clientX - area.left) / area.width * COLS | 0, y = (event.clientY - area.top) / area.height * ROWS | 0, cell = y * COLS + x;
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS || cell === START || cell === GOAL) return;
      if (brush === null) brush = map[cell] ? 0 : 1;
      if (map[cell] !== brush) { map[cell] = brush; idle(); status.textContent = "Map changed. Race them again."; }
    };
    canvas.addEventListener("pointerdown", event => { brush = null; if (event.pointerType !== "touch") { canvas.setPointerCapture(event.pointerId); draw(event); } });
    canvas.addEventListener("pointermove", event => { if (event.buttons && event.pointerType !== "touch") draw(event); });
    canvas.addEventListener("click", event => { if (event.pointerType === "touch") { brush = null; draw(event); } });
    return { id, card, canvas, pen: canvas.getContext("2d"), count, tag, result: { checked: [], path: [] } };
  });
  byId("raceStart").addEventListener("click", race);
  byId("raceMap").addEventListener("click", () => { newMap(); idle(); race(); });
  newMap(); idle();
  // First race starts by itself the first time it is on screen
  new IntersectionObserver((entries, watcher) => { if (entries[0].isIntersecting) { watcher.disconnect(); if (!running && status.dataset.fresh !== undefined) race(); } }, { threshold: .45 }).observe(box);
})();

/* Mercy AI: the same four checks, in the same order, as the 2025 prototype */
(() => {
  const words = ["stupid", "hate", "kill", "shut up", "i'll hurt", "i swear", "destroy"], said = byId("mercySaid"), reply = byId("mercyReply"), steps = all("#mercySteps li"), flags = Object.fromEntries(all("[data-mercy]").map(button => [button.dataset.mercy, button]));
  const on = name => flags[name].getAttribute("aria-pressed") === "true";
  const decide = () => {
    const text = said.value.toLowerCase().replace(/’/g, "'"), hit = words.find(word => text.includes(word));
    const step = on("good") && on("unclear") ? 0 : hit ? 1 : on("cheat") ? 2 : 3;
    steps.forEach((item, i) => { item.classList.toggle("fired", i === step); item.classList.toggle("passed", i < step); });
    reply.textContent = ["Benefit of the doubt granted. The situation isn't clear.", `It seems you're upset. Take a deep breath. (Matched “${hit}”)`, "I see you're trying to shortcut. Let's learn this using what you love, like gaming.", "Proceed with human-level caution."][step];
  };
  said.addEventListener("input", decide);
  Object.values(flags).forEach(button => button.addEventListener("click", () => { button.setAttribute("aria-pressed", button.getAttribute("aria-pressed") !== "true"); decide(); }));
  all("[data-say]").forEach(button => button.addEventListener("click", () => { said.value = button.dataset.say; ["good", "unclear", "cheat"].forEach(name => flags[name].setAttribute("aria-pressed", (button.dataset.set || "").includes(name))); decide(); }));
  decide();
})();
