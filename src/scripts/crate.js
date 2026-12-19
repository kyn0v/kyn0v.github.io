import { localize } from './home-language.js';
import { clearReadme, prepareReadme } from './readme.js';
import { openAudio } from './playlist-wheel.js';

const crate = document.querySelector('.crate');
const cinema = document.querySelector('.cinema');
const frame = cinema.querySelector('.video-frame');
function syncReader() {
  frame.querySelector('iframe[data-kind="blog"]')?.contentDocument?.dispatchEvent(new Event('readerchange'));
}
document.addEventListener('home-language', syncReader);
document.addEventListener('themechange', syncReader);
const printer = cinema.querySelector('.printer');
const back = cinema.querySelector('.video-links button');
const heading = cinema.querySelector('.preview-heading');
const description = heading.querySelector('p');
const sleeves = [...crate.querySelectorAll('.sleeve')];
const [previous, next, first] = document.querySelectorAll('.flip button');
const counter = document.querySelector('.flip output');
const edges = [...crate.querySelectorAll('.sleeve-edge')];
for (const edge of edges) {
  edge.onclick = () => {
    const depth = Number(edge.dataset.peek);
    edge.classList.add('just-picked');
    flip(depth);
    if (edge.matches(':focus-visible')) sleeves[current].focus({ preventScroll: true });
  };
  edge.onpointerleave = () => edge.classList.remove('just-picked');
  edge.onblur = () => { if (!edge.matches(':hover')) edge.classList.remove('just-picked'); };
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let current = 0;

// Seven segments, clockwise from the top, with the middle bar last.
const segments = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg'];
const bars = [
  'M2 1h12l-2 2H4z', 'M15 2v11l-2-1V4z', 'M15 15v11l-2-2v-8z',
  'M2 27h12l-2-2H4z', 'M1 15v11l2-2v-8z', 'M1 2v11l2-1V4z', 'M2 14l2-1h8l2 1-2 1H4z',
];
function digits(value) {
  return [...String(value).padStart(2, '0')].map(digit => {
    const paths = bars.map((path, i) => {
      const lit = segments[digit].includes('abcdefg'[i]);
      return `<path d="${path}" opacity="${lit ? 1 : .1}"/>`;
    });
    return `<svg aria-hidden="true" viewBox="0 0 16 28">${paths.join('')}</svg>`;
  }).join('');
}
function updateCounter() {
  counter.innerHTML = `<span>${digits(current + 1)}</span><i></i><span>${digits(sleeves.length)}</span>`;
}
updateCounter();

function updateLabels() {
  edges.forEach(edge => {
    const target = sleeves[(current + Number(edge.dataset.peek)) % sleeves.length];
    edge.setAttribute('aria-label', localize('切换到', 'Show ') + target.querySelector('h2').textContent);
  });
  counter.setAttribute('aria-label', `${current + 1} / ${sleeves.length} · ${sleeves[current].querySelector('h2').textContent}`);
}
updateLabels();
document.addEventListener('home-language', updateLabels);

const stage = crate.closest('main');
const flipNav = stage.querySelector('.flip');
const fold = [
  { transform: 'perspective(1000px) translate(0,0) rotateX(0deg)', opacity: 1 },
  { offset: .3, transform: 'perspective(1000px) translate(9%,-5%) scale(1.045) rotateX(0deg)', boxShadow: '0 26px 42px #0004', opacity: 1 },
  { offset: .46, transform: 'perspective(1000px) translate(15%,-5%) scale(1.045) rotateX(0deg)', opacity: 1, easing: 'ease-in' },
  { offset: .84, transform: 'perspective(1000px) translate(15%,0) rotateX(68deg)', opacity: 1 },
  { transform: 'perspective(1000px) translate(15%,0) rotateX(87deg)', boxShadow: '0 5px 10px #0005', opacity: 0 },
];

const archive = stage.querySelector('.archive');
const viewLinks = [...document.querySelectorAll('.switch-view')];
const resumeView = stage.querySelector('.resume-view');
const resumeLink = viewLinks.find(link => link.dataset.view === 'resume');
resumeView.addEventListener('click', event => {
  if (event.target.closest('#printBtn')) window.print();
});

async function showStars(badge) {
  const repo = badge.parentElement.querySelector('.project-link').pathname;
  try {
    const response = await fetch(`https://api.github.com/repos${repo}`, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) return;
    const { stargazers_count: count } = await response.json();
    if (!Number.isInteger(count) || count < 0) return;
    badge.textContent = `★ ${count.toLocaleString('en-US')}`;
    badge.hidden = false;
  } catch {
    // Leave unavailable counts out of the résumé.
  }
}

// Cache the detached content, not the résumé in the indexable homepage.
let resumeRequest;
async function fetchResume() {
  const response = await fetch(resumeLink.href, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error('Résumé unavailable');
  const page = new DOMParser().parseFromString(await response.text(), 'text/html');
  const resume = page.getElementById('resume');
  if (!resume) throw new Error('Missing résumé');
  resume.remove();
  return resume;
}
function preloadResume() {
  resumeRequest ??= fetchResume().catch(() => {
    resumeRequest = undefined;
    return null;
  });
  return resumeRequest;
}
if (!resumeView.querySelector('#resume')) {
  for (const event of ['pointerenter', 'focus', 'pointerdown']) {
    resumeLink.addEventListener(event, preloadResume, { once: true });
  }
  function schedulePreload() {
    if (navigator.connection?.saveData) return;
    if ('requestIdleCallback' in window) window.requestIdleCallback(preloadResume);
    else window.setTimeout(preloadResume, 800);
  }
  if (document.readyState === 'complete') schedulePreload();
  else window.addEventListener('load', schedulePreload, { once: true });
}

const loading = resumeView.querySelector('[role="status"]');
const retry = resumeView.querySelector('button');
retry.onclick = loadResume;
async function loadResume() {
  if (resumeView.querySelector('#resume')) {
    resumeView.querySelectorAll('.repo-stars[hidden]').forEach(showStars);
    return;
  }
  retry.hidden = true;
  const timer = setTimeout(() => { loading.hidden = false; }, 200);
  const resume = await preloadResume();
  clearTimeout(timer);
  loading.hidden = true;
  if (document.body.dataset.view !== 'resume' || resumeView.querySelector('#resume')) return;
  if (!resume) {
    retry.hidden = false;
    return;
  }
  resumeView.append(resume);
  resume.querySelectorAll('.repo-stars').forEach(showStars);
}
let previewOrigin;
let timelineScroll = 0;
let screenOffset = 0;

function switchView(view) {
  if (document.body.dataset.view === view && cinema.hidden) return;
  clearReadme();
  frame.replaceChildren();
  cinema.hidden = true;
  document.body.dataset.view = view;
  updateNavigation();
  window.scrollTo(0, 0);
}
function updateNavigation() {
  const view = document.body.dataset.view;
  for (const link of viewLinks) {
    if (link.classList.contains('view-icon') && link.dataset.view === view) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (view === 'resume') loadResume();
  document.title = `${prefix} ${viewNames[view]}`;
}
const { prefix, views } = document.querySelector('title').dataset;
const viewNames = JSON.parse(views);
updateNavigation();
const identity = document.querySelector('.identity');
function patIdentity() {
  if (reduced.matches) return;
  const avatar = identity.querySelector('img');
  const name = identity.querySelector('h1');
  const ripples = identity.querySelectorAll('.pat-avatar path');
  for (const element of [avatar, name, ...ripples]) {
    element.getAnimations().forEach(animation => animation.cancel());
  }
  avatar.animate([
    { transform: 'none' },
    { transform: 'scale(.9) rotate(-8deg)' },
    { transform: 'scale(1.08) rotate(12deg)' },
    { transform: 'rotate(-9deg)' },
    { transform: 'rotate(5deg)' },
    { transform: 'rotate(-2deg)' },
    { transform: 'none' },
  ], { duration: 480 });
  ripples.forEach((line, index) => {
    line.animate([
      { transform: 'scale(.94)', opacity: 0 },
      { transform: 'scale(1.02)', opacity: .9, offset: .28 },
      { transform: 'scale(1.12)', opacity: 0 },
    ], { delay: 65 + index * 65, duration: 340, easing: 'ease-out' });
  });
  name.animate([
    { transform: 'none' },
    { transform: 'translateY(-3px)' },
    { transform: 'translateY(1px)' },
    { transform: 'none' },
  ], { delay: 80, duration: 300, easing: 'ease-out' });
}
for (const link of viewLinks) {
  link.onclick = event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (link === identity) patIdentity();
    if (stage.inert) return;
    if (document.body.dataset.view !== link.dataset.view) history.pushState(null, '', link.href);
    switchView(link.dataset.view);
  };
}
function restoreHistory() {
  if (stage.inert) {
    stage.addEventListener('preview-ready', restoreHistory, { once: true });
    return;
  }
  const view = viewLinks.find(link => link.pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, ''))?.dataset.view ?? 'records';
  const preview = history.state?.timelinePreview;
  if (view === 'timeline' && !preview && !cinema.hidden && archive.contains(previewOrigin)) {
    changeView(false);
    return;
  }
  clearReadme();
  switchView(view);
  if (view === 'timeline' && preview) {
    const entry = [...archive.querySelectorAll('.archive-title')].find(link => link.href === preview);
    if (entry) changeView(true, entry, true);
  }
}
window.addEventListener('popstate', restoreHistory);
if (history.state?.timelinePreview) restoreHistory();

async function changeView(opening, cover = previewOrigin, restoring = false) {
  if (stage.inert) return;
  const fromTimeline = archive.contains(cover);
  const { repo, kind } = cover.dataset;
  if (opening && repo && !(await prepareReadme(cover))) return;
  if (opening) {
    previewOrigin = cover;
    if (fromTimeline) {
      timelineScroll = restoring ? history.state.timelineScroll : window.scrollY;
      if (!restoring) history.pushState({ timelinePreview: cover.href, timelineScroll }, '', location.href);
    }
  }
  const animations = [];
  let skipped = false;
  function skipOpening(event) {
    if (event.target.closest('.masthead, .listening, .pod-toggle')) return;
    skipped = true;
    for (const animation of animations) animation.finish();
  }
  function animate(element, frames, duration, delay = 0, easing = 'ease-in-out') {
    const animation = element.animate(frames, {
      duration, delay, fill: 'both', easing, direction: opening ? 'normal' : 'reverse',
    });
    animations.push(animation);
    return animation;
  }
  async function runPhase(animation) {
    // Background webviews can suspend the animation clock while timers still run.
    const timeout = setTimeout(() => animation.finish(), animation.effect.getTiming().duration + 100);
    try {
      await animation.finished;
    } finally {
      clearTimeout(timeout);
    }
  }
  function moveRecord() {
    if (fromTimeline) return animate(archive, [{ opacity: 1 }, { opacity: 0 }], 160);
    for (const depth of [1, 2, 3]) {
      const sleeve = crate.querySelector(`[data-depth="${depth}"]`);
      if (sleeve) animate(sleeve, [{ opacity: 1 }, { opacity: 0, translate: '5% 6%' }], 240, opening ? depth * 55 : 330 + depth * 55);
    }
    for (const element of [flipNav, stage.querySelector('.record-quote')]) {
      if (element) animate(element, [{ opacity: 1 }, { opacity: 0 }], 190, opening ? 0 : 520);
    }
    if (kind === 'blog') return animate(cover, [
      { transform: 'perspective(950px) rotateY(0)', transformOrigin: 'left', opacity: 1 },
      { transform: 'perspective(950px) rotateY(-88deg)', transformOrigin: 'left', opacity: 0 },
    ], 720);
    return animate(cover, fold, opening ? 860 : 750);
  }
  function moveScreen() {
    const gap = screenOffset;
    if (!heading.hidden) animate(heading, [{ opacity: 0 }, { opacity: 1 }], 180, opening ? 0 : 150);
    animate(cinema.querySelector('.video-links'), [{ opacity: 0 }, { opacity: 1 }], 180, opening ? (repo ? 440 : 330) : 0);
    if (repo) {
      animate(printer.querySelector('.printer-head'), [{ opacity: 0 }, { opacity: 1 }], 160, opening ? 0 : 390);
      const duration = opening ? 640 : 480;
      const feed = 'cubic-bezier(.28,.08,.24,1)';
      animate(printer.querySelector('.paper-roll'), [
        { transform: 'translateY(-100%)', opacity: 0 },
        { offset: .08, opacity: 1 },
        { offset: .9, opacity: 1 },
        { transform: 'translateY(0)', opacity: 0 },
      ], duration, 0, feed);
      return animate(printer.querySelector('.printout'), [
        { clipPath: 'inset(0 0 100%)' },
        { clipPath: 'inset(0)' },
      ], duration, 0, feed);
    }
    if (kind === 'blog') return animate(frame, [
      { transform: 'perspective(1400px) rotateY(30deg)', transformOrigin: 'left', opacity: 0 },
      { transform: 'none', transformOrigin: 'left', opacity: 1 },
    ], 530);
    return animate(frame, [
      { transform: `translateY(${gap}px) scale(.55,.025)`, opacity: 0, transformOrigin: 'bottom' },
      { offset: .32, opacity: 1 },
      { transform: 'none', opacity: 1, transformOrigin: 'bottom' },
    ], opening ? 540 : 360);
  }
  if (opening && repo) document.addEventListener('click', skipOpening, true);
  stage.inert = true;
  stage.classList.add('is-switching');
  try {
    const baseline = crate.getBoundingClientRect().bottom;
    if (!opening && !repo && kind !== 'blog') frame.replaceChildren();
    if (!reduced.matches) await runPhase(opening ? moveRecord() : moveScreen());
    cinema.hidden = !opening;
    if (fromTimeline) window.scrollTo(0, opening ? 0 : timelineScroll);
    if (opening) {
      const title = cover.querySelector('.archive-name, h2').textContent;
      heading.hidden = kind === 'blog';
      heading.querySelector('h2').textContent = title;
      description.textContent = cover.dataset.description?.trim() || '';
      description.hidden = !description.textContent;
      const source = cinema.querySelector('.video-links a');
      source.href = cover.href;
      for (const label of source.children) label.hidden = label.dataset.source !== kind;
      cinema.dataset.kind = kind;
      frame.hidden = Boolean(repo);
      printer.hidden = !repo;
      if (!repo) {
        const embed = document.createElement('iframe');
        embed.dataset.kind = kind;
        embed.title = title;
        embed.src = cover.dataset.embed;
        embed.allowFullscreen = kind === 'video';
        frame.replaceChildren(embed);
        screenOffset = fromTimeline ? 0 : baseline - frame.getBoundingClientRect().bottom;
      }
    } else if (repo) clearReadme();
    else if (kind === 'blog') frame.replaceChildren();
    if (!reduced.matches && !skipped) await runPhase(opening ? moveScreen() : moveRecord());
  } finally {
    document.removeEventListener('click', skipOpening, true);
    for (const animation of animations) animation.cancel();
    stage.classList.remove('is-switching');
    stage.inert = false;
    (opening ? cinema : cover).focus({ preventScroll: true });
    stage.dispatchEvent(new Event('preview-ready'));
  }
}

function flip(step) {
  if (!step || stage.inert) return;
  clearReadme();
  const outgoing = sleeves[current];
  const moveFocus = document.activeElement === outgoing;
  current = (current + step + sleeves.length) % sleeves.length;
  sleeves.forEach((sleeve, i) => {
    sleeve.dataset.depth = (i - current + sleeves.length) % sleeves.length;
    sleeve.inert = i !== current;
  });
  updateLabels();
  first.disabled = current === 0;
  const front = sleeves[current];
  updateCounter();
  if (moveFocus) front.focus({ preventScroll: true });
  if (!reduced.matches) {
    const lifted = step > 0 ? outgoing : front;
    lifted.animate([
      { transform: 'none', opacity: 1, zIndex: 5 },
      { transform: 'translateX(-55%) scale(.96)', opacity: 0, zIndex: 5 },
    ], { duration: 320, easing: 'ease-out', direction: step > 0 ? 'normal' : 'reverse' });
  }
}
previous.onclick = () => flip(-1);
next.onclick = () => flip(1);
first.onclick = () => flip(-current);
back.onclick = () => {
  if (history.state?.timelinePreview) history.back();
  else changeView(false);
};
document.addEventListener('keydown', event => {
  if (!cinema.hidden) {
    if (event.key === 'Escape' && !event.target.closest('.listening')) back.click();
    return;
  }
  if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest('.listening')) return;
  if (event.key === 'Escape') clearReadme();
  if (document.body.dataset.view !== 'records') return;
  if (event.key === 'Home') {
    event.preventDefault();
    flip(-current);
  }
  if (event.key === 'ArrowLeft') flip(-1);
  if (event.key === 'ArrowRight') flip(1);
});

