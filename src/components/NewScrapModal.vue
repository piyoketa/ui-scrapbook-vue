<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ClipboardPaste, ImagePlus, Maximize2, Plus, Scissors, Upload, X } from 'lucide-vue-next'
import { useScrapbookStore } from '../stores/useScrapbookStore'
import type { CropRect, GameItem, ScrapItem, SourceItem, SourceKind } from '../types/scrapbook'
import { createSlugId, cropImageDataUrl, fileToDataUrl, loadImageElement } from '../utils/image'

const props = defineProps<{
  initialSourceId?: string | null
}>()

const emit = defineEmits<{
  close: []
  created: [scrapId: string]
}>()

const {
  bundle,
  saving,
  createSource,
  createScrap,
  saveGames,
  getSourceImageUrl,
  pixelatedMode,
} = useScrapbookStore()

const sourceMode = ref<'new' | 'existing'>(props.initialSourceId ? 'existing' : 'new')
const selectedExistingSourceId = ref<string>(props.initialSourceId ?? '')

// New source image state
const newImageDataUrl = ref<string>('')
const newImageDims = ref<{ width: number; height: number }>({ width: 0, height: 0 })

// Form fields
const scrapTitle = ref('')
const sourceTitle = ref('')
const sourceKind = ref<SourceKind>('screenshot')
const selectedGameId = ref<string>('')
const tweetUrl = ref('')
const localVideoPath = ref('')
const videoTimestamp = ref('')
const webUrl = ref('')
const webTitle = ref('')
const webSiteName = ref('')
const sourceNote = ref('')

// Inline quick game creation
const addingGame = ref(false)
const newGameTitle = ref('')
const newGameUrl = ref('')

// Crop state
const cropImgRef = ref<HTMLImageElement | null>(null)
const cropRect = ref<CropRect>({ x: 0.25, y: 0.25, w: 0.5, h: 0.5 })
const dragStart = ref<{ x: number; y: number } | null>(null)
const cropPreviewUrl = ref<string>('')
const cropPreviewDims = ref<{ width: number; height: number }>({ width: 0, height: 0 })
const errorMsg = ref<string | null>(null)

const existingImageSources = computed(() =>
  bundle.value.sources.filter((s) => Boolean(s.image?.file))
)

const activeImageSrc = computed(() => {
  if (sourceMode.value === 'existing') {
    const src = bundle.value.sources.find((s) => s.id === selectedExistingSourceId.value)
    return src ? getSourceImageUrl(src) ?? '' : ''
  }
  return newImageDataUrl.value
})

watch(
  () => [activeImageSrc.value, cropRect.value],
  async () => {
    if (!activeImageSrc.value) {
      cropPreviewUrl.value = ''
      return
    }
    try {
      const res = await cropImageDataUrl(activeImageSrc.value, cropRect.value)
      cropPreviewUrl.value = res.dataUrl
      cropPreviewDims.value = { width: res.width, height: res.height }
    } catch {
      cropPreviewUrl.value = ''
    }
  },
  { deep: true, immediate: true }
)

async function handleImageBlob(blob: Blob, defaultName?: string) {
  errorMsg.value = null
  const dataUrl = await fileToDataUrl(blob)
  const img = await loadImageElement(dataUrl)
  newImageDataUrl.value = dataUrl
  newImageDims.value = { width: img.naturalWidth, height: img.naturalHeight }
  sourceMode.value = 'new'
  cropRect.value = { x: 0.2, y: 0.2, w: 0.6, h: 0.6 }
  if (!sourceTitle.value && defaultName) {
    sourceTitle.value = defaultName.replace(/\.[^.]+$/, '')
  }
}

async function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) {
    await handleImageBlob(file, file.name)
  }
}

async function onDrop(e: DragEvent) {
  e.preventDefault()
  const file = e.dataTransfer?.files?.[0]
  if (file && file.type.startsWith('image/')) {
    await handleImageBlob(file, file.name)
  }
}

