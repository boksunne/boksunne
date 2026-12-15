/* BOKSUNNE — minimal interactions */
(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  $$('[data-year]').forEach(el => (el.textContent = new Date().getFullYear()));

  /* Header: shadow on scroll, active nav link */
  const header = $('.header');
  const navLinks = $$('.gnb a');
  const targets = navLinks.map(a => $(a.getAttribute('href')));
  const onScroll = () => {
    header.classList.toggle('is-scrolled', scrollY > 10);
    let active = -1;
    targets.forEach((t, i) => { if (t && t.getBoundingClientRect().top <= 120) active = i; });
    navLinks.forEach((a, i) => a.classList.toggle('is-active', i === active));
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Floating TOP button */
  const topBtn = $('.fab__top');
  if (topBtn) {
    const toggleTop = () => topBtn.classList.toggle('is-show', scrollY > 400);
    addEventListener('scroll', toggleTop, { passive: true }); toggleTop();
    topBtn.addEventListener('click', () => scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
  }

  /* Mobile menu */
  const burger = $('.burger');
  const setMenu = open => {
    header.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  };
  burger.addEventListener('click', () => setMenu(!header.classList.contains('is-open')));
  $$('.mnav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => e.key === 'Escape' && setMenu(false));

  /* Product tabs */
  const tabs = $$('[role="tab"]');
  const select = tab => {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      const panel = $('#' + t.getAttribute('aria-controls'));
      panel.hidden = !on;
      panel.classList.toggle('is-in', on);
    });
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', e => {
      const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!dir) return;
      const next = tabs[(i + dir + tabs.length) % tabs.length];
      select(next);
      next.focus();
    });
  });

  /* Count-up numbers when stats scroll into view */
  const nums = $$('[data-count]');
  const run = el => {
    const end = +el.dataset.count, dur = 1800, t0 = performance.now();
    const step = now => {
      const p = Math.min((now - t0) / dur, 1), e = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(end * e).toLocaleString('ko-KR');
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    nums.forEach(el => (el.textContent = (+el.dataset.count).toLocaleString('ko-KR')));
  } else {
    const nio = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { if (!en.target._on) { en.target._on = true; run(en.target); } }
      else { en.target._on = false; en.target.textContent = '0'; }
    }), { threshold: 0.6 });
    nums.forEach(el => nio.observe(el));
  }

  /* Subtle fade-up on enter; siblings in a grid get a short stagger */
  const els = $$('[data-reveal]');
  if (!('IntersectionObserver' in window)) { els.forEach(el => el.classList.add('is-in')); return; }
  els.forEach(el => {
    const sibs = [...el.parentElement.children].filter(c => c.hasAttribute('data-reveal'));
    if (sibs.length > 1) el.style.setProperty('--d', Math.min(sibs.indexOf(el), 5) * 0.06 + 's');
  });
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => en.target.classList.toggle('is-in', en.isIntersecting));
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
  els.forEach(el => io.observe(el));
})();
