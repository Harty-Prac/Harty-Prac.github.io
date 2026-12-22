"use strict";
const root = document.documentElement;
const byId = id => document.getElementById(id);
const all = (selector, base = document) => [...base.querySelectorAll(selector)];

/* Top bar */
const bar = document.querySelector(".bar"), menuButton = byId("menuButton"), motionButton = byId("motionButton");
const setMenu = open => { bar.classList.toggle("open", open); menuButton.setAttribute("aria-expanded", open); };
menuButton.addEventListener("click", () => setMenu(!bar.classList.contains("open")));
all(".barLinks a").forEach(link => link.addEventListener("click", () => setMenu(false)));
const showMotion = () => {
  root.classList.toggle("paused", stage.paused);
  motionButton.setAttribute("aria-pressed", stage.paused);
  motionButton.setAttribute("aria-label", stage.paused ? "Play animations" : "Pause animations");
};
motionButton.addEventListener("click", () => { stage.setPaused(!stage.paused); showMotion(); dispatchEvent(new Event("motionchange")); });
showMotion();
stage.onFps = fps => { byId("fps").textContent = fps; };
stage.onCount = count => { byId("shardCount").textContent = count.toLocaleString("en-GB"); };
if (stage.count) byId("shardCount").textContent = stage.count.toLocaleString("en-GB");

const sectionLinks = all(".barLinks a");
const sectionWatcher = new IntersectionObserver(entries => entries.forEach(entry => {
  const link = sectionLinks.find(item => item.hash === "#" + entry.target.dataset.nav);
  if (link) entry.isIntersecting ? link.setAttribute("aria-current", "true") : link.removeAttribute("aria-current");
}), { rootMargin: "-45% 0px -50%" });
all("[data-nav]").forEach(section => sectionWatcher.observe(section));

/* Portrait: leans towards the pointer */
const portrait = document.querySelector(".portrait");
if (matchMedia("(hover: hover)").matches) document.querySelector(".hero").addEventListener("pointermove", event => {
  if (stage.paused) return;
  const box = portrait.getBoundingClientRect();
  portrait.style.setProperty("--tiltY", ((event.clientX - box.left - box.width / 2) / innerWidth * 16).toFixed(2) + "deg");
  portrait.style.setProperty("--tiltX", (-(event.clientY - box.top - box.height / 2) / innerHeight * 12).toFixed(2) + "deg");
});

/* Showroom */
const showroom = byId("showroom"), views = all(".showroomView", showroom);
const pick = (buttons, chosen) => buttons.forEach(button => button.setAttribute("aria-pressed", button === chosen));
const viewButtons = all("[data-view]", showroom), paintButtons = all("[data-paint]", showroom);
viewButtons.forEach(button => button.addEventListener("click", () => {
  pick(viewButtons, button);
  views.forEach(view => view.classList.toggle("on", view.id === button.dataset.view));
}));
paintButtons.forEach(button => button.addEventListener("click", () => {
  pick(paintButtons, button);
  showroom.dataset.colour = button.dataset.paint;
  byId("paintName").textContent = button.dataset.name;
  byId("paintPrice").textContent = "SAR " + (9047047 + Number(button.dataset.extra)).toLocaleString("en-GB");
}));

/* StudentPass screens */
const tabs = all("[role=tab]"), passShot = byId("passShot"), passImage = passShot.querySelector("img");
const openTab = tab => {
  tabs.forEach(item => { item.setAttribute("aria-selected", item === tab); item.tabIndex = item === tab ? 0 : -1; });
  passShot.setAttribute("aria-labelledby", tab.id); passShot.scrollLeft = 0;
  Object.assign(passImage, { width: tab.dataset.w, height: tab.dataset.h, alt: tab.dataset.alt, src: tab.dataset.src });
};
tabs.forEach((tab, i) => {
  tab.addEventListener("click", () => openTab(tab));
  tab.addEventListener("keydown", event => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (step) { const next = tabs[(i + step + tabs.length) % tabs.length]; openTab(next); next.focus(); }
  });
});

