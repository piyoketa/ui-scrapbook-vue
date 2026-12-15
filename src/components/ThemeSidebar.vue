<script setup lang="ts">
import { computed } from 'vue'
import { Film, Gamepad2, Globe, Hash, Image as ImageIcon, Layers, MessageSquareQuote, RotateCcw, Star } from 'lucide-vue-next'
import { useScrapbookStore } from '../stores/useScrapbookStore'
import type { SourceKind } from '../types/scrapbook'
import ThemeTreeRow from './ThemeTreeRow.vue'

const emit = defineEmits<{ openGame: [gameId: string] }>()

const {
  bundle,
  themeTree,
  selectedThemeId,
  selectedGameId,
  selectedSourceKind,
  selectedTag,
  onlyFavorites,
  favoriteCount,
  allTags,
  tagCounts,
} = useScrapbookStore()

const gameCounts = computed(() => {
  const counts = new Map<string, number>()
  for (const source of bundle.value.sources) {
    if (source.gameId) {
      counts.set(source.gameId, (counts.get(source.gameId) ?? 0) + 1)
    }
  }
  return counts
})

const sourceKinds: Array<{ value: SourceKind | 'all'; label: string; icon: unknown }> = [
  { value: 'all', label: 'すべて', icon: Layers },
  { value: 'screenshot', label: 'スクショ', icon: ImageIcon },
  { value: 'tweet', label: 'Tweet', icon: MessageSquareQuote },
  { value: 'video', label: '動画', icon: Film },
  { value: 'web', label: 'Web', icon: Globe },
]

function toggleTheme(id: string) {
  selectedThemeId.value = selectedThemeId.value === id ? null : id
}

function resetFilters() {
  selectedThemeId.value = null
  selectedGameId.value = null
  selectedSourceKind.value = 'all'
  selectedTag.value = null
  onlyFavorites.value = false
}
</script>

<template>
  <aside
    class="w-full shrink-0 border-b border-[#232938] bg-[#11151e] p-4 lg:w-72 lg:border-b-0 lg:border-r lg:min-h-[calc(100vh-65px)]"
  >
    <div class="space-y-6">
      <!-- Reset / All -->
      <div class="flex items-center justify-between">
        <button
          type="button"
          class="flex flex-1 items-center justify-between rounded-lg px-2.5 py-2 text-xs font-semibold transition"
          :class="
            !selectedThemeId && !selectedGameId && selectedSourceKind === 'all' && !selectedTag && !onlyFavorites
              ? 'bg-indigo-500/20 text-indigo-200 ring-1 ring-indigo-500/40'
              : 'bg-[#171c27] text-slate-300 hover:bg-[#1d2433]'
          "
          @click="resetFilters"
        >
          <span class="flex items-center gap-2">
            <Layers class="h-3.5 w-3.5 text-indigo-400" />
            すべてのUIスクラップ
          </span>
          <span class="rounded-full bg-[#1e2536] px-2 py-0.5 text-[10px] tabular-nums text-slate-300">
            {{ bundle.scraps.length }}
          </span>
        </button>

        <button
          v-if="selectedThemeId || selectedGameId || selectedSourceKind !== 'all' || selectedTag || onlyFavorites"
          type="button"
          class="ml-2 rounded-lg border border-[#262d3d] p-2 text-slate-400 hover:bg-[#1a202d] hover:text-slate-200"
          title="絞り込みをリセット"
          @click="resetFilters"
        >
          <RotateCcw class="h-3.5 w-3.5" />
        </button>
      </div>

      <!-- Favorites Filter -->
      <div>
        <button
          type="button"
          class="flex w-full items-center justify-between rounded-lg border px-2.5 py-2 text-xs font-medium transition"
          :class="
            onlyFavorites
              ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
              : 'border-[#262d3d] bg-[#161b26] text-slate-300 hover:border-amber-400/40 hover:text-amber-200'
          "
          @click="onlyFavorites = !onlyFavorites"
        >
          <span class="flex items-center gap-2">
            <Star
              class="h-3.5 w-3.5"
              :class="onlyFavorites ? 'fill-amber-400 text-amber-400' : 'text-amber-400/70'"
            />
            <span>お気に入りのみ</span>
          </span>
          <span class="rounded-full bg-[#1d2332] px-1.5 py-0.5 text-[10px] tabular-nums text-slate-400">
            {{ favoriteCount }}
          </span>
        </button>
      </div>

      <!-- Themes hierarchy -->
      <div>
        <div class="mb-2 flex items-center justify-between px-1">
          <h2 class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            テーマ
          </h2>
        </div>
        <div v-if="themeTree.length > 0" class="space-y-0.5">
          <ThemeTreeRow
            v-for="node in themeTree"
            :key="node.id"
            :node="node"
            :selected-id="selectedThemeId"
            @select="toggleTheme"
          />
        </div>
        <p v-else class="px-2 py-3 text-xs text-slate-500">
          テーマがまだありません
        </p>
      </div>

      <!-- Games -->
      <div v-if="bundle.games.length > 0">
        <h2 class="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          ゲーム別
        </h2>
        <div class="space-y-1">
          <button
            v-for="game in bundle.games"
            :key="game.id"
            type="button"
            class="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition"
            :class="
              selectedGameId === game.id
                ? 'bg-indigo-500/20 text-indigo-200 ring-1 ring-indigo-500/40'
                : 'text-slate-300 hover:bg-[#1a202d]'
            "
            @click="emit('openGame', game.id)"
          >
            <span class="flex items-center gap-2 truncate">
              <Gamepad2 class="h-3.5 w-3.5 shrink-0 text-slate-500" />
              <span class="truncate">{{ game.title }}</span>
            </span>
            <span class="rounded-full bg-[#1d2332] px-1.5 py-0.5 text-[10px] tabular-nums text-slate-400">
              {{ gameCounts.get(game.id) ?? 0 }}
            </span>
          </button>
        </div>
      </div>

      <!-- Tags -->
      <div v-if="allTags.length > 0">
        <h2 class="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          タグ
        </h2>
        <div class="flex flex-wrap gap-1.5">
          <button
            type="button"
            class="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition"
            :class="
              selectedTag === null
                ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200'
                : 'border-[#262d3d] bg-[#161b26] text-slate-400 hover:border-[#343d52] hover:text-slate-200'
            "
            @click="selectedTag = null"
          >
            <span>すべて</span>
          </button>
          <button
            v-for="tag in allTags"
            :key="tag"
            type="button"
            class="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition"
            :class="
              selectedTag === tag
                ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200'
                : 'border-[#262d3d] bg-[#161b26] text-slate-400 hover:border-[#343d52] hover:text-slate-200'
            "
            @click="selectedTag = selectedTag === tag ? null : tag"
          >
            <Hash class="h-3 w-3" />
            <span>{{ tag }}</span>
            <span class="text-[10px] tabular-nums opacity-70">{{ tagCounts.get(tag) ?? 0 }}</span>
          </button>
        </div>
      </div>

      <!-- Source Kind -->
      <div>
        <h2 class="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          出典（Source）種別
        </h2>
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="item in sourceKinds"
            :key="item.value"
            type="button"
            class="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition"
            :class="
              selectedSourceKind === item.value
                ? 'border-indigo-500/50 bg-indigo-500/20 text-indigo-200'
                : 'border-[#262d3d] bg-[#161b26] text-slate-400 hover:border-[#343d52] hover:text-slate-200'
            "
            @click="selectedSourceKind = item.value"
          >
            <component :is="item.icon" class="h-3 w-3" />
            <span>{{ item.label }}</span>
          </button>
        </div>
      </div>
    </div>
  </aside>
</template>
