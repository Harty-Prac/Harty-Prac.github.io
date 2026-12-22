"use strict";
/* Five small demos. Each one runs a cut-down version of what the real app does. */
const inView = (element, change) => new IntersectionObserver(entries => change(entries[0].isIntersecting)).observe(element);
const make = (tag, text, className) => { const element = document.createElement(tag); if (text !== undefined) element.textContent = text; if (className) element.className = className; return element; };

/* UPS Assistant: the Mustek status line, in the 8 byte pieces USB delivers, then decoded like the app does */
(() => {
  const box = byId("upsDemo"), names = ["Power Fail", "Battery Low", "AVR Active", "UPS Failed", "Standby", "Test in Progress", "Shutdown Active", "Beeper On"];
  const empty = 22, full = 27, delay = 8;
  const ups = { mode: "mains", volts: 27.0, since: 0, off: false };
  const bits = byId("upsBits"), log = byId("upsLog"), pieces = byId("upsRaw"), readings = byId("upsRead");
  const labels = ["Input V", "Fault V", "Output V", "Load %", "Hz", "Battery V"];
  for (let i = 0; i < 6; i++) pieces.append(make("li"));
  labels.forEach(label => { const cell = make("div"); cell.append(make("dt", label), make("dd")); readings.append(cell); });
  names.forEach(name => bits.append(make("li", name)));
  const note = (text, kind) => { log.prepend(make("li", text, kind)); while (log.children.length > 4) log.lastChild.remove(); };
  const wobble = (value, by) => value ? (value + (Math.random() - .5) * by) : 0;
  const read = () => {
    const input = ups.mode === "mains" ? wobble(230, 2) : ups.mode === "brownout" ? wobble(184, 3) : 0, onBattery = ups.mode === "cut";
    if (onBattery && !ups.off) { ups.volts = Math.max(empty, ups.volts - .25); ups.since++; } else if (!onBattery) { ups.volts = Math.min(27, ups.volts + .45); ups.since = 0; }
    const flags = [onBattery, onBattery && ups.volts < 23, ups.mode === "brownout", false, true, false, ups.off, onBattery].map(Number);
    const number = (value, size, digits = 1) => value.toFixed(digits).padStart(size, "0");
const output = ups.off ? 0 : onBattery ? wobble(220, 1) : ups.mode === "brownout" ? wobble(218, 2) : input;
    const values = [number(input, 5), number(input, 5), number(output, 5), ups.off ? "000" : "023", number(onBattery ? 0 : 50, 4), number(ups.volts, 4)];
    const line = `(${values.join(" ")} 25.0 ${flags.join("")}`;
    [...pieces.children].forEach((piece, i) => { piece.textContent = line.slice(i * 8, i * 8 + 8); });
    [...readings.children].forEach((cell, i) => { cell.lastChild.textContent = String(+values[i]); });
    [...bits.children].forEach((item, i) => item.classList.toggle("on", flags[i] === 1));
    const charge = Math.max(0, Math.min(100, Math.round((ups.volts - empty) / (full - empty) * 100)));
    byId("upsFill").style.transform = `scaleX(${charge / 100})`; byId("upsCharge").textContent = charge + "%";
    box.classList.toggle("battery", onBattery);
    if (onBattery && !ups.off) {
      const left = delay - ups.since;
      byId("upsState").textContent = left > 0 ? `On battery. Hibernating in ${left} s` : "PC hibernated safely";
      if (left <= 0) { ups.off = true; note(`[ALERT] Power fail delay ${delay} s exceeded, executing action: Hibernate`, "bad"); }
    } else if (!ups.off) byId("upsState").textContent = ups.mode === "brownout" ? "Mains low. The UPS is correcting it" : "All normal";
  };
  const change = mode => {
    if (mode === ups.mode) return;
    const before = ups.mode; ups.mode = mode; ups.off = false; ups.since = 0;
    if (mode === "cut") note("[ALERT] Power failure detected (on battery)", "bad");
    else { if (before === "cut") note("[INFO] Mains power restored", "good"); if (mode === "brownout") note("[WARN] AVR Active"); else if (before === "brownout") note("[INFO] AVR inactive"); }
    all("[data-mains]", box).forEach(button => button.setAttribute("aria-pressed", button.dataset.mains === mode));
    read();
  };
  all("[data-mains]", box).forEach(button => button.addEventListener("click", () => change(button.dataset.mains)));
  note("[INFO] Connected to UPS", "good"); read();
  let seen = false; inView(box, now => { seen = now; });
  setInterval(() => { if (seen && !document.hidden) read(); }, 1000);
})();