/* StudentPass: one scan per code, like the real thing */
const scanner = byId("scanner"), scanResult = byId("scanResult"), scanTimer = byId("scanTimer");
const pass = { used: false, left: 15 };
const freshPass = () => { pass.used = false; pass.left = 15; stage.burn = 0; scanner.className = "scanner"; scanResult.textContent = "Ready to scan"; };
byId("scanButton").addEventListener("click", () => {
  scanner.className = "scanner " + (pass.used ? "invalid" : "valid");
  scanResult.textContent = pass.used ? "INVALID. This code has already been used" : "VALID. 20% off all drinks";
  if (!pass.used) { const box = document.querySelector("[data-shape=phone]").getBoundingClientRect(); stage.burn = 1; stage.shock(box.left + box.width / 2, box.top + box.height / 2); }
  pass.used = true;
});
let passVisible = false;
new IntersectionObserver(entries => { passVisible = entries[0].isIntersecting; }).observe(byId("studentpass"));
setInterval(() => { if (!passVisible || document.hidden) return; if (--pass.left <= 0) freshPass(); scanTimer.textContent = pass.left; }, 1000);

/* Ghost Mod: the eye loses you */
const ghostSwitch = byId("ghostSwitch");
const setGhost = on => {
  stage.ghost = on; ghostSwitch.setAttribute("aria-checked", on);
  byId("ghostNote").textContent = on ? "It has no idea where you are." : "The eye is watching you. Switch it on.";
};
ghostSwitch.addEventListener("click", () => setGhost(!stage.ghost));

/* IllusionllI: the logo fills clockwise, shakes, then opens into the desktop */
const bootScreen = byId("bootScreen");
const bars = ["4,26 14,28 14,92 4,94", "22,8 32,10 32,110 22,112", "40,8 50,10 50,110 40,112", "70,10 80,8 80,112 70,110", "88,10 98,8 98,112 88,110", "106,28 116,26 116,94 106,92"].map(bar => bar.split(" ").map(point => point.split(",").map(Number)));
const showDesktop = () => document.querySelector(".osShots").scrollIntoView({ behavior: "instant", block: "start" });
let booting = 0;
const endBoot = () => { cancelAnimationFrame(booting); booting = 0; bootScreen.hidden = true; };
const boot = () => {
  if (booting) return;
  if (stage.paused) { showDesktop(); return; }
  bootScreen.hidden = false;
  const pen = bootScreen.getContext("2d"), ratio = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight, start = performance.now();
  bootScreen.width = w * ratio; bootScreen.height = h * ratio;
  let moved = false;
  const frame = now => {
    const t = (now - start) / 1000, fill = Math.min(1, Math.max(0, (t - .3) / 1.9)), shake = t > 2.2 && t < 2.9 ? (t - 2.2) * 9 : 0, open = Math.max(0, (t - 2.9) / .85);
    const size = Math.min(w, h) * .4 / 120 * (1 + open ** 3 * 34), x = w / 2 + Math.sin(t * 91) * shake, y = h / 2 + Math.cos(t * 77) * shake * .6;
    pen.setTransform(ratio, 0, 0, ratio, 0, 0); pen.globalAlpha = 1; pen.clearRect(0, 0, w, h);
    pen.globalAlpha = Math.min(1, t * 5) * (1 - Math.max(0, open - .45) / .55); pen.fillStyle = "#050109"; pen.fillRect(0, 0, w, h);
    const halo = pen.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.min(w, h) * (.35 + fill * .4)); halo.addColorStop(0, `rgb(142 45 226/${.15 + fill * .4})`); halo.addColorStop(1, "rgb(142 45 226/0)"); pen.fillStyle = halo; pen.fillRect(0, 0, w, h);
    const trace = () => { pen.beginPath(); bars.forEach(bar => { bar.forEach(([px, py], i) => pen[i ? "lineTo" : "moveTo"](x + (px - 60) * size, y + (py - 60) * size)); pen.closePath(); }); };
    trace(); pen.strokeStyle = "#b46cff"; pen.lineWidth = 1.5; pen.stroke();
    pen.save(); pen.beginPath(); pen.moveTo(x, y); pen.arc(x, y, 130 * size, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * fill); pen.closePath(); pen.clip();
    trace(); pen.fillStyle = "#e6ccff"; pen.shadowColor = "#8e2de2"; pen.shadowBlur = open ? 0 : 40 * ratio; pen.fill(); pen.restore();
    if (open > .35 && !moved) { moved = true; showDesktop(); }
    if (open < 1) booting = requestAnimationFrame(frame); else endBoot();
  };
  booting = requestAnimationFrame(frame);
};
byId("bootButton").addEventListener("click", boot);
bootScreen.addEventListener("click", () => { endBoot(); showDesktop(); });

