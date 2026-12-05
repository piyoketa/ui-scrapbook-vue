<script setup lang="ts">
import { computed, ref } from 'vue'
import { ExternalLink, Film, Gamepad2, Image as ImageIcon, MessageCircle, MessageSquareQuote } from 'lucide-vue-next'
import { useScrapbookStore } from '../stores/useScrapbookStore'
import type { ScrapItem } from '../types/scrapbook'
import { getAllScrapAnnotations, getAllScrapThemeIds, getScrapStates } from '../utils/scrapStates'
import { getDescendantThemeIds } from '../utils/tree'

const props = defineProps<{
  scrap: ScrapItem
}>()

const emit = defineEmits<{
  openDetail: [scrapId: string]
  openSource: [sourceId: string, scrapId: string]
}>()

const {
  bundle,
  themeMap,
  gameMap,
  sourceMap,
  selectedThemeId,
  pixelatedMode,
  getScrapImageUrl,
} = useScrapbookStore()

const source = computed(() => sourceMap.value.get(props.scrap.sourceId))
const game = computed(() =>
  source.value?.gameId ? gameMap.value.get(source.value.gameId) : undefined
)

const states = computed(() => getScrapStates(props.scrap))
const activeStateId = ref<string>(states.value[0]?.id ?? 'default')
const activeState = computed(
  () => states.value.find((s) => s.id === activeStateId.value) ?? states.value[0]
)

const allAnnotations = computed(() => getAllScrapAnnotations(props.scrap))
const uniqueThemeIds = computed(() => getAllScrapThemeIds(props.scrap))

const highlightedExcerpt = computed(() => {
  const stateAnns = activeState.value?.annotations ?? []
  if (!selectedThemeId.value) {
    return stateAnns[0]?.comment ?? allAnnotations.value[0]?.comment ?? ''
  }
  const allowed = getDescendantThemeIds(bundle.value.themes, selectedThemeId.value)
  const matchedInState = stateAnns.find((a) => a.themeIds.some((tid) => allowed.has(tid)))
  if (matchedInState) return matchedInState.comment
  const matchedAny = allAnnotations.value.find((a) => a.themeIds.some((tid) => allowed.has(tid)))
  return matchedAny?.comment ?? stateAnns[0]?.comment ?? ''
})

const sourceBadgeLabel = computed(() => {
  if (game.value) return game.value.title
  return source.value?.title ?? 'Source'
})

const sourceIcon = computed(() => {
  const kind = source.value?.kind
  if (kind === 'tweet') return MessageSquareQuote
  if (kind === 'video') return Film
  if (game.value) return Gamepad2
  return ImageIcon
})
</script>

<template>
  <article
    class="group flex flex-col overflow-hidden rounded-xl border border-[#242b3c] bg-[#151a24] transition duration-200 hover:-translate-y-0.5 hover:border-indigo-500/50 hover:bg-[#191f2b] hover:shadow-lg hover:shadow-black/40 cursor-pointer"
    @click="emit('openDetail', scrap.id)"
  >
    <!-- Preview Area -->
    <div class="checker-stage relative flex h-48 items-center justify-center overflow-hidden p-4 border-b border-[#222838]">
      <img
        :src="getScrapImageUrl(scrap, activeState)"
        :alt="`${scrap.title} (${activeState?.label ?? ''})`"
        loading="lazy"
        class="max-h-full max-w-full object-contain drop-shadow-[0_6px_16px_rgba(0,0,0,0.65)] transition duration-200 group-hover:scale-[1.03]"
        :class="{ pixelated: pixelatedMode }"
      />

      <!-- State Switcher Pills (when multiple states exist) -->
      <div
        v-if="states.length > 1"
        class="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-[#2c3448] bg-[#0e121a]/90 p-0.5 backdrop-blur"
        @click.stop
      >
        <button
          v-for="st in states"
          :key="st.id"
          type="button"
          class="rounded-full px-2 py-0.5 text-[10px] font-medium transition whitespace-nowrap"
          :class="
            activeState?.id === st.id
              ? 'bg-indigo-500 text-white shadow-sm'
              : 'text-slate-300 hover:bg-[#1c2333] hover:text-white'
          "
          @click="activeStateId = st.id"
        >
          {{ st.label }}
        </button>
      </div>

      <!-- Top-left source badge -->
      <button
        type="button"
        class="absolute left-2.5 top-2.5 inline-flex max-w-[72%] items-center gap-1 rounded-md border border-[#2c3448] bg-[#0e121a]/85 px-2 py-1 text-[11px] font-medium text-slate-300 backdrop-blur transition hover:border-indigo-400/60 hover:text-indigo-200"
        title="出典元 (Source) を開く"
        @click.stop="emit('openSource', scrap.sourceId, scrap.id)"
      >
        <component :is="sourceIcon" class="h-3 w-3 shrink-0 text-indigo-400" />
        <span class="truncate">{{ sourceBadgeLabel }}</span>
        <ExternalLink class="h-2.5 w-2.5 shrink-0 opacity-60" />
      </button>

      <!-- Top-right pin count -->
      <div
        class="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-pink-500/30 bg-[#121620]/90 px-2 py-0.5 text-[11px] font-semibold text-pink-300 backdrop-blur"
      >
        <MessageCircle class="h-3 w-3" />
        <span>{{ allAnnotations.length }}</span>
      </div>
    </div>

    <!-- Card Body -->
    <div class="flex flex-1 flex-col p-4">
      <h3 class="text-sm font-semibold text-slate-100 line-clamp-1 group-hover:text-indigo-200">
        {{ scrap.title }}
      </h3>

      <!-- Excerpt -->
      <p
        v-if="highlightedExcerpt"
        class="mt-2 border-l-2 border-indigo-500/50 pl-2.5 text-xs leading-relaxed text-slate-400 line-clamp-2"
      >
        {{ highlightedExcerpt }}
      </p>

      <!-- Theme Tags -->
      <div class="mt-3 flex flex-wrap gap-1.5 pt-1">
        <span
          v-for="tid in uniqueThemeIds.slice(0, 4)"
          :key="tid"
          class="rounded-md border px-1.5 py-0.5 text-[10px] font-medium"
          :class="
            selectedThemeId === tid
              ? 'border-indigo-400/50 bg-indigo-500/20 text-indigo-200'
              : 'border-[#2a3244] bg-[#1b2130] text-slate-300'
          "
        >
          {{ themeMap.get(tid)?.name ?? tid }}
        </span>
        <span
          v-if="uniqueThemeIds.length > 4"
          class="rounded-md bg-[#1b2130] px-1.5 py-0.5 text-[10px] text-slate-400"
        >
          +{{ uniqueThemeIds.length - 4 }}
        </span>
      </div>

      <div class="mt-auto flex items-center justify-between pt-3 text-[11px] text-slate-500">
        <span>{{ activeState?.crop.width ?? scrap.crop.width }} × {{ activeState?.crop.height ?? scrap.crop.height }} px</span>
        <button
          type="button"
          class="inline-flex items-center gap-1 text-slate-400 hover:text-indigo-300"
          @click.stop="emit('openSource', scrap.sourceId, scrap.id)"
        >
          <span>Sourceを見る</span>
          <ExternalLink class="h-3 w-3" />
        </button>
      </div>
    </div>
  </article>
</template>
