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
  pin.title = value ? '取消固定' : '固定随身听';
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
  if (dock.inert || dock.contains(event.target) || toggle.contains(event.target)) return;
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
const player = panel.querySelector('iframe');
const rain = panel.querySelector('.rain');
const wheel = pod.querySelector('.wheel');
const external = wheel.querySelector('a');
let selected = 0;
let single = false;

function browse(index) {
  items[selected].tabIndex = -1;
  items[selected].setAttribute('aria-current', 'false');
  selected = (index + items.length) % items.length;
  const item = items[selected];
  item.tabIndex = 0;
  item.setAttribute('aria-current', 'true');
  external.href = item.dataset.link;
  title.textContent = '歌单';
  panel.hidden = true;
  list.hidden = false;
  item.scrollIntoView({ block: 'nearest' });
}

function openPlayer(useSingle = false, play = false) {
  const item = items[selected];
  const id = item.dataset.id;
  single = useSingle;
  const source = single ? 'type=2&id=1646258' : `type=0&id=${id}`;
  // 歌单：顶部控件 90px、5 行歌曲各 30px、底栏 40px。外层另留 20px 边距。
  const height = single ? 66 : 280;
  player.height = String(height + 20);
  const url = `https://music.163.com/outchain/player?${source}&auto=${play ? 1 : 0}&height=${height}`;
  if (play || player.dataset.source !== source) {
    player.src = url;
    player.dataset.source = source;
  }
  title.textContent = single ? 'The Rain Song' : item.textContent;
  player.title = `网易云音乐：${title.textContent}`;
  rain.hidden = id !== '7221856852';
  rain.textContent = single ? '返回 Real.Guitar 歌单' : '试试《The Rain Song》';
  list.hidden = true;
  panel.hidden = false;
}

items.forEach((item, i) => item.addEventListener('click', () => {
  browse(i);
  openPlayer();
  player.focus({ preventScroll: true });
}));
rain.onclick = () => openPlayer(!single);
wheel.querySelector('.menu').onclick = () => browse(selected);
wheel.querySelector('.back').onclick = () => browse(selected - 1);
wheel.querySelector('.forward').onclick = () => browse(selected + 1);
wheel.querySelector('.confirm').onclick = () => openPlayer(single && !panel.hidden, true);
pod.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
  if (step === undefined) return;
  event.preventDefault();
  browse(selected + step);
  items[selected].focus({ preventScroll: true });
});

let distance = 0;
wheel.addEventListener('wheel', event => {
  if (event.ctrlKey) return;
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
  if (!event.isPrimary || event.target.closest('.confirm')) return;
  event.target.setPointerCapture(event.pointerId);
  lastAngle = angle(event);
});
wheel.addEventListener('pointermove', event => {
  if (lastAngle === undefined || !event.isPrimary) return;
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
