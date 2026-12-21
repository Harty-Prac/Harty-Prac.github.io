"use strict";
const root = document.documentElement;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Navigation */
const navbar = document.querySelector(".navbar");
const menuButton = document.querySelector(".menuButton");
const setMenu = open => { navbar.classList.toggle("open", open); menuButton.setAttribute("aria-expanded", open); };
const markTop = () => navbar.classList.toggle("top", scrollY < 40);
menuButton.addEventListener("click", () => setMenu(!navbar.classList.contains("open")));
document.querySelectorAll(".navLinks a").forEach(link => link.addEventListener("click", () => setMenu(false)));
addEventListener("keydown", event => { if (event.key === "Escape") setMenu(false); });
addEventListener("scroll", markTop, { passive: true });
markTop();

const navObserver = new IntersectionObserver(entries => entries.forEach(entry => {
  const link = document.querySelector(`.navLinks a[href="#${entry.target.id}"]`);
  if (entry.isIntersecting) link.setAttribute("aria-current", "true"); else link.removeAttribute("aria-current");
}), { rootMargin: "-45% 0px -50%" });
["about", "projects", "skills", "certificates", "contact"].forEach(id => navObserver.observe(document.getElementById(id)));

/* Paint picker: recolours the car and the page accent */
const paintButtons = [...document.querySelectorAll("[data-set]")];
const setPaint = name => {
  const chosen = paintButtons.find(button => button.dataset.set === name);
  if (!chosen) return;
  root.dataset.paint = name;
  paintButtons.forEach(button => button.setAttribute("aria-pressed", button === chosen));
  document.getElementById("paintName").textContent = chosen.textContent.trim();
  try { localStorage.setItem("paint", name); } catch { /* storage can be blocked */ }
};
paintButtons.forEach(button => button.addEventListener("click", () => setPaint(button.dataset.set)));
try { setPaint(localStorage.getItem("paint")); } catch { /* storage can be blocked */ }

/* Vroom Harty: tap a view, or swipe the car */
const turntable = document.getElementById("turntable");
const views = [...turntable.children];
const viewButtons = [...document.querySelectorAll(".viewButtons button")];
let viewIndex = 0;
const showView = index => {
  viewIndex = (index + views.length) % views.length;
  views.forEach((view, i) => view.classList.toggle("on", i === viewIndex));
  viewButtons.forEach((button, i) => button.setAttribute("aria-pressed", i === viewIndex));
};
viewButtons.forEach((button, i) => button.addEventListener("click", () => showView(i)));
let swipeStart = null;
turntable.addEventListener("pointerdown", event => { swipeStart = event.clientX; });
addEventListener("pointerup", event => {
  if (swipeStart === null) return;
  const distance = event.clientX - swipeStart;
  swipeStart = null;
  if (Math.abs(distance) > 40) showView(viewIndex + (distance < 0 ? 1 : -1));
});
addEventListener("pointercancel", () => { swipeStart = null; });

/* StudentPass screens */
const tabs = [...document.querySelectorAll("[role=tab]")];
const passShot = document.getElementById("passShot");
const passImage = passShot.querySelector("img");
const openTab = tab => {
  tabs.forEach(item => { item.setAttribute("aria-selected", item === tab); item.tabIndex = item === tab ? 0 : -1; });
  passShot.setAttribute("aria-labelledby", tab.id);
  passShot.scrollLeft = 0;
  Object.assign(passImage, { width: tab.dataset.w, height: tab.dataset.h, alt: tab.dataset.alt, src: tab.dataset.src });
};
tabs.forEach((tab, i) => {
  tab.addEventListener("click", () => openTab(tab));
  tab.addEventListener("keydown", event => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const next = tabs[(i + step + tabs.length) % tabs.length];
    openTab(next);
    next.focus();
  });
});

/* IllusionllI boot: the logo fills clockwise */
const sweepRing = document.getElementById("sweepRing");
let bootFrame = 0;
const boot = () => {
  cancelAnimationFrame(bootFrame);
  if (reduceMotion) return;
  const start = performance.now();
  const step = now => {
    const progress = Math.min((now - start) / 2600, 1);
    sweepRing.setAttribute("stroke-dasharray", `${progress * 100} 100`);
    if (progress < 1) bootFrame = requestAnimationFrame(step);
  };
  bootFrame = requestAnimationFrame(step);
};
document.getElementById("replay").addEventListener("click", boot);
new IntersectionObserver((entries, observer) => {
  if (entries[0].isIntersecting) { boot(); observer.disconnect(); }
}, { threshold: 0.6 }).observe(document.getElementById("osLogo"));
