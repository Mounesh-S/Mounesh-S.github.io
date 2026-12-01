/* Page interactions: nav, reveals, counters, typing, 3D tilt, filters, case-study modal. */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  /* ── Nav: scrolled state, progress bar, mobile menu, active link ── */
  const nav = $('.nav');
  const bar = $('.progress span');
  const timeline = $('.timeline');
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const max = root.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar && bar.style.setProperty('--p', p.toFixed(4));
      nav.classList.toggle('is-scrolled', window.scrollY > 20);
      if (timeline) {
        const r = timeline.getBoundingClientRect();
        const t = (window.innerHeight * 0.6 - r.top) / r.height;
        timeline.style.setProperty('--tl', Math.min(1, Math.max(0, t)).toFixed(4));
      }
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const toggle = $('.nav-toggle');
  const closeMenu = () => { document.body.classList.remove('nav-open'); toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Open menu'); };
  toggle.addEventListener('click', () => {
    const open = document.body.classList.toggle('nav-open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  $$('.nav-links a').forEach((a) => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

  const links = new Map($$('.nav-links a').map((a) => [a.getAttribute('href').slice(1), a]));
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((a) => a.classList.remove('is-active'));
      const link = links.get(entry.target.id);
      if (link) link.classList.add('is-active');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach((s) => spy.observe(s));

  /* ── Scroll reveals ── */
  const reveal = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      el.classList.add('in');
      reveal.unobserve(el);
      if (el.classList.contains('tilt')) {
        const delay = reduceMotion ? 0 : 1000 + (parseFloat(getComputedStyle(el).getPropertyValue('--d')) || 0) * 90;
        setTimeout(() => el.classList.add('settled'), delay);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach((el) => reveal.observe(el));

  /* ── Count-up numbers ── */
  const fmt = new Intl.NumberFormat('en-US');
  const counter = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      counter.unobserve(el);
      const to = Number(el.dataset.to);
      if (reduceMotion || to === 0) { el.textContent = fmt.format(to); return; }
      const start = performance.now();
      const dur = 1800;
      const step = (now) => {
        const t = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - t, 4);
        el.textContent = fmt.format(Math.round(to * eased));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  $$('.count').forEach((el) => counter.observe(el));

  /* ── Typing effect in the hero ── */
  const typed = $('.typed');
  if (typed && !reduceMotion) {
    const words = JSON.parse(typed.dataset.words);
    let w = 0, i = words[0].length, deleting = true;
    const tick = () => {
      const word = words[w];
      if (deleting) {
        i--;
        if (i <= 0) { deleting = false; w = (w + 1) % words.length; }
      } else {
        i++;
        if (i >= words[w].length) { deleting = true; typed.textContent = words[w]; return setTimeout(tick, 2200); }
      }
      typed.textContent = (deleting ? word : words[w]).slice(0, Math.max(0, i));
      setTimeout(tick, deleting ? 38 : 72);
    };
    setTimeout(tick, 2600);
  }

  /* ── Pointer effects: spotlight, 3D card tilt, magnetic buttons ── */
  if (finePointer && !reduceMotion) {
    root.classList.add('has-pointer');
    const spot = $('.spotlight');
    window.addEventListener('pointermove', (e) => {
      spot.style.setProperty('--sx', e.clientX + 'px');
      spot.style.setProperty('--sy', e.clientY + 'px');
    }, { passive: true });

    $$('.tilt').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        card.classList.add('is-tilting');
        card.style.setProperty('--ry', ((x - 0.5) * 9).toFixed(2) + 'deg');
        card.style.setProperty('--rx', ((0.5 - y) * 9).toFixed(2) + 'deg');
        card.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
        card.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
      });
      card.addEventListener('pointerleave', () => {
        card.classList.remove('is-tilting');
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });

    $$('.magnetic').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        btn.style.setProperty('--mx', ((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1) + 'px');
        btn.style.setProperty('--my', ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + 'px');
      });
      btn.addEventListener('pointerleave', () => { btn.style.setProperty('--mx', '0px'); btn.style.setProperty('--my', '0px'); });
    });
  }

  /* ── Project filters ── */
  const filters = $$('.filter');
  const projects = $$('.project');
  filters.forEach((btn) => btn.addEventListener('click', () => {
    const f = btn.dataset.filter;
    filters.forEach((b) => { const on = b === btn; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
    projects.forEach((p) => {
      const show = f === 'all' || p.dataset.cat.split(' ').includes(f);
      const wasHidden = p.classList.contains('is-hidden');
      p.classList.toggle('is-hidden', !show);
      if (show && wasHidden) {
        p.classList.add('in', 'settled');
        p.classList.remove('is-entering');
        void p.offsetWidth;
        p.classList.add('is-entering');
      }
    });
  }));

  /* ── Case-study modal ── */
  const modal = $('#project-modal');
  const body = $('.modal-body', modal);
  let lastFocus = null;
  function openCase(card) {
    const tpl = $('template.case', card);
    if (!tpl) return;
    lastFocus = document.activeElement;
    body.replaceChildren(tpl.content.cloneNode(true));
    modal.style.setProperty('--hue', getComputedStyle(card).getPropertyValue('--hue'));
    $('.modal-inner', modal).scrollTop = 0;
    if (typeof modal.showModal === 'function') modal.showModal(); else modal.setAttribute('open', '');
    document.body.classList.add('modal-open');
  }
  function closeCase() {
    if (modal.open) modal.close();
  }
  modal.addEventListener('close', () => {
    document.body.classList.remove('modal-open');
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  });
  projects.forEach((card) => {
    card.addEventListener('click', (e) => { if (!e.target.closest('a')) openCase(card); });
  });
  $('.modal-close', modal).addEventListener('click', closeCase);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeCase(); });

  /* ── Copy email ── */
  const toast = $('.toast');
  let toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  }
  $$('.copy-email').forEach((btn) => btn.addEventListener('click', async () => {
    const email = btn.dataset.email;
    try {
      await navigator.clipboard.writeText(email);
      showToast('Email copied: ' + email);
    } catch {
      showToast(email);
    }
  }));
})();
