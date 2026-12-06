<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Plus, ZoomIn } from 'lucide-vue-next'
import { useScrapbookStore } from '../stores/useScrapbookStore'
import type { AnnotationItem, ScrapItem, ScrapStateItem } from '../types/scrapbook'
import { getThemePathLabels } from '../utils/tree'
import CalloutMemoCard from './CalloutMemoCard.vue'

const props = defineProps<{
  scrap: ScrapItem
  state?: ScrapStateItem
  compact?: boolean
}>()

const emit = defineEmits<{
  updateAnnotations: [annotations: AnnotationItem[]]
}>()

const { bundle, themeMap, canEdit, pixelatedMode, getScrapImageUrl } = useScrapbookStore()

const stageRef = ref<HTMLElement | null>(null)
const imgRef = ref<HTMLImageElement | null>(null)
const cardEls = new Map<string, HTMLElement>()

const currentCrop = computed(() => props.state?.crop ?? props.scrap.crop)
const currentAnnotations = computed(() => props.state?.annotations ?? props.scrap.annotations)

const activeId = ref<string | null>(currentAnnotations.value[0]?.id ?? null)
const hoveredId = ref<string | null>(null)
const editingId = ref<string | null>(null)
const showAnnotations = ref(true)
const zoomScale = ref<'fit' | 1 | 2 | 3>('fit')

const draggingId = ref<string | null>(null)
let didDragMove = false

interface LeaderLine {
  id: string
  index: number
  path: string
  cardX: number
  cardY: number
  isActive: boolean
}

const leaderLines = ref<LeaderLine[]>([])

const sortedAll = computed(() =>
  [...currentAnnotations.value].sort((a, b) => a.y - b.y || a.x - b.x)
)

const indexById = computed(() => {
  const map = new Map<string, number>()
  sortedAll.value.forEach((ann, idx) => map.set(ann.id, idx + 1))
  return map
})

const leftAnnotations = computed(() => sortedAll.value.filter((a) => a.x < 0.5))
const rightAnnotations = computed(() => sortedAll.value.filter((a) => a.x >= 0.5))

const flatThemeOptions = computed(() =>
  bundle.value.themes
    .map((t) => ({
      id: t.id,
      label: getThemePathLabels(bundle.value.themes, t.id).join(' / '),
    }))
    .sort((a, b) => a.label.localeCompare(b.label, 'ja'))
)

const imageUrl = computed(() => getScrapImageUrl(props.scrap, props.state))

const imageStyle = computed(() => {
  if (zoomScale.value === 'fit') {
    return {
      maxWidth: '100%',
      maxHeight: '68vh',
      width: 'auto',
      height: 'auto',
    }
  }
  return {
    width: `${currentCrop.value.width * zoomScale.value}px`,
    height: `${currentCrop.value.height * zoomScale.value}px`,
    maxWidth: 'none',
    maxHeight: 'none',
  }
})

function setCardRef(id: string, el: unknown) {
  const dom =
    el && typeof el === 'object' && '$el' in el
      ? (el as { $el: unknown }).$el
      : el
  if (dom instanceof HTMLElement) {
    cardEls.set(id, dom)
  } else {
    cardEls.delete(id)
  }
}

function isHighlighted(id: string): boolean {
  return hoveredId.value === id || activeId.value === id || editingId.value === id
}

