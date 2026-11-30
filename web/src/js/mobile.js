// phones only: the float bar, the swipe deck of x posts, the folding docs contents, staggered reveals,
// board count-ups. one passive scroll listener, work batched into one animation frame.
(() => {
  const mq = matchMedia('(max-width:760px)');
  if (!mq.matches) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const onScroll = [];
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; onScroll.forEach((f) => f()); });
  }, { passive: true });

  /* ---------- float bar ---------- */
  const nav = $('.nav');
  if (nav) {
    const spacer = document.createElement('div');
    spacer.className = 'm-spacer';
    nav.before(spacer);
    let navBottom = 0, lastY = scrollY, floating = false;
    const measure = () => { if (!floating) { const r = nav.getBoundingClientRect(); navBottom = r.bottom + scrollY; spacer.style.height = r.height + 'px'; } };
    measure();
    addEventListener('resize', measure);
    onScroll.push(() => {
      const y = scrollY, down = y > lastY + 2, up = y < lastY - 2;
      if (!floating && y > navBottom + 40) {
        floating = true;
        spacer.classList.add('on');
        document.body.appendChild(nav); // out of the hero's stacking context, so nothing paints over it
        nav.classList.add('m-float', 'm-hide');
      } else if (floating && y <= navBottom - 76) {
        floating = false;
        spacer.classList.remove('on');
        spacer.after(nav);
        nav.classList.remove('m-float', 'm-hide');
      }
      if (floating && !nav.classList.contains('open')) {
        if (down) nav.classList.add('m-hide');
        else if (up) nav.classList.remove('m-hide');
      }
      root.classList.toggle('m-navshown', floating && !nav.classList.contains('m-hide'));
      lastY = y;
    });
  }

  /* ---------- the x posts: a swipe deck with dots, a counter and arrows ---------- */
  const wall = $('.th-wall');
  if (wall) {
    const posts = $$('.post', wall);
    const n = posts.length;
    const bar = document.createElement('div');
    bar.className = 'th-dots';
    const arrow = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
    bar.innerHTML = `<button type="button" aria-label="Previous post">${arrow('M15 18l-6-6 6-6')}</button><span class="dots" aria-hidden="true">${'<i></i>'.repeat(n)}</span><span class="ct" aria-live="polite"></span><button type="button" aria-label="Next post">${arrow('M9 18l6-6-6-6')}</button>`;
    wall.after(bar);
    const [prev, next] = $$('button', bar), dots = $$('.dots i', bar), ct = $('.ct', bar);
    let cur = -1;
    const at = () => {
      const mid = wall.scrollLeft + wall.clientWidth / 2;
      let best = 0, bd = Infinity;
      posts.forEach((p, i) => { const d = Math.abs(p.offsetLeft + p.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
      return best;
    };
    const paint = () => {
      const i = at();
      if (i === cur) return;
      cur = i;
      dots.forEach((d, k) => d.classList.toggle('on', k === i));
      ct.textContent = `${i + 1} / ${n}`;
      prev.disabled = i === 0;
      next.disabled = i === n - 1;
    };
    let raf = 0;
    wall.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); }, { passive: true });
    const go = (i) => { const p = posts[Math.max(0, Math.min(n - 1, i))]; wall.scrollTo({ left: p.offsetLeft - (wall.clientWidth - p.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' }); };
    prev.addEventListener('click', () => go(cur - 1));
    next.addEventListener('click', () => go(cur + 1));
    wall.setAttribute('role', 'region');
    wall.setAttribute('aria-label', 'Posts, swipe sideways');
    wall.tabIndex = 0;
    paint();
    // a one-time nudge so it reads as swipeable the first time it comes into view
    if (!reduce) {
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        if (wall.scrollLeft > 4) return;
        setTimeout(() => { wall.scrollTo({ left: 56, behavior: 'smooth' }); setTimeout(() => wall.scrollTo({ left: 0, behavior: 'smooth' }), 520); }, 450);
      }, { threshold: 0.6 });
      io.observe(wall);
    }
  }

  /* ---------- docs: contents fold into a sticky pill that names the section you're in ---------- */
  const toc = $('.toc');
  if (toc) {
    const links = $$('a[href^="#"]', toc);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toc-btn';
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<span class="k">01</span><span class="t">On this page</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    toc.prepend(btn);
    toc.classList.add('m-toc');
    const set = (o) => { toc.classList.toggle('open', o); btn.setAttribute('aria-expanded', o); };
    btn.addEventListener('click', () => set(!toc.classList.contains('open')));
    links.forEach((a) => a.addEventListener('click', () => set(false)));
    document.addEventListener('click', (e) => { if (!toc.contains(e.target)) set(false); });
    const secs = links.map((a) => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
    const label = () => {
      let i = 0;
      secs.forEach((s, k) => { if (s.getBoundingClientRect().top < 140) i = k; });
      $('.k', btn).textContent = String(i + 1).padStart(2, '0');
      $('.t', btn).textContent = links[i].textContent;
    };
    onScroll.push(label);
    label();
  }

  /* ---------- reveals: headings, copy and cards rise in, staggered inside each group ---------- */
  if (!reduce) {
    root.classList.add('m-js');
    const groups = [
      ['.exposed .wrap > *', '.exposed'],
      ['.feat .num, .feat .ft > *', '.feat'],
      ['.hold-p, .stats > div', '.board'],
      ['.check .h2, .rows a', '.check'],
      ['.foot-top > *, .foot-cols > div', '.foot'],
      ['.th-head > *', '.thread'],
      ['.app-head > *, .tabs', 'main'],
      ['.page-head > *', 'body'],
      ['.doc section > h2', 'section'],
    ];
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    const seen = new Set();
    groups.forEach(([sel, scope]) => {
      const byScope = new Map();
      $$(sel).forEach((el) => {
        if (seen.has(el) || el.closest('.fv') || el.matches('.ex-vs, .ex-vs *')) return;
        seen.add(el);
        const s = el.closest(scope) || document.body;
        const k = (byScope.get(s) || 0);
        byScope.set(s, k + 1);
        el.style.setProperty('--rd', Math.min(k, 6));
        el.classList.add('rv');
        // anything already on screen shows at once (no flash on load)
        const r = el.getBoundingClientRect();
        if (r.top < innerHeight && r.bottom > 0) requestAnimationFrame(() => el.classList.add('in'));
        else io.observe(el);
      });
    });
  }

  /* ---------- board: numbers count up the first time they show ---------- */
  if (!reduce) {
    const nums = $$('[data-board]');
    const watch = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      watch.unobserve(e.target);
      const el = e.target, to = parseFloat((el.textContent || '0').replace(/,/g, ''));
      if (!(to > 0)) return;
      const dec = (el.textContent.split('.')[1] || '').length, t0 = performance.now();
      const step = (t) => { const p = Math.min(1, (t - t0) / 1400), v = to * (1 - Math.pow(1 - p, 3)); el.textContent = v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }), { threshold: 0.6 });
    document.addEventListener('board', () => setTimeout(() => nums.forEach((n) => watch.observe(n)), 300));
  }
})();
