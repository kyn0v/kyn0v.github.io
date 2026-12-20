// Shared site behaviour: theme toggle + meteors + email obfuscation
(function () {
  // ---------- 日夜主题切换 ----------
  const root = document.documentElement;
  const btn = document.getElementById("themeToggle");
  if (btn) {
    const nextTheme = () => root.dataset.theme === 'light' ? 'dark' : 'light';
    function updateThemeLabel() {
      const dark = nextTheme() === 'dark';
      btn.title = dark ? '切换到夜间模式' : '切换到日间模式';
      btn.setAttribute('aria-label', btn.title);
    }
    updateThemeLabel();
    document.addEventListener('themechange', updateThemeLabel);
    const avatar = btn.querySelector('.pat-avatar img');
    function patIdentity() {
      if (!avatar || reduceMotion) return;
      const name = btn.querySelector('.identity-name');
      const ripples = btn.querySelectorAll('.pat-avatar path');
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
    btn.addEventListener("click", () => {
      const theme = nextTheme();
      document.dispatchEvent(new CustomEvent('themechoice', { detail: { theme } }));
      patIdentity();
    });
  }

  // ---------- 防爬邮箱 ----------
  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-user][data-domain]');
    if (!link) return;
    event.preventDefault();
    window.location.href = `mailto:${link.dataset.user}@${link.dataset.domain}`;
  });

  // ---------- 流星（仅夜晚）----------
  const sky = document.getElementById("sky");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function isNight() {
    return root.getAttribute("data-theme") !== "light";
  }
  function spawnMeteor() {
    if (!sky) return;
    const m = document.createElement("div");
    m.className = "meteor";
    m.style.top = Math.random() * 45 + "%";
    m.style.left = Math.random() * 80 + "%";
    const dur = 0.8 + Math.random() * 0.8;
    m.style.animation = `shoot ${dur}s linear forwards`;
    sky.appendChild(m);
    setTimeout(() => m.remove(), dur * 1000 + 100);
  }
  if (!reduceMotion && sky) {
    setInterval(() => { if (isNight() && Math.random() > 0.35) spawnMeteor(); }, 2600);
    setTimeout(() => { if (isNight()) spawnMeteor(); }, 1200);
  }

  // ---------- 回到顶部 ----------
  const toTop = document.getElementById("toTop");
  if (toTop) {
    const onScroll = () => {
      toTop.classList.toggle("show", window.scrollY > 300);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    toTop.addEventListener("click", () => {
      const behavior = reduceMotion ? "auto" : "smooth";
      window.scrollTo({ top: 0, behavior });
    });
  }
})();