function updateLines() {
  const stage = stageRef.value
  const img = imgRef.value
  if (!stage || !img) {
    leaderLines.value = []
    return
  }

  const stageRect = stage.getBoundingClientRect()
  const imgRect = img.getBoundingClientRect()
  if (imgRect.width === 0 || imgRect.height === 0) return

  const lines: LeaderLine[] = []
  for (const ann of sortedAll.value) {
    const cardEl = cardEls.get(ann.id)
    if (!cardEl) continue
    const cardRect = cardEl.getBoundingClientRect()

    const pinX = imgRect.left - stageRect.left + ann.x * imgRect.width
    const pinY = imgRect.top - stageRect.top + ann.y * imgRect.height

    const isLeftSide = ann.x < 0.5
    const cardIsSideBySide = isLeftSide
      ? cardRect.right < imgRect.left + 8
      : cardRect.left > imgRect.right - 8

    let cardX: number
    let cardY: number
    let path: string

    if (cardIsSideBySide) {
      cardX = isLeftSide
        ? cardRect.right - stageRect.left
        : cardRect.left - stageRect.left
      cardY = Math.min(
        cardRect.bottom - stageRect.top - 16,
        Math.max(cardRect.top - stageRect.top + 16, cardRect.top - stageRect.top + 24)
      )
      const elbowX = isLeftSide ? cardX + 24 : cardX - 24
      path = `M ${pinX.toFixed(1)} ${pinY.toFixed(1)} L ${elbowX.toFixed(1)} ${cardY.toFixed(1)} L ${cardX.toFixed(1)} ${cardY.toFixed(1)}`
    } else {
      cardX = cardRect.left - stageRect.left + cardRect.width / 2
      cardY = cardRect.top - stageRect.top
      path = `M ${pinX.toFixed(1)} ${pinY.toFixed(1)} L ${cardX.toFixed(1)} ${cardY.toFixed(1)}`
    }

    lines.push({
      id: ann.id,
      index: indexById.value.get(ann.id) ?? 1,
      path,
      cardX,
      cardY,
      isActive: isHighlighted(ann.id),
    })
  }

  leaderLines.value = lines
}

function scheduleUpdateLines() {
  nextTick(() => requestAnimationFrame(updateLines))
}

let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  resizeObserver = new ResizeObserver(() => updateLines())
  if (stageRef.value) resizeObserver.observe(stageRef.value)
  if (imgRef.value) resizeObserver.observe(imgRef.value)
  window.addEventListener('resize', updateLines)
  scheduleUpdateLines()
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  window.removeEventListener('resize', updateLines)
  window.removeEventListener('pointermove', onWindowPointerMove)
  window.removeEventListener('pointerup', onWindowPointerUp)
})

watch(
  () => props.state?.id,
  () => {
    activeId.value = currentAnnotations.value[0]?.id ?? null
    editingId.value = null
    hoveredId.value = null
    scheduleUpdateLines()
  }
)

watch(
  () => [currentAnnotations.value, zoomScale.value, hoveredId.value, activeId.value, editingId.value],
  () => scheduleUpdateLines(),
  { deep: true }
)

function clamp01(val: number): number {
  return Math.max(0.01, Math.min(0.99, val))
}

function handleImageClick(e: MouseEvent) {
  if (!canEdit.value || !showAnnotations.value || didDragMove) return
  const img = imgRef.value
  if (!img) return
  const rect = img.getBoundingClientRect()
  if (rect.width === 0 || rect.height === 0) return

  const x = clamp01((e.clientX - rect.left) / rect.width)
  const y = clamp01((e.clientY - rect.top) / rect.height)

  const newAnn: AnnotationItem = {
    id: `ann-${Date.now().toString(36)}`,
    type: 'point',
    x: Number(x.toFixed(4)),
    y: Number(y.toFixed(4)),
    comment: '',
    themeIds: [],
    createdAt: new Date().toISOString(),
  }

  emit('updateAnnotations', [...currentAnnotations.value, newAnn])
  activeId.value = newAnn.id
  editingId.value = newAnn.id
}

function startPinDrag(annId: string, e: PointerEvent) {
  activeId.value = annId
  if (!canEdit.value) return
  e.stopPropagation()
  draggingId.value = annId
  didDragMove = false
  window.addEventListener('pointermove', onWindowPointerMove)
  window.addEventListener('pointerup', onWindowPointerUp)
}

function onWindowPointerMove(e: PointerEvent) {
  if (!draggingId.value || !imgRef.value) return
  const rect = imgRef.value.getBoundingClientRect()
  if (rect.width === 0 || rect.height === 0) return

  didDragMove = true
  const x = Number(clamp01((e.clientX - rect.left) / rect.width).toFixed(4))
  const y = Number(clamp01((e.clientY - rect.top) / rect.height).toFixed(4))

  emit(
    'updateAnnotations',
    currentAnnotations.value.map((ann) =>
      ann.id === draggingId.value ? { ...ann, x, y } : ann
    )
  )
}

function onWindowPointerUp() {
  draggingId.value = null
  window.removeEventListener('pointermove', onWindowPointerMove)
  window.removeEventListener('pointerup', onWindowPointerUp)
  setTimeout(() => {
    didDragMove = false
  }, 50)
}