/* tasteEngine: the real scoring, using genres only */
(() => {
  const films = [["The Dark Knight", "Action|Thriller|Crime"], ["La La Land", "Comedy|Drama|Romance"], ["Alien", "Horror|Science Fiction"], ["Toy Story", "Family|Comedy|Animation|Adventure"], ["Hot Fuzz", "Crime|Action|Comedy"], ["Interstellar", "Adventure|Drama|Science Fiction"]];
  const shelf = [["Inception", 2010, "Action|Science Fiction|Crime"], ["Parasite", 2019, "Comedy|Thriller|Drama"], ["The Shining", 1980, "Horror|Thriller"], ["Mad Max: Fury Road", 2015, "Action|Adventure|Science Fiction"], ["Get Out", 2017, "Mystery|Thriller|Horror"], ["Skyfall", 2012, "Action|Adventure|Thriller"], ["Blade Runner 2049", 2017, "Science Fiction|Drama"], ["Whiplash", 2014, "Drama|Music|Thriller"], ["Spirited Away", 2001, "Animation|Family|Fantasy|Adventure"], ["Heat", 1995, "Crime|Drama|Action"], ["Shaun of the Dead", 2004, "Horror|Comedy"], ["Arrival", 2016, "Drama|Science Fiction|Mystery"], ["Gladiator", 2000, "Action|Drama|Adventure"], ["Knives Out", 2019, "Comedy|Crime|Mystery"], ["Baby Driver", 2017, "Action|Crime"], ["The Martian", 2015, "Science Fiction|Drama|Adventure"], ["Ratatouille", 2007, "Animation|Comedy|Family|Fantasy"], ["Se7en", 1995, "Crime|Mystery|Thriller"], ["Casino Royale", 2006, "Action|Crime|Thriller"], ["Snatch", 2000, "Crime|Comedy"]];
  const SHRINK = 5, ratings = new Map(), list = byId("tasteFilms"), pickBox = byId("tastePick"), again = byId("tasteAgain");
  let last = "";
  const recommend = () => {
    if (ratings.size < 3) { pickBox.replaceChildren(make("p", `Rate ${3 - ratings.size} more and I'll pick your next film.`)); again.hidden = true; return; }
    const scores = [...ratings.values()], mean = scores.reduce((sum, value) => sum + value, 0) / scores.length, seen = {};
    ratings.forEach((score, i) => films[i][1].split("|").forEach(genre => { const s = seen[genre] ||= { sum: 0, count: 0 }; s.sum += score; s.count++; }));
    const ranked = shelf.map(([title, year, genres]) => {
      let total = 0, weight = 0, evidence = 0; const why = [];
      genres.split("|").forEach(genre => {
        const s = seen[genre]; if (!s) return;
        const affinity = (s.sum + mean * SHRINK) / (s.count + SHRINK), w = Math.log2(s.count + 1);
        total += affinity * w; weight += w; evidence += s.count; why.push({ genre, average: s.sum / s.count, count: s.count, pull: (affinity - mean) * w });
      });
      return weight ? { title, year, predicted: total / weight, evidence, why: why.sort((a, b) => Math.abs(b.pull) - Math.abs(a.pull)) } : null;
    }).filter(Boolean).sort((a, b) => b.predicted - a.predicted).slice(0, 5);
    const options = ranked.filter(film => film.title !== last), pick = options[Math.random() * options.length | 0]; last = pick.title;
    const confidence = Math.min(95, Math.round(Math.log2(pick.evidence + 1) / Math.log2(60) * 100)), reasons = make("ul");
    pick.why.slice(0, 3).forEach(reason => reasons.append(make("li", `${reason.genre}: ${reason.average.toFixed(1)} over ${reason.count}`, reason.pull >= 0 ? "up" : "down")));
    pickBox.replaceChildren(make("strong", `${pick.title} (${pick.year})`), make("p", `Predicted ${pick.predicted.toFixed(1)} out of 10, ${confidence}% confident`), reasons);
    again.hidden = false;
  };
  films.forEach(([title], i) => {
    const row = make("li"), stars = make("div", undefined, "stars"); stars.setAttribute("role", "group"); stars.setAttribute("aria-label", "Rate " + title);
    for (let star = 1; star <= 5; star++) {
      const button = make("button", "★"); button.type = "button"; button.setAttribute("aria-label", `${star} of 5`); button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => { ratings.set(i, star * 2); [...stars.children].forEach((other, k) => { other.classList.toggle("lit", k < star); other.setAttribute("aria-pressed", k === star - 1); }); recommend(); });
      stars.append(button);
    }
    row.append(make("span", title), stars); list.append(row);
  });
  again.addEventListener("click", recommend); recommend();
})();

