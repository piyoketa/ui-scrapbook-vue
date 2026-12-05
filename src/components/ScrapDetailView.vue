<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  ArrowLeft,
  Check,
  ExternalLink,
  Film,
  Gamepad2,
  MessageSquareQuote,
  Save,
  Trash2,
} from 'lucide-vue-next'
import { useScrapbookStore } from '../stores/useScrapbookStore'
import type { AnnotationItem, ScrapItem } from '../types/scrapbook'
import { getScrapStates } from '../utils/scrapStates'
import CalloutCanvas from './CalloutCanvas.vue'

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
              {{ activeState?.crop.width ?? draft.crop.width }} × {{ activeState?.crop.height ?? draft.crop.height }} px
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

      <!-- Body: CalloutCanvas -->
      <div>
        <CalloutCanvas
          :scrap="draft"
          :state="activeState"
          @update-annotations="onUpdateAnnotations"
        />
      </div>
    </div>
  </main>
</template>
