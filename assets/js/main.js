/* BOKSUNNE — interactions */
(() => {
  'use strict';

  const root = document.documentElement;
  const body = document.body;
  const hasGSAP = !!(window.gsap && window.ScrollTrigger);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  // Without GSAP (CDN blocked) or with reduced motion, show everything statically.
  if (!hasGSAP || reduce) root.classList.add('no-motion');
  const motion = hasGSAP && !reduce;

  $$('[data-year]').forEach(el => (el.textContent = new Date().getFullYear()));

  /* ---------- Smooth scroll (Lenis) ---------- */
  let lenis = null;
  if (motion && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const headerH = () => $('.header').offsetHeight;
  const scrollToTarget = target => {
    if (lenis) lenis.scrollTo(target, { offset: target === 0 ? 0 : -headerH() + 1 });
    else {
      const y = target === 0 ? 0 : target.getBoundingClientRect().top + scrollY - headerH() + 1;
      scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    }
  };

  /* ---------- Mobile menu ---------- */
  const burger = $('.burger');
  const mmenu = $('#mobileMenu');
  const setMenu = open => {
    body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    mmenu.setAttribute('aria-hidden', !open);
    if (lenis) open ? lenis.stop() : lenis.start();
    body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(!body.classList.contains('menu-open')));
  addEventListener('keydown', e => e.key === 'Escape' && setMenu(false));

  /* ---------- Anchor links ---------- */
  $$('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      const target = id === '#hero' || id === '#top' ? 0 : $(id);
      if (target === null) return;
      e.preventDefault();
      setMenu(false);
      scrollToTarget(target);
    });
  });

  /* ---------- Header state ---------- */
  const header = $('.header');
  const darkSections = $$('.section--dark, .contact, .footer');
  const navLinks = $$('.gnb a');
  const navTargets = navLinks.map(a => $(a.getAttribute('href')));
  const totop = $('.totop');
  let lastY = 0;
  const onScroll = () => {
    const y = scrollY;
    const h = headerH();
    header.classList.toggle('is-scrolled', y > 40);
    header.classList.toggle('is-hidden', y > lastY && y > innerHeight * 0.8 && !body.classList.contains('menu-open'));
    lastY = y;
    const probe = h / 2;
    header.classList.toggle('is-dark', darkSections.some(s => {
      const r = s.getBoundingClientRect();
      return r.top <= probe && r.bottom >= probe;
    }));
    let active = -1;
    navTargets.forEach((t, i) => { if (t && t.getBoundingClientRect().top <= h + 80) active = i; });
    navLinks.forEach((a, i) => a.classList.toggle('is-active', i === active));
    totop.classList.toggle('is-show', y > innerHeight);
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Gallery: duplicate rows for seamless marquee ---------- */
  $$('.gallery__row').forEach(row => {
    [...row.children].forEach(img => {
      const c = img.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      row.appendChild(c);
    });
  });

  /* ---------- Text scramble ---------- */
  const glyphs = '!<>-_\\/[]{}—=+*^?#ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const scramble = el => {
    const final = el.dataset.text || (el.dataset.text = el.textContent);
    let frame = 0;
    const total = 28;
    const tick = () => {
      const p = frame / total;
      el.textContent = [...final].map((ch, i) => {
        if (ch === ' ' || ch === '/') return ch;
        return i / final.length < p ? ch : glyphs[(Math.random() * glyphs.length) | 0];
      }).join('');
      if (frame++ < total) requestAnimationFrame(tick);
      else el.textContent = final;
    };
    tick();
  };
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      if (motion) scramble(en.target);
      io.unobserve(en.target);
    });
  }, { threshold: 0.6 });
  $$('[data-scramble]').forEach(el => io.observe(el));

  /* ---------- Odometer numbers ---------- */
  const odometers = $$('[data-count]').map(el => {
    const end = +el.dataset.count;
    const text = el.dataset.format === 'comma' ? end.toLocaleString('ko-KR') : String(end);
    el.setAttribute('aria-label', text);
    if (!motion) { el.textContent = text; return null; }
    const strip = '01234567890123456789'.split('').map(n => `<span>${n}</span>`).join('');
    el.innerHTML = [...text].map(ch => /\d/.test(ch)
      ? `<span class="odo" aria-hidden="true"><span class="odo__col" data-d="${ch}">${strip}</span></span>`
      : `<span aria-hidden="true">${ch}</span>`).join('');
    return el;
  }).filter(Boolean);

  /* ---------- Button label roll ---------- */
  $$('.btn').forEach(btn => {
    const node = [...btn.childNodes].find(n => n.nodeType === 3 && n.textContent.trim());
    if (!node) return;
    const t = node.textContent.trim();
    const label = document.createElement('span');
    label.className = 'btn__label';
    label.innerHTML = `<span>${t}</span><span aria-hidden="true">${t}</span>`;
    btn.replaceChild(label, node);
  });

  /* ---------- Canvas helper: run only while visible ---------- */
  const visibleCanvas = (canvas, draw) => {
    let running = false, raf = 0;
    const loop = t => { draw(t); raf = requestAnimationFrame(loop); };
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !running) { running = true; raf = requestAnimationFrame(loop); }
      else if (!e.isIntersecting && running) { running = false; cancelAnimationFrame(raf); }
    }).observe(canvas);
  };

  /* ---------- Canvas: contact network (plexus) ---------- */
  const cFx = $('.contact__fx');
  if (cFx && !reduce) {
    const ctx = cFx.getContext('2d');
    let w, h, dpr, nodes = [];
    const mouse = { x: -999, y: -999 };
    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = cFx.clientWidth; h = cFx.clientHeight;
      cFx.width = w * dpr; cFx.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(80, (w * h) / 14000));
      nodes = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35
      }));
    };
    resize();
    addEventListener('resize', resize);
    cFx.parentElement.addEventListener('pointermove', e => {
      const r = cFx.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    cFx.parentElement.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
    const linkDist = 140;
    visibleCanvas(cFx, t => {
      ctx.clearRect(0, 0, w, h);
      const bg = ctx.createRadialGradient(w * (0.5 + Math.sin(t / 5000) * 0.3), h * 0.4, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
      bg.addColorStop(0, 'rgba(217,83,30,0.16)');
      bg.addColorStop(0.5, 'rgba(217,83,30,0.04)');
      bg.addColorStop(1, 'rgba(20,20,19,0)');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      const all = mouse.x > 0 ? nodes.concat([{ x: mouse.x, y: mouse.y, m: true }]) : nodes;
      for (const n of nodes) {
        n.x += n.vx; n.y += n.vy;
        if (n.x < 0 || n.x > w) n.vx *= -1;
        if (n.y < 0 || n.y > h) n.vy *= -1;
      }
      for (let i = 0; i < all.length; i++) {
        for (let j = i + 1; j < all.length; j++) {
          const a = all[i], b = all[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          const lim = a.m || b.m ? linkDist * 1.6 : linkDist;
          if (d < lim) {
            ctx.strokeStyle = a.m || b.m ? `rgba(217,83,30,${(1 - d / lim) * 0.9})` : `rgba(255,255,255,${(1 - d / lim) * 0.12})`;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      for (const n of nodes) { ctx.beginPath(); ctx.arc(n.x, n.y, 1.6, 0, Math.PI * 2); ctx.fill(); }
    });
  }

  /* ---------- Cursor ---------- */
  if (finePointer && !reduce) {
    const cur = $('.cursor');
    const ring = $('.cursor__ring');
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; });
    const follow = () => {
      rx += (mx - rx) * 0.2; ry += (my - ry) * 0.2;
      ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
      requestAnimationFrame(follow);
    };
    follow();
    $$('a, button, .tags li').forEach(el => {
      el.addEventListener('pointerenter', () => cur.classList.add('is-hover'));
      el.addEventListener('pointerleave', () => cur.classList.remove('is-hover'));
    });
    document.addEventListener('pointerleave', () => (cur.style.opacity = 0));
    document.addEventListener('pointerenter', () => (cur.style.opacity = 1));
  }

  if (!motion) return;
  gsap.registerPlugin(ScrollTrigger);
  const hasSplit = !!window.SplitText;
  if (hasSplit) gsap.registerPlugin(SplitText);

  /* ---------- Magnetic buttons (elastic) ---------- */
  if (finePointer) {
    $$('[data-magnetic]').forEach(el => {
      const xTo = gsap.quickTo(el, 'x', { duration: 0.8, ease: 'elastic.out(1, 0.4)' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.8, ease: 'elastic.out(1, 0.4)' });
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.3);
        yTo((e.clientY - r.top - r.height / 2) * 0.4);
      });
      el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
  }

  /* ---------- Portfolio: floating image follows the pointer ---------- */
  const pfList = $('.pf-list'), pfFloat = $('.pf-float');
  if (pfList && pfFloat && finePointer) {
    const track = $('.pf-float__track', pfFloat);
    gsap.set(pfFloat, { xPercent: -50, yPercent: -50 });
    const xTo = gsap.quickTo(pfFloat, 'x', { duration: 0.6, ease: 'power3' });
    const yTo = gsap.quickTo(pfFloat, 'y', { duration: 0.6, ease: 'power3' });
    const rTo = gsap.quickTo(pfFloat, 'rotation', { duration: 0.8, ease: 'power3' });
    let lastX = 0;
    pfList.addEventListener('pointermove', e => {
      xTo(e.clientX); yTo(e.clientY);
      rTo(gsap.utils.clamp(-12, 12, (e.clientX - lastX) * 0.6));
      lastX = e.clientX;
    });
    pfList.addEventListener('pointerenter', e => {
      gsap.set(pfFloat, { x: e.clientX, y: e.clientY });
      lastX = e.clientX;
      gsap.to(pfFloat, { opacity: 1, scale: 1, duration: 0.5, ease: 'power3.out', overwrite: 'auto' });
    });
    pfList.addEventListener('pointerleave', () => gsap.to(pfFloat, { opacity: 0, scale: 0.6, rotation: 0, duration: 0.4, ease: 'power3.in', overwrite: 'auto' }));
    $$('.pf-row', pfList).forEach((row, i) => {
      row.addEventListener('pointerenter', () => gsap.to(track, { yPercent: -100 * i, duration: 0.7, ease: 'expo.out' }));
    });
  }

  // wait for webfonts so split lines measure correctly (never block for long)
  Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 1200))])
    .then(() => { heroIntro(); scenes(); ScrollTrigger.refresh(); });

  /* ---------- Hero intro (plays immediately — no loader) ---------- */
  function heroIntro() {
    let chars = $$('.hero__title .line > span');
    if (hasSplit) chars = chars.flatMap(el => SplitText.create(el, { type: 'chars' }).chars);
    gsap.set('.hero__title', { visibility: 'visible' });
    gsap.timeline({ defaults: { ease: 'expo.out' } })
      .from('.header', { yPercent: -100, opacity: 0, duration: 1.2, clearProps: 'transform,opacity' }, 0)
      .from(chars, { yPercent: 120, rotate: 8, duration: 1.4, stagger: 0.035 }, 0.1)
      .from('.hero__pill', { width: 0, duration: 1.6, ease: 'expo.inOut' }, 0.35)
      .from('.hero__pill img', { scale: 1.6, duration: 2 }, 0.5)
      .from('.hero__meta > *', { y: 16, opacity: 0, duration: 1, stagger: 0.1 }, 0.3)
      .from('.hero__row > *', { y: 30, opacity: 0, duration: 1.2, stagger: 0.1 }, 0.7)
      .fromTo('.hero__strip figure', { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut', stagger: 0.08 }, 0.6)
      .from('.hero__strip img', { scale: 1.5, duration: 2.2, stagger: 0.08 }, 0.6)
      .from('.hero__foot', { opacity: 0, duration: 1 }, 1.4);
    scramble($('.hero .eyebrow'));
  }

  /* ---------- Scroll scenes ---------- */
  function scenes() {
    gsap.to('.progress span', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });

    // hero: title lines drift apart, strip slides sideways, photos float at different speeds
    const heroST = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 };
    gsap.timeline({ scrollTrigger: heroST })
      .to('.hero__title .line:first-child', { xPercent: -6, ease: 'none' }, 0)
      .to('.hero__title .line:last-child', { xPercent: 5, ease: 'none' }, 0)
      .to('.hero__strip', { xPercent: -8, ease: 'none' }, 0);
    const lift = [-18, -40, -10, -32, -22];
    $$('.hero__strip figure').forEach((f, i) => gsap.to(f, { yPercent: lift[i], ease: 'none', scrollTrigger: { ...heroST } }));

    // section titles: masked lines, words rise
    if (hasSplit) {
      $$('.sec-title, .contact__title, .b2b__head h3').forEach(el => {
        SplitText.create(el, {
          type: 'lines, words', mask: 'lines', linesClass: 'split-line', autoSplit: true,
          onSplit: self => gsap.from(self.words, {
            yPercent: 110, rotate: 4, duration: 1.3, ease: 'expo.out', stagger: 0.05,
            scrollTrigger: { trigger: el, start: 'top 85%', once: true }
          })
        });
      });
    }

    // generic reveal: fade + de-blur + rise
    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 88%', once: true,
      onEnter: els => gsap.to(els, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.4, ease: 'expo.out', stagger: 0.08, overwrite: true })
    });

    // images: clip reveal once, then inner parallax tied to scroll
    $$('.img-reveal, .scard figure, .qcard figure, .hcard figure, .acard__img').forEach(fig => {
      const img = $('img', fig);
      if (fig.classList.contains('img-reveal')) {
        gsap.to(fig, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: fig, start: 'top 88%', once: true } });
      }
      gsap.fromTo(img, { yPercent: -7, scale: 1.18 }, { yPercent: 7, scale: 1.18, ease: 'none', scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    $$('[data-speed]').forEach(el => {
      if (el.closest('.hero__strip')) return;
      gsap.to(el, { yPercent: parseFloat(el.dataset.speed) * 100, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    // dark sections open up from a rounded inset as they enter
    $$('.structure, .hs, .contact').forEach(sec => {
      gsap.fromTo(sec, { clipPath: 'inset(0% 4% 0% 4% round 32px)' }, {
        clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
        scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top 25%', scrub: true }
      });
    });

    // stats: odometer roll, right-most digit first
    odometers.forEach(el => {
      const cols = $$('.odo__col', el);
      gsap.fromTo(cols, { yPercent: 0 }, {
        yPercent: i => -(10 + +cols[i].dataset.d) * 5,
        duration: 2.4, ease: 'expo.out', stagger: { each: 0.12, from: 'end' },
        scrollTrigger: { trigger: el, start: 'top 85%', once: true }
      });
    });

    // structure: nodes in sequence, links draw, core pops
    gsap.timeline({ scrollTrigger: { trigger: '.flow', start: 'top 75%', once: true } })
      .from('.flow__node', { y: 50, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.18 })
      .from('.flow__link', { scaleX: 0, transformOrigin: 'left center', duration: 1, ease: 'expo.inOut', stagger: 0.2 }, 0.3)
      .from('.flow__node--core', { scale: 0.85, duration: 1.4, ease: 'elastic.out(1, 0.6)' }, 0.25)
      .from('.ext', { y: 40, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: 0.12 }, 0.7);

    // strengths: staggered column parallax (desktop/tablet)
    gsap.matchMedia().add('(min-width: 600px)', () => {
      $$('.scard').forEach((c, i) => {
        gsap.fromTo(c, { y: i % 2 ? 120 : 40 }, { y: i % 2 ? -40 : 0, ease: 'none', scrollTrigger: { trigger: '.strengths__grid', start: 'top bottom', end: 'bottom top', scrub: 0.8 } });
      });
    });

    $$('.hl').forEach(el => {
      el.style.setProperty('--hl', 0);
      ScrollTrigger.create({ trigger: el, start: 'top 80%', once: true, onEnter: () => el.style.setProperty('--hl', 1) });
    });

    // ticker + gallery marquees: speed and direction follow scroll velocity
    const loops = [$('.ticker__track'), ...$$('.gallery__row')].map(el => el.getAnimations()[0]).filter(Boolean);
    let dir = 1, boost = 0;
    ScrollTrigger.create({
      onUpdate: self => {
        dir = self.direction;
        boost = Math.max(boost, Math.min(6, Math.abs(self.getVelocity()) / 400));
      }
    });
    gsap.ticker.add(() => {
      boost *= 0.92;
      loops.forEach(a => (a.playbackRate = dir * (1 + boost)));
    });

    // work timeline progress
    const tlItems = $$('.tl');
    const tlLine = $('.timeline__line span');
    ScrollTrigger.create({
      trigger: '.timeline', start: 'top 75%', end: 'bottom 55%', scrub: true,
      onUpdate: self => {
        tlLine.parentElement.style.setProperty('--p', self.progress);
        tlItems.forEach((li, i) => li.classList.toggle('is-on', self.progress >= i / (tlItems.length - 1) - 0.02));
      }
    });

    // horizontal process (desktop) / staggered cards (mobile)
    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px)', () => {
      const track = $('.process__track');
      const dist = () => track.scrollWidth - innerWidth + parseFloat(getComputedStyle(track).paddingLeft);
      const scroller = gsap.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: { trigger: '.process', pin: '.process__pin', start: 'top top', end: () => '+=' + dist(), scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1 }
      });
      gsap.to('.process__bar span', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.process', start: 'top top', end: () => '+=' + dist(), scrub: true } });
      $$('.pstep').forEach(step => {
        ScrollTrigger.create({ trigger: step, containerAnimation: scroller, start: 'left 70%', end: 'right 30%', toggleClass: 'is-active' });
        const no = $('.pstep__no', step);
        if (no) gsap.from(no, { xPercent: 80, opacity: 0, ease: 'none', scrollTrigger: { trigger: step, containerAnimation: scroller, start: 'left right', end: 'left 45%', scrub: true } });
      });
    });
    mm.add('(max-width: 1023px)', () => {
      gsap.from('.pstep', { opacity: 0, y: 40, duration: 1, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: '.process__track', start: 'top 85%' } });
    });

    // footer wordmark rises letter by letter with scroll
    if (hasSplit) {
      const mega = SplitText.create('.footer__mega', { type: 'chars' });
      gsap.from(mega.chars, { yPercent: 100, ease: 'none', stagger: 0.06, scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });
    }

    addEventListener('load', () => ScrollTrigger.refresh());
  }
})();
