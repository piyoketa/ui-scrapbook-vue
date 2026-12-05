import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { scrapbookDataPlugin } from './server/dataPlugin'

export default defineConfig({
  plugins: [vue(), tailwindcss(), scrapbookDataPlugin()],
})
