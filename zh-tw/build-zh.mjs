// 繁體中文版圖庫打包腳本
// 用法（在任何目錄）：node D:/lucian-uxui-prompt/zh-tw/build-zh.mjs
//
// 不修改上游原始碼：把 src/ 複製到 zh-tw/.work/src，套上繁中修改後，用上游自己的 build.mjs 打包。
// 語言切換改為 CN（繁體中文）/ EN；元件的標題、說明、提示取自 zh-tw/elements-zh.json（由英文版翻譯），
// 元件內的示範文字與程式碼沿用英文版。缺翻譯的元件自動顯示英文。
// 上游改版導致某個修改點對不上時，腳本會直接停止並指出是哪一個，不會產生壞掉的檔案。
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'

const zhDir = dirname(fileURLToPath(import.meta.url))
const repo = join(zhDir, '..')
const work = join(zhDir, '.work')
const workSrc = join(work, 'src')
const outFile = join(repo, 'prompt-uxui-lab', 'index.html')

rmSync(work, { recursive: true, force: true })
cpSync(join(repo, 'src'), workSrc, { recursive: true })

function patch(file, pairs) {
  const p = join(workSrc, file)
  let s = readFileSync(p, 'utf8').replace(/\r\n/g, '\n')
  for (const [name, from, to] of pairs) {
    const n = s.split(from).length - 1
    if (n !== 1) {
      console.error(`修改點「${name}」在 ${file} 找到 ${n} 處（應為 1 處）。上游可能改版了，請更新 zh-tw/build-zh.mjs。`)
      process.exit(1)
    }
    s = s.replace(from, () => to)
  }
  writeFileSync(p, s)
}

// ── build.mjs：把繁中標題 / 說明 / 提示放進每個元件的資料 ──
patch('build.mjs', [
  [
    '讀取翻譯檔',
    "const coreSrc = readFileSync(join(galDir, 'i18n-core.js'), 'utf8');",
    "const coreSrc = readFileSync(join(galDir, 'i18n-core.js'), 'utf8');\nconst ZH = JSON.parse(readFileSync(" +
      JSON.stringify(join(zhDir, 'elements-zh.json')) +
      ", 'utf8'));",
  ],
  ['元件資料加上 zh', '    en: en ? { title: en.title,', '    zh: ZH[id] || null,\n    en: en ? { title: en.title,'],
])

// ── 元件修正：#362 滾筒停錯格 ──
// 原版把傾斜（rotateX / translateZ）直接套在 li 上，而 li 同時是捲動吸附點。
// Chrome 會用變形後的框計算吸附位置，捲動停下時常偏一格。
// 改成每格內包一個 span，傾斜套在 span，li 維持原位當吸附點。外觀不變。
patch('elements/362-drum-time-picker.html', [
  [
    '#362 li 不再隱藏背面',
    'font-variant-numeric:tabular-nums;transform-style:preserve-3d;backface-visibility:hidden}',
    'font-variant-numeric:tabular-nums;transform-style:preserve-3d}\n.u362-col li span{display:block;transform-style:preserve-3d;backface-visibility:hidden}',
  ],
  [
    '#362 每格包 span',
    "var li = document.createElement('li'); li.textContent = v;",
    "var li = document.createElement('li'), sp = document.createElement('span'); sp.textContent = v; li.appendChild(sp);",
  ],
  ['#362 傾斜改套 span', "c.querySelectorAll('li'), function (li, k) {", "c.querySelectorAll('li > span'), function (li, k) {"],
])

