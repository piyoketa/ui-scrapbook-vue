<script setup lang="ts">
import {
  BookOpen,
  ExternalLink,
  Eye,
  FolderTree,
  Grid,
  Pencil,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-vue-next'
import { useScrapbookStore } from '../stores/useScrapbookStore'

const referencesUrl = `${import.meta.env.BASE_URL}references.html`
const homeUrl = import.meta.env.BASE_URL

const props = defineProps<{
  activePlayground?: boolean
}>()

const emit = defineEmits<{
  openNewScrap: []
  openThemeManager: []
  openPlayground: []
}>()

const {
  isDevBuild,
  canEdit,
  previewReadOnly,
  searchQuery,
  pixelatedMode,
} = useScrapbookStore()
</script>

<template>
  <header
    class="sticky top-0 z-30 border-b border-[#232938] bg-[#10141d]/95 backdrop-blur-md"
  >
    <div class="flex w-full flex-wrap items-center gap-3 px-4 py-3 lg:px-6">
      <!-- Brand -->
      <div class="flex items-center gap-2.5">
        <a :href="homeUrl" aria-label="トップページへ" class="flex items-center gap-2.5 rounded-lg text-left transition hover:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400">
        <div
          class="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/30"
        >
          <BookOpen class="h-5 w-5" />
        </div>
        <div>
          <div class="flex items-center gap-2">
            <h1 class="text-sm font-bold tracking-tight text-slate-100 sm:text-base">
              UI Scrapbook
            </h1>
          </div>
        </div>
        </a>
      </div>

      <!-- Search -->
      <div class="relative min-w-[220px] flex-1 max-w-xl ml-auto lg:ml-6">
        <Search
          class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
        />
        <input
          v-model="searchQuery"
          type="text"
          placeholder="UI名・メモ内容・テーマ・ゲーム名で検索..."
          class="w-full rounded-lg border border-[#262d3d] bg-[#161b26] py-2 pl-9 pr-8 text-sm text-slate-200 placeholder-slate-500 outline-none transition focus:border-indigo-500/60 focus:ring-2 focus:ring-indigo-500/20"
        />
        <button
          v-if="searchQuery"
          type="button"
          class="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-[#232a3a] hover:text-slate-200"
          @click="searchQuery = ''"
          aria-label="検索をクリア"
        >
          <X class="h-3.5 w-3.5" />
        </button>
      </div>

      <!-- Actions -->
      <div class="flex items-center gap-2">
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition"
          :class="
            props.activePlayground
              ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
              : 'border-[#262d3d] bg-[#161b26] text-slate-300 hover:border-amber-400/50 hover:text-amber-200'
          "
          title="ボタンのシルエットや手触りを試す実験室を開く"
          @click="emit('openPlayground')"
        >
          <Sparkles class="h-3.5 w-3.5 text-amber-400" />
          <span class="hidden sm:inline">ボタン実験室</span>
        </button>

        <a
          :href="referencesUrl"
          class="inline-flex items-center gap-1.5 rounded-lg border border-[#262d3d] bg-[#161b26] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-indigo-400/50 hover:text-indigo-200"
          title="外部ゲームUIリファレンスリンク集を開く"
        >
          <ExternalLink class="h-3.5 w-3.5 text-indigo-400" />
          <span class="hidden sm:inline">参考サイト集</span>
        </a>

        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition"
          :class="
            pixelatedMode
              ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300'
              : 'border-[#262d3d] bg-[#161b26] text-slate-400 hover:text-slate-200'
          "
          title="ドット絵をぼかさずくっきり表示する"
          @click="pixelatedMode = !pixelatedMode"
        >
          <Grid class="h-3.5 w-3.5" />
          <span class="hidden sm:inline">ドット強調</span>
        </button>

        <template v-if="isDevBuild">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition"
            :class="
              previewReadOnly
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
            "
            @click="previewReadOnly = !previewReadOnly"
            :title="previewReadOnly ? '編集モードに戻す' : '公開時の閲覧専用表示をプレビュー'"
          >
            <component :is="previewReadOnly ? Eye : Pencil" class="h-3.5 w-3.5" />
            <span class="hidden md:inline">{{
              previewReadOnly ? '公開プレビュー中' : '編集モード'
            }}</span>
          </button>

          <button
            v-if="canEdit"
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg border border-[#2b3347] bg-[#171c27] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500/50 hover:bg-[#1e2433]"
            @click="emit('openThemeManager')"
          >
            <FolderTree class="h-3.5 w-3.5 text-indigo-400" />
            <span class="hidden sm:inline">テーマ管理</span>
          </button>

          <button
            v-if="canEdit"
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 transition hover:bg-indigo-400"
            @click="emit('openNewScrap')"
          >
            <Plus class="h-4 w-4" />
            <span>スクラップ追加</span>
          </button>
        </template>

        <span
          v-else
          class="inline-flex items-center gap-1.5 rounded-lg border border-[#262d3d] bg-[#161b26] px-2.5 py-1.5 text-xs text-slate-400"
        >
          <Sparkles class="h-3.5 w-3.5 text-indigo-400" />
          <span>閲覧専用</span>
        </span>
      </div>
    </div>
  </header>
</template>
