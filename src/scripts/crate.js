import { localize } from './home-language.js';

const crate = document.querySelector('.crate');
const sleeves = [...crate.querySelectorAll('.sleeve')];
const [previous, next, first] = document.querySelectorAll('.flip button');
const counter = document.querySelector('.flip output');
const edges = [...crate.querySelectorAll('.sleeve-edge')];
for (const edge of edges) {
  edge.onclick = () => {
    const depth = Number(edge.dataset.peek);
    edge.classList.add('just-picked');
    flip(depth);
    if (edge.matches(':focus-visible')) sleeves[current].focus({ preventScroll: true });
  };
  edge.onpointerleave = () => edge.classList.remove('just-picked');
  edge.onblur = () => { if (!edge.matches(':hover')) edge.classList.remove('just-picked'); };
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let current = 0;

function updateLabels() {
  edges.forEach(edge => {
    const target = sleeves[(current + Number(edge.dataset.peek)) % sleeves.length];
    edge.setAttribute('aria-label', localize('切换到', 'Show ') + target.querySelector('h2').textContent);
  });
  counter.setAttribute('aria-label', sleeves[current].getAttribute('aria-label'));
}
updateLabels();
document.addEventListener('home-language', updateLabels);

function flip(step) {
  if (!step) return;
  const outgoing = sleeves[current];
  const moveFocus = document.activeElement === outgoing;
  current = (current + step + sleeves.length) % sleeves.length;
  sleeves.forEach((sleeve, i) => {
    sleeve.dataset.depth = (i - current + sleeves.length) % sleeves.length;
    sleeve.inert = i !== current;
  });
  updateLabels();
  first.disabled = current === 0;
  const front = sleeves[current];
  counter.querySelector('span').textContent = String(current + 1).padStart(2, '0');
  if (moveFocus) front.focus({ preventScroll: true });
  if (!reduced.matches) {
    const lifted = step > 0 ? outgoing : front;
    lifted.animate([
      { transform: 'none', opacity: 1, zIndex: 5 },
      { transform: 'translateX(-55%) scale(.96)', opacity: 0, zIndex: 5 },
    ], { duration: 320, easing: 'ease-out', direction: step > 0 ? 'normal' : 'reverse' });
  }
}
previous.onclick = () => flip(-1);
next.onclick = () => flip(1);
first.onclick = () => flip(-current);
document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest('.listening')) return;
  if (event.key === 'Home') {
    event.preventDefault();
    flip(-current);
  }
  if (event.key === 'ArrowLeft') flip(-1);
  if (event.key === 'ArrowRight') flip(1);
});

let lastWheel = -Infinity;
let distance = 0;
crate.addEventListener('wheel', event => {
  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
  if (event.ctrlKey || !delta) return;
  event.preventDefault();
  const gap = event.timeStamp - lastWheel;
  lastWheel = event.timeStamp;
  if (gap > 180) distance = 0;
  if (Math.abs(distance) >= 32) return;
  distance += delta * (event.deltaMode ? 32 : 1);
  if (Math.abs(distance) >= 32) flip(Math.sign(distance));
}, { passive: false });

let startX;
let swiped = false;
crate.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.target.closest('.sleeve-edge')) return;
  swiped = false;
  startX = event.clientX;
  sleeves[current].setPointerCapture(event.pointerId);
});
crate.addEventListener('pointercancel', () => { startX = undefined; });
crate.addEventListener('pointerup', event => {
  if (!event.isPrimary || startX === undefined) return;
  const delta = startX - event.clientX;
  startX = undefined;
  swiped = Math.abs(delta) > 36;
  if (swiped) flip(Math.sign(delta));
});
crate.addEventListener('click', event => {
  if (swiped && event.detail) event.preventDefault();
});
