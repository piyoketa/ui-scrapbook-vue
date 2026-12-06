<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  Gamepad2,
  Globe,
  Image as ImageIcon,
  MessageCircle,
  MessageSquareQuote,
  Save,
  Scissors,
  ZoomIn,
} from 'lucide-vue-next'
import { useScrapbookStore } from '../stores/useScrapbookStore'
import type { AnnotationItem, CropRect, ScrapItem, ScrapStateItem, SourceItem, SourceKind } from '../types/scrapbook'
import { getAllScrapAnnotations, getScrapStates } from '../utils/scrapStates'
import TweetEmbed from './TweetEmbed.vue'
import { getWebSourceLabel } from '../utils/webSource'
import EditCropModal from './EditCropModal.vue'

const props = defineProps<{
  sourceId: string
  highlightScrapId?: string | null
  fromGame?: boolean
}>()

const emit = defineEmits<{
  back: []
  openScrap: [scrapId: string]
  cropFromSource: [sourceId: string]
}>()

const {
  bundle,
  sourceMap,
  gameMap,
  themeMap,
  canEdit,
  saving,
  updateSource,
  getSourceImageUrl,
  getScrapImageUrl,
  pixelatedMode,
} = useScrapbookStore()

const source = computed(() => sourceMap.value.get(props.sourceId))
const game = computed(() =>
  source.value?.gameId ? gameMap.value.get(source.value.gameId) : undefined
)
const sourceImageUrl = computed(() =>
  source.value ? getSourceImageUrl(source.value) : null
)

const childScraps = computed(() =>
  bundle.value.scraps.filter(
    (s) =>
      s.sourceId === props.sourceId ||
      getScrapStates(s).some((st) => st.sourceId === props.sourceId)
  )
)

// View mode controls
const showCropHighlights = ref(true)
const showAnnotationOverlay = ref(false)
const zoomScale = ref<'fit' | 1 | 2>('fit')
const activeOverlayPinId = ref<string | null>(null)
const hoveredOverlayPinId = ref<string | null>(null)

interface SourceCropBox {
  key: string
  scrap: ScrapItem
  state: ScrapStateItem
  rect: CropRect
  label: string
}

const cropBoxes = computed<SourceCropBox[]>(() => {
  const list: SourceCropBox[] = []
  for (const scrap of childScraps.value) {
    const states = getScrapStates(scrap)
    for (const st of states) {
      const stSourceId = st.sourceId ?? scrap.sourceId
      if (stSourceId !== props.sourceId || !st.crop.rectInSource) continue
      list.push({
        key: `${scrap.id}:${st.id}`,
        scrap,
        state: st,
        rect: st.crop.rectInSource,
        label: states.length > 1 ? `${scrap.title} [${st.label}]` : scrap.title,
      })
    }
  }
  return list
})

const editingCrop = ref<SourceCropBox | null>(null)

interface OverlaidPin {
  key: string
  index: number
  sx: number // 0..1 in source image
  sy: number // 0..1 in source image
  scrap: ScrapItem
  state: ScrapStateItem
  annotation: AnnotationItem
  isHighlightedScrap: boolean
}

const overlaidPins = computed<OverlaidPin[]>(() => {
  const raw: Omit<OverlaidPin, 'index'>[] = []
  for (const box of cropBoxes.value) {
    for (const ann of box.state.annotations) {
      const sx = Math.max(0.005, Math.min(0.995, box.rect.x + ann.x * box.rect.w))
      const sy = Math.max(0.005, Math.min(0.995, box.rect.y + ann.y * box.rect.h))
      raw.push({
        key: `${box.key}:${ann.id}`,
        sx,
        sy,
        scrap: box.scrap,
        state: box.state,
        annotation: ann,
        isHighlightedScrap: box.scrap.id === props.highlightScrapId,
      })
    }
  }
  raw.sort((a, b) => a.sy - b.sy || a.sx - b.sx)
  return raw.map((item, idx) => ({ ...item, index: idx + 1 }))
})

