<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  ArrowLeft,
  Check,
  ExternalLink,
  Film,
  Gamepad2,
  Globe,
  MessageSquareQuote,
  Plus,
  Save,
  Trash2,
} from 'lucide-vue-next'
import { useScrapbookStore } from '../stores/useScrapbookStore'
import type { AnnotationItem, ScrapItem } from '../types/scrapbook'
import { getScrapStates } from '../utils/scrapStates'
import { getThemePathLabels } from '../utils/tree'
import CalloutCanvas from './CalloutCanvas.vue'
import CalloutMemoCard from './CalloutMemoCard.vue'
import TweetEmbed from './TweetEmbed.vue'

const props = defineProps<{
  scrapId: string
}>()

const emit = defineEmits<{
  back: []
  openSource: [sourceId: string, scrapId: string]
}>()

const {
  bundle,
  sourceMap,
  gameMap,
  themeMap,
  canEdit,
  saving,
  updateScrap,
  deleteScrap,
} = useScrapbookStore()

const originalScrap = computed<ScrapItem | undefined>(() =>
  bundle.value.scraps.find((s) => s.id === props.scrapId)
)

const draft = ref<ScrapItem | null>(null)
const dirty = ref(false)
const justSaved = ref(false)
const activeStateId = ref<string>('default')

const states = computed(() => (draft.value ? getScrapStates(draft.value) : []))
const activeState = computed(
  () => states.value.find((s) => s.id === activeStateId.value) ?? states.value[0]
)

watch(
  originalScrap,
  (val) => {
    if (val && (!draft.value || draft.value.id !== val.id || !dirty.value)) {
      const isNewScrap = !draft.value || draft.value.id !== val.id
      draft.value = JSON.parse(JSON.stringify(val)) as ScrapItem
      dirty.value = false
      if (isNewScrap) {
        activeStateId.value = getScrapStates(draft.value)[0]?.id ?? 'default'
      }
    }
  },
  { immediate: true }
)

const source = computed(() =>
  draft.value ? sourceMap.value.get(draft.value.sourceId) : undefined
)
const game = computed(() =>
  source.value?.gameId ? gameMap.value.get(source.value.gameId) : undefined
)

const isTweetScrap = computed(
  () =>
    draft.value?.kind === 'tweet' ||
    (!activeState.value?.crop.file && Boolean(source.value?.origin.tweetUrl))
)

const tweetEditingId = ref<string | null>(null)
const tweetActiveId = ref<string | null>(null)

const flatThemeOptions = computed(() =>
  bundle.value.themes
    .map((t) => ({
      id: t.id,
      label: getThemePathLabels(bundle.value.themes, t.id).join(' / '),
    }))
    .sort((a, b) => a.label.localeCompare(b.label, 'ja'))
)

function addTweetAnnotation() {
  if (!draft.value || !canEdit.value) return
  const newAnn: AnnotationItem = {
    id: `ann-${Date.now().toString(36)}`,
    type: 'point',
    x: 0.5,
    y: 0.5,
    comment: '',
    themeIds: [],
    createdAt: new Date().toISOString(),
  }
  onUpdateAnnotations([...draft.value.annotations, newAnn])
  tweetActiveId.value = newAnn.id
  tweetEditingId.value = newAnn.id
}

function updateTweetComment(annId: string, comment: string) {
  if (!draft.value) return
  onUpdateAnnotations(
    draft.value.annotations.map((ann) => (ann.id === annId ? { ...ann, comment } : ann))
  )
}

function toggleTweetTheme(annId: string, themeId: string) {
  if (!draft.value) return
  onUpdateAnnotations(
    draft.value.annotations.map((ann) => {
      if (ann.id !== annId) return ann
      const exists = ann.themeIds.includes(themeId)
      return {
        ...ann,
        themeIds: exists ? ann.themeIds.filter((id) => id !== themeId) : [...ann.themeIds, themeId],
      }
    })
  )
}

function removeTweetAnnotation(annId: string) {
  if (!draft.value) return
  onUpdateAnnotations(draft.value.annotations.filter((ann) => ann.id !== annId))
  if (tweetActiveId.value === annId) tweetActiveId.value = null
  if (tweetEditingId.value === annId) tweetEditingId.value = null
}

let saveTimer: ReturnType<typeof setTimeout> | null = null

async function persistDraft() {
  if (!draft.value || !canEdit.value) return
  await updateScrap(draft.value)
  dirty.value = false
  justSaved.value = true
  setTimeout(() => {
    justSaved.value = false
  }, 1500)
}