/* ExactiMenTech: a tiny page builder */
const builderPage = byId("builderPage"), builderHint = byId("builderHint");
all("[data-block]").forEach(button => button.addEventListener("click", () => {
  const block = document.createElement("button");
  block.type = "button"; block.className = "built " + button.dataset.block; block.setAttribute("aria-label", "Remove " + button.textContent.trim());
  block.innerHTML = "<i></i><i></i><i></i>";
  block.addEventListener("click", () => { block.remove(); builderHint.hidden = builderPage.querySelectorAll(".built").length > 0; });
  if (builderPage.querySelectorAll(".built").length >= 6) builderPage.querySelector(".built").remove();
  builderPage.append(block); builderHint.hidden = true;
}));

/* Boardzz: ten pads, every sound made on the spot with Web Audio */
let audio = null;
const voice = (type, from, to, length, volume = .3, delay = 0) => {
  const start = audio.currentTime + delay, tone = audio.createOscillator(), gain = audio.createGain();
  tone.type = type; tone.frequency.setValueAtTime(from, start); tone.frequency.exponentialRampToValueAtTime(Math.max(to, 1), start + length);
  gain.gain.setValueAtTime(volume, start); gain.gain.exponentialRampToValueAtTime(.001, start + length);
  tone.connect(gain).connect(audio.destination); tone.start(start); tone.stop(start + length);
};
const noise = (length, frequency, volume = .3, delay = 0, kind = "highpass") => {
  const start = audio.currentTime + delay, size = Math.ceil(audio.sampleRate * length), buffer = audio.createBuffer(1, size, audio.sampleRate), data = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
  const source = audio.createBufferSource(), filter = audio.createBiquadFilter(), gain = audio.createGain();
  source.buffer = buffer; filter.type = kind; filter.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, start); gain.gain.exponentialRampToValueAtTime(.001, start + length);
  source.connect(filter).connect(gain).connect(audio.destination); source.start(start);
};
const sounds = {
  kick: () => voice("sine", 160, 38, .38, .7),
  snare: () => { noise(.2, 1400, .35); voice("triangle", 220, 110, .12, .3); },
  hat: () => noise(.07, 7500, .25),
  clap: () => [0, .015, .03].forEach(delay => noise(.13, 1700, .22, delay, "bandpass")),
  bass: () => voice("sawtooth", 82, 41, .6, .22),
  laser: () => voice("square", 1900, 90, .32, .12),
  power: () => [220, 330, 440, 660].forEach((note, i) => voice("triangle", note, note, .22, .2, i * .07)),
  alarm: () => [0, .16, .32, .48].forEach((delay, i) => voice("square", i % 2 ? 660 : 880, i % 2 ? 660 : 880, .15, .09, delay)),
  drop: () => { voice("sine", 700, 30, 1.1, .5); noise(.9, 400, .12, .1, "lowpass"); },
  win: () => [523, 659, 784, 1047].forEach((note, i) => voice("sawtooth", note, note, i === 3 ? .6 : .18, .09, i * .11))
};
const pads = all("[data-sound]");
const hit = pad => {
  audio ||= new (window.AudioContext || window.webkitAudioContext)();
  audio.resume(); sounds[pad.dataset.sound](); stage.pulse = 1;
  const ring = document.querySelector("[data-shape=ring]").getBoundingClientRect(); stage.shock(ring.left + ring.width / 2, ring.top + ring.height / 2);
  pad.classList.remove("hit"); void pad.offsetWidth; pad.classList.add("hit");
};
pads.forEach(pad => pad.addEventListener("pointerdown", () => hit(pad)));
pads.forEach(pad => pad.addEventListener("keydown", event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); hit(pad); } }));
let padsVisible = false;
new IntersectionObserver(entries => { padsVisible = entries[0].isIntersecting; }, { threshold: .4 }).observe(byId("pads"));

