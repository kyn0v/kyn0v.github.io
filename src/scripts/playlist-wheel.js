const dock = document.querySelector('#listening');
const backdrop = document.querySelector('.pod-backdrop');
const toggle = document.querySelector('.pod-toggle');
const pin = dock.querySelector('.pin');
const wide = matchMedia('(min-width: 720px)');
const pinKey = 'paper-player-pinned';
const positionKey = 'paper-player-y';
let hoverOpened = false;
const edgeMargin = 12;
let yRatio = (() => {
  const saved = Number(localStorage.getItem(positionKey));
  return localStorage.getItem(positionKey) !== null && Number.isFinite(saved)
    ? Math.min(1, Math.max(0, saved))
    : null;
})();

// Follow the mobile record layout until the listener chooses a drag position.
const records = document.querySelector('.crate');
const controls = document.querySelector('.flip');
function alignRecordTab() {
  if (wide.matches || yRatio !== null || !controls.offsetHeight) {
    toggle.style.removeProperty('--record-gap-center');
    return;
  }
  const bottom = records.getBoundingClientRect().bottom;
  const top = controls.getBoundingClientRect().top;
  const center = (bottom + top) / 2 + window.scrollY;
  const limit = window.innerHeight - edgeMargin - toggle.offsetHeight / 2;
  toggle.style.setProperty('--record-gap-center', `${Math.min(center, limit)}px`);
}
const layout = new ResizeObserver(alignRecordTab);
layout.observe(records.closest('main'));
layout.observe(controls);

function applyPosition(ratio) {
  if (ratio === null) return;
  const toggleHeight = toggle.offsetHeight;
  const range = Math.max(0, window.innerHeight - toggleHeight - edgeMargin * 2);
  const toggleTop = edgeMargin + Math.min(1, Math.max(0, ratio)) * range;
  toggle.style.top = `${toggleTop}px`;
  toggle.style.transform = 'none';
  const dockHeight = dock.getBoundingClientRect().height || dock.offsetHeight;
  const centerY = toggleTop + toggleHeight / 2;
  const maxDockTop = Math.max(0, window.innerHeight - dockHeight);
  const dockTop = Math.min(maxDockTop, Math.max(0, centerY - dockHeight / 2));
  dock.style.top = `${dockTop}px`;
  dock.style.bottom = 'auto';
  dock.style.marginBlock = '0';
}

function isPinned() {
  return wide.matches && pin.getAttribute('aria-pressed') === 'true';
}
function updateBackdrop() {
  backdrop?.classList.toggle('is-open', !dock.inert && !isPinned() && (!wide.matches || !hoverOpened));
}
function showDock(open, { hover = false } = {}) {
  hoverOpened = open ? hover : false;
  if (open && yRatio !== null) applyPosition(yRatio);
  dock.inert = !open;
  toggle.setAttribute('aria-expanded', String(open));
  updateBackdrop();
}
function updatePin(value) {
  pin.setAttribute('aria-pressed', String(value));
  pin.title = value ? '取消固定' : '固定随身听';
}
function setPinned(value) {
  if (!value && wide.matches) hoverOpened = true;
  updatePin(value);
  localStorage.setItem(pinKey, String(value));
  updateBackdrop();
}
function dismiss() {
  if (wide.matches) setPinned(false);
  showDock(false);
  toggle.focus({ preventScroll: true });
}
function restoreDock() {
  const pinned = localStorage.getItem(pinKey) === 'true';
  updatePin(pinned);
  showDock(wide.matches && pinned);
  if (yRatio !== null) applyPosition(yRatio);
}
restoreDock();
wide.addEventListener('change', restoreDock);
window.addEventListener('resize', () => {
  if (yRatio !== null) applyPosition(yRatio);
  else alignRecordTab();
});

let hoverTimer;
let dragging = false;
let dragMoved = false;
let suppressToggleClick = false;
let dragStartY = 0;
let dragStartTop = 0;

