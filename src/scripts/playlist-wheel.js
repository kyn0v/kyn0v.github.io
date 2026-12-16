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
  if (dock.inert || dock.contains(event.target) || toggle.contains(event.target) || event.target.closest('#languageToggle')) return;
  if (!isPinned()) showDock(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !dock.inert) dismiss();
});

const pod = document.querySelector('.pod');
const list = pod.querySelector('.pod-list');
const items = [...list.querySelectorAll('button')];
const title = pod.querySelector('.pod-bar span');
const panel = pod.querySelector('.pod-player');
let player = panel.querySelector('iframe');
const loading = panel.querySelector('.pod-loading');
const retry = loading.querySelector('.retry');
let loadTimeout;
function loadFrame(id, play) {
  clearTimeout(loadTimeout);
  loading.hidden = false;
  loading.querySelector('span').hidden = false;
  retry.hidden = true;
  const frame = player.cloneNode(false);
  frame.dataset.playlist = id;
  // 90px controls, five 30px rows, 40px footer and 20px outer margin.
  const height = 280;
  frame.height = String(height + 20);
  frame.onload = () => {
    if (frame !== player) return;
    clearTimeout(loadTimeout);
    loading.hidden = true;
  };
  loadTimeout = setTimeout(() => {
    loading.querySelector('span').hidden = true;
    retry.hidden = false;
  }, 10000);
  frame.src = `https://music.163.com/outchain/player?type=0&id=${id}&auto=${play ? 1 : 0}&height=${height}`;
  player.replaceWith(frame);
  player = frame;
}
const viewport = panel.querySelector('.pod-viewport');
const trackToggle = panel.querySelector('.show-tracks');
function showTracks(visible) {
  viewport.classList.toggle('tracks-visible', visible);
  trackToggle.textContent = visible ? localize('返回播放', 'Now Playing') : localize('播放列表', 'Playlist');
}
trackToggle.onclick = () => showTracks(!viewport.classList.contains('tracks-visible'));
const wheel = pod.querySelector('.wheel');
const external = wheel.querySelector('a');
let selected = 0;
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
  title.textContent = localize('歌单', 'Playlists');
  showPlayer(false);
  item.scrollIntoView({ block: 'nearest' });
}

function updateLabels() {
  updatePin(pin.getAttribute('aria-pressed') === 'true');
  title.textContent = panel.hidden ? localize('歌单', 'Playlists') : items[selected].textContent;
  player.title = localize('网易云音乐：', 'NetEase Music: ') + title.textContent;
  showTracks(viewport.classList.contains('tracks-visible'));
}
updateLabels();
document.addEventListener('home-language', updateLabels);
retry.onclick = () => loadFrame(player.dataset.playlist, false);

function openPlayer(play = false) {
  const id = items[selected].dataset.id;
  showTracks(false);
  if (play || player.dataset.playlist !== id) loadFrame(id, play);
  showPlayer(true);
  updateLabels();
}

items.forEach((item, i) => item.addEventListener('click', () => {
  browse(i);
  openPlayer();
  player.focus({ preventScroll: true });
}));
wheel.querySelector('.menu').onclick = () => browse(selected);
wheel.querySelector('.back').onclick = () => browse(selected - 1);
wheel.querySelector('.forward').onclick = () => browse(selected + 1);
wheel.querySelector('.confirm').onclick = () => openPlayer(true);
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
