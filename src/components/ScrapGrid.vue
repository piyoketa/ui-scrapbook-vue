<script setup lang="ts">
import { computed } from 'vue'
import { BookOpen, FolderOpen, Plus, Tag } from 'lucide-vue-next'
import { useScrapbookStore } from '../stores/useScrapbookStore'
import type { ScrapItem, ThemeItem } from '../types/scrapbook'
import { getAllScrapThemeIds } from '../utils/scrapStates'
import { getDescendantThemeIds, getThemePathLabels } from '../utils/tree'
import ArticleCard from './ArticleCard.vue'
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
  filteredArticles,
  selectedThemeId,
  selectedGameId,
  themeMap,
  gameMap,
  searchQuery,
  loading,
  error,
  canEdit,
  cardSize,
  setCardSize,
  cardGridClass,
} = useScrapbookStore()

const selectedTheme = computed<ThemeItem | null>(() =>
  selectedThemeId.value ? themeMap.value.get(selectedThemeId.value) ?? null : null
)

const isPerspectivePage = computed(() => selectedTheme.value?.kind === 'perspective')

interface MethodGroup {
  key: string
  method: ThemeItem | null
  title: string
  scraps: ScrapItem[]
}

const methodGroups = computed<MethodGroup[]>(() => {
  if (!selectedTheme.value || !isPerspectivePage.value) return []
  const methods = bundle.value.themes
    .filter((t) => t.parentId === selectedTheme.value!.id)
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'ja'))

  const assignedScrapIds = new Set<string>()
  const groups: MethodGroup[] = []

  for (const method of methods) {
    const allowed = getDescendantThemeIds(bundle.value.themes, method.id)
    const scraps = filteredScraps.value.filter((scrap) =>
      getAllScrapThemeIds(scrap).some((tid) => allowed.has(tid))
    )
    for (const s of scraps) assignedScrapIds.add(s.id)
    groups.push({
      key: method.id,
      method,
      title: method.name,
      scraps,
    })
  }

  const ungrouped = filteredScraps.value.filter((s) => !assignedScrapIds.has(s.id))
  if (ungrouped.length > 0) {
    groups.push({
      key: '__ungrouped__',
      method: null,
      title: 'その他の実例（観点に直接紐づくもの）',
      scraps: ungrouped,
    })
  }

  return groups
})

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

      <!-- Card Size Switcher -->
      <div class="inline-flex items-center gap-1 rounded-lg border border-[#262d3d] bg-[#141923] p-1 text-xs">
        <span class="px-2 text-[11px] text-slate-400">カードサイズ</span>
        <button
          v-for="opt in ([{ id: 'sm', label: '小' }, { id: 'md', label: '中' }, { id: 'lg', label: '大（2列）' }] as const)"
          :key="opt.id"
          type="button"
          class="rounded-md px-2.5 py-1 text-[11px] font-medium transition"
          :class="
            cardSize === opt.id
              ? 'bg-indigo-500 text-white shadow-sm'
              : 'text-slate-300 hover:bg-[#1e2536] hover:text-white'
          "
          @click="setCardSize(opt.id)"
        >
          {{ opt.label }}
        </button>
      </div>
    </div>

    <!-- Theme / Element / Perspective Markdown Note Panel -->
    <ElementNotePanel />

    <!-- Guide Articles Section (above scraps) -->
    <section
      v-if="!loading && !error && filteredArticles.length > 0"
      class="mb-7 space-y-3"
    >
      <div class="flex items-center justify-between border-b border-[#22293a] pb-2">
        <div class="flex items-center gap-2">
          <BookOpen class="h-4 w-4 text-amber-400" />
          <h3 class="text-sm font-bold text-slate-100">解説記事</h3>
          <span class="rounded-full bg-[#1d2434] px-2 py-0.5 text-[11px] font-medium tabular-nums text-amber-200">
            {{ filteredArticles.length }}件
          </span>
        </div>
        <span class="text-[11px] text-slate-400">テーマ全体の視点・考え方</span>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <ArticleCard
          v-for="article in filteredArticles"
          :key="article.id"
          :article="article"
        />
      </div>
    </section>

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

    <!-- Perspective Page: Grouped by Method -->
    <div v-else-if="isPerspectivePage" class="space-y-8">
      <div
        v-if="methodGroups.length === 0"
        class="rounded-xl border border-dashed border-[#2b3347] bg-[#12161f] p-8 text-center text-xs text-slate-400"
      >
        この観点にはまだ手段が登録されていません。
      </div>

      <section v-for="group in methodGroups" :key="group.key" class="space-y-3">
        <!-- Method Section Header -->
        <div class="flex items-center justify-between border-b border-[#22293a] pb-2">
          <div class="flex items-center gap-2">
            <Tag class="h-4 w-4 text-indigo-400" />
            <button
              v-if="group.method"
              type="button"
              class="text-sm font-bold text-slate-100 hover:text-indigo-300 transition"
              @click="selectedThemeId = group.method.id"
            >
              {{ group.title }}
            </button>
            <h3 v-else class="text-sm font-bold text-slate-200">
              {{ group.title }}
            </h3>
            <span class="rounded-full bg-[#1d2434] px-2 py-0.5 text-[11px] font-medium tabular-nums text-slate-300">
              {{ group.scraps.length }}件
            </span>
          </div>
        </div>

        <div
          v-if="group.scraps.length > 0"
          class="grid items-start"
          :class="cardGridClass"
        >
          <ScrapCard
            v-for="scrap in group.scraps"
            :key="`${group.key}:${scrap.id}`"
            :scrap="scrap"
            :focus-theme-id="group.method?.id ?? selectedThemeId"
            :show-memo="true"
            @open-detail="(id) => emit('openDetail', id)"
            @open-source="(sourceId, scrapId) => emit('openSource', sourceId, scrapId)"
          />
        </div>

        <div
          v-else
          class="rounded-xl border border-dashed border-[#232a3b] bg-[#11151e] px-4 py-4 text-xs text-slate-500"
        >
          この手段の切り抜きはまだ登録されていません。
        </div>
      </section>
    </div>

    <!-- Empty state (Non-perspective) -->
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

    <!-- Standard Card Grid -->
    <div
      v-else
      class="grid items-start"
      :class="cardGridClass"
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
