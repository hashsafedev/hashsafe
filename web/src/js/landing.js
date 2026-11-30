// landing. the hero already moves with css alone; this only adds on top, never re-hides.
(() => {
  document.documentElement.classList.add('js');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmtUsd = (n) => '$' + Number(n).toLocaleString('en-US', n < 100 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 });
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- the checker: what one curve key is guarding, and whether it is public yet (read only, through our api) ---------- */
  const form = $('#checker'), input = $('#addr'), out = $('#ck-out');
  const ADDR = /^0x[0-9a-fA-F]{40}$/;
  const say = (html) => { out.innerHTML = html; };
  const num = (n, d = 4) => Number(n).toLocaleString('en-US', { maximumFractionDigits: d });
  if (form) form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const a = input.value.trim();
    if (!ADDR.test(a)) { say('<span class="lbl">That doesn\'t look like an Elysium address. It starts with 0x and has 40 more characters.</span>'); input.focus(); return; }
    say('<span class="mono">Reading the chain…</span>');
    dispatchEvent(new Event('hashsafe:lock'));
    try {
      const r = await fetch('/api/check?address=' + encodeURIComponent(a));
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      const usd = j.usd_total == null ? '' : fmtUsd(j.usd_total);
      const hype = `${esc(num(j.hype))} HYPE`;
      if (j.kind === 'contract') {
        say(`<span class="big">${esc(usd || hype)}</span><span class="lbl">This is a contract. It has no curve key of its own.</span><span class="mono">${hype}</span>`);
      } else if (j.key_public) {
        const sent = j.nonce > 0 ? ` · ${esc(num(j.nonce, 0))} sent` : '';
        say(`<span class="big">${esc(usd || hype)}</span><span class="lbl">Behind one curve key, and its public key is on chain</span><span class="mono">${hype}${sent}</span>`);
      } else {
        say(`<span class="big">${esc(usd || hype)}</span><span class="lbl">Behind one curve key. It has never sent a transaction.</span><span class="mono">${hype} · never sent</span>`);
      }
    } catch {
      say('<span class="lbl">Couldn\'t read that address right now. Try again in a moment.</span>');
    } finally {
      setTimeout(() => dispatchEvent(new Event('hashsafe:free')), 2600);
    }
  });

  /* ---------- 01: hash chains keep ticking (the key is rows of hashes) ---------- */
  const HEX = '0123456789abcdef';
  const hex = (n) => Array.from({ length: n }, () => HEX[(Math.random() * 16) | 0]).join('');
  const row = () => (innerWidth <= 480 ? [hex(16), hex(16)] : [hex(16), hex(16), hex(16)]).join(' → ');
  const chains = $$('[data-chain]');
  chains.forEach((n) => { n.textContent = row(); });
  if (!reduce && chains.length) setInterval(() => { chains[(Math.random() * chains.length) | 0].textContent = row(); }, 220);

  /* ---------- the public board: live from the chain; an honest empty state until the first vault ---------- */
  fetch('/api/board').then((r) => (r.ok ? r.json() : null)).then((b) => {
    if (!b) return;
    if (!b.ever) { const e = $('[data-board-empty]'); if (e) e.hidden = false; return; }
    const f = (n, d = 2) => Number(n).toLocaleString('en-US', { maximumFractionDigits: d });
    $('[data-board="hype"]').textContent = f(b.hype_total);
    $('[data-board="ever"]').textContent = f(b.ever, 0);
    $('[data-board="usd"]').textContent = b.usd_total == null ? '' : '$' + f(b.usd_total, 0);
    $('[data-stats]').hidden = false;
    document.dispatchEvent(new Event('board'));
  }).catch(() => {});

  /* ---------- scroll motion on top (gsap + lenis, self-hosted) ---------- */
  const go = () => {
    if (reduce || !window.gsap) return;
    gsap.registerPlugin(ScrollTrigger);
    if (window.Lenis) {
      const lenis = new Lenis();
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
    $$('.statement .w').forEach((w, i) => gsap.fromTo(w, { yPercent: 40, opacity: 0.001 }, { yPercent: 0, opacity: 1, duration: 0.9, ease: 'power3.out', delay: i * 0.06, scrollTrigger: { trigger: '.statement', start: 'top 80%' } }));
    const line = $('.rail .line i');
    if (line) ScrollTrigger.create({ trigger: '.rail', start: 'top 60%', end: 'bottom 60%', onUpdate: (st) => line.style.setProperty('--p', (st.progress * 100).toFixed(1) + '%') });
    $$('.feat').forEach((f) => gsap.fromTo(f.querySelector('.fv'), { y: 80, opacity: 0.001 }, { y: 0, opacity: 1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: f, start: 'top 85%' } }));
    gsap.fromTo('.hold-t', { yPercent: 30, opacity: 0.001 }, { yPercent: 0, opacity: 1, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: '.board', start: 'top 80%' } });
    const cur = $('.cur');
    if (cur && matchMedia('(pointer: fine)').matches) {
      addEventListener('pointermove', (e) => { cur.classList.add('on'); gsap.to(cur, { x: e.clientX, y: e.clientY, duration: 0.18, ease: 'power2.out' }); });
      $$('a,button,input').forEach((n) => { n.addEventListener('pointerenter', () => cur.classList.add('big')); n.addEventListener('pointerleave', () => cur.classList.remove('big')); });
    }
  };
  if (document.readyState === 'complete') go(); else addEventListener('load', go);
})();
