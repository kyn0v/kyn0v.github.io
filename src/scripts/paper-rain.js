const paper = document.querySelector('.paper-rain');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let timer;

function wetEdge() {
  const phase = Math.random() * Math.PI * 2;
  const points = Array.from({ length: 48 }, (_, i) => {
    const angle = i * Math.PI / 24;
    const radius = 38 + 5 * Math.sin(3 * angle + phase) + 3 * Math.cos(5 * angle) + Math.random() * 7;
    return `${50 + radius * Math.cos(angle)}% ${50 + radius * Math.sin(angle)}%`;
  });
  return `polygon(${points.join(',')})`;
}

function drop(delay) {
  const spot = document.createElement('span');
  const size = 15 + Math.random() * 24;
  spot.style.width = `${size}px`;
  spot.style.height = `${size * (.62 + Math.random() * .4)}px`;
  spot.style.setProperty('--wet-edge', wetEdge());
  if (size > 25 && Math.random() < .55) {
    const specks = Array.from({ length: Math.random() < .5 ? 1 : 2 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const distance = 32 + Math.random() * 10;
      const x = 50 + Math.cos(angle) * distance;
      const y = 50 + Math.sin(angle) * distance;
      return `radial-gradient(circle at ${x}% ${y}%, #65777b ${1 + Math.random()}px, transparent 3px)`;
    });
    spot.style.setProperty('--specks', specks.join(','));
  }
  spot.style.animationDelay = `${delay}ms`;
  spot.style.left = `${Math.random() * 100}%`;
  spot.style.top = `${Math.random() * 100}%`;
  spot.style.rotate = `${Math.random() * 360}deg`;
  spot.style.animationDuration = `${3.6 + Math.random() * 2.4}s`;
  spot.onanimationend = () => spot.remove();
  paper.append(spot);
}

function shower() {
  const chance = Math.random();
  const count = chance < .4 ? 1 : chance < .8 ? 2 : 3 + Math.floor(Math.random() * 3);
  let delay = 0;
  for (let i = 0; i < count && paper.childElementCount < 12; i++) {
    drop(delay);
    delay += 45 + Math.random() * 180;
  }
  const pause = Math.random() < .25 ? 2500 + Math.random() * 2100 : 450 + Math.random() * 1250;
  timer = setTimeout(shower, delay + pause);
}

function updateRain() {
  clearTimeout(timer);
  paper.replaceChildren();
  if (document.hidden || reducedMotion.matches || document.documentElement.dataset.theme !== 'light') return;
  timer = setTimeout(shower, 350 + Math.random() * 600);
}

document.addEventListener('visibilitychange', updateRain);
document.addEventListener('themechange', updateRain);
reducedMotion.addEventListener('change', updateRain);
updateRain();
