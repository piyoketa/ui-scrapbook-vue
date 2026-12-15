<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ExternalLink, Film, Gamepad2, Hash, Image as ImageIcon, MessageCircle, MessageSquareQuote, Star } from 'lucide-vue-next'
import { useScrapbookStore } from '../stores/useScrapbookStore'
import type { ScrapItem } from '../types/scrapbook'
import { getAllScrapAnnotations, getScrapStates } from '../utils/scrapStates'
import { getDescendantThemeIds } from '../utils/tree'
import TweetEmbed from './TweetEmbed.vue'

const props = defineProps<{
  scrap: ScrapItem
  focusThemeId?: string | null
  showMemo?: boolean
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
  selectedTag,
  isFavorite,
  toggleFavorite,
  pixelatedMode,
  cardSize,
  getScrapImageUrl,
} = useScrapbookStore()

const stageSizeClass = computed(() => {
  if (cardSize.value === 'lg') return 'aspect-video p-2'
  if (cardSize.value === 'sm') return 'h-40 p-3'
  return 'h-48 p-4'
})

const source = computed(() => sourceMap.value.get(props.scrap.sourceId))
const game = computed(() =>
  source.value?.gameId ? gameMap.value.get(source.value.gameId) : undefined
)

const states = computed(() => getScrapStates(props.scrap))
const effectiveThemeId = computed(() => props.focusThemeId ?? selectedThemeId.value ?? null)

function pickInitialStateId(): string {
  if (effectiveThemeId.value) {
    const allowed = getDescendantThemeIds(bundle.value.themes, effectiveThemeId.value)
    const matchedState = states.value.find((st) =>
      st.annotations.some((a) => a.themeIds.some((tid) => allowed.has(tid)))
    )
    if (matchedState) return matchedState.id
  }
  return states.value[0]?.id ?? 'default'
}

const activeStateId = ref<string>(pickInitialStateId())

watch(
  () => [props.scrap.id, effectiveThemeId.value],
  () => {
    activeStateId.value = pickInitialStateId()
  }
)

const activeState = computed(
  () => states.value.find((s) => s.id === activeStateId.value) ?? states.value[0]
)

const allAnnotations = computed(() => getAllScrapAnnotations(props.scrap))

const isTweetScrap = computed(
  () =>
    props.scrap.kind === 'tweet' ||
    (!activeState.value?.crop.file && Boolean(source.value?.origin.tweetUrl))
)

const elementLabel = computed(() => {
  const names = (props.scrap.elementIds ?? [])
    .map((id) => themeMap.value.get(id)?.name)
    .filter((n): n is string => Boolean(n))
  return names.join('・')
})

const gameAndElementTitle = computed(() => {
  const workName = game.value?.title ?? source.value?.title ?? '不明な作品'
  return elementLabel.value ? `${workName}　${elementLabel.value}` : workName
})

