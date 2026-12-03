// Adds/updates/removes "From our shop" boxes (Grid & Glow Co. Etsy products) in LumaGrid posts,
// driven by etsy-promos.json. Usage: node build-etsy-promos.mjs
import fs from 'fs';
import { fileURLToPath } from 'url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const cfg = JSON.parse(fs.readFileSync(ROOT + 'etsy-promos.json', 'utf8'));
const START = '<!-- ETSY-PROMO:START -->';
const END = '<!-- ETSY-PROMO:END -->';
const blockRe = new RegExp(`\\n?\\s*${START}[\\s\\S]*?${END}\\n?`, "g");
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const byPost = new Map();
for (const p of cfg.promos) for (const slug of p.posts) if (!byPost.has(slug)) byPost.set(slug, p);

function box(p) {
  return `
  ${START}
  <style>
    .gg-shop { display: flex; gap: 24px; align-items: center; margin: 0 0 2.5rem; padding: 1.5rem; border-radius: 20px; background: #FFFFFF; border: 1px solid #EDE8E4; box-shadow: 0 1px 2px rgba(200,48,94,.05), 0 18px 40px -24px rgba(200,48,94,.35); }
    .gg-shop img { width: 104px; height: auto; flex: none; border-radius: 4px; box-shadow: 0 8px 18px -8px rgba(42,31,36,.5); transform: rotate(-3deg); }
    .gg-shop-tag { font-size: 0.75rem; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: #C8305E; margin: 0 0 .25rem; }
    .gg-shop h3 { font-size: 1.125rem; font-weight: 800; color: #1C1814; margin: 0 0 .4rem; line-height: 1.3; }
    .gg-shop p.gg-shop-blurb { font-size: 0.9375rem; line-height: 1.6; color: #6B6058; margin: 0 0 .9rem; }
    .gg-shop a.gg-shop-btn { display: inline-flex; align-items: center; gap: 8px; padding: .6rem 1.1rem; border-radius: 100px; background: #C8305E; color: #fff; font-size: 0.875rem; font-weight: 700; text-decoration: none; transition: transform .15s ease, opacity .15s ease; }
    .gg-shop a.gg-shop-btn:hover { transform: translateY(-1px); opacity: .92; }
    .gg-shop a.gg-shop-btn:focus-visible { outline: 2px solid #C8305E; outline-offset: 3px; }
    .gg-shop a.gg-shop-btn:active { transform: none; opacity: .85; }
    @media (max-width: 560px) { .gg-shop { flex-direction: column; align-items: flex-start; } .gg-shop img { width: 88px; } }
  </style>
  <aside class="gg-shop" aria-label="From our shop">
    <img src="${esc(p.image)}" alt="${esc(p.title)} cover" loading="lazy" width="104">
    <div>
      <p class="gg-shop-tag">From our shop</p>
      <h3>${esc(p.title)}</h3>
      <p class="gg-shop-blurb">${esc(p.blurb)}</p>
      <a class="gg-shop-btn" href="${esc(p.url)}" target="_blank" rel="noopener">Get it on Etsy · ${esc(p.price)} &#8594;</a>
    </div>
  </aside>
  ${END}
`;
}

function insert(html, block) {
  for (const marker of [/\n(\s*)<div class="faq-section">/, /\n(\s*)<h2[^>]*>\s*(Frequently Asked|FAQ)/]) {
    const m = html.match(marker);
    if (m) return html.slice(0, m.index) + '\n' + block + html.slice(m.index);
  }
  return null;
}

let added = 0, removed = 0; const warn = [];
for (const f of fs.readdirSync(ROOT + 'blog')) {
  if (!f.endsWith('.html')) continue;
  const slug = f.replace(/\.html$/, '');
  const path = ROOT + 'blog/' + f;
  let html = fs.readFileSync(path, 'utf8');
  const had = html.includes(START);
  const promo = byPost.get(slug);
  if (!had && !promo) continue;
  html = html.replace(blockRe, '');
  if (promo) {
    const next = insert(html, box(promo));
    if (!next) { warn.push(slug + ': no insertion point'); continue; }
    html = next; added++;
  } else removed++;
  fs.writeFileSync(path, html);
}
for (const slug of byPost.keys()) if (!fs.existsSync(ROOT + 'blog/' + slug + '.html')) warn.push(slug + ': post not found');
console.log(`Etsy promo boxes: ${added} written, ${removed} removed`);
if (warn.length) console.log('Warnings:\n  ' + warn.join('\n  '));