// ── gallery.js：新增 zh 語言（介面用繁中，程式碼沿用英文版） ──
const ui = readFileSync(join(zhDir, 'ui.js'), 'utf8')
patch('gallery/gallery.js', [
  ['token 用英文版', "function tokens() { return lang === 'en' ? TOKENS_EN : TOKENS; }", "function tokens() { return lang !== 'ko' ? TOKENS_EN : TOKENS; }"],
  [
    '語言初始值與繁中字串',
    "  var lang = root.getAttribute('lang') === 'en' ? 'en' : 'ko';",
    ui +
      '\n  T.zh = Object.assign({}, T.en, ZH_UI);\n' +
      "  var lang = (function (l) { return l === 'en' ? 'en' : (l === 'zh' || l === 'zh-Hant') ? 'zh' : 'ko'; })(root.getAttribute('lang'));",
  ],
  [
    '分類名稱',
    "var catLabel = function (c) { return lang === 'en' ? (CAT_EN[c] || c) : c; };",
    "var catLabel = function (c) { return lang === 'en' ? (CAT_EN[c] || c) : lang === 'zh' ? (CAT_ZH[c] || CAT_EN[c] || c) : c; };",
  ],
  ['loc 判斷', "    if (lang !== 'en' || !it.en) return {", "    if (lang === 'ko' || !it.en) return {"],
  [
    'loc 繁中標題',
    '    return { title: it.en.title, summary: it.en.summary, hint: it.en.hint, category: catLabel(it.category), html: it._en.html, js: it._en.js };',
    "    var z = (lang === 'zh' && it.zh) || it.en;\n" +
      "    return { title: z.title || it.en.title, summary: z.summary || it.en.summary, hint: ('hint' in z) ? z.hint : it.en.hint, category: catLabel(it.category), html: it._en.html, js: it._en.js };",
  ],
  ['元件 CSS 語言', "function cssLang(it) { return lang === 'en' && it.en ? 'en' : 'ko'; }", "function cssLang(it) { return lang !== 'ko' && it.en ? 'en' : 'ko'; }"],
  ['示範文字', '(v[lang] || v.ko || \'\')', "(v[lang === 'zh' ? 'en' : lang] || v.ko || '')"],
  [
    '搜尋索引加入繁中',
    "en.title || '', en.summary || '',",
    "en.title || '', en.summary || '', (it.zh && it.zh.title) || '', (it.zh && it.zh.summary) || '', CAT_ZH[it.category] || '',",
  ],
  ['prompt 指引', '  function licenseOf(it) {', '  GUIDE.zh = GUIDE_ZH;\n  function licenseOf(it) {'],
  [
    '繁中 prompt',
    "    if (lang === 'en') {\n      return '[Element] '",
    "    if (lang === 'zh') {\n" +
      "      return '[元件] ' + c.title + ' (' + it.id + ', ' + c.category + ')\\n' +\n" +
      "        '[元件說明] ' + c.summary + '\\n' +\n" +
      "        (c.hint ? '[操作方式] ' + c.hint + '\\n' : '') + '\\n' +\n" +
      "        GUIDE.zh + '\\n\\n' +\n" +
      "        '--- 程式碼開始（這整段程式碼就是實際可運作的原版）---\\n' +\n" +
      '        codeOf(it) +\n' +
      "        '--- 程式碼結束 ---\\n';\n" +
      '    }\n' +
      "    if (lang === 'en') {\n      return '[Element] '",
  ],
  ['下載檔 lang', "'<html lang=\"' + lang + '\">", "'<html lang=\"' + (lang === 'zh' ? 'zh-Hant' : lang) + '\">"],
  ['下載檔名', "(lang === 'en' ? '-en' : '')", "(lang === 'en' ? '-en' : lang === 'zh' ? '-zh' : '')"],
  ['html lang 屬性', "    root.setAttribute('lang', lang);", "    root.setAttribute('lang', lang === 'zh' ? 'zh-Hant' : lang);"],
  ['允許切到 zh', "if (next !== 'ko' && next !== 'en') return;", "if (next !== 'ko' && next !== 'en' && next !== 'zh') return;"],
])

// ── index.html：KO 換成 CN，自動偵測改為中文環境 → 繁中，其餘 → 英文 ──
patch('gallery/index.html', [
  [
    'KO 按鈕',
    '<button class="g-lang-b" type="button" data-lang="ko" lang="ko" aria-pressed="true" aria-label="한국어">KO</button>',
    '<button class="g-lang-b" type="button" data-lang="zh" lang="zh-Hant" aria-pressed="true" aria-label="繁體中文">CN</button>',
  ],
  ['偵測條件', "if(l!=='ko'&&l!=='en'){", "if(l!=='zh'&&l!=='en'){"],
  [
    '偵測結果',
    "l=(tz==='Asia/Seoul'||/^ko\\b/i.test(first))?'ko':'en'}",
    "l=(/^Asia\\/(Taipei|Hong_Kong|Macau|Shanghai|Chongqing|Urumqi)$/.test(tz)||/^zh\\b/i.test(first))?'zh':'en'}",
  ],
  ['初始 lang', "r.setAttribute('lang',l);if(l==='en')", "r.setAttribute('lang',l==='zh'?'zh-Hant':l);if(l!=='ko')"],
  ['頁面語言', '<html lang="ko">', '<html lang="zh-Hant">'],
])