const imageStyle = computed(() => {
  if (zoomScale.value === 'fit') {
    return {
      maxWidth: '100%',
      maxHeight: '72vh',
      width: 'auto',
      height: 'auto',
    }
  }
  const w = source.value?.image?.width
  const h = source.value?.image?.height
  if (!w || !h) {
    return { maxWidth: '100%', height: 'auto' }
  }
  return {
    width: `${w * zoomScale.value}px`,
    height: `${h * zoomScale.value}px`,
    maxWidth: 'none',
    maxHeight: 'none',
  }
})

const editing = ref(false)
const copiedField = ref<string | null>(null)
const draft = ref<SourceItem | null>(null)

watch(
  source,
  (val) => {
    if (val) {
      draft.value = JSON.parse(JSON.stringify(val)) as SourceItem
    }
  },
  { immediate: true }
)

const kindLabels: Record<SourceKind, string> = {
  screenshot: 'ゲームスクショ',
  tweet: 'Tweet (X)',
  video: '録画 / 動画',
  web: 'Web記事 / 参考ページ',
  other: 'その他',
}

async function copyText(key: string, text: string) {
  try {
    await navigator.clipboard.writeText(text)
    copiedField.value = key
    setTimeout(() => {
      copiedField.value = null
    }, 1500)
  } catch {
    // ignore clipboard permission errors
  }
}

async function saveEdits() {
  if (!draft.value || !canEdit.value) return
  await updateSource(draft.value)
  editing.value = false
}

function onKeyDown(e: KeyboardEvent) {
  const tag = (e.target as HTMLElement | null)?.tagName
  if (e.key === 'Escape' && editingCrop.value) {
    if (!saving.value) editingCrop.value = null
    return
  }
  if (e.key === 'Escape' && !editing.value && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
    emit('back')
  }
}

onMounted(() => window.addEventListener('keydown', onKeyDown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeyDown))
</script>

