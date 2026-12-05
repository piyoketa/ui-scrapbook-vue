import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { scrapbookDataPlugin } from './server/dataPlugin'

export default defineConfig({
  plugins: [vue(), tailwindcss(), scrapbookDataPlugin()],
  server: {
    watch: {
      // データ・サンプル・指示書フォルダの変更でViteがリロードしないようにする
      ignored: ['**/data/**', '**/sample/**', '**/instructions/**'],
      // 連続編集時のちらつきを抑えるため、書き込みが落ち着いてからHMRを発火する
      awaitWriteFinish: {
        stabilityThreshold: 1500,
        pollInterval: 200,
      },
    },
  },
})