toggle.addEventListener('pointerenter', event => {
  if (event.pointerType === 'mouse' && !dragging) {
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => showDock(true, { hover: true }), 220);
  }
});
toggle.addEventListener('pointerleave', () => clearTimeout(hoverTimer));
toggle.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button > 0) return;
  clearTimeout(hoverTimer);
  dragging = true;
  dragMoved = false;
  dragStartY = event.clientY;
  dragStartTop = toggle.getBoundingClientRect().top;
  toggle.setPointerCapture(event.pointerId);
});
toggle.addEventListener('pointermove', event => {
  if (!dragging || !event.isPrimary) return;
  const deltaY = event.clientY - dragStartY;
  if (!dragMoved && Math.abs(deltaY) < 6) return;
  dragMoved = true;
  toggle.classList.add('is-dragging');
  const toggleHeight = toggle.offsetHeight;
  const range = Math.max(1, window.innerHeight - toggleHeight - edgeMargin * 2);
  const nextTop = Math.min(window.innerHeight - toggleHeight - edgeMargin, Math.max(edgeMargin, dragStartTop + deltaY));
  yRatio = (nextTop - edgeMargin) / range;
  applyPosition(yRatio);
});
function finishDrag(event) {
  if (!dragging) return;
  dragging = false;
  toggle.classList.remove('is-dragging');
  if (dragMoved && yRatio !== null) {
    localStorage.setItem(positionKey, String(yRatio));
    if (event.type === 'pointerup') {
      suppressToggleClick = true;
      setTimeout(() => { suppressToggleClick = false; }, 0);
    }
  }
}
toggle.addEventListener('pointerup', finishDrag);
toggle.addEventListener('pointercancel', finishDrag);
toggle.onclick = () => {
  clearTimeout(hoverTimer);
  if (suppressToggleClick) {
    suppressToggleClick = false;
    return;
  }
  showDock(true);
  dock.querySelector('.pod-list:not([hidden]) [aria-current="true"], .pod-player:not([hidden]) iframe').focus({ preventScroll: true });
};
pin.onclick = () => setPinned(pin.getAttribute('aria-pressed') !== 'true');
backdrop?.addEventListener('click', event => {
  event.preventDefault();
  event.stopPropagation();
  showDock(false);
});
dock.addEventListener('pointerleave', event => {
  if (event.pointerType === 'mouse' && !isPinned()) showDock(false);
});
document.addEventListener('click', event => {
  if (event.defaultPrevented || dock.inert || dock.contains(event.target) || toggle.contains(event.target)) return;
  if (!isPinned()) showDock(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !dock.inert) dismiss();
});

const pod = document.querySelector('.pod');
const glow = pod.querySelector('.pod-glow');
function pulseScreen() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  glow.getAnimations().forEach(animation => animation.cancel());
  glow.animate([
    { transform: 'scale(.35)', opacity: 0 },
    { transform: 'scale(.95)', opacity: .85, offset: .34 },
    { transform: 'scale(2.1)', opacity: 0 },
  ], { duration: 520, easing: 'ease-out' });
}
const list = pod.querySelector('.pod-list');
const items = [...list.querySelectorAll('button')];
const title = pod.querySelector('.pod-bar span');
const panel = pod.querySelector('.pod-player');
let player = panel.querySelector('iframe');
const loading = panel.querySelector('.pod-loading');
const retry = panel.querySelector('.retry');
let loadTimeout;
function loadFrame(item, play) {
  const url = new URL(item.dataset.link);
  const type = url.pathname === '/djradio' ? 4 : 0;
  const id = url.searchParams.get('id');
  clearTimeout(loadTimeout);
  loading.hidden = false;
  retry.hidden = true;
  const frame = player.cloneNode(false);
  frame.dataset.source = item.dataset.link;
  // 90px controls, five 30px rows, 40px footer and 20px outer margin.
  const height = 280;
  frame.height = String(height + 20);
  function stopIndicator() {
    if (frame !== player) return;
    clearTimeout(loadTimeout);
    loading.hidden = true;
    retry.hidden = false;
  }
  frame.onload = stopIndicator;
  loadTimeout = setTimeout(stopIndicator, 5000);
  player.replaceWith(frame);
  player = frame;
  // NetEase redirects mobile UAs from /outchain/player to plain http://.../m/outchain/player,
  // which HTTPS browsers block as mixed content inside an iframe (and vice versa for desktop UAs on /m/).
  const endpoint = /Android|iPhone|iPad|iPod|Windows Phone|HarmonyOS|Mobile/i.test(navigator.userAgent || '')
    ? 'https://music.163.com/m/outchain/player'
    : 'https://music.163.com/outchain/player';
  frame.src = `${endpoint}?type=${type}&id=${id}&auto=${play ? 1 : 0}&height=${height}`;
}
const viewport = panel.querySelector('.pod-viewport');
const trackToggle = panel.querySelector('.show-tracks');
function showTracks(visible) {
  viewport.classList.toggle('tracks-visible', visible);
  const label = activeSource?.dataset.kind === 'podcast' ? '节目列表' : '播放列表';
  trackToggle.textContent = visible ? '返回播放' : label;
}
trackToggle.onclick = () => {
  showTracks(!viewport.classList.contains('tracks-visible'));
  pulseScreen();
};
const wheel = pod.querySelector('.wheel');
const external = wheel.querySelector('a');
let selected = 0;
let activeSource;
const playlistButtons = wheel.querySelectorAll('.back, .forward, .confirm');
function showPlayer(open) {
  list.hidden = open;
  panel.hidden = !open;
  for (const button of playlistButtons) button.disabled = open;
}

