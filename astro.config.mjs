import { defineConfig } from 'astro/config';

// 正式站網域。POC 階段先以現行官網網域產生 canonical 與 sitemap。
export default defineConfig({
  site: 'https://tutor.oneclass.com.tw',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  build: { inlineStylesheets: 'never' },
});
