<script setup lang="ts">
import { computed } from 'vue'
import { ArrowLeft, ExternalLink, Gamepad2, Image as ImageIcon } from 'lucide-vue-next'
import { useScrapbookStore } from '../stores/useScrapbookStore'
import { getScrapStates } from '../utils/scrapStates'

const props = defineProps<{ gameId: string }>()
const emit = defineEmits<{ back: []; openSource: [sourceId: string] }>()
const { bundle, gameMap, loading, error, getSourceImageUrl, cardSize, setCardSize, cardGridClass } = useScrapbookStore()

const game = computed(() => gameMap.value.get(props.gameId))
const sources = computed(() => bundle.value.sources
  .filter((source) => source.gameId === props.gameId)
  .sort ( (a, b) => b.capturedAt.localeCompare(a.capturedAt) || a.title.localeCompare(b.title, 'ja')))
const scrapCounts = computed(() => {
  const counts = new Map<string, number>()
  for (const scrap of bundle.value.scraps) {
    const ids = new Set([scrap.sourceId, ...getScrapStates(scrap).map((state) => state.sourceId ?? scrap.sourceId)])
    for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1)
  }
  return counts
})
</script>

<template>
  <main class="w-full px-4 py-6 sm:px-6">
    <button type="button" class="mb-5 inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white" @click="emit('back')">
      <ArrowLeft class="h-4 w-4" />一覧へ戻る
    </button>
    <p v-if="loading" class="text-sm text-slate-400">読み込み中...</p>
    <p v-else-if="error" class="text-sm text-rose-300">{{ error }}</p>
    <p v-else-if="!game" class="text-sm text-slate-400">ゲームが見つかりません。</p>
    <template v-else>
      <div class="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div class="mb-2 flex items-center gap-2 text-xs text-indigo-300"><Gamepad2 class="h-4 w-4" />ゲーム</div>
          <h1 class="text-2xl font-bold text-slate-100">{{ game.title }}</h1>
          <p class="mt-2 text-sm text-slate-400">画面・Source {{ sources.length }}件</p>
        </div>
        <a v-if="game.url" :href="game.url" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 rounded-lg border border-[#30394d] px-3 py-2 text-xs text-indigo-300 hover:border-indigo-400/60">
          公式サイト・ストア <ExternalLink class="h-3.5 w-3.5" />
        </a>
      </div>

      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 class="text-sm font-semibold text-slate-200">画面一覧</h2>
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
      <p v-if="sources.length === 0" class="rounded-xl border border-dashed border-[#30394d] p-8 text-center text-sm text-slate-400">このゲームの画面はまだ登録されていません。</p>
      <div v-else class="grid" :class="cardGridClass">
        <button v-for="source in sources" :key="source.id" type="button" class="group overflow-hidden rounded-xl border border-[#293143] bg-[#151a24] text-left transition hover:border-indigo-400/60 hover:bg-[#1b2230]" @click="emit('openSource', source.id)">
          <div class="flex aspect-video items-center justify-center bg-[#0c0f16]">
            <img v-if="getSourceImageUrl(source)" :src="getSourceImageUrl(source)!" :alt="source.title" class="h-full w-full object-contain" loading="lazy" />
            <ImageIcon v-else class="h-8 w-8 text-slate-600" />
          </div>
          <div class="p-4">
            <h3 class="font-semibold text-slate-100 group-hover:text-indigo-200">{{ source.title }}</h3>
            <p class="mt-2 text-xs text-slate-400">切り抜き {{ scrapCounts.get(source.id) ?? 0 }}件</p>
          </div>
        </button>
      </div>
    </template>
  </main>
</template>