function browse(index) {
  items[selected].tabIndex = -1;
  items[selected].setAttribute('aria-current', 'false');
  selected = (index + items.length) % items.length;
  const item = items[selected];
  item.tabIndex = 0;
  item.setAttribute('aria-current', 'true');
  external.href = item.dataset.link;
  showPlayer(false);
  updateLabels();
  item.scrollIntoView({ block: 'nearest' });
}

function updateLabels() {
  updatePin(pin.getAttribute('aria-pressed') === 'true');
  title.textContent = panel.hidden ? '我的歌单' : (activeSource.querySelector('.archive-name, h2') ?? activeSource).textContent;
  if (!panel.hidden) player.title = '网易云音乐：' + title.textContent;
  showTracks(viewport.classList.contains('tracks-visible'));
}
updateLabels();
retry.onclick = () => loadFrame(activeSource, false);

function openPlayer(item, play = false) {
  activeSource = item;
  external.href = item.dataset.link;
  showTracks(false);
  showPlayer(true);
  if (play || player.dataset.source !== item.dataset.link) loadFrame(item, play);
  updateLabels();
  pulseScreen();
}

export function openAudio(entry) {
  const index = items.findIndex(item => item.dataset.link === entry.href);
  const source = items[index] ?? entry;
  if (!source.dataset.link) return false;
  showDock(true);
  if (index >= 0) browse(index);
  openPlayer(source);
  player.focus({ preventScroll: true });
  return true;
}

items.forEach((item, i) => item.addEventListener('click', () => {
  browse(i);
  openPlayer(item);
  player.focus({ preventScroll: true });
}));
wheel.querySelector('.menu').onclick = () => {
  if (panel.hidden) return;
  browse(selected);
  pulseScreen();
};
wheel.querySelector('.back').onclick = () => browse(selected - 1);
wheel.querySelector('.forward').onclick = () => browse(selected + 1);
wheel.querySelector('.confirm').onclick = () => openPlayer(items[selected], true);
pod.addEventListener('keydown', event => {
  if (list.hidden || event.altKey || event.ctrlKey || event.metaKey) return;
  const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
  if (step === undefined) return;
  event.preventDefault();
  browse(selected + step);
  items[selected].focus({ preventScroll: true });
});

let distance = 0;
wheel.addEventListener('wheel', event => {
  if (list.hidden || event.ctrlKey) return;
  event.preventDefault();
  distance += event.deltaY * (event.deltaMode ? 40 : 1);
  if (Math.abs(distance) >= 40) {
    browse(selected + Math.sign(distance));
    distance = 0;
  }
}, { passive: false });

function angle(event) {
  const rect = wheel.getBoundingClientRect();
  return Math.atan2(event.clientY - rect.top - rect.height / 2, event.clientX - rect.left - rect.width / 2);
}
let lastAngle;
let rotated = false;
wheel.addEventListener('pointerdown', event => {
  rotated = false;
  if (list.hidden || !event.isPrimary || event.target.closest('.confirm')) return;
  event.target.setPointerCapture(event.pointerId);
  lastAngle = angle(event);
});
wheel.addEventListener('pointermove', event => {
  if (list.hidden || lastAngle === undefined || !event.isPrimary) return;
  const current = angle(event);
  const delta = current - lastAngle;
  const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
  if (Math.abs(turn) < Math.PI / 6) return;
  rotated = true;
  browse(selected + Math.sign(turn));
  lastAngle = current;
});
wheel.addEventListener('lostpointercapture', () => { lastAngle = undefined; });
wheel.addEventListener('click', event => {
  if (rotated && event.detail) {
    event.preventDefault();
    event.stopPropagation();
  }
}, true);