async function onPaste(e: ClipboardEvent) {
  const items = e.clipboardData?.items
  if (!items) return
  for (const item of items) {
    if (item.type.startsWith('image/')) {
      const file = item.getAsFile()
      if (file) {
        await handleImageBlob(file, 'pasted-screenshot')
        break
      }
    }
  }
}

onMounted(() => window.addEventListener('paste', onPaste))
onBeforeUnmount(() => {
  window.removeEventListener('paste', onPaste)
  window.removeEventListener('pointermove', onCropPointerMove)
  window.removeEventListener('pointerup', onCropPointerUp)
})

function getNormalizedPointer(e: PointerEvent): { x: number; y: number } | null {
  const img = cropImgRef.value
  if (!img) return null
  const rect = img.getBoundingClientRect()
  if (rect.width === 0 || rect.height === 0) return null
  return {
    x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
    y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
  }
}

function onCropPointerDown(e: PointerEvent) {
  const pt = getNormalizedPointer(e)
  if (!pt) return
  dragStart.value = pt
  cropRect.value = { x: pt.x, y: pt.y, w: 0.02, h: 0.02 }
  window.addEventListener('pointermove', onCropPointerMove)
  window.addEventListener('pointerup', onCropPointerUp)
}

function onCropPointerMove(e: PointerEvent) {
  if (!dragStart.value) return
  const pt = getNormalizedPointer(e)
  if (!pt) return
  const x = Math.min(dragStart.value.x, pt.x)
  const y = Math.min(dragStart.value.y, pt.y)
  const w = Math.max(0.02, Math.abs(pt.x - dragStart.value.x))
  const h = Math.max(0.02, Math.abs(pt.y - dragStart.value.y))
  cropRect.value = {
    x: Number(x.toFixed(4)),
    y: Number(y.toFixed(4)),
    w: Number(Math.min(1 - x, w).toFixed(4)),
    h: Number(Math.min(1 - y, h).toFixed(4)),
  }
}

function onCropPointerUp() {
  dragStart.value = null
  window.removeEventListener('pointermove', onCropPointerMove)
  window.removeEventListener('pointerup', onCropPointerUp)
}

function selectFullImage() {
  cropRect.value = { x: 0, y: 0, w: 1, h: 1 }
}

async function addQuickGame() {
  const title = newGameTitle.value.trim()
  if (!title) return
  const id = createSlugId(title)
  const nextGames: GameItem[] = [
    ...bundle.value.games,
    { id, title, url: newGameUrl.value.trim() || undefined },
  ]
  await saveGames(nextGames)
  selectedGameId.value = id
  newGameTitle.value = ''
  newGameUrl.value = ''
  addingGame.value = false
}

