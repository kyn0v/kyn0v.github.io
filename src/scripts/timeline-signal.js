const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden', 'true');
const ctx = canvas.getContext('2d');
let frame;
let selected;

const containerOf = link => link.closest('li') ?? link;
const hostOf = link => link.querySelector('.archive-name') ?? link;

function stop() {
  cancelAnimationFrame(frame);
  if (selected) containerOf(selected).classList.remove('signal-active');
  selected?.classList.remove('signal-ready');
  selected = null;
  canvas.remove();
}

function settle() {
  cancelAnimationFrame(frame);
  canvas.remove();
  selected.classList.add('signal-ready');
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
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.ceil(width * ratio);
  canvas.height = Math.ceil(height * ratio);
  ctx.scale(ratio, ratio);
  ctx.strokeStyle = getComputedStyle(link).getPropertyValue('--signal').trim();
  ctx.lineWidth = 1.25;
  ctx.lineJoin = 'round';
  const cycles = Math.max(2, width / 24);
  const start = performance.now();

  function draw(now) {
    const t = Math.max(0, now - start) / 950;
    ctx.clearRect(0, 0, width, height);
    ctx.globalAlpha = Math.min(1, t * 14);
    ctx.beginPath();
    if (t >= 1) return settle();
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

for (const link of document.querySelectorAll('.archive-title, .record-quote a')) {
  const container = containerOf(link);
  link.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') pulse(link);
  });
  container.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse' && selected === link && !link.matches(':focus-visible')) stop();
  });
  link.addEventListener('focus', () => {
    if (link.matches(':focus-visible')) pulse(link);
  });
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (link.classList.contains('signal-ready')) return;
    event.preventDefault();
    pulse(link);
    if (event.detail === 0 && canvas.isConnected) settle();
  });
}

document.addEventListener('pointerdown', event => {
  if (selected && !containerOf(selected).contains(event.target)) stop();
});
window.addEventListener('popstate', stop);
