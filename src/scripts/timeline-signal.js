const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden', 'true');
const ctx = canvas.getContext('2d');
let frame;
let releaseTimer;
let activeRow;

function stop() {
  cancelAnimationFrame(frame);
  clearTimeout(releaseTimer);
  activeRow?.classList.remove('signal-active');
  activeRow = null;
  canvas.remove();
}

// A plucked string with decaying harmonics, driven into asymmetric clipping.
function fuzz(phase, age) {
  const string = Math.sin(phase) + Math.exp(-4 * age) * (
    .36 * Math.sin(2 * phase + .7) + .24 * Math.sin(3 * phase) + .13 * Math.sin(5 * phase + age * 8)
  );
  const gain = 1 + 6 * Math.exp(-4 * age);
  return Math.tanh(gain * string + .18) * (string > 0 ? 1 : .84);
}

function pulse(title, timed = false) {
  stop();
  if (timed) {
    activeRow = title.closest('li');
    activeRow.classList.add('signal-active');
    releaseTimer = setTimeout(stop, 1800);
  }
  if (reducedMotion.matches || !ctx) return;
  title.append(canvas);
  const { width, height } = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.ceil(width * ratio);
  canvas.height = Math.ceil(height * ratio);
  ctx.scale(ratio, ratio);
  ctx.strokeStyle = getComputedStyle(title).getPropertyValue('--signal').trim();
  ctx.lineWidth = 1.25;
  ctx.lineJoin = 'round';
  const cycles = Math.max(2, width / 24);
  const start = performance.now();

  function draw(now) {
    const t = Math.max(0, now - start) / 950;
    ctx.clearRect(0, 0, width, height);
    ctx.globalAlpha = Math.min(1, t * 14);
    ctx.beginPath();
    if (t >= 1) {
      ctx.moveTo(0, height / 2);
      ctx.lineTo(width, height / 2);
      ctx.stroke();
      return;
    }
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

for (const title of document.querySelectorAll('.archive-title')) {
  title.closest('li').querySelector('.signal-date').addEventListener('click', () => pulse(title, true));
  title.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') pulse(title);
  });
  title.addEventListener('focus', () => {
    if (title.matches(':focus-visible')) pulse(title);
  });
  for (const event of ['pointerleave', 'blur']) {
    title.addEventListener(event, () => {
      if (canvas.parentElement === title && !title.matches(':hover, :focus-visible')) stop();
    });
  }
}
