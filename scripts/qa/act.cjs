// usage: node act.cjs <urlPath> <width> <scenario.cjs> [outDir]
// scenario exports async ({ p, shot, el, log }) => {}; shot(name, selector?) saves a jpg (selector = element, else viewport).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const [urlPath = '/', w = '1440', scen, out = 'a', root = require('path').resolve('dist')] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'application/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
  const b = await chromium.launch();
  const mobile = +w < 700;
  const ctx = await b.newContext({ viewport: { width: +w, height: mobile ? 780 : 900 }, hasTouch: mobile, isMobile: mobile, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log('PAGEERR', e.message.slice(0, 300)));
  p.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 200)); });
  await p.route('http://oc.local/**', (r) => {
    let u = decodeURIComponent(new URL(r.request().url()).pathname);
    if (u.endsWith('/')) u += 'index.html';
    const fp = path.join(root, u);
    if (fs.existsSync(fp) && fs.statSync(fp).isFile()) return r.fulfill({ contentType: types[path.extname(fp)] || 'application/octet-stream', body: fs.readFileSync(fp) });
    console.log('404', u); return r.fulfill({ status: 404, body: 'nf' });
  });
  await p.goto('http://oc.local' + urlPath, { waitUntil: 'load' });
  await p.waitForTimeout(1200);
  const shot = async (name, sel, pad = 0) => {
    const file = path.join(out, `${name}-${w}.jpg`);
    if (sel) {
      const h = p.locator(sel).first();
      await h.scrollIntoViewIfNeeded();
      await p.waitForTimeout(900);
      if (pad) {
        const bb = await h.boundingBox();
        const vp = p.viewportSize();
        const clip = { x: Math.max(0, bb.x - pad), y: Math.max(0, bb.y - pad), width: Math.min(vp.width, bb.width + pad * 2), height: bb.height + pad * 2 };
        clip.width = Math.min(clip.width, vp.width - clip.x);
        await p.screenshot({ path: file, type: 'jpeg', quality: 78, clip, fullPage: false }).catch(async () => h.screenshot({ path: file, type: 'jpeg', quality: 78 }));
      } else await h.screenshot({ path: file, type: 'jpeg', quality: 78 });
    } else await p.screenshot({ path: file, type: 'jpeg', quality: 78 });
    console.log('shot', file);
  };
  const log = (...a) => console.log(...a);
  try { await require(path.resolve(scen))({ p, shot, log }); } catch (e) { console.log('SCENARIO ERR', e.message.slice(0, 400)); }
  await b.close();
})();