<template>
  <main v-if="source && draft" class="mx-auto w-full max-w-[1680px] px-4 py-4 sm:px-6 space-y-5">
    <div class="overflow-hidden rounded-2xl border border-[#252c3d] bg-[#121620] shadow-xl">
      <!-- Page Top Bar -->
      <div
        class="flex flex-wrap items-center justify-between gap-3 border-b border-[#232938] bg-[#151a25] px-4 py-3 sm:px-6"
      >
        <div class="flex flex-wrap items-center gap-2.5 min-w-0">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg border border-[#2c3448] bg-[#1a202d] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-indigo-400/50 hover:bg-[#232b3b] hover:text-white"
            @click="emit('back')"
          >
            <ArrowLeft class="h-3.5 w-3.5" />
            <span>{{ fromGame ? 'ゲームの画面一覧へ戻る' : '一覧へ戻る' }}</span>
          </button>

          <span
            class="inline-flex items-center gap-1 rounded-md border border-indigo-500/40 bg-indigo-500/15 px-2 py-0.5 text-[11px] font-semibold text-indigo-200"
          >
            <ImageIcon v-if="source.kind === 'screenshot'" class="h-3 w-3" />
            <MessageSquareQuote v-else-if="source.kind === 'tweet'" class="h-3 w-3" />
            <Film v-else-if="source.kind === 'video'" class="h-3 w-3" />
            <Globe v-else class="h-3 w-3" />
            {{ kindLabels[source.kind] }}
          </span>

          <h2 class="truncate text-base font-bold text-slate-100">
            {{ source.title }}
          </h2>

          <span
            v-if="source.image"
            class="rounded bg-[#1e2434] px-2 py-0.5 text-[11px] text-slate-400"
          >
            {{ source.image.width }} × {{ source.image.height }} px
          </span>
        </div>

        <div class="flex items-center gap-2">
          <button
            v-for="box in cropBoxes.filter((item) => item.scrap.id === highlightScrapId)"
            v-show="canEdit && !!sourceImageUrl"
            :key="box.key"
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg border border-pink-400/40 bg-pink-500/10 px-3 py-1.5 text-xs font-semibold text-pink-200 hover:bg-pink-500/20"
            @click="editingCrop = box"
          >
            <Scissors class="h-3.5 w-3.5" />
            {{ getScrapStates(box.scrap).length > 1 ? `${box.state.label}の範囲を編集` : 'この切り抜きの範囲を編集' }}
          </button>
          <button
            v-if="canEdit && sourceImageUrl"
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/25"
            @click="emit('cropFromSource', source.id)"
          >
            <Scissors class="h-3.5 w-3.5" />
            <span>このSourceから別の箇所を切り抜く</span>
          </button>

          <button
            v-if="canEdit && !editing"
            type="button"
            class="rounded-lg border border-[#2c3448] bg-[#1a202d] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-[#232b3b]"
            @click="editing = true"
          >
            出典情報を編集
          </button>
        </div>
      </div>

      <!-- Image Display Mode Toolbar -->
      <div
        v-if="sourceImageUrl"
        class="flex flex-wrap items-center justify-between gap-3 border-b border-[#202636] bg-[#11151e] px-4 py-2.5 sm:px-6"
      >
        <div class="flex flex-wrap items-center gap-2">
          <!-- Toggle Crop Highlights -->
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition"
            :class="
              showCropHighlights
                ? 'border-indigo-400/50 bg-indigo-500/20 text-indigo-200'
                : 'border-[#2a3245] bg-[#171c28] text-slate-300 hover:text-white'
            "
            title="切り抜き枠のハイライト表示を切り替え（OFFで元の色をそのまま確認できます）"
            @click="showCropHighlights = !showCropHighlights"
          >
            <Eye v-if="showCropHighlights" class="h-3.5 w-3.5" />
            <EyeOff v-else class="h-3.5 w-3.5" />
            <span>切り抜きハイライト: {{ showCropHighlights ? 'ON' : 'OFF' }}</span>
          </button>

          <!-- Toggle Annotation Overlay -->
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition"
            :class="
              showAnnotationOverlay
                ? 'border-pink-400/50 bg-pink-500/20 text-pink-200'
                : 'border-[#2a3245] bg-[#171c28] text-slate-300 hover:text-white'
            "
            title="切り抜き側のメモ・ピンをSource画像の上に重ねて表示"
            @click="showAnnotationOverlay = !showAnnotationOverlay"
          >
            <MessageCircle class="h-3.5 w-3.5" />
            <span>切り抜きメモを重ねる ({{ overlaidPins.length }}件)</span>
          </button>
        </div>

        <!-- Zoom controls -->
        <div class="flex items-center gap-1 text-xs">
          <ZoomIn class="mr-1 h-3.5 w-3.5 text-slate-400" />
          <button
            v-for="scale in (['fit', 1, 2] as const)"
            :key="String(scale)"
            type="button"
            class="rounded-md px-2 py-1 text-[11px] font-medium transition"
            :class="
              zoomScale === scale
                ? 'bg-indigo-500/25 text-indigo-200 ring-1 ring-indigo-500/40'
                : 'bg-[#171c28] text-slate-400 hover:text-slate-200'
            "
            @click="zoomScale = scale"
          >
            {{ scale === 'fit' ? '全体表示' : `${scale}x` }}
          </button>
        </div>
      </div>

      <!-- Main Stage + Optional Overlay Memo Sidebar -->
      <div class="p-4 sm:p-6 space-y-6">
        <div
          v-if="sourceImageUrl"
          class="grid gap-4"
          :class="showAnnotationOverlay && overlaidPins.length > 0 ? 'lg:grid-cols-[1fr_360px]' : 'grid-cols-1'"
        >
          <!-- Image Canvas -->
          <div
            class="checker-stage relative flex items-center justify-center overflow-auto rounded-xl border border-[#262d3d] p-4"
          >
            <div class="relative inline-block shrink-0">
              <img
                :src="sourceImageUrl"
                :alt="source.title"
                :style="imageStyle"
                class="block rounded object-contain select-none"
                :class="{ pixelated: pixelatedMode }"
              />

              <!-- Highlight boxes for all scraps/states from this source -->
              <template v-if="showCropHighlights">
                <button
                  v-for="box in cropBoxes"
                  :key="box.key"
                  type="button"
                  class="group absolute transition"
                  :class="
                    box.scrap.id === highlightScrapId
                      ? 'border-2 border-pink-400 bg-pink-500/15 shadow-[0_0_0_2px_rgba(0,0,0,0.6)]'
                      : 'border border-indigo-400/75 bg-indigo-500/10 hover:border-pink-400 hover:bg-pink-500/15'
                  "
                  :style="{
                    left: `${box.rect.x * 100}%`,
                    top: `${box.rect.y * 100}%`,
                    width: `${box.rect.w * 100}%`,
                    height: `${box.rect.h * 100}%`,
                  }"
                  :title="`切り抜きを開く: ${box.label}`"
                  @click="emit('openScrap', box.scrap.id)"
                >
                  <span
                    class="pointer-events-none absolute -top-6 left-0 whitespace-nowrap rounded bg-[#0d1016]/90 px-1.5 py-0.5 text-[10px] font-medium text-slate-100 opacity-0 shadow group-hover:opacity-100"
                    :class="{ 'opacity-100 text-pink-200': box.scrap.id === highlightScrapId }"
                  >
                    {{ box.label }}
                  </span>
                </button>
              </template>

              <!-- Overlaid Annotation Pins mapped from crops -->
              <template v-if="showAnnotationOverlay">
                <button
                  v-for="pin in overlaidPins"
                  :key="pin.key"
                  type="button"
                  class="absolute -translate-x-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-full border-2 text-[11px] font-bold shadow-lg transition"
                  :class="
                    activeOverlayPinId === pin.key || hoveredOverlayPinId === pin.key
                      ? 'z-30 scale-125 border-white bg-pink-500 text-white'
                      : 'z-20 border-[#0d1016] bg-amber-400 text-[#0d1016] hover:scale-110'
                  "
                  :style="{
                    left: `${pin.sx * 100}%`,
                    top: `${pin.sy * 100}%`,
                  }"
                  @mouseenter="hoveredOverlayPinId = pin.key"
                  @mouseleave="hoveredOverlayPinId = null"
                  @click="activeOverlayPinId = pin.key"
                >
                  {{ pin.index }}
                </button>
              </template>
            </div>
          </div>

          <!-- Overlaid Memo List Panel -->
          <aside
            v-if="showAnnotationOverlay && overlaidPins.length > 0"
            class="flex max-h-[72vh] flex-col overflow-hidden rounded-xl border border-[#262d3d] bg-[#141925]"
          >
            <div class="border-b border-[#22293a] px-4 py-2.5">
              <h3 class="text-xs font-bold text-slate-200">
                重ねて表示中のメモ ({{ overlaidPins.length }}件)
              </h3>
              <p class="text-[11px] text-slate-400">
                ピン番号に対応した切り抜き側の分析メモです
              </p>
            </div>

            <div class="flex-1 space-y-2.5 overflow-y-auto p-3">
              <div
                v-for="pin in overlaidPins"
                :key="pin.key"
                class="rounded-xl border p-3 transition cursor-pointer"
                :class="
                  activeOverlayPinId === pin.key || hoveredOverlayPinId === pin.key
                    ? 'border-pink-400/70 bg-pink-500/10'
                    : 'border-[#242c3e] bg-[#181e2c] hover:border-indigo-400/50'
                "
                @mouseenter="hoveredOverlayPinId = pin.key"
                @mouseleave="hoveredOverlayPinId = null"
                @click="activeOverlayPinId = pin.key"
              >
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2 min-w-0">
                    <span
                      class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold"
                      :class="
                        activeOverlayPinId === pin.key || hoveredOverlayPinId === pin.key
                          ? 'bg-pink-500 text-white'
                          : 'bg-amber-400 text-[#0d1016]'
                      "
                    >
                      {{ pin.index }}
                    </span>
                    <span class="truncate text-[11px] font-semibold text-indigo-200">
                      {{ pin.scrap.title }}
                      <span v-if="getScrapStates(pin.scrap).length > 1" class="text-slate-400">
                        [{{ pin.state.label }}]
                      </span>
                    </span>
                  </div>
                  <button
                    type="button"
                    class="shrink-0 text-[10px] text-slate-400 hover:text-indigo-300"
                    @click.stop="emit('openScrap', pin.scrap.id)"
                  >
                    詳細 →
                  </button>
                </div>

                <p class="mt-2 text-xs leading-relaxed text-slate-200">
                  {{ pin.annotation.comment || '（コメント未記入）' }}
                </p>

                <div
                  v-if="pin.annotation.themeIds.length > 0"
                  class="mt-2 flex flex-wrap gap-1"
                >
                  <span
                    v-for="tid in pin.annotation.themeIds"
                    :key="tid"
                    class="rounded border border-[#2c3549] bg-[#121722] px-1.5 py-0.5 text-[10px] text-slate-300"
                  >
                    {{ themeMap.get(tid)?.name ?? tid }}
                  </span>
                </div>
              </div>
            </div>
          </aside>
        </div>

        <!-- X (Twitter) Embed Preview when tweetUrl is present -->
        <div v-if="source.origin.tweetUrl" class="space-y-2">
          <h3 class="text-xs font-semibold uppercase tracking-wider text-sky-300/90">
            X (Twitter) 埋め込みプレビュー
          </h3>
          <TweetEmbed :tweet-url="source.origin.tweetUrl" />
        </div>

        <!-- Edit Form or Read-only Metadata -->
        <div
          v-if="editing && canEdit"
          class="rounded-xl border border-[#2a3347] bg-[#161b26] p-4 space-y-4"
        >
          <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-400">
            出典 (Source) メタデータ編集
          </h3>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label class="mb-1 block text-xs text-slate-400">タイトル</label>
              <input
                v-model="draft.title"
                type="text"
                class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label class="mb-1 block text-xs text-slate-400">出典種別</label>
              <select
                v-model="draft.kind"
                class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-500"
              >
                <option value="screenshot">ゲームスクショ</option>
                <option value="tweet">Tweet (X)</option>
                <option value="video">録画 / 動画</option>
                <option value="web">Web記事 / ページ</option>
                <option value="other">その他</option>
              </select>
            </div>

            <div>
              <label class="mb-1 block text-xs text-slate-400">ゲーム</label>
              <select
                v-model="draft.gameId"
                class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-500"
              >
                <option :value="null">（指定なし）</option>
                <option v-for="g in bundle.games" :key="g.id" :value="g.id">
                  {{ g.title }}
                </option>
              </select>
            </div>

            <div>
              <label class="mb-1 block text-xs text-slate-400">Tweet URL (X)</label>
              <input
                v-model="draft.origin.tweetUrl"
                type="url"
                placeholder="https://x.com/..."
                class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label class="mb-1 block text-xs text-slate-400">ローカル動画 PATH</label>
              <input
                v-model="draft.origin.localVideoPath"
                type="text"
                placeholder="E:\Captures\game_recording.mp4"
                class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 font-mono text-xs text-slate-100 outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label class="mb-1 block text-xs text-slate-400">動画タイムスタンプ / Web URL</label>
              <div class="grid grid-cols-3 gap-2">
                <input
                  v-model="draft.origin.videoTimestamp"
                  type="text"
                  placeholder="01:23"
                  class="rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 text-xs text-slate-100 outline-none focus:border-indigo-500"
                />
                <input
                  v-model="draft.origin.webUrl"
                  type="url"
                  placeholder="https://..."
                  class="col-span-2 rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 text-xs text-slate-100 outline-none focus:border-indigo-500"
                />
              </div>
            </div>
            <div>
              <label class="mb-1 block text-xs text-slate-400">Web記事タイトル</label>
              <input v-model="draft.origin.webTitle" type="text" class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-500" />
            </div>
            <div>
              <label class="mb-1 block text-xs text-slate-400">Webサイト名</label>
              <input v-model="draft.origin.webSiteName" type="text" class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-500" />
            </div>
          </div>

          <div>
            <label class="mb-1 block text-xs text-slate-400">出典メモ</label>
            <textarea
              v-model="draft.note"
              rows="2"
              class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] p-2.5 text-xs text-slate-100 outline-none focus:border-indigo-500"
            />
          </div>

          <div class="flex justify-end gap-2">
            <button
              type="button"
              class="rounded-lg border border-[#2d3548] px-3 py-1.5 text-xs text-slate-300 hover:bg-[#222938]"
              @click="editing = false"
            >
              キャンセル
            </button>
            <button
              type="button"
              :disabled="saving"
              class="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-400"
              @click="saveEdits"
            >
              <Save class="h-3.5 w-3.5" />
              <span>保存</span>
            </button>
          </div>
        </div>

        <!-- Read-only Info Cards -->
        <div v-else class="grid grid-cols-1 gap-3 md:grid-cols-2">
          <!-- Game -->
          <div
            v-if="game"
            class="flex items-center justify-between rounded-xl border border-[#242b3c] bg-[#161b26] p-3.5"
          >
            <div class="min-w-0">
              <div class="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Gamepad2 class="h-3.5 w-3.5 text-indigo-400" />
                <span>ゲームタイトル</span>
              </div>
              <p class="mt-1 truncate text-sm font-semibold text-slate-100">{{ game.title }}</p>
            </div>
            <a
              v-if="game.url"
              :href="game.url"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1 rounded-lg border border-[#2d3548] bg-[#1c2333] px-2.5 py-1.5 text-xs text-indigo-300 hover:border-indigo-400/50"
            >
              <span>ストア等</span>
              <ExternalLink class="h-3 w-3" />
            </a>
          </div>

          <!-- Tweet URL -->
          <div
            v-if="source.origin.tweetUrl"
            class="flex items-center justify-between gap-3 rounded-xl border border-[#242b3c] bg-[#161b26] p-3.5"
          >
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5 text-[11px] text-slate-400">
                <MessageSquareQuote class="h-3.5 w-3.5 text-sky-400" />
                <span>出典 Tweet (X)</span>
              </div>
              <p class="mt-1 truncate text-xs text-sky-300">{{ source.origin.tweetUrl }}</p>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                class="rounded-lg border border-[#2d3548] bg-[#1c2333] p-1.5 text-slate-300 hover:text-white"
                title="URLをコピー"
                @click="copyText('tweet', source.origin.tweetUrl!)"
              >
                <Check v-if="copiedField === 'tweet'" class="h-3.5 w-3.5 text-emerald-400" />
                <Copy v-else class="h-3.5 w-3.5" />
              </button>
              <a
                :href="source.origin.tweetUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/15 px-2.5 py-1.5 text-xs font-medium text-sky-200 hover:bg-sky-500/25"
              >
                <span>開く</span>
                <ExternalLink class="h-3 w-3" />
              </a>
            </div>
          </div>

          <!-- Local Video Path -->
          <div
            v-if="source.origin.localVideoPath"
            class="flex items-center justify-between gap-3 rounded-xl border border-[#242b3c] bg-[#161b26] p-3.5"
          >
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Film class="h-3.5 w-3.5 text-amber-400" />
                <span>ローカル動画 PATH</span>
                <span
                  v-if="source.origin.videoTimestamp"
                  class="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300"
                >
                  {{ source.origin.videoTimestamp }}
                </span>
              </div>
              <p class="mt-1 truncate font-mono text-xs text-slate-200">
                {{ source.origin.localVideoPath }}
              </p>
            </div>
            <button
              type="button"
              class="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#2d3548] bg-[#1c2333] px-2.5 py-1.5 text-xs text-slate-200 hover:border-amber-400/50"
              @click="copyText('video', source.origin.localVideoPath!)"
            >
              <Check v-if="copiedField === 'video'" class="h-3.5 w-3.5 text-emerald-400" />
              <Copy v-else class="h-3.5 w-3.5" />
              <span>{{ copiedField === 'video' ? 'コピー済み' : 'パスをコピー' }}</span>
            </button>
          </div>

          <!-- Web URL -->
          <div
            v-if="source.origin.webUrl"
            class="flex items-center justify-between gap-3 rounded-xl border border-[#242b3c] bg-[#161b26] p-3.5"
          >
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Globe class="h-3.5 w-3.5 text-emerald-400" />
                <span>Web出典 URL</span>
              </div>
              <p v-if="getWebSourceLabel(source.origin)" class="mt-1 text-sm font-medium text-slate-200">{{ getWebSourceLabel(source.origin) }}</p>
              <p class="mt-1 break-all text-xs text-slate-400">{{ source.origin.webUrl }}</p>
            </div>
            <a
              :href="source.origin.webUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#2d3548] bg-[#1c2333] px-2.5 py-1.5 text-xs text-emerald-300"
            >
              <span>開く</span>
              <ExternalLink class="h-3 w-3" />
            </a>
          </div>
        </div>

        <p
          v-if="source.note && !editing"
          class="rounded-xl border border-[#242b3c] bg-[#151a24] p-3.5 text-xs leading-relaxed text-slate-300"
        >
          {{ source.note }}
        </p>

        <!-- Derived Scraps -->
        <div>
          <h3 class="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
            このSourceから作成された切り抜き ({{ childScraps.length }}件)
          </h3>
          <div v-if="canEdit && sourceImageUrl && cropBoxes.length" class="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-[#30394d] bg-[#161b26] p-3">
            <span class="mr-1 text-xs text-slate-400">範囲を編集：</span>
            <button v-for="box in cropBoxes" :key="box.key" type="button" class="rounded-lg border px-2.5 py-1.5 text-xs transition hover:border-indigo-400 hover:text-white" :class="box.scrap.id === highlightScrapId ? 'border-pink-400/60 text-pink-200' : 'border-[#394256] text-slate-300'" @click="editingCrop = box">
              {{ box.label }}
            </button>
          </div>
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            <button
              v-for="item in childScraps"
              :key="item.id"
              type="button"
              class="flex flex-col overflow-hidden rounded-xl border text-left transition"
              :class="
                item.id === highlightScrapId
                  ? 'border-pink-500/60 bg-[#1c2231]'
                  : 'border-[#242b3c] bg-[#161b26] hover:border-indigo-500/50'
              "
              @click="emit('openScrap', item.id)"
            >
              <div class="checker-stage flex h-24 items-center justify-center p-2">
                <img
                  :src="getScrapImageUrl(item, getScrapStates(item)[0])"
                  :alt="item.title"
                  class="max-h-full max-w-full object-contain"
                  :class="{ pixelated: pixelatedMode }"
                />
              </div>
              <div class="p-2.5">
                <p class="truncate text-xs font-medium text-slate-200">{{ item.title }}</p>
                <p class="mt-0.5 text-[10px] text-slate-400">
                  メモ {{ getAllScrapAnnotations(item).length }}件
                  <span v-if="getScrapStates(item).length > 1" class="ml-1 text-indigo-300">
                    ({{ getScrapStates(item).length }}状態)
                  </span>
                </p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
    <EditCropModal v-if="editingCrop && sourceImageUrl" :scrap="editingCrop.scrap" :state="editingCrop.state" :image-url="sourceImageUrl" @close="editingCrop = null" @saved="editingCrop = null" />
  </main>
</template>
