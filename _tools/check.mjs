// Checks the site. No installs needed, Node 18 or newer.
//   node _tools/check.mjs          before a push: the files in this folder
//   node _tools/check.mjs --live   after a push: what melcie.com is really serving
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';

const root = new URL('../', import.meta.url);
const read = f => readFileSync(new URL(f, root), 'utf8');
const SITE = 'https://www.melcie.com/';
let failed = 0, passed = 0;
const check = (name, problem) => { if (problem) { failed++; console.log(`  FAIL  ${name}\n        ${problem}`); } else { passed++; console.log(`  ok    ${name}`); } };
const done = () => { console.log(`\n${passed} passed, ${failed} failed`); process.exitCode = failed ? 1 : 0; };

const html = read('index.html');
const facts = read('_docs/facts.md');
const all = (text, re) => [...text.matchAll(re)];
const hrefs = all(html, /(?:href|src|content)="([^"]+)"/g).map(m => m[1].replaceAll('&amp;', '&'));
const localFiles = [...new Set(hrefs.filter(u => u.startsWith(SITE) || !/^(https?:|mailto:|tel:|#|data:)/.test(u) && /^[\w./-]+\.\w{2,5}$/.test(u)).map(u => u.replace(SITE, '')).filter(Boolean))];

if (process.argv.includes('--live')) {
  const get = async p => { const r = await fetch(SITE + p + '?check=' + Date.now(), { redirect: 'follow' }); return { status: r.status, body: Buffer.from(await r.arrayBuffer()) }; };
  const sum = b => createHash('sha256').update(b).digest('hex');
  console.log('What melcie.com is serving\n');
  const page = await get('');
  check('the page matches index.html in this folder', page.status !== 200 ? `The site answered ${page.status}` : sum(page.body) !== sum(readFileSync(new URL('index.html', root))) && 'They differ. GitHub can take up to 10 minutes after a push, so wait and try again. If it still fails, check that you pushed.');
  for (const f of [...localFiles, 'robots.txt', 'sitemap.xml']) { const r = await get(f); check(f + ' loads', r.status !== 200 && `The site answered ${r.status}`); }
  for (const f of ['index-old.html', 'index-new.html', '_docs/facts.md', '_archive/old-pages/index-old.html', 'AGENTS.md']) { const r = await get(f); check(f + ' is not public', r.status !== 404 && `The site answered ${r.status}, expected 404`); }
  done();
} else {
  console.log('The files in this folder\n');
  const pages = readdirSync(root).filter(f => f.endsWith('.html'));
  check('there is only one page', pages.join() !== 'index.html' && `Found ${pages.join(', ')}. Old versions belong in _archive/`);
  check('no leftover merge marks', /^(<{7}|={7}|>{7})/m.test(html) && 'index.html has an unfinished merge');
  const missing = localFiles.filter(f => !existsSync(new URL(f, root)));
  check('every image and icon exists', missing.length && 'Missing: ' + missing.join(', '));
  const anchors = all(html, /href="(#[^"]+)"/g).map(m => m[1]).filter(u => !html.includes(`id="${u.slice(1)}"`));
  check('every menu link has a section', anchors.length && 'No section for ' + anchors.join(', '));
  const icon = html.match(/<link rel="icon"[^>]*href="([^"]+)"/)?.[1]?.replace(SITE, '');
  check('the browser icon is small', !icon || !existsSync(new URL(icon, root)) ? 'No icon found' : statSync(new URL(icon, root)).size > 50_000 && `${icon} is ${Math.round(statSync(new URL(icon, root)).size / 1024)} KB`);
  check('the web address is right', read('CNAME').trim() !== 'www.melcie.com' && 'CNAME changed');

  // Prices and booking links: facts.md, the cards and the Google details must agree.
  const want = all(facts, /^\| (\d+) minutes \| \$(\d+) \| \$(\d+) \| `(service_id=\d+)` \|/gm).map(m => m.slice(1).join(' '));
  const cards = all(html, /<a href="([^"]+)" class="svc-card">([\s\S]*?)<\/a>/g).map(([, url, body]) => [body.match(/(\d+) minutes/)?.[1], body.match(/class="price">\$(\d+)/)?.[1], body.match(/First visit \$(\d+)/)?.[1], url.match(/service_id=\d+/)?.[0]].join(' '));
  check('cards match _docs/facts.md: prices and booking links', (want.length !== 3 || want.join('; ') !== cards.join('; ')) && `facts: ${want.join('; ')}\n        cards: ${cards.join('; ')}`);
  let google = null;
  try { google = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1]); } catch {}
  const offers = google?.hasOfferCatalog?.itemListElement?.map(o => `${parseInt(o.itemOffered.name)} ${Number(o.price)}`);
  check('Google details are valid and match the prices', !google ? 'Missing or broken' : offers?.join() !== want.map(w => w.split(' ').slice(0, 2).join(' ')).join() && `Google details say ${offers?.join(', ')}`);
  const digits = s => s.replace(/\D/g, '').slice(-10);
  const phones = new Set([...all(html, /tel:([\d+]+)/g).map(m => digits(m[1])), ...all(html, /\(\d{3}\) \d{3}-\d{4}/g).map(m => digits(m[0])), digits(google?.telephone || ''), digits(facts.match(/\(\d{3}\) \d{3}-\d{4}/)[0])]);
  check('one phone number everywhere', phones.size !== 1 && [...phones].join(', '));
  const mails = new Set(all(html + facts, /[\w.]+@[\w.]+\.\w+/g).map(m => m[0]));
  check('one email everywhere', mails.size !== 1 && [...mails].join(', '));
  done();
}
