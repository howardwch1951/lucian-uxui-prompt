# Lucian UX/UI Prompt 繁體中文離線版

這個資料夾是在上游 [Seokwoooo/lucian-uxui-prompt](https://github.com/Seokwoooo/lucian-uxui-prompt)（MIT）之外另外加的，上游的原始碼都沒有改。這裡的檔案做兩件事：

1. **繁中離線圖庫**：產生 `prompt-uxui-lab/index.html`，語言切換是 **CN（繁體中文）/ EN**，並內嵌 Noto Sans TC 字型。
2. **技能先讀本機**：讓 Claude Code 的 `lucian-uxui` 技能先讀本機的元件資料，本機沒有的才上網抓。

## 檔案

| 檔案 | 用途 |
|---|---|
| `build-zh.mjs` | 打包繁中離線圖庫 |
| `elements-zh.json` | 480 個元件的繁中標題、說明、操作提示（從英文版翻譯） |
| `ui.js` | 圖庫介面、分類名稱、AI prompt 指引的繁中文字 |
| `fonts/NotoSansTC-VF.ttf` | Noto Sans TC 可變字重字型（100–900），授權見 `fonts/OFL.txt` |
| `seed-skill-cache.mjs` | 把本機元件資料放進 `lucian-uxui` 技能的快取 |
| `package.json` | 打包用的套件（`subset-font`，用來做字型子集） |

## 第一次使用（或換電腦）

需要 Node.js 18 以上。

```sh
cd D:/lucian-uxui-prompt/zh-tw
npm install                     # 安裝 subset-font
node build-zh.mjs               # 產生繁中離線圖庫
node seed-skill-cache.mjs       # 讓技能先讀本機資料
```

如果只是要看圖庫，帶走 `prompt-uxui-lab/index.html` 這一個檔案就夠了。字型已經內嵌在裡面，沒裝 Noto Sans TC 的電腦也會顯示一樣的字型。

## 上游有新版時

```sh
cd D:/lucian-uxui-prompt
git pull
node zh-tw/seed-skill-cache.mjs   # 更新技能用的本機資料
node zh-tw/build-zh.mjs           # 重新產生繁中圖庫
```

- 新增的元件在 `elements-zh.json` 裡還沒有譯文，圖庫會先顯示英文。要翻的話，照現有格式補上去再重新打包：`"481": { "title": "…", "summary": "…", "hint": "…" }`。
- 如果上游改了圖庫程式，`build-zh.mjs` 找不到要修改的地方時會直接停止，並說出是哪一處。這時要更新腳本裡對應的修改點，它不會產生壞掉的檔案。
- **不要**直接執行上游的 `node src/build.mjs`。它會把 `prompt-uxui-lab/index.html` 蓋回韓文版。

## 繁中圖庫的內容

- **翻成繁中的部分**：圖庫介面、分類名稱、AI prompt 指引，以及每個元件的標題、說明、操作提示。
- **維持英文的部分**：元件畫面裡的示範文字，以及複製出去的元件程式碼。
- **字型**：CN 模式下，介面和元件文字都用 Noto Sans TC。程式碼維持等寬字型，以免對不齊；Emoji 維持原字型。
  - 打包時只取頁面上用到的字，壓成 woff2 內嵌，大約 460 KB。
  - 如果在輸入框打了頁面上沒有的字，會改用系統裡的 Noto Sans TC；系統也沒有的話，用系統預設的無襯線字型。
  - 少數用 canvas 畫字的元件，字型寫在程式裡，不受影響。
- **元件修正**：`build-zh.mjs` 打包時會順便修正下列元件，上游原始檔不動。圖庫的示範和「複製程式碼」都是修正後的版本。
  - **#362 滾筒時間選擇器停錯格**：原版把傾斜效果直接套在每一格（`li`）上，Chrome 會用傾斜後的框計算吸附位置，捲動停下時常偏一格。改成每格內包一個 `span`，傾斜套在 `span` 上，外觀不變。
  - 技能（`lucian-uxui get 362`）讀的是 `api/v1` 的原始資料，拿到的仍是未修正版；移植時要自己套上同樣的修正。
- **預設語言**：時區是台灣、香港、澳門、中國，或瀏覽器語言是中文時，預設開 CN；其他情況開 EN。

## 技能先讀本機、不行再上網

`lucian-uxui` 技能（`~/.claude/skills/lucian-uxui`）原本會從 lucianlabs.dev 或 GitHub 下載元件。本機設定由兩部分組成。

**1. 本機快取**

`seed-skill-cache.mjs` 會把 `api/v1/en`、`api/v1/ko` 的目錄、tokens 和全部元件寫進 `C:\Users\<使用者>\.cache\lucian-uxui`。

- 寫入前會核對每個元件的雜湊。
- Windows 的 git 可能把換行改成 CRLF，腳本會先轉回 LF 再比對。

**2. 快取有效期**

在 `~/.claude/settings.json` 加上下面的設定，把快取有效期設成 10 年，技能就不會自動上網更新目錄。改完要重開 Claude Code 才會生效。

```json
{
  "env": {
    "LUCIAN_UXUI_TTL": "315360000"
  }
}
```

設定好之後，技能的讀取順序如下：

| 資料 | 讀取順序 |
|---|---|
| 目錄、tokens | 一律用本機版 |
| 元件程式碼 | 快取裡有就用本機的；沒有才從線上下載，下載後也存進快取 |

檢查方法：執行 `node ~/.claude/skills/lucian-uxui/scripts/lucian-uxui.mjs info`，`source:` 那一行顯示 `local` 就表示目前讀的是本機資料。

**技能本身的更新**

`lucian-uxui` 技能由 skillshare 管理，實際檔案在 `~\AppData\Roaming\skillshare\skills\lucian-uxui`，`~/.claude/skills` 等位置是連結。

```sh
skillshare check lucian-uxui -g    # 看有沒有新版
skillshare update lucian-uxui -g   # 更新
skillshare sync -g                 # 同步到 Claude Code 等工具
```

本機快取和 `LUCIAN_UXUI_TTL` 都在技能資料夾外面，更新技能不會影響它們。如果新版改了快取格式，重新跑一次 `seed-skill-cache.mjs`，再用 `info` 確認 `source: local`。

**要恢復成原本的線上模式**：從 `settings.json` 刪掉 `LUCIAN_UXUI_TTL`，並重開 Claude Code。快取過了 6 小時後，技能就會自動上網更新。

## 授權

- 元件與圖庫：MIT License (c) 2026 Seokwoooo，見上層的 `LICENSE`
- Noto Sans TC：SIL Open Font License 1.1，見 `fonts/OFL.txt`