async function handleSubmit() {
  errorMsg.value = null
  if (!activeImageSrc.value) {
    errorMsg.value = '画像を選択・貼り付けするか、既存のSourceを選んでください。'
    return
  }
  const title = scrapTitle.value.trim()
  if (!title) {
    errorMsg.value = '切り抜き（スクラップ）のタイトルを入力してください。'
    return
  }

  try {
    const cropped = await cropImageDataUrl(activeImageSrc.value, cropRect.value)
    const now = new Date().toISOString()
    let usedSourceId = selectedExistingSourceId.value

    if (sourceMode.value === 'new') {
      const srcId = createSlugId(sourceTitle.value || title)
      const newSource: SourceItem = {
        id: srcId,
        kind: sourceKind.value,
        title: sourceTitle.value.trim() || `${title}（元画面）`,
        gameId: selectedGameId.value || null,
        image: {
          file: 'image.png',
          width: newImageDims.value.width,
          height: newImageDims.value.height,
        },
        origin: {
          tweetUrl: tweetUrl.value.trim() || undefined,
          localVideoPath: localVideoPath.value.trim() || undefined,
          videoTimestamp: videoTimestamp.value.trim() || undefined,
          webUrl: webUrl.value.trim() || undefined,
          webTitle: webTitle.value.trim() || undefined,
          webSiteName: webSiteName.value.trim() || undefined,
        },
        note: sourceNote.value.trim() || undefined,
        capturedAt: now,
        updatedAt: now,
      }
      const createdSrc = await createSource(newSource, newImageDataUrl.value)
      usedSourceId = createdSrc.id
    }

    const scrapId = createSlugId(title)
    const newScrap: ScrapItem = {
      id: scrapId,
      title,
      sourceId: usedSourceId,
      crop: {
        file: 'crop.png',
        width: cropped.width,
        height: cropped.height,
        rectInSource: cropRect.value,
      },
      annotations: [],
      createdAt: now,
      updatedAt: now,
    }
    const created = await createScrap(newScrap, cropped.dataUrl)
    emit('created', created.id)
  } catch (err) {
    errorMsg.value = err instanceof Error ? err.message : '保存に失敗しました'
  }
}
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5 backdrop-blur-sm"
    @click.self="emit('close')"
  >
    <div
      class="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#2a3245] bg-[#121620] shadow-2xl"
    >
      <!-- Header -->
      <div class="flex items-center justify-between border-b border-[#232938] bg-[#151a25] px-5 py-3.5">
        <div class="flex items-center gap-2">
          <Scissors class="h-4 w-4 text-indigo-400" />
          <h2 class="text-base font-bold text-slate-100">新しいUIスクラップを作成</h2>
        </div>
        <button
          type="button"
          class="rounded-lg border border-[#2c3448] bg-[#1a202d] p-2 text-slate-300 hover:text-white"
          @click="emit('close')"
        >
          <X class="h-4 w-4" />
        </button>
      </div>

      <!-- Body -->
      <div class="flex-1 overflow-y-auto p-5 space-y-5">
        <!-- Source Selection Tabs -->
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            class="rounded-lg border px-3 py-1.5 text-xs font-semibold transition"
            :class="
              sourceMode === 'new'
                ? 'border-indigo-500/60 bg-indigo-500/20 text-indigo-200'
                : 'border-[#272e3f] bg-[#161b26] text-slate-400 hover:text-slate-200'
            "
            @click="sourceMode = 'new'"
          >
            新しい画像を取り込む (D&D / Ctrl+V)
          </button>
          <button
            type="button"
            class="rounded-lg border px-3 py-1.5 text-xs font-semibold transition"
            :class="
              sourceMode === 'existing'
                ? 'border-indigo-500/60 bg-indigo-500/20 text-indigo-200'
                : 'border-[#272e3f] bg-[#161b26] text-slate-400 hover:text-slate-200'
            "
            :disabled="existingImageSources.length === 0"
            @click="sourceMode = 'existing'"
          >
            既存のSourceから切り抜く ({{ existingImageSources.length }})
          </button>
        </div>

        <!-- Existing Source Picker -->
        <div v-if="sourceMode === 'existing'" class="space-y-2">
          <label class="block text-xs text-slate-400">元となるSourceを選択</label>
          <select
            v-model="selectedExistingSourceId"
            class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-500"
          >
            <option value="" disabled>Sourceを選択してください...</option>
            <option v-for="src in existingImageSources" :key="src.id" :value="src.id">
              {{ src.title }} ({{ src.image?.width }}×{{ src.image?.height }})
            </option>
          </select>
        </div>

        <!-- Dropzone for New Image -->
        <div
          v-if="sourceMode === 'new' && !activeImageSrc"
          class="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#2e364a] bg-[#151a24] p-10 text-center transition hover:border-indigo-500/50"
          @dragover.prevent
          @drop="onDrop"
        >
          <ImagePlus class="h-10 w-10 text-indigo-400" />
          <p class="mt-3 text-sm font-semibold text-slate-200">
            スクショ画像をここにドラッグ＆ドロップ
          </p>
          <p class="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
            <ClipboardPaste class="h-3.5 w-3.5" />
            または <kbd class="rounded bg-[#222938] px-1.5 py-0.5 text-[11px]">Ctrl + V</kbd> でクリップボードから直接貼り付け
          </p>
          <label
            class="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-500 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-400"
          >
            <Upload class="h-3.5 w-3.5" />
            <span>ファイルを選択</span>
            <input type="file" accept="image/*" class="hidden" @change="onFileChange" />
          </label>
        </div>

        <!-- Cropper Stage -->
        <div v-if="activeImageSrc" class="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div class="space-y-2">
            <div class="flex items-center justify-between text-xs text-slate-400">
              <span>画像上をドラッグして切り抜く範囲を選択</span>
              <div class="flex items-center gap-2">
                <button
                  type="button"
                  class="inline-flex items-center gap-1 rounded border border-[#2c3448] bg-[#171c27] px-2 py-1 text-[11px] text-slate-300 hover:text-white"
                  @click="selectFullImage"
                >
                  <Maximize2 class="h-3 w-3" />
                  全体を選択
                </button>
                <label
                  v-if="sourceMode === 'new'"
                  class="cursor-pointer rounded border border-[#2c3448] bg-[#171c27] px-2 py-1 text-[11px] text-slate-300 hover:text-white"
                >
                  画像変更
                  <input type="file" accept="image/*" class="hidden" @change="onFileChange" />
                </label>
              </div>
            </div>

            <div
              class="checker-stage relative flex justify-center overflow-hidden rounded-xl border border-[#272e3f] p-3 select-none"
            >
              <div class="relative inline-block">
                <img
                  ref="cropImgRef"
                  :src="activeImageSrc"
                  alt="Crop source"
                  class="max-h-[46vh] w-auto cursor-crosshair rounded"
                  :class="{ pixelated: pixelatedMode }"
                  draggable="false"
                  @pointerdown="onCropPointerDown"
                />
                <!-- Dimmed overlay + clear selection box -->
                <div
                  class="pointer-events-none absolute border-2 border-pink-400 bg-pink-500/10 shadow-[0_0_0_9999px_rgba(9,11,16,0.55)]"
                  :style="{
                    left: `${cropRect.x * 100}%`,
                    top: `${cropRect.y * 100}%`,
                    width: `${cropRect.w * 100}%`,
                    height: `${cropRect.h * 100}%`,
                  }"
                />
              </div>
            </div>
          </div>

          <!-- Crop Preview -->
          <div class="flex flex-col rounded-xl border border-[#262d3d] bg-[#161b26] p-4">
            <div class="mb-2 flex items-center justify-between text-xs">
              <span class="font-semibold text-slate-300">切り抜きプレビュー</span>
              <span class="font-mono text-[11px] text-slate-400">
                {{ cropPreviewDims.width }} × {{ cropPreviewDims.height }} px
              </span>
            </div>
            <div class="checker-stage flex flex-1 min-h-[160px] items-center justify-center rounded-lg border border-[#232938] p-3">
              <img
                v-if="cropPreviewUrl"
                :src="cropPreviewUrl"
                alt="Preview"
                class="max-h-44 max-w-full object-contain"
                :class="{ pixelated: pixelatedMode }"
              />
            </div>
          </div>
        </div>

        <!-- Metadata Form -->
        <div class="rounded-xl border border-[#262d3d] bg-[#161b26] p-4 space-y-4">
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div class="sm:col-span-2">
              <label class="mb-1 block text-xs font-semibold text-slate-300">
                切り抜き（スクラップ）のタイトル <span class="text-rose-400">*</span>
              </label>
              <input
                v-model="scrapTitle"
                type="text"
                placeholder="例：やりなおすボタンの立体感と枠線"
                class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-500"
              />
            </div>

            <template v-if="sourceMode === 'new'">
              <div>
                <label class="mb-1 block text-xs text-slate-400">出典 (Source) のタイトル</label>
                <input
                  v-model="sourceTitle"
                  type="text"
                  placeholder="例：リーサルダンジョン 戦闘終了画面"
                  class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label class="mb-1 block text-xs text-slate-400">出典種別</label>
                <select
                  v-model="sourceKind"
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
                <div class="mb-1 flex items-center justify-between">
                  <label class="text-xs text-slate-400">ゲームタイトル</label>
                  <button
                    type="button"
                    class="inline-flex items-center gap-0.5 text-[11px] text-indigo-300 hover:text-indigo-200"
                    @click="addingGame = !addingGame"
                  >
                    <Plus class="h-3 w-3" />
                    新しいゲームを登録
                  </button>
                </div>
                <select
                  v-model="selectedGameId"
                  class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-500"
                >
                  <option value="">（指定なし）</option>
                  <option v-for="g in bundle.games" :key="g.id" :value="g.id">
                    {{ g.title }}
                  </option>
                </select>

                <div
                  v-if="addingGame"
                  class="mt-2 space-y-2 rounded-lg border border-indigo-500/30 bg-[#10141d] p-2.5"
                >
                  <input
                    v-model="newGameTitle"
                    type="text"
                    placeholder="ゲーム名 (例: リーサルダンジョン)"
                    class="w-full rounded border border-[#2d3548] bg-[#0c0f16] px-2.5 py-1.5 text-xs text-slate-100 outline-none"
                  />
                  <input
                    v-model="newGameUrl"
                    type="url"
                    placeholder="Steam / 公式サイトURL (任意)"
                    class="w-full rounded border border-[#2d3548] bg-[#0c0f16] px-2.5 py-1.5 text-xs text-slate-100 outline-none"
                  />
                  <div class="flex justify-end gap-1.5">
                    <button
                      type="button"
                      class="rounded px-2 py-1 text-[11px] text-slate-400"
                      @click="addingGame = false"
                    >
                      キャンセル
                    </button>
                    <button
                      type="button"
                      class="rounded bg-indigo-500 px-2.5 py-1 text-[11px] font-semibold text-white"
                      @click="addQuickGame"
                    >
                      ゲーム追加
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label class="mb-1 block text-xs text-slate-400">出典 Tweet URL (X)</label>
                <input
                  v-model="tweetUrl"
                  type="url"
                  placeholder="https://x.com/..."
                  class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label class="mb-1 block text-xs text-slate-400">ローカル動画 PATH (任意)</label>
                <input
                  v-model="localVideoPath"
                  type="text"
                  placeholder="E:\Captures\lethal_dungeon.mp4"
                  class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 font-mono text-xs text-slate-100 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label class="mb-1 block text-xs text-slate-400">動画タイムスタンプ / Web URL (任意)</label>
                <div class="grid grid-cols-3 gap-2">
                  <input
                    v-model="videoTimestamp"
                    type="text"
                    placeholder="01:23"
                    class="rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 text-xs text-slate-100 outline-none focus:border-indigo-500"
                  />
                  <input
                    v-model="webUrl"
                    type="url"
                    placeholder="https://..."
                    class="col-span-2 rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 text-xs text-slate-100 outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <div>
                <label class="mb-1 block text-xs text-slate-400">Web記事タイトル（任意）</label>
                <input v-model="webTitle" type="text" class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-500" />
              </div>
              <div>
                <label class="mb-1 block text-xs text-slate-400">Webサイト名（任意）</label>
                <input v-model="webSiteName" type="text" class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-500" />
              </div>
            </template>
          </div>
        </div>

        <p v-if="errorMsg" class="text-xs font-medium text-rose-400">
          {{ errorMsg }}
        </p>
      </div>

      <!-- Footer -->
      <div class="flex items-center justify-end gap-2 border-t border-[#232938] bg-[#151a25] px-5 py-3.5">
        <button
          type="button"
          class="rounded-lg border border-[#2c3448] px-4 py-2 text-xs font-medium text-slate-300 hover:bg-[#1e2433]"
          @click="emit('close')"
        >
          キャンセル
        </button>
        <button
          type="button"
          :disabled="saving || !activeImageSrc"
          class="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-400 disabled:opacity-40"
          @click="handleSubmit"
        >
          <Scissors class="h-3.5 w-3.5" />
          <span>{{ saving ? '保存中...' : '切り抜きを保存してメモを書く' }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