// ── gallery.css：繁中字型 ──
{
  const p = join(workSrc, 'gallery', 'gallery.css')
  // CN 模式全部改用 Noto Sans TC：掃過圖庫、tokens 與每個元件的 CSS，
  // 凡是宣告了一般字型（font-family 或 font 簡寫）的選擇器，都在 :root:lang(zh-Hant) 底下覆寫一次。
  // 等寬（程式碼）與 Emoji 字型保留；只加在圖庫頁面，不改元件原始碼，所以複製出去的程式碼不受影響。
  const ZH_FONT = '"Noto Sans TC Embed","Noto Sans TC",sans-serif'
  const keep = (v) => /monospace|emoji|inherit|initial|unset/i.test(v)
  const sels = new Set([':root', 'body', '.ux'])
  const scan = (css) => {
    for (const m of css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)) {
      const decl = m[2]
      const ff = decl.match(/(?:^|;)\s*font-family\s*:([^;]+)/)
      const fs = decl.match(/(?:^|;)\s*font\s*:([^;]+)/)
      const hit = (ff && !keep(ff[1])) || (fs && !keep(fs[1]) && /[a-z]{3,}/i.test(fs[1].replace(/\b(italic|normal|bold|oblique|small-caps)\b/gi, '')))
      if (!hit) continue
      for (const s of m[1].split(',')) {
        const t = s.trim()
        if (t && !/^(from|to|\d+%)$/.test(t)) sels.add(t)
      }
    }
  }
  const { readdirSync } = await import('node:fs')
  scan(readFileSync(p, 'utf8'))
  scan(readFileSync(join(workSrc, 'tokens.css'), 'utf8'))
  for (const f of readdirSync(join(workSrc, 'elements'))) {
    if (!f.endsWith('.html')) continue
    const html = readFileSync(join(workSrc, 'elements', f), 'utf8')
    for (const st of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) scan(st[1])
  }
  const pre = (s) => (/^(:root|html)\b/.test(s) ? s.replace(/^(:root|html)/, ':root:lang(zh-Hant)') : ':root:lang(zh-Hant) ' + s)
  const rule = [...sels].map(pre).join(',\n') + `{font-family:${ZH_FONT}}`
  writeFileSync(p, readFileSync(p, 'utf8') + '\n/* 繁中字型：Noto Sans TC（zh-tw/build-zh.mjs 產生）*/\n' + rule + '\n')
  console.log(`Noto Sans TC 覆寫選擇器：${sels.size} 個`)
}

// ── 打包 ──
execFileSync(process.execPath, [join(workSrc, 'build.mjs')], { stdio: 'inherit', env: { ...process.env, UX_OUT: outFile } })

// ── 內嵌 Noto Sans TC（換電腦也能顯示）──
// 從 zh-tw/fonts/NotoSansTC-VF.ttf（可變字重 100–900）只取頁面上出現過的字，壓成 woff2 後以 base64 內嵌，
// 字型名稱用 "Noto Sans TC Embed"，後面再接系統的 "Noto Sans TC"（例如在輸入框打了頁面上沒有的字時）。
{
  const { default: subsetFont } = await import('subset-font')
  let html = readFileSync(outFile, 'utf8')
  const ttf = readFileSync(join(zhDir, 'fonts', 'NotoSansTC-VF.ttf'))
  const chars = new Set(html)
  for (let c = 0x20; c < 0x7f; c++) chars.add(String.fromCharCode(c))
  for (const c of '，。、；：？！「」『』（）《》〈〉…—–·・％＋－＝／～０１２３４５６７８９') chars.add(c)
  const text = [...chars].filter((c) => c.codePointAt(0) >= 0x20).join('')
  const woff2 = await subsetFont(ttf, text, { targetFormat: 'woff2', variationAxes: { wght: { min: 100, max: 900 } } })
  const face =
    '<style>/* Noto Sans TC (SIL Open Font License 1.1) — 子集內嵌，見 zh-tw/fonts/OFL.txt */' +
    `@font-face{font-family:"Noto Sans TC Embed";src:url(data:font/woff2;base64,${woff2.toString('base64')}) format("woff2");font-weight:100 900;font-style:normal;font-display:block}</style>`
  // 頁面自己的 </head> 是第一個（後面的出現在「下載成獨立 HTML」用的範本字串裡）
  const at = html.indexOf('</head>')
  if (at < 0) {
    console.error('找不到 </head>，無法內嵌字型')
    process.exit(1)
  }
  html = html.slice(0, at) + face + html.slice(at)
  writeFileSync(outFile, html)
  console.log(`內嵌字型：${chars.size} 個字元 → ${(woff2.length / 1024).toFixed(0)} KB woff2`)
}

const zh = JSON.parse(readFileSync(join(zhDir, 'elements-zh.json'), 'utf8'))
const total = readFileSync(join(repo, 'src', 'order.json'), 'utf8') && existsSync(join(repo, 'src', 'elements'))
  ? (await import('node:fs')).readdirSync(join(repo, 'src', 'elements')).filter((f) => /^\d{3}-.+\.html$/.test(f)).length
  : 0
console.log(`繁中翻譯：${Object.keys(zh).length} / ${total} 個元件（其餘顯示英文）`)
console.log(`輸出：${outFile}`)