/* Season Pass: games stay shut until the day is done */
(() => {
  const box = byId("seasonDemo"), quests = all("[data-quest]", box), feed = byId("seasonFeed"), play = byId("seasonPlay"), state = byId("seasonState");
  let timer = 0;
  const say = (text, kind) => { feed.prepend(make("li", text, kind)); while (feed.children.length > 3) feed.lastChild.remove(); };
  const left = () => quests.filter(quest => quest.getAttribute("aria-pressed") !== "true").length;
  const show = () => { const open = !left(); box.classList.toggle("cleared", open); state.textContent = open ? "DAY CLEARED" : "LOCKED"; byId("seasonLeft").textContent = open ? "Games are open until 04:00" : `${left()} thing${left() === 1 ? "" : "s"} left today`; };
  quests.forEach(quest => quest.addEventListener("click", () => {
    const done = quest.getAttribute("aria-pressed") !== "true"; quest.setAttribute("aria-pressed", done);
    if (done) say(`+${quest.dataset.xp} XP  ${quest.querySelector("b").textContent}`, "good"); show();
  }));
  play.addEventListener("click", () => {
    if (!left()) { say("Have fun. You earned it.", "good"); return; }
    clearTimeout(timer); say("steam.exe started"); box.classList.remove("shut");
    timer = setTimeout(() => { say("steam.exe closed after 1.5 s", "bad"); box.classList.add("shut"); }, stage.paused ? 0 : 1500);
  });
  show();
})();

/* PassForge: fill a template, seal it, then try to change it */
(() => {
  const pass = byId("passCard"), seal = byId("passSeal"), verdict = byId("passVerdict"), fields = all("[data-field]");
  let sealed = null;
  const contents = () => JSON.stringify(fields.map(field => field.value).concat(pass.dataset.colour));
  const digest = async text => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))].map(byte => byte.toString(16).padStart(2, "0")).join("");
  const check = async () => {
    fields.forEach(field => { byId(field.dataset.field).textContent = field.value || "{{" + field.dataset.name + "}}"; });
    pass.classList.remove("good", "bad");
    if (!sealed) { verdict.textContent = "Not sealed yet. Wallet would refuse it."; return; }
    const now = await digest(contents()), same = now === sealed;
    pass.classList.add(same ? "good" : "bad");
    verdict.textContent = same ? "Sealed. SHA-256 " + now.slice(0, 16) + "…" : "Changed after sealing. Wallet refuses it.";
  };
  fields.forEach(field => field.addEventListener("input", check));
  all("[data-passcolour]").forEach(button => button.addEventListener("click", () => { pick(all("[data-passcolour]"), button); pass.dataset.colour = button.dataset.passcolour; check(); }));
  seal.addEventListener("click", async () => { sealed = await digest(contents()); check(); });
  const code = byId("passCode"), pen = code.getContext("2d"), size = 29; code.width = code.height = size * 4; pen.fillStyle = "#12061f";
  stage.qr.forEach((row, y) => { for (let x = 0; x < size; x++) if (row >> (size - 1 - x) & 1) pen.fillRect(x * 4, y * 4, 4, 4); });
  check();
})();

/* The Warriors: one instruction in, one line of C++ out */
(() => {
  const lines = [["addiu $sp, $sp, -16", "ctx.sp -= 16;"], ["lw    $t0, 0($a0)", "ctx.t0 = mem.read32(ctx.a0);"], ["addiu $t0, $t0, 1", "ctx.t0 += 1;"], ["sw    $t0, 0($a0)", "mem.write32(ctx.a0, ctx.t0);"], ["addiu $sp, $sp, 16", "ctx.sp += 16;"], ["jr    $ra", "return;"]];
  const from = byId("mips"), to = byId("cpp"), button = byId("recompile");
  lines.forEach(([before]) => from.append(make("li", before))); let timers = [];
  button.addEventListener("click", () => {
    timers.forEach(clearTimeout); to.replaceChildren(); [...from.children].forEach(line => line.classList.remove("done"));
    timers = lines.map(([, after], i) => setTimeout(() => { from.children[i].classList.add("done"); to.append(make("li", after)); if (i === lines.length - 1) button.textContent = "Run it again"; }, stage.paused ? 0 : i * 420));
  });
})();
