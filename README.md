# UI Scrapbook

ゲームUI学習のための観察・切り抜き・引き出し線メモ用スクラップブック Web アプリケーションです。
ローカル環境（`npm run dev`）ではスクショの取り込み・切り抜き・座標メモ・階層テーマ整理ができ、本番ビルド（Netlify）では閲覧専用のUIリファレンス辞典として公開されます。

---

## 関連 URL

| 項目 | URL / ID | 備考 |
| :--- | :--- | :--- |
| **公開サイト (Netlify)** | https://ui-scrapbook.netlify.app | 閲覧専用モード（編集機能なし） |
| **アプリ本体リポジトリ** | https://github.com/piyoketa/ui-scrapbook-vue | Public |
| **データ専用リポジトリ** | https://github.com/piyoketa/ui-scrapbook-data | Private（`data/` に Submodule 配置） |
| **デプロイ (GitHub Actions)** | https://github.com/piyoketa/ui-scrapbook-vue/actions | 手動再デプロイ（Run workflow）もここから実行 |
| **Netlify Site ID** | `10e5b177-991d-4f88-9724-44dce04f6140` | GitHub Secrets (`NETLIFY_SITE_ID`) に登録済み |

---

## 技術スタック

- **Frontend**: Vite + Vue 3 (`<script setup lang="ts">`) + TypeScript + Tailwind CSS
- **Icons**: `lucide-vue-next`
- **Local Persistence**: Vite Dev Middleware (`server/dataPlugin.ts`) 経由で `data/` 配下の画像・JSONを直接読み書き（DBレス）
- **Hosting / CI**: GitHub Actions (`.github/workflows/deploy.yml`) + Netlify

---

## ローカルでの起動・開発方法

```bash
# 初回のみ（submodule を含めて取得する場合）
git clone --recurse-submodules https://github.com/piyoketa/ui-scrapbook-vue.git
cd ui-scrapbook-vue
npm install

# ローカル編集モードで起動
npm run dev
```

* 起動後、ブラウザで表示されたローカルURL（例: `http://localhost:5173`）を開くと編集・保存が可能です。
* 本番ビルド確認用: `npm run build`（`dist/` と `dist/data/` を生成）

---

## スクラップデータの保存・公開フロー

1. ローカルで `npm run dev` を起動し、スクショの切り抜きやメモを追加する（`data/` に画像・JSONが保存されます）。
2. データ用リポジトリ（`data/`）でコミット＆プッシュする：
   ```bash
   git -C data add .
   git -C data commit -m "Add UI scraps"
   git -C data push origin main
   ```
3. 公開サイトを更新したい場合は、[GitHub Actions](https://github.com/piyoketa/ui-scrapbook-vue/actions) の **Build and Deploy to Netlify** から **Run workflow** を実行します（最新の `ui-scrapbook-data` を取得してビルド・デプロイされます）。
