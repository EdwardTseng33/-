# OneClass 真人 Live 家教官網重構 POC

> 給誰：OneClass 的產品、設計與前端同事。
> 解決什麼：現有官網內容多但缺少說服力與互動；這個 POC 示範重構後的內容架構、設計語言與互動。
> 怎麼算成功：12 頁在桌機與手機都能完整瀏覽與操作；家長在首頁第一個畫面就能親手體驗「一對一是什麼」。

這是高保真示範，不是可上線版本。照片是替代圖，部分內容是示意，清單見下方。

## 執行

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run build
```

`npm run build:artifact` 會另外產生 `preview-dist/`：把 12 頁合成單一頁面、用網址的 `#` 切換，方便放到只能放單頁的地方展示。

## 頁面

| 路徑 | 內容 |
|---|---|
| `/` | 首頁：可作答的一堂課、四個瞬間、三位老師、課後報告、選課、班級人數滑桿、見證卡堆、預約 |
| `/courses/` | 課程總覽與選課器 |
| `/courses/elementary/`、`/junior-high/`、`/senior-high/` | 各階段的痛點、課程、常見問題 |
| `/how-it-works/` | 一堂課怎麼上、三位老師、老師篩選六關、設備、四個步驟 |
| `/teachers/` | 老師名單（示意）與篩選 |
| `/stories/` | 家長見證與篩選 |
| `/pricing/` | 費用試算（示意價格）與三個約定 |
| `/faq/` | 常見問題搜尋與分類 |
| `/trial/` | 三步驟預約體驗課 |
| `/404` | 找不到頁面 |

### 首頁的另外兩個方向（`concepts/`）

上面 12 頁是整合版（D）。`concepts/` 裡是兩個概念不同的首頁提案，各自是單一 HTML 檔（CSS、JS 內嵌），圖片共用 `concepts/img/`，直接用瀏覽器開啟即可。

| 檔案 | 方向 | 招牌互動 |
|---|---|---|
| `concepts/e/index.html` | E「50:00」：深色、電影感，整頁是一堂 50 分鐘的課 | 捲動帶動底部課堂時鐘；50 分鐘時間條；可作答的黑板，答錯會寫進課後報告 |
| `concepts/f/index.html` | F「形狀遊樂場」：高彩度色塊、超大圓體字 | 角色眼睛跟游標、可以抓起來丟；「老師在看誰」教室（30 人／8 人／一對一） |

兩個檔案都支援 `<html class="is-board">`：關掉固定元件與進場動畫，直接顯示完成狀態，用來放進畫布。

## 結構

```
src/
  data/         全站文案與資料（site.ts、courses.ts、content.ts、img.ts）
  components/   區塊元件（LiveLesson、Moments、Attention、Deck、Trio、Picker、Report、Mascot…）
  layouts/      Base.astro：頁首、頁尾、SEO 標記、結構化資料
  pages/        12 頁
  scripts/      site.js（進場、分頁、選課、表單、試算、篩選）、play.js（招牌互動與動態）
  styles/       global.css：設計變數與所有樣式
public/         robots.txt、sitemap.xml、llms.txt、og.jpg、角色分件圖
scripts/        build-preview.mjs、qa/（截圖與點擊檢查）
docs/           motion-research.md：動態設計研究與對照表
.claude/skills/ oneclass-web-craft：設計做法、14 項檢查表
```

## 設計語言

| 項目 | 設定 |
|---|---|
| 主色 | 珊瑚橘 `#E56D58`、深藍 `#212B36`、蜜桃底 `#FFF8F4`、黃 `#FFC53D` |
| 輔色 | 藍 `#4AA3FF`、綠 `#4CCB58`、紫 `#C98BF2` |
| 字體 | Noto Sans TC（內文與標題）、Poppins（數字）、Caveat（手寫） |
| 形狀 | 2px 墨線外框、往右下的實心貼紙陰影、膠囊按鈕、微微傾斜的卡片 |
| 動態 | 時間長度 160／240／480／700 毫秒；彈性曲線只給貼紙與角色 |
| 角色 | Ryan 授課老師、Lumi 輔導老師、Willow 學習顧問、Lucy 卡住的時候、Victor 404 |

動態原則與每條原則的落實狀況見 `docs/motion-research.md`。

## 手機版的圖文規則

- 每張照片各自設定桌機與手機的焦點位置（`Pic` 元件的 `pos`、`mpos`）。
- 手機上文字不壓在照片上。
- 時間軸與比較表在手機改為橫向滑動。
- 標題只在標點後換行。

## SEO 與 AI 搜尋

- 每頁有獨立的標題、描述、canonical、Open Graph。
- 結構化資料：EducationalOrganization、WebSite、Course、FAQPage、HowTo、BreadcrumbList。
- `sitemap.xml`、`robots.txt`、`llms.txt`（給 AI 搜尋引擎的站點摘要）。
- 內容不靠 JavaScript 也讀得到；互動只是加強。

## 檢查方式

需要 Playwright 與 Chromium。先 `npm run build`，再執行：

```bash
node scripts/qa/sheets.cjs out
```

每頁桌機 1440 與手機 390 的長截圖，並列出橫向捲動與錯誤訊息。

```bash
node scripts/qa/heads.cjs 390 1440
```

列出每個標題的實際斷行，找出斷在詞中間的標題。

`scripts/qa/act.cjs` 可載入情境檔，點擊後截圖。

## 上線前必須替換的示意內容

| 內容 | 位置 | 現況 |
|---|---|---|
| 所有照片 | `src/assets/img/` | Pexels 替代圖 |
| 老師名單、年資、科目 | `src/data/content.ts` | 示意 |
| 價格與方案折扣 | `src/data/content.ts` | 示意，頁面上有標示 |
| 一堂 50 分鐘、每週堂數 | 多處 | 假設值，需確認 |
| 四個瞬間的分鐘數 | `src/data/site.ts` | 示意 |
| 「1 個工作日內來電」 | 預約表單 | 假設的服務承諾 |
| 更換老師、未用堂數可退 | 費用頁 | 待確認，頁面上有標示 |
| 家長 App 相關描述 | 費用頁、教學方式頁 | 待確認 |
| 見證的階段標籤、情境案例 | `src/data/site.ts` | 見證文字取自現有官網，標籤為示意 |
| 班級人數滑桿的秒數 | 首頁 | 估算：50 分鐘 ÷ 人數，頁面上有標示 |
| 角色說的話 | 首頁、教學方式頁 | 新寫的文案 |
| LINE 連結 | `src/data/site.ts` | 未確認 |
| 預約表單送出 | `src/scripts/site.js` | 只在前端顯示成功畫面，沒有送到任何地方 |

首頁的累積數字（年資、學生數等）沿用現有官網的說法，沒有另外查證。

## 素材來源

- 照片：Pexels（替代圖）。
- 角色分件圖：取自 OneClass 師培網站 `oneteacher.oneclass.com.tw`，上線前請向設計單位取得原始檔。
- Logo 圖形：取自現有官網。
