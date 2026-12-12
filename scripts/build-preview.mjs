// 把多頁靜態站合成一個可點擊的預覽版（preview-dist/）：
// 所有頁面的 <main> 放進同一份 HTML，站內連結改成 #頁名，由 site.js 的展示用路由切換。
// 正式站仍是多頁（dist/）；這份只給審稿與展示用。
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('dist');
const out = path.resolve('preview-dist');
const pages = [
  ['home', 'index.html'],
  ['courses', 'courses/index.html'],
  ['courses-elementary', 'courses/elementary/index.html'],
  ['courses-junior-high', 'courses/junior-high/index.html'],
  ['courses-senior-high', 'courses/senior-high/index.html'],
  ['how-it-works', 'how-it-works/index.html'],
  ['teachers', 'teachers/index.html'],
  ['stories', 'stories/index.html'],
  ['pricing', 'pricing/index.html'],
  ['faq', 'faq/index.html'],
  ['trial', 'trial/index.html'],
  ['404', '404.html'],
];
const routes = {
  '/': 'home',
  '/courses/': 'courses',
  '/courses/elementary/': 'courses-elementary',
  '/courses/junior-high/': 'courses-junior-high',
  '/courses/senior-high/': 'courses-senior-high',
  '/how-it-works/': 'how-it-works',
  '/teachers/': 'teachers',
  '/stories/': 'stories',
  '/pricing/': 'pricing',
  '/faq/': 'faq',
  '/trial/': 'trial',
};

const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const mainOf = (html) => {
  const a = html.indexOf('<main');
  const b = html.indexOf('</main>') + '</main>'.length;
  return html.slice(a, b);
};
// 站內連結 → #頁名 或 #頁名--錨點
const relink = (html, page) =>
  html.replace(/href="(\/[^"#]*)(#[^"]*)?"/g, (m, p, h) => {
    if (!(p in routes)) return m;
    const to = routes[p];
    if (h) return `href="#${to === 'home' ? '' : to + '--'}${h.slice(1)}"`;
    return `href="#${to}"`;
  });
// 首頁以外的頁面，id 加上頁名前綴，避免合併後重複
const scope = (html, page) => {
  if (page === 'home') return html;
  const pre = page + '--';
  return html
    .replace(/\sid="([^"]+)"/g, (m, v) => ` id="${pre}${v}"`)
    .replace(/\s(for|aria-controls|aria-labelledby|aria-describedby)="([^"]+)"/g, (m, k, v) => ` ${k}="${v.split(/\s+/).map((x) => pre + x).join(' ')}"`)
    .replace(/href="#([^"]+)"/g, (m, v) => (Object.values(routes).includes(v) || v.includes('--') ? m : `href="#${pre}${v}"`));
};

const home = read('index.html');
const mains = pages.map(([name, file]) => {
  let m = mainOf(read(file));
  m = scope(m, name); // 先處理頁內錨點
  m = relink(m, name); // 再把站內連結換成路由
  if (name !== 'home') m = m.replace('<main', '<main hidden');
  return m.replace(/\sid="([a-z0-9-]+--)?main"/, name === 'home' ? ' id="main"' : '');
});

let html = home.slice(0, home.indexOf('<main')) + mains.join('\n') + home.slice(home.indexOf('</main>') + '</main>'.length);
html = relink(html, 'home');

// 內嵌樣式與腳本，資源改成相對路徑
html = html.replace(/<link rel="stylesheet" href="\/(_astro\/[^"]+\.css)"\s*\/?>/g, (m, f) => `<style>${read(f).replace(/url\(\/mascot\//g, 'url(mascot/')}</style>`);
html = html.replace(/<script type="module" src="\/(_astro\/[^"]+\.js)"><\/script>/g, (m, f) => `<script type="module">${read(f).replace(/<\/script/g, '<\\/script')}</script>`);
html = html
  .replace(/(src|href)="\/(_astro|mascot)\//g, '$1="$2/')
  .replace(/srcset="([^"]+)"/g, (m, v) => `srcset="${v.replace(/(^|,\s*)\/(_astro)\//g, '$1$2/')}"`)
  .replace('href="/favicon.svg"', 'href="favicon.svg"')
  .replace('<html lang="zh-Hant-TW"', '<html lang="zh-Hant-TW" data-preview="1"')
  .replace(/<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex" />')
  .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '')
  .replace(
    /<title>[^<]*<\/title>/,
    '<title>OneClass 家教官網重構｜可點擊 POC</title>\n<meta name="claude:search" content="OneClass 真人 Live 家教官網的重新設計示範，共 12 頁，可以在同一頁裡切換首頁、課程、教學方式、老師、家長見證、費用、常見問題與預約體驗。首頁有可以親手作答的一堂課、班級人數滑桿、可拖曳的見證卡堆與會動的角色。珊瑚橘、深藍與暖白配色，貼紙式陰影與手繪線條。又稱線上家教網站原型、官網 POC。" />',
  );

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
// 發佈平台不接受底線開頭的資料夾，資源改放 img/
const dest = (f) => f.replace(/^_astro\//, 'img/');
fs.writeFileSync(path.join(out, 'index.html'), html.replace(/_astro\//g, 'img/'));
// 只複製實際用到的資源
const used = new Set([...html.matchAll(/(?:_astro|mascot)\/[A-Za-z0-9._~-]+\.(?:webp|png|jpg|svg)/g)].map((m) => m[0]));
for (const f of used) {
  fs.mkdirSync(path.dirname(path.join(out, dest(f))), { recursive: true });
  fs.copyFileSync(path.join(root, f), path.join(out, dest(f)));
}
fs.copyFileSync(path.join(root, 'favicon.svg'), path.join(out, 'favicon.svg'));
const size = [...used].reduce((n, f) => n + fs.statSync(path.join(root, f)).size, 0);
console.log(`preview-dist/index.html ${(html.length / 1024).toFixed(0)} KB，資源 ${used.size} 個，共 ${(size / 1024).toFixed(0)} KB`);
