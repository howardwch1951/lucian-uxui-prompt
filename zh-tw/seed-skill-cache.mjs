// 把本機 D:\lucian-uxui-prompt\api\v1 的資料放進 lucian-uxui 技能的快取，讓技能先讀本機、不行再上網。
// 用法：node D:/lucian-uxui-prompt/zh-tw/seed-skill-cache.mjs
//
// 原理：技能 CLI（~/.claude/skills/lucian-uxui/scripts/lucian-uxui.mjs）讀資料的順序是
//   目錄與 tokens：快取還在有效期內就用快取，否則上網；網路不通時退回快取。
//   元件程式碼：以「編號-雜湊」存放，快取裡有就用，沒有才上網。
// 這支腳本把 en、ko 兩種語言的目錄、tokens、480 個元件全部寫進快取（元件會核對雜湊）。
// 搭配 ~/.claude/settings.json 的 env.LUCIAN_UXUI_TTL（設很長），目錄就一直用本機版，
// 只有本機沒有的元件才會上網抓。上游有新版時：git pull 後再跑一次這支腳本。
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const api = join(dirname(fileURLToPath(import.meta.url)), '..', 'api', 'v1')
const cache = process.env.LUCIAN_UXUI_CACHE || (process.env.XDG_CACHE_HOME && join(process.env.XDG_CACHE_HOME, 'lucian-uxui')) || join(homedir(), '.cache', 'lucian-uxui')
mkdirSync(cache, { recursive: true })

// git 在 Windows 可能把換行改成 CRLF；技能用的雜湊是以 LF 版本算的
const lf = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n')

function put(name, text) {
  const file = join(cache, name)
  const tmp = `${file}.${process.pid}.tmp`
  writeFileSync(tmp, text)
  renameSync(tmp, file)
}
// source 填 local：不在技能的線上來源清單裡，所以不會拿去做 ETag 比對。
const meta = () => JSON.stringify({ etag: null, source: 'local', fetchedAt: Date.now() })

for (const lang of ['en', 'ko']) {
  const dir = join(api, lang)
  if (!existsSync(dir)) continue
  const catalog = lf(join(dir, 'catalog.tsv'))
  const lines = catalog.split('\n').filter((l) => l && !l.startsWith('#'))
  const header = lines.shift().split('\t')
  const iId = header.indexOf('id')
  const iHash = header.indexOf('hash')
  let ok = 0
  const bad = []
  for (const line of lines) {
    const cells = line.split('\t')
    const id = cells[iId]
    const hash = cells[iHash]
    const f = join(dir, 'e', `${id}.txt`)
    if (!existsSync(f)) { bad.push(id); continue }
    const text = lf(f)
    if (!createHash('sha256').update(text).digest('hex').startsWith(hash)) { bad.push(id); continue }
    put(`${lang}_e_${id}-${hash}.txt`, text)
    ok++
  }
  put(`${lang}_catalog.tsv`, catalog)
  put(`${lang}_catalog.tsv.meta.json`, meta())
  put(`${lang}_tokens.css`, lf(join(dir, 'tokens.css')))
  put(`${lang}_tokens.css.meta.json`, meta())
  const version = (catalog.match(/version=(\w+)/) || [])[1] || '?'
  console.log(`${lang}: 目錄 version=${version}，元件 ${ok} 個寫入快取${bad.length ? `，${bad.length} 個雜湊不符或缺檔（會改上網抓）：${bad.slice(0, 10).join(', ')}` : ''}`)
}
console.log(`快取位置：${cache}`)
