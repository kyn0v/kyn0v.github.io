import { localize } from './home-language.js';

const dock = document.querySelector('#listening');
const toggle = document.querySelector('.pod-toggle');
const pin = dock.querySelector('.pin');
const wide = matchMedia('(min-width: 720px)');
const pinKey = 'paper-player-pinned';

function isPinned() {
  return wide.matches && pin.getAttribute('aria-pressed') === 'true';
}
function showDock(open) {
  dock.inert = !open;
  toggle.setAttribute('aria-expanded', String(open));
}
function updatePin(value) {
  pin.setAttribute('aria-pressed', String(value));
  pin.title = value ? localize('取消固定', 'Unpin player') : localize('固定随身听', 'Pin player');
}
function setPinned(value) {
  updatePin(value);
  localStorage.setItem(pinKey, String(value));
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
}
restoreDock();
wide.addEventListener('change', restoreDock);
toggle.addEventListener('pointerenter', event => {
  if (event.pointerType === 'mouse') showDock(true);
});
toggle.onclick = () => {
  showDock(true);
  dock.querySelector('.pod-list:not([hidden]) [aria-current="true"], .pod-player:not([hidden]) iframe').focus({ preventScroll: true });
};
pin.onclick = () => setPinned(pin.getAttribute('aria-pressed') !== 'true');
dock.addEventListener('pointerleave', event => {
  if (event.pointerType === 'mouse' && !isPinned()) showDock(false);
});
document.addEventListener('click', event => {
  if (event.defaultPrevented || dock.inert || dock.contains(event.target) || toggle.contains(event.target) || event.target.closest('#languageToggle')) return;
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
  frame.src = `https://music.163.com/outchain/player?type=${type}&id=${id}&auto=${play ? 1 : 0}&height=${height}`;
  player.replaceWith(frame);
  player = frame;
}
const viewport = panel.querySelector('.pod-viewport');
const trackToggle = panel.querySelector('.show-tracks');
function showTracks(visible) {
  viewport.classList.toggle('tracks-visible', visible);
  const label = activeSource?.dataset.kind === 'podcast' ? localize('节目列表', 'Episodes') : localize('播放列表', 'Playlist');
  trackToggle.textContent = visible ? localize('返回播放', 'Now Playing') : label;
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
  title.textContent = panel.hidden ? localize('我的歌单', 'My playlists') : (activeSource.querySelector('.archive-name, h2') ?? activeSource).textContent;
  if (!panel.hidden) player.title = localize('网易云音乐：', 'NetEase Music: ') + title.textContent;
  showTracks(viewport.classList.contains('tracks-visible'));
}
updateLabels();
document.addEventListener('home-language', updateLabels);
retry.onclick = () => loadFrame(activeSource, false);

function openPlayer(item, play = false) {
  activeSource = item;
  external.href = item.dataset.link;
  showTracks(false);
  if (play || player.dataset.source !== item.dataset.link) loadFrame(item, play);
  showPlayer(true);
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
