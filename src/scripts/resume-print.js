export function setupResume(resume) {
  const button = resume.querySelector('#printBtn');
  const toggle = resume.querySelector('#resumeLanguage');
  function setLanguage(english) {
    resume.lang = english ? 'en' : 'zh-CN';
    toggle.textContent = english ? '中' : 'EN';
    toggle.lang = english ? 'zh-CN' : 'en';
    toggle.title = english ? '切换到中文' : 'Switch to English';
    toggle.setAttribute('aria-label', toggle.title);
    button.title = english ? 'Print or save as PDF' : '打印或保存为 PDF';
    button.setAttribute('aria-label', button.title);
  }
  let saved;
  try { saved = localStorage.getItem('resume-language'); } catch {}
  setLanguage(saved === 'en');
  toggle.onclick = () => {
    setLanguage(resume.lang !== 'en');
    try { localStorage.setItem('resume-language', resume.lang); } catch {}
  };
  button.onclick = () => printResume(resume);
}

// Print the rendered résumé without the page shell, SVG filters or media frames.
function printResume(resume) {
  document.querySelector('.resume-print-frame')?.remove();
  const frame = document.createElement('iframe');
  frame.className = 'resume-print-frame';
  frame.setAttribute('aria-hidden', 'true');
  frame.tabIndex = -1;
  document.body.append(frame);
  const doc = frame.contentDocument;
  doc.documentElement.lang = resume.lang;
  doc.title = document.title;
  const copy = resume.cloneNode(true);
  copy.querySelectorAll('.no-print, canvas').forEach(el => el.remove());
  doc.body.append(copy);
  const css = document.querySelector('link[href$="/assets/style.css"]').cloneNode();
  css.onload = async () => {
    await doc.fonts.ready;
    if (!frame.isConnected) return;
    frame.contentWindow.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 0), { once: true });
    frame.contentWindow.print();
  };
  css.onerror = () => {
    frame.remove();
    window.print();
  };
  doc.head.append(css);
}
