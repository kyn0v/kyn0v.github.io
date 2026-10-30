export {};

const desktop = document.querySelector<HTMLElement>('#springboard')!;
const screen = document.querySelector<HTMLElement>('.phone-screen')!;
const grid = document.querySelector<HTMLElement>('.app-grid')!;
const dock = document.querySelector<HTMLElement>('.classic-dock')!;
const arrangeButton = document.querySelector<HTMLButtonElement>('#arrange-apps')!;
const editHint = document.querySelector<HTMLElement>('.edit-hint')!;
const status = document.querySelector<HTMLElement>('#sort-status')!;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const ORDER_KEY = 'classic-desktop-order-v2';
type Sortable = HTMLButtonElement | HTMLAnchorElement;
const buttons = (area: HTMLElement) => Array.from(area.querySelectorAll<Sortable>('.app-button'));
const itemId = (button: Sortable) => button.dataset.sortId || button.dataset.openApp;
let activePanel: HTMLElement | null = null;
let launcher: HTMLElement | null = null;
let transitioning = false;
let editing = false;
let suppressClickUntil = 0;

// Ignore stale, duplicated or unknown IDs, and append newly added items.
function restoreOrder(area: HTMLElement, order: unknown) {
  if (!Array.isArray(order)) return;
  const remaining = new Map(buttons(area).map(button => [itemId(button), button]));
  for (const id of order) {
    if (typeof id !== 'string') continue;
    const button = remaining.get(id);
    if (button) { area.append(button); remaining.delete(id); }
  }
  remaining.forEach(button => area.append(button));
}
try {
  const saved = JSON.parse(localStorage.getItem(ORDER_KEY) || 'null');
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    restoreOrder(grid, saved.apps);
    restoreOrder(dock, saved.dock);
  } else {
    // Keep orders created before Dock sorting was introduced.
    restoreOrder(grid, JSON.parse(localStorage.getItem('classic-app-order-v1') || '[]'));
  }
} catch { /* Storage may be unavailable or contain invalid JSON. */ }

function saveOrder() {
  try {
    localStorage.setItem(ORDER_KEY, JSON.stringify({
      apps: buttons(grid).map(itemId), dock: buttons(dock).map(itemId),
    }));
    return true;
  } catch {
    status.textContent = '当前浏览器无法保存排序，本次页面内仍然有效。';
    return false;
  }
}

async function animate(element: HTMLElement, frames: Keyframe[], duration: number) {
  if (reducedMotion.matches || typeof element.animate !== 'function') return;
  const animation = element.animate(frames, { duration, easing: 'cubic-bezier(.22,.7,.2,1)', fill: 'both' });
  try { await animation.finished; } catch { /* A cancelled animation must not lock navigation. */ }
  finally { animation.cancel(); }
}

// Scale and translate the panel to the icon's actual position, including after sorting.
function iconTransform(panel: HTMLElement) {
  const icon = launcher?.querySelector('.classic-icon')?.getBoundingClientRect();
  const bounds = panel.getBoundingClientRect();
  if (!icon || !bounds.width || !bounds.height) return 'scale(.12)';
  const x = icon.left + icon.width / 2 - (bounds.left + bounds.width / 2);
  const y = icon.top + icon.height / 2 - (bounds.top + bounds.height / 2);
  return `translate(${x}px, ${y}px) scale(${icon.width / bounds.width}, ${icon.height / bounds.height})`;
}

function setTransitioning(value: boolean) {
  transitioning = value;
  screen.classList.toggle('is-transitioning', value);
  screen.setAttribute('aria-busy', String(value));
}

