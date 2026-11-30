// shared on every page: brand from /assets/brand.json; the x logo and CA pill only render when set.
(() => {
  const nav = document.querySelector('.nav'), menu = nav && nav.querySelector('.menu');
  if (menu) {
    const set = (o) => { nav.classList.toggle('open', o); menu.setAttribute('aria-expanded', o); };
    menu.addEventListener('click', () => set(!nav.classList.contains('open')));
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { set(false); menu.focus(); } });
    nav.querySelectorAll('.links a').forEach((a) => a.addEventListener('click', () => set(false)));
  }
  const all = (s) => document.querySelectorAll(s);
  const EXPLORER = window.EXPLORER = 'https://elysium.kinetiq.xyz';
  fetch('/assets/brand.json').then((r) => (r.ok ? r.json() : null)).then((b) => {
    if (!b) return;
    window.BRAND = b;
    all('[data-brand="wordmark"]').forEach((n) => { n.textContent = b.wordmark || b.name; });
    if (b.x_handle) all('[data-x]').forEach((a) => { a.href = 'https://x.com/' + b.x_handle; a.hidden = false; });
    if (b.repo_url) all('[data-repo]').forEach((a) => { a.href = b.repo_url; a.hidden = false; });
    if (b.contract) all('[data-contract]').forEach((a) => { if (a.tagName === 'A') a.href = EXPLORER + '/address/' + b.contract; a.hidden = false; });
    if (b.ca) all('[data-ca]').forEach((p) => {
      p.querySelector('b').textContent = b.ca.slice(0, 4) + '…' + b.ca.slice(-4);
      p.hidden = false;
      p.addEventListener('click', () => navigator.clipboard?.writeText(b.ca).then(() => {
        p.classList.add('ok'); setTimeout(() => p.classList.remove('ok'), 1400);
      }));
    });
    document.dispatchEvent(new CustomEvent('brand', { detail: b }));
  }).catch(() => {});
})();
