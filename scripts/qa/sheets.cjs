// usage: node sheets.cjs <outDir> [filter]  → full-page shots of every page at 1440 and 390, cut into contact sheets
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const sharp = require('sharp');
const root = require('path').resolve('dist');
const pages = [
  ['home', '/'], ['courses', '/courses/'], ['elementary', '/courses/elementary/'], ['junior', '/courses/junior-high/'],
  ['senior', '/courses/senior-high/'], ['how', '/how-it-works/'], ['teachers', '/teachers/'], ['stories', '/stories/'],
  ['pricing', '/pricing/'], ['faq', '/faq/'], ['trial', '/trial/'], ['404', '/404.html'],
];
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'application/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
(async () => {
  const [out = 's', filter = ''] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  for (const [w, segH, cols, scale] of [[1440, 2400, 2, 0.5], [390, 1500, 4, 1]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1 });
    for (const [name, url] of pages) {
      if (filter && !filter.split(',').includes(name)) continue;
      const p = await ctx.newPage();
      p.on('pageerror', (e) => console.log('PAGEERR', name, e.message.slice(0, 300)));
      p.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', name, m.text().slice(0, 200)); });
      await p.route('http://oc.local/**', (r) => {
        let u = decodeURIComponent(new URL(r.request().url()).pathname);
        if (u.endsWith('/')) u += 'index.html';
        const fp = path.join(root, u);
        if (fs.existsSync(fp) && fs.statSync(fp).isFile()) return r.fulfill({ contentType: types[path.extname(fp)] || 'application/octet-stream', body: fs.readFileSync(fp) });
        console.log('404', name, u); return r.fulfill({ status: 404, body: 'nf' });
      });
      await p.goto('http://oc.local' + url, { waitUntil: 'load' });
      await p.waitForTimeout(1600);
      let h = await p.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < h; y += 450) { await p.evaluate((y) => window.scrollTo(0, y), y); await p.waitForTimeout(120); }
      await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(500);
      h = await p.evaluate(() => document.documentElement.scrollHeight);
      const ow = await p.evaluate(() => document.documentElement.scrollWidth);
      console.log(name, 'w', w, 'height', h, 'scrollWidth', ow, ow > w ? 'OVERFLOW' : 'ok');
      const buf = await p.screenshot({ type: 'png', fullPage: true });
      await p.close();
      const segs = [];
      for (let y = 0; y < h; y += segH) {
        const hh = Math.min(segH, h - y);
        segs.push(await sharp(buf).extract({ left: 0, top: y, width: w, height: hh }).resize({ width: Math.round(w * scale) }).png().toBuffer());
      }
      const sw = Math.round(w * scale), sh = Math.round(segH * scale), gap = 16;
      for (let i = 0, n = 0; i < segs.length; i += cols, n++) {
        const group = segs.slice(i, i + cols);
        const sheet = sharp({ create: { width: cols * sw + (cols - 1) * gap, height: sh, channels: 3, background: '#8a8f98' } });
        const file = path.join(out, `${name}-${w === 1440 ? 'd' : 'm'}${n}.jpg`);
        await sheet.composite(group.map((g, j) => ({ input: g, left: j * (sw + gap), top: 0 }))).jpeg({ quality: 72 }).toFile(file);
      }
    }
    await ctx.close();
  }
  await b.close();
})();