function scheduleSave() {
  dirty.value = true
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    void persistDraft()
  }, 600)
}

function onUpdateAnnotations(annotations: AnnotationItem[]) {
  if (!draft.value) return
  if (draft.value.states && draft.value.states.length > 0 && activeState.value) {
    const nextStates = draft.value.states.map((st) =>
      st.id === activeState.value!.id ? { ...st, annotations } : st
    )
    draft.value = {
      ...draft.value,
      states: nextStates,
      annotations: nextStates[0]?.annotations ?? draft.value.annotations,
    }
  } else {
    draft.value = { ...draft.value, annotations }
  }
  scheduleSave()
}

function onTitleInput(e: Event) {
  if (!draft.value) return
  draft.value = { ...draft.value, title: (e.target as HTMLInputElement).value }
  scheduleSave()
}

async function handleBack() {
  if (saveTimer) {
    clearTimeout(saveTimer)
    saveTimer = null
  }
  if (dirty.value && canEdit.value) {
    await persistDraft()
  }
  emit('back')
}

async function handleDelete() {
  if (!draft.value || !canEdit.value) return
  if (!window.confirm(`「${draft.value.title}」を削除しますか？画像とメモも削除されます。`)) {
    return
  }
  await deleteScrap(draft.value.id)
  emit('back')
}

function onKeyDown(e: KeyboardEvent) {
  const tag = (e.target as HTMLElement | null)?.tagName
  if (e.key === 'Escape' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
    void handleBack()
  }
}

onMounted(() => window.addEventListener('keydown', onKeyDown))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeyDown)
  if (saveTimer) clearTimeout(saveTimer)
})
</script>

