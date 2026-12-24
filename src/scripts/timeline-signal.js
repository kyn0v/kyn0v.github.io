const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = document.createElement('canvas');
canvas.className = 'signal-wave';
canvas.setAttribute('aria-hidden', 'true');
const ctx = canvas.getContext('2d');
let frame;
let selected;

const SIGNAL_SELECTOR = [
  '.archive-title',
  '.record-quote a',
  '.video-links a',
  '.print-error a',
  '.printout article a',
  '.post-body a',
  '.resume .project-link',
  '.resume .ri-desc a',
  '.resume .ri-desc-inline a',
  'footer:not(.record-footer) a',
].join(', ');

const signalLink = target => (target instanceof Element ? target.closest(SIGNAL_SELECTOR) : null);
const containerOf = link => (link.classList.contains('archive-title') ? link.closest('li') : null) ?? link;
const hostOf = link => link.querySelector('.archive-name') ?? link;

function stop() {
  cancelAnimationFrame(frame);
  if (selected) {
    containerOf(selected).classList.remove('signal-active');
    hostOf(selected).classList.remove('signal-line');
    selected.classList.remove('signal-ready');
  }
  selected = null;
  canvas.remove();
}

function settle() {
  cancelAnimationFrame(frame);
  selected.classList.add('signal-ready');
  if (!ctx || !canvas.isConnected || !canvas.clientWidth) {
    canvas.remove();
    hostOf(selected).classList.add('signal-line');
    return;
  }
  // Keep the final stroke on the same pixel grid as the moving wave.
  const { width, height } = canvas.getBoundingClientRect();
  ctx.clearRect(0, 0, width, height);
  ctx.globalAlpha = 1;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, height / 2);
  ctx.lineTo(width, height / 2);
  ctx.stroke();
}

// A plucked string with decaying harmonics, driven into asymmetric clipping.
function fuzz(phase, age) {
  const string = Math.sin(phase) + Math.exp(-4 * age) * (
    .36 * Math.sin(2 * phase + .7) + .24 * Math.sin(3 * phase) + .13 * Math.sin(5 * phase + age * 8)
  );
  const gain = 1 + 6 * Math.exp(-4 * age);
  return Math.tanh(gain * string + .18) * (string > 0 ? 1 : .84);
}

function pulse(link) {
  if (selected === link) return;
  stop();
  selected = link;
  containerOf(link).classList.add('signal-active');
  if (reducedMotion.matches || !ctx) return settle();
  hostOf(link).append(canvas);
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return settle();
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.ceil(width * ratio);
  canvas.height = Math.ceil(height * ratio);
  ctx.scale(canvas.width / width, canvas.height / height);
  ctx.strokeStyle = getComputedStyle(link).getPropertyValue('--signal').trim() || getComputedStyle(link).color;
  ctx.lineJoin = 'round';
  const cycles = Math.max(2, width / 24);
  let start;

  function draw(now) {
    start ??= now;
    const t = (now - start) / 950;
    ctx.clearRect(0, 0, width, height);
    ctx.globalAlpha = Math.min(1, t * 14);
    ctx.beginPath();
    if (t >= 1) return settle();
    ctx.lineWidth = 1 + .25 * (1 - t);
    for (let i = 0; i <= canvas.width; i++) {
      const position = i / canvas.width;
      const age = t - position * .64;
      if (age < 0) break;
      const envelope = Math.min(1, age * 28, (1 - t) * 5) * Math.exp(-3.6 * age);
      const phase = 2 * Math.PI * (position * cycles - t * 4);
      ctx.lineTo(position * width, height / 2 - fuzz(phase, age) * envelope * 5.6);
    }
    ctx.stroke();
    frame = requestAnimationFrame(draw);
  }
  frame = requestAnimationFrame(draw);
}

document.addEventListener('pointerover', event => {
  if (event.pointerType !== 'mouse') return;
  const link = signalLink(event.target);
  if (link && link !== selected) pulse(link);
});

document.addEventListener('pointerout', event => {
  if (event.pointerType !== 'mouse' || !selected) return;
  const container = containerOf(selected);
  if (!container.contains(event.relatedTarget) && !selected.matches(':focus-visible')) stop();
});

document.addEventListener('focusin', event => {
  const link = signalLink(event.target);
  if (link?.matches(':focus-visible')) pulse(link);
});

document.addEventListener('click', event => {
  const link = signalLink(event.target);
  if (!link) return;
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  if (link.classList.contains('signal-ready')) return;
  event.preventDefault();
  pulse(link);
  if (event.detail === 0 && canvas.isConnected) settle();
}, true);

document.addEventListener('pointerdown', event => {
  if (selected && !containerOf(selected).contains(event.target)) stop();
});
window.addEventListener('popstate', stop);