/* Things to find, shared by search and the terminal */
const places = [
  ["ExactiMenTech", "The company I built and co-own", "#exactimentech", "entrepreneur business startup exact hosting laravel website builder"],
  ["IllusionllI", "My own operating system", "#illusionlli", "os linux rust illusion"],
  ["PAYDAY 3 mods", "Unmask Mod, Ghost Mod, Parkour Unleashed", "#mods", "nexus game modding payday3"],
  ["Boardzz", "Playable soundboard", "#boardzz", "sound audio app"],
  ["tasteEngine", "Film recommender, live", "#tasteEngine", "movie film taste app"],
  ["Season Pass for Real Life", "Games stay locked until the quest is done", "#seasonPass", "quests challenge app"],
  ["UPS Assistant", "Battery backup companion", "#upsAssistant", "power usb python mustek protocol"],
  ["PassForge", "Apple Wallet pass builder", "#passForge", "pkpass iphone"],
  ["The Warriors on PC", "Recompiling a PS2 game", "#warriors", "ps2 ghidra reverse engineering"],
  ["Vroom", "Car showroom web app", "#vroom", "cars hypercar php university"],
  ["StudentPass", "Student discounts with a rotating QR pass", "#studentpass", "student pass laravel vue"],
  ["AI", "Search race, agents, recommenders", "#ai", "artificial intelligence machine learning bfs dfs greedy astar"],
  ["AquaWise", "Irrigation agent, university", "#ai", "bayesian mdp"],
  ["Mercy AI", "Rules that put values first", "#mercy", "ethics python"],
  ["Games Unity", "One launcher for every game", "#python", "steam epic"],
  ["Network Combine", "Several connections, one tunnel", "#python", "udp multipath"],
  ["PenTest Toolkit", "Scans, with permission first", "#python", "nmap security hacking"],
  ["About me", "From Oxford to Jeddah", "#about"],
  ["Skills", "Terminal", "#skills"],
  ["Certificates", "Ten, all verifiable", "#certificates"],
  ["Contact", "GitHub, Nexus, LinkedIn", "#contact"],
  ["GitHub", "github.com/Harty-Prac", "https://github.com/Harty-Prac"],
  ["Nexus Mods", "HartyPrac", "https://www.nexusmods.com/profile/HartyPrac"],
  ["LinkedIn", "Abdullah Alqurshi", "https://www.linkedin.com/in/abdullah-alqurshi-393547357/"]
];
const travel = target => { if (target.startsWith("#")) document.querySelector(target).scrollIntoView({ behavior: stage.paused ? "auto" : "smooth" }); else window.open(target, "_blank", "noopener"); };

/* Search, Ctrl K */
const search = byId("search"), searchInput = byId("searchInput"), searchList = byId("searchList");
let found = [], chosen = 0;
const renderSearch = () => {
  const words = searchInput.value.toLowerCase().trim().split(/\s+/);
  found = places.filter(place => words.every(word => place.filter((part, i) => i !== 2).join(" ").toLowerCase().split(/[^a-z0-9]+/).some(part => part.startsWith(word)))).slice(0, 7);
  chosen = Math.min(chosen, Math.max(found.length - 1, 0));
  searchList.replaceChildren(...found.map(([name, about], i) => {
    const row = document.createElement("li"); row.id = "found" + i; row.role = "option"; row.setAttribute("aria-selected", i === chosen);
    const title = document.createElement("b"), note = document.createElement("span"); title.textContent = name; note.textContent = about; row.append(title, note);
    row.addEventListener("click", () => { chosen = i; go(); });
    return row;
  }));
  if (!found.length) { const row = document.createElement("li"); row.textContent = "Nothing by that name. Try “OS” or “car”."; searchList.append(row); }
  searchInput.setAttribute("aria-activedescendant", found.length ? "found" + chosen : "");
};
const openSearch = () => { setMenu(false); searchInput.value = ""; chosen = 0; renderSearch(); search.showModal(); searchInput.focus(); };
const go = () => { if (!found.length) return; search.close(); travel(found[chosen][2]); };
byId("searchButton").addEventListener("click", openSearch);
searchInput.addEventListener("input", () => { chosen = 0; renderSearch(); });
search.addEventListener("click", event => { if (event.target === search) search.close(); });
search.addEventListener("keydown", event => {
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  if (step && found.length) { event.preventDefault(); chosen = (chosen + step + found.length) % found.length; renderSearch(); }
  if (event.key === "Enter") { event.preventDefault(); go(); }
});
addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); search.open ? search.close() : openSearch(); return; }
  if (event.ctrlKey || event.metaKey || event.altKey || search.open || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
  if (event.key === "Escape") { setMenu(false); if (booting) endBoot(); }
  if (padsVisible && /^[0-9]$/.test(event.key)) hit(pads[(Number(event.key) + 9) % 10]);
});

