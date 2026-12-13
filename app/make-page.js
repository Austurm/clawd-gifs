// Rebuilds ../index.html (the GitHub Pages list of every animation) from states.js and manifest.json.
// Run after changing states.js: node make-page.js
const fs = require('fs'), path = require('path');
const { LABEL, IDLE, HIDDEN } = require('./states'), M = require('./manifest.json');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const card = s => {
  const d = LABEL[s] ? esc(LABEL[s]) : IDLE.includes(s) ? 'Plays in the idle shuffle' : 'Never shown';
  const imgs = Array.from({ length: M[s] }, (_, i) => `<img loading="lazy" src="v3/${esc(s)}-${i + 1}.gif" alt="${esc(s)}">`).join('');
  return `<section><h3>${esc(s)} <small>(${M[s]} variant${M[s] > 1 ? 's' : ''})</small></h3><p>${d}</p><div class="imgs">${imgs}</div></section>`;
};
const all = Object.keys(M).sort();
const groups = [
  ['Used', 'Shown when Claude does something specific. The text is what Discord shows.', all.filter(s => LABEL[s])],
  ['Idle', 'Shuffled about every 30 seconds after Claude finishes.', all.filter(s => IDLE.includes(s))],
  ['Not shown anywhere', 'Don\'t fit anything, so they are never used.', all.filter(s => HIDDEN.includes(s))],
];
const variants = list => list.reduce((n, s) => n + M[s], 0);
const nav = groups.map((g, i) => `<a href="#g${i}">${g[0]} (${g[2].length})</a>`).join(' · ');
const cards = `<nav>${nav}</nav>` + groups.map((g, i) =>
  `<h2 id="g${i}">${g[0]} <small>${g[2].length} states, ${variants(g[2])} variants</small></h2><p class="lead">${g[1]}</p>${g[2].map(card).join('')}`).join('');
const n = all.length;
const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Clawd Rich Presence: all ${n} states</title><style>
body{font-family:system-ui,sans-serif;background:#1e1f22;color:#dbdee1;margin:24px}h1{font-size:22px}h2{font-size:19px;margin:32px 0 2px;padding-top:8px;border-top:2px solid #5865f2}nav{margin:8px 0 4px}nav a{color:#00a8fc;text-decoration:none}.lead{color:#949ba4;margin:0 0 6px}section{border-bottom:1px solid #3f4147;padding:10px 0}
h3{margin:0;font-size:15px;font-family:monospace}small{color:#949ba4;font-weight:normal}p{margin:4px 0 8px;color:#b5bac1;font-size:14px}
.imgs{display:flex;flex-wrap:wrap;gap:8px}img{width:192px;height:192px;background:#2b2d31;border-radius:6px;image-rendering:pixelated;object-fit:contain}</style></head>
<body><h1>All ${n} Clawd states</h1><p>Every Clawd animation used by the <a href="https://github.com/Austurm/clawd-gifs">Clawd Discord Rich Presence</a> for Claude Code, and when it shows.</p>${cards}</body></html>`;
fs.writeFileSync(path.join(__dirname, '..', 'index.html'), html);
console.log(`index.html written: ${n} states`);
