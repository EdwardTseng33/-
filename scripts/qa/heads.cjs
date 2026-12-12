// 列出每頁每個標題在指定寬度下的實際斷行
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const root = require('path').resolve('dist');
  const pages = ['/', '/courses/', '/courses/elementary/', '/courses/junior-high/', '/courses/senior-high/', '/how-it-works/', '/teachers/', '/stories/', '/pricing/', '/faq/', '/trial/', '/404.html'];
  const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'application/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
  const b = await chromium.launch();
  for (const w of process.argv.slice(2).map(Number)) {
    const ctx = await b.newContext({ viewport: { width: w, height: 800 } });
    const p = await ctx.newPage();
    await p.route('http://oc.local/**', (r) => {
      let u = decodeURIComponent(new URL(r.request().url()).pathname);
      if (u.endsWith('/')) u += 'index.html';
      const fp = path.join(root, u);
      if (fs.existsSync(fp) && fs.statSync(fp).isFile()) return r.fulfill({ contentType: types[path.extname(fp)] || 'application/octet-stream', body: fs.readFileSync(fp) });
      console.log('404', u); return r.fulfill({ status: 404, body: 'nf' });
    });
    for (const u of pages) {
      await p.goto('http://oc.local' + u, { waitUntil: 'load' });
      await p.waitForTimeout(500);
      const out = await p.evaluate(() => {
        const res = [];
        document.querySelectorAll('main h1, main h2, main h3').forEach((h) => {
          if (!h.offsetParent) return;
          const range = document.createRange();
          const lines = []; let lastTop = null; let cur = '';
          const walk = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
          let n;
          while ((n = walk.nextNode())) {
            for (let i = 0; i < n.length; i++) {
              range.setStart(n, i); range.setEnd(n, i + 1);
              const r = range.getClientRects()[0]; if (!r) continue;
              const t = Math.round(r.top);
              if (lastTop !== null && Math.abs(t - lastTop) > 6) { lines.push(cur); cur = ''; }
              lastTop = t; cur += n.data[i];
            }
          }
          lines.push(cur);
          const bad = lines.length > 1 && lines.some((l, i) => i < lines.length - 1 && !/[，、。？！：｜」）\s]$/.test(l.trim()));
          const over = h.scrollWidth > h.clientWidth + 1;
          if (bad || over) res.push((over ? 'OVER ' : '') + lines.map((l) => l.trim()).join(' / '));
        });
        return res;
      });
      if (out.length) console.log(w, u, '\n   ' + out.join('\n   '));
    }
    await ctx.close();
  }
  await b.close();
})();