function updateComment(annId: string, comment: string) {
  emit(
    'updateAnnotations',
    currentAnnotations.value.map((ann) =>
      ann.id === annId ? { ...ann, comment } : ann
    )
  )
}

function toggleAnnotationTheme(annId: string, themeId: string) {
  emit(
    'updateAnnotations',
    currentAnnotations.value.map((ann) => {
      if (ann.id !== annId) return ann
      const exists = ann.themeIds.includes(themeId)
      return {
        ...ann,
        themeIds: exists
          ? ann.themeIds.filter((id) => id !== themeId)
          : [...ann.themeIds, themeId],
      }
    })
  )
}

function removeAnnotation(annId: string) {
  const next = currentAnnotations.value.filter((ann) => ann.id !== annId)
  emit('updateAnnotations', next)
  if (activeId.value === annId) activeId.value = next[0]?.id ?? null
  if (editingId.value === annId) editingId.value = null
}
</script>

<template>
  <div class="flex flex-col">
    <!-- Toolbar -->
    <div
      class="flex flex-wrap items-center justify-between gap-2 border-b border-[#232938] bg-[#131722] px-4 py-2.5 text-xs"
    >
      <div class="flex items-center gap-2 text-slate-400">
        <span v-if="canEdit" class="inline-flex items-center gap-1.5 text-slate-500">
          <Plus class="h-3.5 w-3.5" />
          画像をクリックでピン追加・ドラッグで位置移動
        </span>
        <span v-else>
          ピンまたは外周のメモにカーソルを合わせると対応箇所がハイライトされます
        </span>
      </div>

      <div class="flex flex-col items-end gap-1">
      <div class="flex items-center gap-1.5">
        <button type="button" class="mr-2 rounded-md border border-[#272e3f] px-2 py-1 text-slate-300 hover:text-white" :aria-pressed="showAnnotations" @click="showAnnotations = !showAnnotations">{{ showAnnotations ? '線・ピンを非表示' : '線・ピンを表示' }}</button>
        <ZoomIn class="mr-1 h-3.5 w-3.5 text-slate-500" />
        <button
          v-for="opt in (['fit', 1, 2, 3] as const)"
          :key="String(opt)"
          type="button"
          class="rounded-md border px-2 py-1 text-[11px] font-medium transition"
          :class="
            zoomScale === opt
              ? 'border-indigo-500/50 bg-indigo-500/20 text-indigo-200'
              : 'border-[#272e3f] bg-[#171c27] text-slate-400 hover:text-slate-200'
          "
          @click="zoomScale = opt"
        >
          {{ opt === 'fit' ? '自動' : `${opt}x` }}
        </button>
      </div>
      <span class="text-[10px] text-slate-500">{{ currentCrop.width }} × {{ currentCrop.height }} px</span>
      </div>
    </div>

    <!-- Stage -->
    <div
      ref="stageRef"
      class="relative overflow-x-auto bg-[#0e1118] p-5 lg:p-8"
      :class="compact ? 'min-h-[260px]' : 'min-h-[460px]'"
    >
      <!-- SVG Leader Lines Overlay -->
      <svg v-if="showAnnotations" class="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible">
        <g v-for="line in leaderLines" :key="line.id">
          <path
            :d="line.path"
            fill="none"
            stroke="#090b10"
            :stroke-width="line.isActive ? 4.5 : 3"
            stroke-linecap="round"
            stroke-linejoin="round"
            opacity="0.8"
          />
          <path
            :d="line.path"
            fill="none"
            :stroke="line.isActive ? '#f472b6' : '#94a3b8'"
            :stroke-width="line.isActive ? 2.2 : 1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            :stroke-dasharray="line.isActive ? undefined : '4 3'"
            :opacity="line.isActive ? 1 : 0.75"
          />
          <circle
            :cx="line.cardX"
            :cy="line.cardY"
            :r="line.isActive ? 3.5 : 2.5"
            :fill="line.isActive ? '#f472b6' : '#94a3b8'"
          />
        </g>
      </svg>

      <!-- 3-Column Callout Layout (no z-index on wrapper so pins z-30 stay above SVG z-20 and image) -->
      <div
        class="relative grid w-full grid-cols-1 items-center gap-6 lg:grid-cols-[270px_minmax(0,1fr)_270px] xl:grid-cols-[310px_minmax(0,1fr)_310px] lg:gap-10"
      >
        <!-- Left Outer Memos -->
        <div class="relative z-10 order-2 flex flex-col justify-center gap-3.5 lg:order-1">
          <CalloutMemoCard
            v-for="ann in leftAnnotations"
            :key="ann.id"
            :ref="(el) => setCardRef(ann.id, el)"
            :annotation="ann"
            :index="indexById.get(ann.id) ?? 1"
            :is-highlighted="isHighlighted(ann.id)"
            :is-editing="editingId === ann.id"
            :can-edit="canEdit"
            :themes="bundle.themes"
            :theme-map="themeMap"
            :flat-theme-options="flatThemeOptions"
            @hover="(id) => (hoveredId = id)"
            @select="(id) => (activeId = id)"
            @toggle-edit="(id) => (editingId = editingId === id ? null : id)"
            @remove="removeAnnotation"
            @update-comment="updateComment"
            @toggle-theme="toggleAnnotationTheme"
          />
        </div>

        <!-- Center Pin Canvas -->
        <div class="order-1 flex flex-col items-center justify-center lg:order-2">
          <div
            class="checker-stage relative inline-flex max-w-full items-center justify-center overflow-auto rounded-2xl border border-[#283044] p-6 shadow-2xl shadow-black/60"
          >
            <div class="relative inline-block select-none">
              <img
                ref="imgRef"
                :src="imageUrl"
                :alt="scrap.title"
                :style="imageStyle"
                class="block rounded-sm shadow-lg"
                :class="[
                  { pixelated: pixelatedMode },
                  canEdit ? 'cursor-crosshair' : 'cursor-default',
                ]"
                draggable="false"
                @load="scheduleUpdateLines"
                @click="handleImageClick"
              />

              <button
                v-for="ann in (showAnnotations ? sortedAll : [])"
                :key="ann.id"
                type="button"
                class="group absolute z-30 flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-transparent focus:outline-none"
                :class="canEdit ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'"
                :style="{
                  left: `${ann.x * 100}%`,
                  top: `${ann.y * 100}%`,
                }"
                :aria-label="`ピン ${indexById.get(ann.id)}`"
                @mouseenter="hoveredId = ann.id"
                @mouseleave="hoveredId = null"
                @pointerdown="startPinDrag(ann.id, $event)"
                @click.stop="activeId = ann.id"
              >
                <span
                  class="block rounded-full transition-all duration-150"
                  :class="
                    isHighlighted(ann.id)
                      ? 'h-3 w-3 bg-pink-400/85 ring-2 ring-white/80 shadow-[0_0_8px_rgba(244,114,182,0.75)]'
                      : 'h-2.5 w-2.5 bg-pink-400/55 ring-1 ring-white/55 group-hover:scale-125 group-hover:bg-pink-400/80'
                  "
                />
              </button>
            </div>
          </div>

          <p v-if="currentAnnotations.length === 0" class="mt-4 text-xs text-slate-400">
            {{
              canEdit
                ? '画像内の気になる箇所をクリックするとピンが打たれ、外周にメモが表示されます'
                : 'この切り抜きにはまだメモがありません'
            }}
          </p>
        </div>

        <!-- Right Outer Memos -->
        <div class="relative z-10 order-3 flex flex-col justify-center gap-3.5">
          <CalloutMemoCard
            v-for="ann in rightAnnotations"
            :key="ann.id"
            :ref="(el) => setCardRef(ann.id, el)"
            :annotation="ann"
            :index="indexById.get(ann.id) ?? 1"
            :is-highlighted="isHighlighted(ann.id)"
            :is-editing="editingId === ann.id"
            :can-edit="canEdit"
            :themes="bundle.themes"
            :theme-map="themeMap"
            :flat-theme-options="flatThemeOptions"
            @hover="(id) => (hoveredId = id)"
            @select="(id) => (activeId = id)"
            @toggle-edit="(id) => (editingId = editingId === id ? null : id)"
            @remove="removeAnnotation"
            @update-comment="updateComment"
            @toggle-theme="toggleAnnotationTheme"
          />
        </div>
      </div>
    </div>
  </div>
</template>
