# Christmas Party Challenge

班級聖誕派對分組闖關 Web App。每一組依序完成四個關卡，由各關關主現場判定是否通過。

- **Stage 01｜動作 Ctrl C, Ctrl V**：全組模仿參考照片中的姿勢。
- **Stage 02｜你畫我猜**：一人畫畫、其他組員猜題，附互動畫板與倒數計時。
- **Stage 03｜誰是照片中的人？**：從眼睛、鼻子、嘴巴等局部特寫猜出同學。
- **Stage 04｜猜歌大賽**：看著 emoji 與歌詞提示，全組一起猜出這是什麼歌，由關主揭曉答案並判定。

技術：Next.js（App Router）、React、Tailwind CSS、Framer Motion、Supabase（PostgreSQL）、Drizzle ORM。

## 環境變數

| 變數 | 必填 | 說明 |
| --- | --- | --- |
| `DATABASE_URL` | 是 | Supabase 連線字串（建議使用 Session pooler，port 5432） |
| `ADMIN_PASSCODE` | 建議 | 管理員／關主通行碼。未設定時預設為 `1225`，登入頁會顯示提醒 |
| `SESSION_SECRET` | 否 | 管理員登入簽章密鑰，未設定時以通行碼推導 |

## 本機啟動

```bash
npm install
cp .env.example .env.local   # 填入 Supabase 連線字串
npm run dev
```

系統第一次收到請求時會自動建立資料表，也可以先執行 `npx drizzle-kit push` 同步 schema。

## 部署到 Vercel

1. 將專案匯入 Vercel。
2. 在 Supabase 建立（或使用既有的）專案，例如 `christmas-home`，到 Project Settings → Database 複製連線字串（建議選 Session pooler）。
3. 在 Vercel 的 Environment Variables 設定 `DATABASE_URL` 與 `ADMIN_PASSCODE`。
4. 部署。資料表會在第一次使用時自動建立。

> 注意：Supabase 免費方案在一段時間無活動後會自動暫停，第一次開啟網站時可能需要等幾秒讓資料庫恢復。

## 管理員與關主

- 後台位於 `/admin`，以通行碼登入。
- 遊戲畫面中的「關主控制台」同樣以通行碼解鎖，解鎖後才能揭曉答案、判定通過或重新挑戰。
- 後台可上傳參考照片、編輯題庫、裁切同學照片、新增猜歌歌曲、查看各組進度、手動判定與重置隊伍。

## 故障排查

先打開 `https://<你的網站>/api/health` 看回傳：

| 回傳 | 意思 | 處理方式 |
| --- | --- | --- |
| `{"ok":true}` | 正常 | — |
| `{"ok":false,"reason":"missing_database_url"}` | 伺服器沒設定 `DATABASE_URL` | 到 Vercel → 專案 → Settings → Environment Variables 補上，**再重新部署**（改環境變數後要重新部署才會生效） |
| `{"ok":false,"reason":"database_unreachable"}` | 連不上資料庫 | 多半是連線字串有問題：請用 Supabase 的 **Session pooler** 連線字串（`aws-0-ap-southeast-1.pooler.supabase.com:5432`），不要用 Direct 連線（`db.*.supabase.co` 是 IPv6，Vercel 連不上）；密碼若曾重設也要更新；改好後重新部署 |
| `{"ok":false,"reason":"unknown_error"}` | 其他錯誤 | 看 Vercel → Logs 裡的 `[christmas-party-challenge] API error:` 訊息 |

> 注意：Supabase 免費方案在一段時間無活動後會自動暫停，第一次開啟網站時可能需要等幾秒讓資料庫恢復。

## 範例內容

第一次啟動時系統會自動載入範例內容（AI 生成的虛構人物照片與示範題目），方便立刻體驗流程。
這些內容在後台會有明顯標示，可按「刪除全部範例」一鍵移除，正式活動前請換上自己的照片與題目。