/* Terminal */
const terminal = byId("terminal"), screen = byId("terminalScreen"), form = byId("terminalForm"), input = byId("terminalInput");
const history = []; let historyAt = 0;
const skillRows = all("#skillList div").map(row => [row.querySelector("dt").textContent, row.querySelector("dd").textContent]);
const narrow = matchMedia("(max-width: 860px)");
const pad = (text, size) => narrow.matches ? text + ": " : text + " ".repeat(Math.max(1, size - text.length));
const commands = {
  help: () => ["whoami      who I am", "skills      what I work with", "projects    everything I have built", "open <name> jump to a project, e.g. open vroom", "certs       my certificates", "contact     where to find me", "ghost       switch Ghost Mod on or off", "boot        start IllusionllI", "clear       empty the screen"],
  whoami: () => ["Abdullah Alqurshi, online as Harty Prac", "Entrepreneur, pen tester and freelance developer", "Built ExactiMenTech from the ground up, co-owner", "Computer Science student at Effat University, Jeddah"],
  skills: () => skillRows.map(([name, list]) => pad(name, 19) + list),
  projects: () => places.slice(0, 12).map(([name, about]) => pad(name, 27) + about),
  certs: () => all(".certGrid b").map(item => "✓ " + item.textContent),
  contact: () => ["github.com/Harty-Prac", "nexusmods.com/profile/HartyPrac", "linkedin.com/in/abdullah-alqurshi-393547357"],
  open: name => {
    const key = name.toLowerCase().replace(/[^a-z0-9]/g, ""), place = key && places.find(item => (item[0] + item[1] + (item[3] || "")).toLowerCase().replace(/[^a-z0-9]/g, "").includes(key));
    if (!place) return [name ? `open: nothing called "${name}"` : "open: which one? Try: open vroom"];
    setTimeout(() => travel(place[2]), 350); return ["Opening " + place[0]];
  },
  ghost: () => { setGhost(!stage.ghost); return [stage.ghost ? "Ghost Mod on. Go and look at the eye: open mods" : "Ghost Mod off. You are visible again."]; },
  boot: () => { setTimeout(boot, 250); return ["Starting IllusionllI"]; },
  sudo: () => ["harty is not in the sudoers file. This incident will be reported. To me."],
  ls: () => commands.projects(), exit: () => ["There is no exit. Only clear."]
};
const print = (text, className) => { const line = document.createElement("p"); line.textContent = text; if (className) line.className = className; screen.append(line); };
const run = text => {
  const [name, ...rest] = text.trim().split(/\s+/);
  print("└─$ " + text, "typed");
  if (name === "clear") screen.replaceChildren();
  else if (name) (Object.hasOwn(commands, name.toLowerCase()) ? commands[name.toLowerCase()](rest.join(" ")) : [`${name}: command not found. Type help.`]).forEach(line => print(line));
  screen.scrollTop = screen.scrollHeight;
};
form.addEventListener("submit", event => { event.preventDefault(); if (input.value.trim()) { history.push(input.value); run(input.value); } historyAt = history.length; input.value = ""; });
input.addEventListener("keydown", event => {
  const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
  if (step) { event.preventDefault(); historyAt = Math.max(0, Math.min(history.length, historyAt + step)); input.value = history[historyAt] || ""; }
});
all("[data-run]").forEach(button => button.addEventListener("click", () => run(button.dataset.run)));
screen.addEventListener("click", () => { if (!getSelection().toString() && matchMedia("(hover: hover)").matches) input.focus(); });
terminal.classList.add("live"); screen.replaceChildren(); run("skills");

/* Things that arrive as you reach them */
const arrivals = new IntersectionObserver(entries => entries.forEach(entry => {
  if (entry.isIntersecting) { entry.target.classList.add("in"); arrivals.unobserve(entry.target); }
}), { rootMargin: "0px 0px -12%" });
root.classList.add("js");
all("[data-arrive]").forEach(item => arrivals.observe(item));
