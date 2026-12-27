// Counts visits to the public page, to see which posts bring readers. No cookies, no names, nothing shown on the page.
// The numbers go to a private GoatCounter account. The counting script is a copy in vendor/ (ISC licence), so no outside code runs on this page.
// Links in posts carry the name of the platform: https://ishafizan.github.io/ai-jobs/?tiktok
// Not counted: other addresses (your own computer, copies of this repository), and browsers that opened .../ai-jobs/#toggle-goatcounter once.
(function () {
  const SITE = 'aijobs-ishafizan', FROM = ['tiktok', 'instagram', 'facebook', 'threads', 'whatsapp', 'linkedin'];
  if (!SITE || location.hostname !== 'ishafizan.github.io') return;
  const key = (location.search.slice(1).split(/[&=]/)[0] || '').toLowerCase(), from = FROM.includes(key) ? key : undefined, seen = new Set(), wait = [];
  if (location.search) history.replaceState(null, '', location.pathname + location.hash); // so that a copied address does not carry the platform on
  const send = (path, title, event) => { if (seen.has(path)) return; seen.add(path); const v = { path, title, event, referrer: from }; if (window.goatcounter && window.goatcounter.count) window.goatcounter.count(v); else wait.push(v); };
  window.goatcounter = { no_onload: true, endpoint: 'https://' + SITE + '.goatcounter.com/count' };
  const s = document.createElement('script'); s.src = 'vendor/goatcounter-count.js' + new URL(document.currentScript.src).search; s.onload = () => { if (location.hash === '#toggle-goatcounter') history.replaceState(null, '', location.pathname); wait.splice(0).forEach((v) => window.goatcounter.count(v)); }; document.head.appendChild(s);
  send('/', 'Visit');
  window.addEventListener('tabopen', (e) => send('/' + e.detail, 'Tab: ' + e.detail));
  document.addEventListener('click', (e) => { const v = e.target.closest('[data-oview]'); if (v) send('/outlook/' + v.dataset.oview, 'Jobs Outlook: ' + v.innerText.trim()); if (e.target.closest('.tea')) send('carrot-susu', 'Carrot Susu button', true); });
})();
