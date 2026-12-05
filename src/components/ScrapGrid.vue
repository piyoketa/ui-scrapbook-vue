<script setup lang="ts">
import { computed } from 'vue'
import { FolderOpen, Plus } from 'lucide-vue-next'
import { useScrapbookStore } from '../stores/useScrapbookStore'
import { getThemePathLabels } from '../utils/tree'
import ElementNotePanel from './ElementNotePanel.vue'
import ScrapCard from './ScrapCard.vue'

const emit = defineEmits<{
  openDetail: [scrapId: string]
  openSource: [sourceId: string, scrapId: string]
  openNewScrap: []
}>()

const {
  bundle,
  filteredScraps,
  selectedThemeId,
  selectedGameId,
  gameMap,
  searchQuery,
  loading,
  error,
  canEdit,
} = useScrapbookStore()

const activeHeaderTitle = computed(() => {
  const parts: string[] = []
  if (selectedThemeId.value) {
    parts.push(getThemePathLabels(bundle.value.themes, selectedThemeId.value).join(' / '))
  }
  if (selectedGameId.value) {
    parts.push(gameMap.value.get(selectedGameId.value)?.title ?? '')
  }
  return parts.length > 0 ? parts.join(' — ') : 'すべての切り抜き'
})
</script>

<template>
  <main class="flex-1 p-4 lg:p-6">
    <!-- Section Header -->
    <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-base font-bold text-slate-100 sm:text-lg">
          {{ activeHeaderTitle }}
        </h2>
        <p class="text-xs text-slate-400">
          {{ filteredScraps.length }} 件のUI切り抜きを表示中
          <span v-if="searchQuery">（検索: "{{ searchQuery }}"）</span>
        </p>
      </div>
    </div>

    <!-- UI Element Markdown Note Panel -->
    <ElementNotePanel />

    <!-- Loading / Error -->
    <div
      v-if="loading"
      class="flex h-64 items-center justify-center rounded-xl border border-[#232938] bg-[#131720] text-sm text-slate-400"
    >
      データを読み込み中...
    </div>

    <div
      v-else-if="error"
      class="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-200"
    >
      {{ error }}
    </div>

    <!-- Empty state -->
    <div
      v-else-if="filteredScraps.length === 0"
      class="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#2b3347] bg-[#12161f] px-6 py-16 text-center"
    >
      <FolderOpen class="h-10 w-10 text-slate-500" />
      <h3 class="mt-3 text-sm font-semibold text-slate-200">
        該当するUIスクラップがありません
      </h3>
      <p class="mt-1 max-w-md text-xs text-slate-400">
        左の絞り込み条件を変更するか、新しいスクショを取り込んで切り抜きを作成してください。
      </p>
      <button
        v-if="canEdit"
        type="button"
        class="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-400"
        @click="emit('openNewScrap')"
      >
        <Plus class="h-4 w-4" />
        <span>最初のスクラップを追加</span>
      </button>
    </div>

    <!-- Card Grid -->
    <div
      v-else
      class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
    >
      <ScrapCard
        v-for="scrap in filteredScraps"
        :key="scrap.id"
        :scrap="scrap"
        @open-detail="(id) => emit('openDetail', id)"
        @open-source="(sourceId, scrapId) => emit('openSource', sourceId, scrapId)"
      />
    </div>
  </main>
</template>
