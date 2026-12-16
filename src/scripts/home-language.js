const toggle = document.querySelector('#languageToggle');
const texts = [...document.querySelectorAll('[data-en]')].map(el => [el, el.textContent]);
const labels = [...document.querySelectorAll('[data-label-en]')].map(el => [el, el.getAttribute('aria-label')]);
export const localize = (zh, en) => document.documentElement.lang === 'en' ? en : zh;

function setLanguage(english) {
  document.documentElement.lang = english ? 'en' : 'zh-CN';
  toggle.textContent = english ? '中' : 'EN';
  toggle.lang = english ? 'zh-CN' : 'en';
  toggle.title = english ? '切换到中文' : 'Switch to English';
  toggle.setAttribute('aria-label', toggle.title);
  for (const [el, zh] of texts) el.textContent = localize(zh, el.dataset.en);
  for (const [el, zh] of labels) {
    const label = localize(zh, el.dataset.labelEn);
    el.setAttribute('aria-label', label);
    if (el.hasAttribute('title')) el.title = label;
  }
  document.dispatchEvent(new Event('home-language'));
}
setLanguage(localStorage.getItem('home-language') === 'en');
toggle.onclick = () => {
  setLanguage(document.documentElement.lang !== 'en');
  localStorage.setItem('home-language', document.documentElement.lang);
};
