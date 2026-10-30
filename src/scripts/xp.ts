export {};

const workspace = document.querySelector<HTMLElement>('#xp-workspace')!;
const startButton = document.querySelector<HTMLButtonElement>('#xp-start')!;
const startMenu = document.querySelector<HTMLElement>('#xp-start-menu')!;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const desktopDevice = window.matchMedia('(min-width: 768px)');
type Rect = { x: number; y: number; width: number; height: number };
type AppWindow = {
  id: string; element: HTMLElement; task: HTMLButtonElement;
  opened: boolean; minimized: boolean; maximized: boolean; busy: boolean; z: number;
};
const windows = new Map<string, AppWindow>();
let z = 1;
let activeId: string | null = 'explorer';
let desktopRestore: string[] = [];
for (const element of document.querySelectorAll<HTMLElement>('[data-window]')) {
  const id = element.dataset.window!;
  windows.set(id, {
    id, element, task: document.querySelector<HTMLButtonElement>(`[data-task="${id}"]`)!,
    opened: !element.hidden, minimized: false, maximized: false, busy: false, z: element.hidden ? 0 : 1,
  });
}
function visible(app: AppWindow) { return app.opened && !app.minimized; }
function activate(app: AppWindow) {
  if (!visible(app)) return;
  activeId = app.id;
  app.z = ++z;
  // Keep the taskbar and Start menu above the window stack even after many clicks.
  const ordered = [...windows.values()].sort((a, b) => a.z - b.z);
  ordered.forEach((item, index) => {
    item.z = index + 1;
    item.element.style.zIndex = String(item.z);
    item.element.classList.toggle('is-active', item === app);
    item.task.classList.toggle('active', item === app);
    item.task.setAttribute('aria-pressed', String(item === app));
  });
  z = ordered.length;
}
function focusNext() {
  const next = [...windows.values()].filter(visible).sort((a, b) => b.z - a.z)[0];
  if (next) { activate(next); next.element.focus({ preventScroll: true }); }
  else {
    activeId = null;
    windows.forEach(app => {
      app.element.classList.remove('is-active'); app.task.classList.remove('active');
      app.task.setAttribute('aria-pressed', 'false');
    });
  }
}
function getRect(element: HTMLElement): Rect {
  const bounds = element.getBoundingClientRect();
  const area = workspace.getBoundingClientRect();
  return { x: bounds.left - area.left, y: bounds.top - area.top, width: bounds.width, height: bounds.height };
}
function setRect(app: AppWindow, rect: Rect) {
  const width = Math.min(workspace.clientWidth, Math.max(Math.min(330, workspace.clientWidth), rect.width));
  const height = Math.min(workspace.clientHeight, Math.max(Math.min(240, workspace.clientHeight), rect.height));
  const x = Math.max(0, Math.min(rect.x, workspace.clientWidth - width));
  const y = Math.max(0, Math.min(rect.y, workspace.clientHeight - height));
  Object.assign(app.element.style, { left: `${x}px`, top: `${y}px`, width: `${width}px`, height: `${height}px` });
}
function fitWindow(app: AppWindow) {
  if (desktopDevice.matches && !app.maximized && visible(app)) setRect(app, getRect(app.element));
}
async function animate(app: AppWindow, frames: Keyframe[], duration: number) {
  if (reducedMotion.matches || typeof app.element.animate !== 'function') return;
  const animation = app.element.animate(frames, { duration, easing: 'ease-out', fill: 'both' });
  try { await animation.finished; } catch { /* Do not leave a cancelled window transition locked. */ }
  finally { animation.cancel(); }
}
async function openWindow(id: string) {
  const app = windows.get(id);
  if (!app || app.busy) return;
  const wasHidden = !visible(app);
  app.opened = true; app.minimized = false;
  app.element.hidden = false; app.task.hidden = false;
  fitWindow(app); activate(app);
  if (wasHidden) {
    app.busy = true;
    await animate(app, [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], 130);
    app.busy = false;
  }
  if (activeId === app.id) app.element.focus({ preventScroll: true });
}
async function minimize(app: AppWindow, next = true) {
  if (!visible(app) || app.busy) return;
  app.busy = true;
  const from = app.element.getBoundingClientRect(), to = app.task.getBoundingClientRect();
  const dx = to.left + to.width / 2 - from.left - from.width / 2;
  const dy = to.top + to.height / 2 - from.top - from.height / 2;
  await animate(app, [{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(.15,.04)`, opacity: 0 }], 150);
  app.minimized = true; app.element.hidden = true; app.busy = false;
  app.element.classList.remove('is-active'); app.task.classList.remove('active');
  app.task.setAttribute('aria-pressed', 'false');
  if (next) {
    focusNext();
    if (!activeId) app.task.focus({ preventScroll: true });
  }
}
function closeWindow(app: AppWindow) {
  if (app.busy) return;
  app.opened = false; app.minimized = false;
  app.element.hidden = true; app.task.hidden = true;
  app.element.classList.remove('is-active'); app.task.classList.remove('active');
  app.task.setAttribute('aria-pressed', 'false');
  focusNext();
  if (!activeId) document.querySelector<HTMLElement>(`.desktop-icon[data-open-window="${app.id}"]`)?.focus();
}
function maximize(app: AppWindow) {
  if (app.busy) return;
  app.maximized = !app.maximized;
  app.element.classList.toggle('is-maximized', app.maximized);
  const control = app.element.querySelector<HTMLButtonElement>('[data-window-action="maximize"]')!;
  control.title = app.maximized ? '还原' : '最大化';
  control.setAttribute('aria-label', `${control.title}窗口`);
  fitWindow(app); activate(app);
}
async function showDesktop() {
  closeStart(false);
  if ([...windows.values()].some(app => app.busy)) return;
  const showing = [...windows.values()].filter(visible);
  if (showing.length) {
    desktopRestore = showing.sort((a, b) => a.z - b.z).map(app => app.id);
    await Promise.all(showing.map(app => minimize(app, false)));
    focusNext();
    document.querySelector<HTMLButtonElement>('#xp-show-desktop')?.focus();
  } else {
    for (const id of desktopRestore) {
      const app = windows.get(id)!;
      if (app.opened) await openWindow(id);
    }
    desktopRestore = [];
  }
}
windows.forEach(app => {
  app.element.addEventListener('pointerdown', () => { if (!app.busy) activate(app); });
  app.element.addEventListener('focusin', () => { if (visible(app) && activeId !== app.id) activate(app); });
  app.task.addEventListener('click', () => {
    if (activeId === app.id && visible(app)) void minimize(app);
    else void openWindow(app.id);
  });
  app.element.querySelector('[data-drag-window]')!.addEventListener('dblclick', event => {
    if (!(event.target as Element).closest('button')) maximize(app);
  });
});
document.querySelector('#xp-show-desktop')!.addEventListener('click', () => void showDesktop());
document.querySelector('#start-show-desktop')!.addEventListener('click', () => void showDesktop());

// Move / resize within the desktop. On mobile, only the device notice is shown.
type Gesture = { app: AppWindow; handle: HTMLElement; pointer: number; x: number; y: number; rect: Rect; resize: boolean };
let gesture: Gesture | null = null;
workspace.addEventListener('pointerdown', event => {
  if (!desktopDevice.matches || !event.isPrimary || event.button !== 0 || gesture) return;
  const target = event.target as Element;
  const handle = target.closest<HTMLElement>('[data-drag-window], [data-resize-window]');
  if (!handle || target.closest('.xp-window-controls')) return;
  const app = windows.get(handle.closest<HTMLElement>('[data-window]')!.dataset.window!)!;
  if (app.maximized || app.busy) return;
  gesture = { app, handle, pointer: event.pointerId, x: event.clientX, y: event.clientY, rect: getRect(app.element), resize: handle.hasAttribute('data-resize-window') };
  handle.setPointerCapture(event.pointerId);
  document.body.classList.add('is-moving');
  event.preventDefault();
});
window.addEventListener('pointermove', event => {
  if (!gesture || event.pointerId !== gesture.pointer) return;
  const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y;
  const rect = { ...gesture.rect };
  if (gesture.resize) { rect.width += dx; rect.height += dy; }
  else { rect.x += dx; rect.y += dy; }
  setRect(gesture.app, rect);
});
function endGesture(cancelled = false) {
  if (!gesture) return;
  const current = gesture; gesture = null;
  if (cancelled) setRect(current.app, current.rect);
  if (current.handle.hasPointerCapture(current.pointer)) current.handle.releasePointerCapture(current.pointer);
  document.body.classList.remove('is-moving');
}
window.addEventListener('pointerup', event => { if (event.pointerId === gesture?.pointer) endGesture(); });
window.addEventListener('pointercancel', event => { if (event.pointerId === gesture?.pointer) endGesture(true); });
workspace.addEventListener('lostpointercapture', event => { if (event.pointerId === gesture?.pointer) endGesture(); });
window.addEventListener('blur', () => endGesture());
window.addEventListener('resize', () => { endGesture(); windows.forEach(fitWindow); });
workspace.querySelectorAll<HTMLElement>('[data-resize-window]').forEach(handle => {
  handle.addEventListener('keydown', event => {
    const changes: Record<string, [number, number]> = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] };
    const change = changes[event.key];
    if (!change || !desktopDevice.matches) return;
    const app = windows.get(handle.closest<HTMLElement>('[data-window]')!.dataset.window!)!;
    if (app.maximized) return;
    event.preventDefault();
    const rect = getRect(app.element);
    setRect(app, { ...rect, width: rect.width + change[0], height: rect.height + change[1] });
  });
});

// Start menu and standard window commands.
function closeStart(restoreFocus: boolean) {
  if (startMenu.hidden) return;
  startMenu.hidden = true; startButton.setAttribute('aria-expanded', 'false');
  if (restoreFocus) startButton.focus();
}
function closeMenus() { document.querySelectorAll<HTMLDetailsElement>('.xp-menubar details[open]').forEach(menu => { menu.open = false; }); }
startButton.addEventListener('click', () => {
  if (!startMenu.hidden) { closeStart(true); return; }
  closeMenus(); startMenu.hidden = false; startButton.setAttribute('aria-expanded', 'true');
  startMenu.querySelector<HTMLElement>('button, a')?.focus();
});
document.addEventListener('pointerdown', event => {
  const target = event.target as Element;
  if (!target.closest('#xp-start-menu, #xp-start')) closeStart(false);
  if (!target.closest('.xp-menubar')) closeMenus();
});
startMenu.addEventListener('keydown', event => {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const items = Array.from(startMenu.querySelectorAll<HTMLElement>('button, a'));
  const index = items.indexOf(document.activeElement as HTMLElement);
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
  items[next].focus();
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (gesture) { event.preventDefault(); endGesture(true); }
  else if (!startMenu.hidden) { event.preventDefault(); closeStart(true); }
  else closeMenus();
});
document.querySelectorAll<HTMLDetailsElement>('.xp-menubar details').forEach(menu => {
  menu.addEventListener('toggle', () => {
    if (menu.open) document.querySelectorAll<HTMLDetailsElement>('.xp-menubar details').forEach(other => { if (other !== menu) other.open = false; });
  });
});
document.addEventListener('click', event => {
  const target = event.target as Element;
  const command = target.closest<HTMLElement>('[data-window-action]');
  if (command) {
    const app = windows.get(command.closest<HTMLElement>('[data-window]')!.dataset.window!)!;
    closeMenus();
    if (command.dataset.windowAction === 'close') closeWindow(app);
    else if (command.dataset.windowAction === 'minimize') void minimize(app);
    else maximize(app);
    return;
  }
  const launch = target.closest<HTMLElement>('[data-open-window]');
  const category = target.closest<HTMLElement>('[data-category]');
  if (category) navigate(category.dataset.category!);
  if (launch) {
    closeStart(false); closeMenus();
    void openWindow(launch.dataset.openWindow!);
  } else if (category) {
    closeStart(false); closeMenus();
    void openWindow('explorer');
  }
  if (target.closest('#xp-start-menu a, .xp-dropdown a')) { closeStart(false); closeMenus(); }
});

// Explorer content uses the same server-rendered entries as the other themes.
const address = document.querySelector<HTMLSelectElement>('#explorer-address')!;
const search = document.querySelector<HTMLInputElement>('#explorer-search')!;
const folders = document.querySelector<HTMLElement>('#xp-folders')!;
const files = document.querySelector<HTMLElement>('#xp-files')!;
const entries = Array.from(files.querySelectorAll<HTMLElement>('.xp-file'));
const empty = document.querySelector<HTMLElement>('#xp-empty')!;
const heading = document.querySelector<HTMLElement>('#explorer-heading')!;
const subtitle = document.querySelector<HTMLElement>('#explorer-subtitle')!;
const count = document.querySelector<HTMLElement>('#explorer-status')!;
const back = document.querySelector<HTMLButtonElement>('#explorer-back')!;
const forward = document.querySelector<HTMLButtonElement>('#explorer-forward')!;
const up = document.querySelector<HTMLButtonElement>('#explorer-up')!;
const viewButton = document.querySelector<HTMLButtonElement>('#explorer-view')!;
const labels = new Map(Array.from(address.options).map(option => [option.value, option.textContent!.split(' / ').pop()!]));
let current = 'all';
let history = ['all'];
let historyIndex = 0;
function applyFilter() {
  const query = search.value.trim().toLocaleLowerCase();
  const overview = current === 'all' && !query;
  folders.hidden = !overview; files.hidden = overview;
  let shown = 0;
  for (const entry of entries) {
    const show = (current === 'all' || entry.dataset.type === current) && (!query || entry.dataset.search!.includes(query));
    entry.hidden = !show;
    if (show) shown++;
  }
  empty.hidden = overview || shown > 0;
  empty.textContent = query ? '没有匹配的作品。' : '此文件夹暂无内容。';
  heading.textContent = query ? '搜索结果' : labels.get(current)!;
  subtitle.textContent = query ? `在${current === 'all' ? '所有分类' : labels.get(current)}中搜索“${search.value.trim()}”` : overview ? '选择文件夹查看内容。' : '点击条目查看内容；外部链接会在新标签页打开。';
  count.textContent = overview ? `${labels.size - 1} 个文件夹` : `${shown} 个条目`;
  address.value = current;
  document.querySelector('#xp-title-explorer')!.textContent = query ? '搜索结果' : labels.get(current)!;
  const task = windows.get('explorer')!.task;
  task.querySelector('span')!.textContent = labels.get(current)!;
  task.title = labels.get(current)!;
  document.querySelectorAll<HTMLElement>('.explorer-sidebar [data-category]').forEach(button => {
    if (button.dataset.category === current) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  back.disabled = historyIndex === 0;
  forward.disabled = historyIndex === history.length - 1;
  up.disabled = current === 'all';
}
function navigate(category: string, record = true) {
  if (!labels.has(category)) return;
  if (record && category !== current) { history = history.slice(0, historyIndex + 1); history.push(category); historyIndex++; }
  current = category; search.value = ''; applyFilter();
  document.querySelector('.explorer-content')!.scrollTop = 0;
}
search.addEventListener('input', applyFilter);
address.addEventListener('change', () => navigate(address.value));
back.addEventListener('click', () => { if (historyIndex > 0) navigate(history[--historyIndex], false); });
forward.addEventListener('click', () => { if (historyIndex < history.length - 1) navigate(history[++historyIndex], false); });
up.addEventListener('click', () => navigate('all'));
function setView(details: boolean) {
  files.classList.toggle('view-details', details);
  viewButton.title = details ? '切换为平铺图标' : '切换为详细信息';
  viewButton.setAttribute('aria-label', viewButton.title);
  closeMenus();
}
viewButton.addEventListener('click', () => setView(!files.classList.contains('view-details')));
document.querySelectorAll<HTMLElement>('[data-explorer-view]').forEach(button => button.addEventListener('click', () => setView(button.dataset.explorerView === 'details')));
function clock() {
  const now = new Date();
  const element = document.querySelector<HTMLElement>('#xp-clock')!;
  element.textContent = now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
  element.title = now.toLocaleDateString('zh-CN', { dateStyle: 'full' });
  element.setAttribute('datetime', now.toISOString());
}
clock(); window.setInterval(clock, 30000);
applyFilter(); windows.forEach(fitWindow);