async function openApp(id: string) {
  if (transitioning || editing) return;
  const panel = document.getElementById(`app-${id}`);
  if (!panel || panel === activePanel) return;
  const previous = activePanel;
  launcher = desktop.querySelector<HTMLElement>(`[data-open-app="${id}"]`);
  setTransitioning(true);
  panel.hidden = false;
  panel.inert = true;
  panel.style.zIndex = '2';
  desktop.inert = true;
  if (previous) {
    previous.inert = true;
    await Promise.all([
      animate(previous, [{ transform: 'translateX(0)', opacity: 1 }, { transform: 'translateX(-24%)', opacity: 0 }], 240),
      animate(panel, [{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], 280),
    ]);
    previous.hidden = true;
    previous.inert = false;
  } else {
    const collapsed = iconTransform(panel);
    await Promise.all([
      animate(panel, [{ transform: collapsed, opacity: 0, borderRadius: '40px' }, { transform: 'none', opacity: 1, borderRadius: '0' }], 380),
      animate(desktop, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.16)', opacity: 0 }], 320),
    ]);
  }
  desktop.hidden = true;
  panel.style.zIndex = '';
  panel.inert = false;
  activePanel = panel;
  setTransitioning(false);
  panel.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
}

async function home() {
  if (editing) { finishGesture(true); setEditing(false); return; }
  if (transitioning || !activePanel) return;
  const panel = activePanel;
  setTransitioning(true);
  desktop.hidden = false;
  panel.inert = true;
  const collapsed = iconTransform(panel);
  await Promise.all([
    animate(panel, [{ transform: 'none', opacity: 1, borderRadius: '0' }, { transform: collapsed, opacity: 0, borderRadius: '40px' }], 320),
    animate(desktop, [{ transform: 'scale(1.16)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], 320),
  ]);
  panel.hidden = true;
  panel.inert = false;
  desktop.inert = false;
  activePanel = null;
  setTransitioning(false);
  launcher?.focus({ preventScroll: true });
}

function setEditing(value: boolean) {
  if (transitioning || activePanel) return;
  editing = value;
  desktop.classList.toggle('is-editing', value);
  arrangeButton.textContent = value ? '完成' : '排序';
  arrangeButton.setAttribute('aria-pressed', String(value));
  editHint.hidden = !value;
  status.textContent = value ? '已进入排序模式。拖动图标，或聚焦图标后用方向键移动。' : '已退出排序模式。';
}

arrangeButton.addEventListener('click', () => { finishGesture(true); setEditing(!editing); });
function guardActivation(event: MouseEvent) {
  if ((event.target as Element).closest('#arrange-apps')) return;
  if (transitioning || editing || (event.detail > 0 && performance.now() < suppressClickUntil)) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}
desktop.addEventListener('click', guardActivation, true);
desktop.addEventListener('auxclick', guardActivation, true);
document.querySelectorAll<HTMLElement>('[data-open-app]').forEach(button => {
  button.addEventListener('click', () => void openApp(button.dataset.openApp!));
});
document.querySelectorAll('[data-home]').forEach(button => button.addEventListener('click', () => void home()));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') { event.preventDefault(); void home(); }
});

function moveButton(area: HTMLElement, button: Sortable, index: number) {
  const list = buttons(area);
  const oldIndex = list.indexOf(button);
  if (oldIndex === index) return;
  const before = new Map(list.map(item => [item, item.getBoundingClientRect()]));
  area.insertBefore(button, oldIndex < index ? list[index].nextSibling : list[index]);
  // FLIP only the neighbouring tiles; the dragged tile is represented by a ghost.
  if (!reducedMotion.matches) {
    for (const item of list) {
      item.getAnimations().forEach(animation => animation.cancel());
      if (item === button) continue;
      const after = item.getBoundingClientRect();
      const old = before.get(item)!;
      item.animate([
        { transform: `translate(${old.left - after.left}px, ${old.top - after.top}px)` },
        { transform: 'translate(0, 0)' },
      ], { duration: 170, easing: 'ease-out' });
    }
  }
}

// Keyboard alternative to long-press and drag. DOM order is also the tab order.
desktop.addEventListener('keydown', event => {
  const button = (event.target as Element).closest<Sortable>('.app-button');
  const area = button?.closest<HTMLElement>('.app-grid, .classic-dock');
  if (!button || !area || transitioning) return;
  if (event.key === 'F2') { event.preventDefault(); finishGesture(true); setEditing(!editing); return; }
  if (!editing) return;
  const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: area === grid ? -4 : undefined, ArrowDown: area === grid ? 4 : undefined }[event.key];
  if (delta === undefined) return;
  event.preventDefault();
  const list = buttons(area);
  const index = Math.max(0, Math.min(list.length - 1, list.indexOf(button) + delta));
  moveButton(area, button, index);
  button.focus({ preventScroll: true });
  if (saveOrder()) status.textContent = `${button.textContent?.trim()}已移到第 ${index + 1} 位。`;
});

type Gesture = {
  pointerId: number;
  button: Sortable;
  area: HTMLElement;
  startX: number;
  startY: number;
  x: number;
  y: number;
  timer: number;
  order: Sortable[];
  slots: DOMRect[];
  ghost: HTMLElement | null;
};
let gesture: Gesture | null = null;

function beginDrag(current: Gesture) {
  if (current.ghost) return;
  const rect = current.button.getBoundingClientRect();
  current.slots = buttons(current.area).map(button => button.getBoundingClientRect());
  const ghost = document.createElement('div');
  ghost.className = 'app-button drag-ghost';
  ghost.setAttribute('aria-hidden', 'true');
  for (const child of Array.from(current.button.children)) ghost.append(child.cloneNode(true));
  Object.assign(ghost.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
  document.body.append(ghost);
  current.ghost = ghost;
  current.button.classList.add('is-dragging');
  // Capture on the stable container, not an item that will move in the DOM.
  current.area.setPointerCapture(current.pointerId);
  suppressClickUntil = performance.now() + 800;
}

function insideArea(x: number, y: number, current: Gesture) {
  const bounds = current.area.getBoundingClientRect();
  const bottom = Math.max(...current.slots.map(slot => slot.bottom));
  return x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bottom + 20;
}

function finishGesture(cancelled: boolean) {
  const current = gesture;
  if (!current) return;
  gesture = null;
  window.clearTimeout(current.timer);
  if (editing) suppressClickUntil = performance.now() + 800;
  if (current.area.hasPointerCapture(current.pointerId)) current.area.releasePointerCapture(current.pointerId);
  if (current.ghost) {
    const valid = !cancelled && insideArea(current.x, current.y, current);
    if (!valid) current.order.forEach(button => current.area.append(button));
    current.button.classList.remove('is-dragging');
    current.ghost.remove();
    current.button.focus({ preventScroll: true });
    if (valid && saveOrder()) status.textContent = '图标顺序已保存。';
    if (!valid) status.textContent = '已取消本次拖动。';
    suppressClickUntil = performance.now() + 800;
  }
}

desktop.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || transitioning || gesture) return;
  const button = (event.target as Element).closest<Sortable>('.app-button');
  const area = button?.closest<HTMLElement>('.app-grid, .classic-dock');
  if (!button || !area) return;
  suppressClickUntil = 0;
  const current: Gesture = {
    pointerId: event.pointerId, button, area, startX: event.clientX, startY: event.clientY,
    x: event.clientX, y: event.clientY, timer: 0, order: buttons(area), slots: [], ghost: null,
  };
  gesture = current;
  if (!editing) {
    current.timer = window.setTimeout(() => {
      if (gesture !== current) return;
      setEditing(true);
      suppressClickUntil = performance.now() + 800;
      button.focus({ preventScroll: true });
    }, 500);
  }
});
window.addEventListener('pointermove', event => {
  const current = gesture;
  if (!current || event.pointerId !== current.pointerId) return;
  current.x = event.clientX;
  current.y = event.clientY;
  const distance = Math.hypot(event.clientX - current.startX, event.clientY - current.startY);
  if (!editing) {
    if (distance > 10) { suppressClickUntil = performance.now() + 800; finishGesture(true); }
    return;
  }
  if (distance < 6 && !current.ghost) return;
  beginDrag(current);
  event.preventDefault();
  current.ghost!.style.transform = `translate(${event.clientX - current.startX}px, ${event.clientY - current.startY}px) scale(1.12)`;
  if (!insideArea(event.clientX, event.clientY, current)) return;
  // Fixed slot centres avoid oscillation when a moving neighbour crosses the pointer.
  const distances = current.slots.map(rect => Math.hypot(event.clientX - rect.left - rect.width / 2, event.clientY - rect.top - rect.height / 2));
  moveButton(current.area, current.button, distances.indexOf(Math.min(...distances)));
}, { passive: false });
window.addEventListener('pointerup', event => {
  if (event.pointerId === gesture?.pointerId) {
    gesture.x = event.clientX;
    gesture.y = event.clientY;
    finishGesture(false);
  }
});
window.addEventListener('pointercancel', event => {
  if (event.pointerId === gesture?.pointerId) finishGesture(true);
});
desktop.addEventListener('lostpointercapture', event => {
  if (event.target === gesture?.area && event.pointerId === gesture?.pointerId) finishGesture(true);
});
desktop.addEventListener('contextmenu', event => {
  if ((event.target as Element).closest('.app-button')) event.preventDefault();
});
desktop.addEventListener('dragstart', event => event.preventDefault());
window.addEventListener('resize', () => finishGesture(true));
window.addEventListener('blur', () => finishGesture(true));
window.addEventListener('pagehide', () => finishGesture(true));

function clock() {
  const now = new Date();
  const element = document.getElementById('classic-clock')!;
  element.textContent = now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
  element.setAttribute('datetime', now.toISOString());
}
clock();
window.setInterval(clock, 30000);