<template>
  <main v-if="draft" class="mx-auto w-full max-w-[1680px] px-4 py-4 sm:px-6">
    <div class="overflow-hidden rounded-2xl border border-[#252c3d] bg-[#121620] shadow-xl">
      <!-- Page Top Bar -->
      <div
        class="flex flex-wrap items-center justify-between gap-3 border-b border-[#232938] bg-[#151a25] px-4 py-3 sm:px-6"
      >
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-lg border border-[#2c3448] bg-[#1a202d] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-indigo-400/50 hover:bg-[#232b3b] hover:text-white"
              @click="handleBack"
            >
              <ArrowLeft class="h-3.5 w-3.5" />
              <span>一覧へ戻る</span>
            </button>

            <input
              v-if="canEdit"
              :value="draft.title"
              type="text"
              class="min-w-[220px] flex-1 max-w-xl rounded-lg border border-transparent bg-transparent px-2 py-1 text-base font-bold text-slate-100 outline-none transition hover:border-[#2c3549] focus:border-indigo-500/60 focus:bg-[#0e121a]"
              @input="onTitleInput"
            />
            <h2 v-else class="text-base font-bold text-slate-100 sm:text-lg">
              {{ draft.title }}
            </h2>

            <span class="rounded bg-[#1e2434] px-2 py-0.5 text-[11px] text-slate-400">
              {{
                isTweetScrap
                  ? 'X (Tweet) 埋め込み'
                  : `${activeState?.crop.width ?? draft.crop.width} × ${activeState?.crop.height ?? draft.crop.height} px`
              }}
            </span>
          </div>

          <!-- Source Quick Links -->
          <div v-if="source" class="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400">
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-md border border-indigo-500/35 bg-indigo-500/10 px-2.5 py-1 text-xs font-medium text-indigo-200 transition hover:bg-indigo-500/20"
              @click="emit('openSource', source.id, draft.id)"
            >
              <ExternalLink class="h-3.5 w-3.5" />
              <span>Sourceを開く: {{ source.title }}</span>
            </button>

            <span v-if="game" class="inline-flex items-center gap-1 text-slate-300">
              <Gamepad2 class="h-3.5 w-3.5 text-slate-500" />
              <span>{{ game.title }}</span>
            </span>

            <span v-if="source.origin.tweetUrl" class="inline-flex items-center gap-1 text-sky-300/90">
              <MessageSquareQuote class="h-3.5 w-3.5" />
              <span>Tweet出典あり</span>
            </span>

            <span v-if="source.origin.localVideoPath" class="inline-flex items-center gap-1 text-amber-300/90">
              <Film class="h-3.5 w-3.5" />
              <span class="max-w-[240px] truncate font-mono text-[11px]">{{
                source.origin.localVideoPath
              }}</span>
            </span>
          </div>
        </div>

        <!-- Right Controls -->
        <div class="flex items-center gap-2">
          <span v-if="canEdit && saving" class="text-xs text-slate-400">保存中...</span>
          <span
            v-else-if="canEdit && justSaved"
            class="inline-flex items-center gap-1 text-xs text-emerald-400"
          >
            <Check class="h-3.5 w-3.5" />
            保存済み
          </span>
          <button
            v-if="canEdit && dirty"
            type="button"
            class="inline-flex items-center gap-1 rounded-lg bg-indigo-500 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-400"
            @click="persistDraft"
          >
            <Save class="h-3.5 w-3.5" />
            <span>保存</span>
          </button>

          <button
            v-if="canEdit"
            type="button"
            class="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/20"
            title="このスクラップを削除"
            @click="handleDelete"
          >
            <Trash2 class="h-4 w-4" />
          </button>
        </div>
      </div>

      <!-- State Tabs (when multiple states exist) -->
      <div
        v-if="states.length > 1"
        class="flex flex-wrap items-center gap-1.5 border-b border-[#232938] bg-[#11151e] px-4 py-2 sm:px-6"
      >
        <span class="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          ステータス:
        </span>
        <button
          v-for="st in states"
          :key="st.id"
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition"
          :class="
            activeState?.id === st.id
              ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-100'
              : 'border-[#252c3e] bg-[#171c28] text-slate-300 hover:border-[#343e56] hover:text-white'
          "
          @click="activeStateId = st.id"
        >
          <span>{{ st.label }}</span>
          <span class="rounded-full bg-black/30 px-1.5 py-0.2 text-[10px] text-slate-400">
            {{ st.annotations.length }}
          </span>
        </button>
      </div>

      <!-- Body: Tweet Embed + Memo List OR CalloutCanvas -->
      <div v-if="isTweetScrap && source?.origin.tweetUrl" class="grid grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(360px,580px)_1fr]">
        <div class="space-y-3">
          <TweetEmbed :tweet-url="source.origin.tweetUrl" />
          <a
            v-if="source.origin.webUrl"
            :href="source.origin.webUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="flex items-center justify-between rounded-xl border border-[#242b3c] bg-[#161b26] px-4 py-3 text-xs text-emerald-300 hover:border-emerald-400/50"
          >
            <span class="inline-flex items-center gap-2 truncate">
              <Globe class="h-4 w-4 shrink-0" />
              <span class="truncate">解説記事を開く: {{ source.origin.webUrl }}</span>
            </span>
            <ExternalLink class="h-3.5 w-3.5 shrink-0" />
          </a>
        </div>

        <div class="space-y-3">
          <div class="flex items-center justify-between">
            <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-400">
              分析メモ・観点/手段タグ ({{ draft.annotations.length }}件)
            </h3>
            <button
              v-if="canEdit"
              type="button"
              class="inline-flex items-center gap-1 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-1 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/25"
              @click="addTweetAnnotation"
            >
              <Plus class="h-3.5 w-3.5" />
              <span>メモを追加</span>
            </button>
          </div>

          <div v-if="draft.annotations.length === 0" class="rounded-xl border border-dashed border-[#2a3347] p-6 text-center text-xs text-slate-400">
            まだメモがありません。「メモを追加」からこの動画の工夫を記録できます。
          </div>

          <div class="space-y-3">
            <CalloutMemoCard
              v-for="(ann, idx) in draft.annotations"
              :key="ann.id"
              :annotation="ann"
              :index="idx + 1"
              :is-highlighted="tweetActiveId === ann.id"
              :is-editing="tweetEditingId === ann.id"
              :can-edit="canEdit"
              :themes="bundle.themes"
              :theme-map="themeMap"
              :flat-theme-options="flatThemeOptions"
              @hover="() => {}"
              @select="(id) => (tweetActiveId = id)"
              @toggle-edit="(id) => (tweetEditingId = tweetEditingId === id ? null : id)"
              @remove="removeTweetAnnotation"
              @update-comment="updateTweetComment"
              @toggle-theme="toggleTweetTheme"
            />
          </div>
        </div>
      </div>

      <div v-else>
        <CalloutCanvas
          :scrap="draft"
          :state="activeState"
          @update-annotations="onUpdateAnnotations"
        />
      </div>
    </div>
  </main>
</template>