let lastWheel = -Infinity;
let distance = 0;
crate.addEventListener('wheel', event => {
  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
  if (event.ctrlKey || !delta) return;
  event.preventDefault();
  const gap = event.timeStamp - lastWheel;
  lastWheel = event.timeStamp;
  if (gap > 180) distance = 0;
  if (Math.abs(distance) >= 32) return;
  distance += delta * (event.deltaMode ? 32 : 1);
  if (Math.abs(distance) >= 32) flip(Math.sign(distance));
}, { passive: false });

let startX;
let swiped = false;
crate.addEventListener('pointerdown', event => {
  if (!event.isPrimary || !event.target.closest('.sleeve')) return;
  swiped = false;
  startX = event.clientX;
  sleeves[current].setPointerCapture(event.pointerId);
});
crate.addEventListener('pointercancel', () => { startX = undefined; });
crate.addEventListener('pointerup', event => {
  if (!event.isPrimary || startX === undefined) return;
  const delta = startX - event.clientX;
  startX = undefined;
  swiped = Math.abs(delta) > 36;
  if (swiped) flip(Math.sign(delta));
});
stage.addEventListener('click', event => {
  if (event.defaultPrevented) return;
  if (swiped && event.detail && crate.contains(event.target)) {
    event.preventDefault();
    return;
  }
  const cover = event.target.closest('.sleeve, .archive-title');
  if (!cover || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  clearReadme();
  if (cover.dataset.kind === 'music' || cover.dataset.kind === 'podcast') {
    if (openAudio(cover)) event.preventDefault();
    return;
  }
  if (!cover.dataset.embed && !cover.dataset.repo) return;
  event.preventDefault();
  changeView(true, cover);
});
stage.dispatchEvent(new Event('collection-ready'));