const highlightedExcerpt = computed(() => {
  const stateAnns = activeState.value?.annotations ?? []
  if (!effectiveThemeId.value) {
    return stateAnns[0]?.comment ?? allAnnotations.value[0]?.comment ?? ''
  }
  const allowed = getDescendantThemeIds(bundle.value.themes, effectiveThemeId.value)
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
    <!-- Preview Area: Tweet Embed OR Image Stage -->
    <div
      v-if="isTweetScrap && source?.origin.tweetUrl"
      class="flex flex-col border-b border-[#222838] bg-[#10141d]"
    >
      <div class="flex items-center justify-between gap-2 border-b border-[#1e2536] px-3 py-2">
        <button
          type="button"
          class="inline-flex max-w-[78%] items-center gap-1 rounded-md border border-[#2c3448] bg-[#0e121a] px-2 py-0.5 text-[11px] font-medium text-slate-300 transition hover:border-indigo-400/60 hover:text-indigo-200"
          title="出典元 (Source) を開く"
          @click.stop="emit('openSource', scrap.sourceId, scrap.id)"
        >
          <component :is="sourceIcon" class="h-3 w-3 shrink-0 text-sky-400" />
          <span class="truncate">{{ sourceBadgeLabel }}</span>
          <ExternalLink class="h-2.5 w-2.5 shrink-0 opacity-60" />
        </button>

        <div class="flex items-center gap-1.5">
          <button
            type="button"
            class="inline-flex items-center justify-center rounded-full border border-[#2c3448] bg-[#121620] p-1 transition hover:border-amber-400/60"
            :title="isFavorite('scrap', scrap.id) ? 'お気に入り解除' : 'お気に入りに追加'"
            @click.stop="toggleFavorite('scrap', scrap.id)"
          >
            <Star
              class="h-3 w-3"
              :class="isFavorite('scrap', scrap.id) ? 'fill-amber-400 text-amber-400' : 'text-slate-400 hover:text-amber-300'"
            />
          </button>
          <div
            class="inline-flex items-center gap-1 rounded-full border border-pink-500/30 bg-[#121620] px-2 py-0.5 text-[11px] font-semibold text-pink-300"
          >
            <MessageCircle class="h-3 w-3" />
            <span>{{ allAnnotations.length }}</span>
          </div>
        </div>
      </div>

      <div class="max-h-[460px] w-full overflow-y-auto p-2" @click.stop>
        <TweetEmbed :tweet-url="source.origin.tweetUrl" :compact="true" />
      </div>
    </div>

    <div
      v-else
      class="checker-stage relative flex items-center justify-center overflow-hidden border-b border-[#222838]"
      :class="stageSizeClass"
    >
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

      <!-- Top-right pin count & favorite -->
      <div class="absolute right-2.5 top-2.5 flex items-center gap-1.5">
        <button
          type="button"
          class="inline-flex items-center justify-center rounded-full border border-[#2c3448] bg-[#121620]/90 p-1 backdrop-blur transition hover:border-amber-400/60"
          :title="isFavorite('scrap', scrap.id) ? 'お気に入り解除' : 'お気に入りに追加'"
          @click.stop="toggleFavorite('scrap', scrap.id)"
        >
          <Star
            class="h-3 w-3"
            :class="isFavorite('scrap', scrap.id) ? 'fill-amber-400 text-amber-400' : 'text-slate-400 hover:text-amber-300'"
          />
        </button>
        <div
          class="inline-flex items-center gap-1 rounded-full border border-pink-500/30 bg-[#121620]/90 px-2 py-0.5 text-[11px] font-semibold text-pink-300 backdrop-blur"
        >
          <MessageCircle class="h-3 w-3" />
          <span>{{ allAnnotations.length }}</span>
        </div>
      </div>
    </div>

    <!-- Card Body -->
    <div class="flex flex-1 flex-col p-4">
      <!-- Game + Element Header -->
      <div class="text-xs font-bold text-indigo-200 line-clamp-1">
        {{ gameAndElementTitle }}
      </div>
      <h3 class="mt-0.5 text-xs font-medium text-slate-400 line-clamp-1 group-hover:text-slate-200">
        {{ scrap.title }}
      </h3>

      <!-- Matched Method / Pin Memo Text (only on perspective pages) -->
      <p
        v-if="showMemo && highlightedExcerpt"
        class="mt-2.5 border-l-2 border-indigo-500/50 pl-2.5 text-xs leading-relaxed text-slate-200 line-clamp-3"
      >
        {{ highlightedExcerpt }}
      </p>

      <div v-if="scrap.tags && scrap.tags.length > 0" class="mt-2 flex flex-wrap items-center gap-1">
        <button
          v-for="tag in scrap.tags"
          :key="`tag-${tag}`"
          type="button"
          class="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium transition"
          :class="
            selectedTag === tag
              ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
              : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:border-emerald-400/60'
          "
          @click.stop="selectedTag = selectedTag === tag ? null : tag"
        >
          <Hash class="h-2.5 w-2.5" />
          <span>{{ tag }}</span>
        </button>
      </div>

      <div class="mt-auto flex items-center justify-between pt-3 text-[11px] text-slate-500">
        <span>
          {{
            isTweetScrap
              ? 'X (Tweet) 埋め込み'
              : `${activeState?.crop.width ?? scrap.crop.width} × ${activeState?.crop.height ?? scrap.crop.height} px`
          }}
        </span>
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
