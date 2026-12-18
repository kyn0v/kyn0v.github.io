const printer = document.querySelector('.printer');
const paper = printer.querySelector('.printout');
const article = paper.querySelector('article');
const toTop = printer.querySelector('.paper-top');
function updateBookmark() {
  const range = paper.scrollHeight - paper.clientHeight;
  const progress = range > 0 ? Math.min(1, Math.max(0, paper.scrollTop / range)) : 0;
  toTop.inert = progress === 0;
  toTop.style.setProperty('--progress', progress);
}
paper.addEventListener('scroll', updateBookmark, { passive: true });
new ResizeObserver(updateBookmark).observe(article);
let scrollFrame;
let finishTimer;
function cancelReturn() {
  cancelAnimationFrame(scrollFrame);
  clearTimeout(finishTimer);
}
for (const type of ['wheel', 'pointerdown', 'keydown']) {
  paper.addEventListener(type, cancelReturn, { passive: true });
}
toTop.onclick = () => {
  cancelReturn();
  paper.focus({ preventScroll: true });
  const from = paper.scrollTop;
  const duration = Math.min(440, 180 + Math.sqrt(from) * 5);
  const start = performance.now();
  function step() {
    const remaining = Math.max(0, 1 - (performance.now() - start) / duration);
    paper.scrollTop = from * remaining ** 3;
    if (remaining > 0) scrollFrame = requestAnimationFrame(step);
    else clearTimeout(finishTimer);
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    paper.scrollTop = 0;
    return;
  }
  scrollFrame = requestAnimationFrame(step);
  finishTimer = setTimeout(() => {
    cancelAnimationFrame(scrollFrame);
    paper.scrollTop = 0;
    updateBookmark();
  }, duration + 60);
};
const status = document.querySelector('.printing');
const error = document.querySelector('.print-error');
let request;

// Copy only reading elements from GitHub's rendered HTML, never its attributes or scripts.
const allowed = new Set('h1 h2 h3 h4 h5 h6 p a img strong em del blockquote ul ol li pre code hr br table thead tbody th td tr details summary sup sub kbd'.split(' '));
function copyContent(source, target, repo) {
  for (const node of source.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      target.append(node.textContent);
      continue;
    }
    if (node.nodeType !== Node.ELEMENT_NODE || node.matches('script,style,svg,iframe,.anchor,button')) continue;
    const tag = node.localName;
    if (!allowed.has(tag)) {
      copyContent(node, target, repo);
      continue;
    }
    const element = document.createElement(tag);
    if (tag === 'a' || tag === 'img') {
      const path = node.getAttribute(tag === 'a' ? 'href' : 'src');
      const base = `https://github.com/${repo}`;
      const url = path && URL.canParse(path, base) ? new URL(path, base) : null;
      if (!url || url.protocol !== 'https:') {
        copyContent(node, target, repo);
        continue;
      }
      if (tag === 'img') {
        element.loading = 'lazy';
        element.alt = node.alt;
        element.src = url.href;
      } else {
        element.href = url.href;
        element.target = '_blank';
        element.rel = 'noopener noreferrer';
      }
    }
    copyContent(node, element, repo);
    target.append(element);
  }
}

export function clearReadme() {
  cancelReturn();
  request?.abort();
  request = null;
  toTop.inert = true;
  status.hidden = true;
  error.hidden = true;
  article.replaceChildren();
}

export async function prepareReadme(cover) {
  if (request) return false;
  const repo = cover.dataset.repo;
  const controller = new AbortController();
  request = controller;
  paper.scrollTop = 0;
  status.hidden = false;
  error.hidden = true;
  error.querySelector('a').href = cover.href;
  error.querySelector('button').onclick = () => cover.click();
  try {
    const response = await fetch(`https://api.github.com/repos/${repo}/readme`, {
      headers: { Accept: 'application/vnd.github.html+json' },
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]),
    });
    if (!response.ok) throw new Error(`GitHub: ${response.status}`);
    const template = document.createElement('template');
    template.innerHTML = await response.text();
    if (controller.signal.aborted) return;
    const content = document.createDocumentFragment();
    copyContent(template.content.querySelector('article') ?? template.content, content, repo);
    if (!content.textContent.trim() && !content.querySelector('img')) throw new Error('Empty README');
    article.replaceChildren(content);
    return true;
  } catch {
    if (!controller.signal.aborted) error.hidden = false;
  } finally {
    if (request === controller) {
      request = null;
      status.hidden = true;
    }
  }
}
