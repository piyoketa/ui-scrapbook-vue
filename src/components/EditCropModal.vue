<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useScrapbookStore } from '../stores/useScrapbookStore'
import type { CropRect, ScrapItem, ScrapStateItem } from '../types/scrapbook'
import { cropImageDataUrl, loadImageElement } from '../utils/image'

const props = defineProps<{ scrap: ScrapItem; state: ScrapStateItem; imageUrl: string }>()
const emit = defineEmits<{ close: []; saved: [] }>()
const { updateScrap, saving } = useScrapbookStore()
const original = props.state.crop.rectInSource!
const rect = ref<CropRect>({ ...original })
const image = ref<HTMLImageElement | null>(null)
const error = ref('')
const drag = ref<{ mode: 'move' | 'resize'; x: number; y: number; rect: CropRect } | null>(null)

const outsideCount = computed(() => props.state.annotations.filter((ann) => {
  const x = original.x + ann.x * original.w
  const y = original.y + ann.y * original.h
  return x < rect.value.x || x > rect.value.x + rect.value.w || y < rect.value.y || y > rect.value.y + rect.value.h
}).length)

function startDrag(mode: 'move' | 'resize', e: PointerEvent) {
  if (e.button !== 0) return
  e.preventDefault()
  drag.value = { mode, x: e.clientX, y: e.clientY, rect: { ...rect.value } }
  window.addEventListener('pointermove', moveDrag)
  window.addEventListener('pointerup', endDrag)
  window.addEventListener('pointercancel', endDrag)
}

function moveDrag(e: PointerEvent) {
  if (!drag.value || !image.value) return
  const bounds = image.value.getBoundingClientRect()
  if (!bounds.width || !bounds.height) return
  const dx = (e.clientX - drag.value.x) / bounds.width
  const dy = (e.clientY - drag.value.y) / bounds.height
  const old = drag.value.rect
  if (drag.value.mode === 'move') {
    rect.value = { ...old, x: Math.max(0, Math.min(1 - old.w, old.x + dx)), y: Math.max(0, Math.min(1 - old.h, old.y + dy)) }
  } else {
    rect.value = { ...old, w: Math.max(0.005, Math.min(1 - old.x, old.w + dx)), h: Math.max(0.005, Math.min(1 - old.y, old.h + dy)) }
  }
}

function endDrag() {
  drag.value = null
  window.removeEventListener('pointermove', moveDrag)
  window.removeEventListener('pointerup', endDrag)
  window.removeEventListener('pointercancel', endDrag)
}
onBeforeUnmount(endDrag)

function setEdge(edge: 'left' | 'top' | 'right' | 'bottom', e: Event) {
  const value = Number((e.target as HTMLInputElement).value) / 100
  if (!Number.isFinite(value)) return
  const old = rect.value
  if (edge === 'left') {
    const x = Math.max(0, Math.min(old.x + old.w - 0.005, value))
    rect.value = { ...old, x, w: old.x + old.w - x }
  } else if (edge === 'top') {
    const y = Math.max(0, Math.min(old.y + old.h - 0.005, value))
    rect.value = { ...old, y, h: old.y + old.h - y }
  } else if (edge === 'right') {
    rect.value = { ...old, w: Math.max(0.005, Math.min(1, value) - old.x) }
  } else {
    rect.value = { ...old, h: Math.max(0.005, Math.min(1, value) - old.y) }
  }
  ;(e.target as HTMLInputElement).value = String(Math.round((edge === 'left' ? rect.value.x : edge === 'top' ? rect.value.y : edge === 'right' ? rect.value.x + rect.value.w : rect.value.y + rect.value.h) * 10000) / 100)
}

async function save() {
  if (outsideCount.value || saving.value) return
  error.value = ''
  try {
    const img = await loadImageElement(props.imageUrl)
    const left = Math.round(rect.value.x * img.naturalWidth)
    const top = Math.round(rect.value.y * img.naturalHeight)
    const width = Math.max(1, Math.min(img.naturalWidth - left, Math.round(rect.value.w * img.naturalWidth)))
    const height = Math.max(1, Math.min(img.naturalHeight - top, Math.round(rect.value.h * img.naturalHeight)))
    const effective = { x: left / img.naturalWidth, y: top / img.naturalHeight, w: width / img.naturalWidth, h: height / img.naturalHeight }
    const annotations = props.state.annotations.map((ann) => ({
      ...ann,
      x: (original.x + ann.x * original.w - effective.x) / effective.w,
      y: (original.y + ann.y * original.h - effective.y) / effective.h,
    }))
    if (annotations.some((ann) => ann.x < 0 || ann.x > 1 || ann.y < 0 || ann.y > 1)) {
      error.value = '画像のピクセル単位に合わせるとメモが範囲外になります。範囲を少し広げてください。'
      return
    }
    const cropped = await cropImageDataUrl(props.imageUrl, effective)
    const crop = { ...props.state.crop, width: cropped.width, height: cropped.height, rectInSource: effective }
    let next: ScrapItem
    if (props.scrap.states?.length) {
      const states = props.scrap.states.map((state) => state.id === props.state.id ? { ...state, crop, annotations } : state)
      next = { ...props.scrap, states, crop: states[0]!.crop, annotations: states[0]!.annotations }
      await updateScrap(next, [{ stateId: props.state.id, dataUrl: cropped.dataUrl }])
    } else {
      next = { ...props.scrap, crop, annotations }
      await updateScrap(next, undefined, cropped.dataUrl)
    }
    emit('saved')
  } catch (err) {
    error.value = err instanceof Error ? err.message : '切り抜きの保存に失敗しました。'
  }
}
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" @keydown.esc.stop="!saving && emit('close')">
    <section role="dialog" aria-modal="true" aria-labelledby="crop-edit-title" class="flex max-h-full w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#30394d] bg-[#151a25] shadow-2xl">
      <div class="border-b border-[#30394d] p-4">
        <h2 id="crop-edit-title" class="font-semibold text-slate-100">切り抜き範囲を編集：{{ scrap.title }} <span v-if="scrap.states?.length" class="text-slate-400">[{{ state.label }}]</span></h2>
        <p class="mt-1 text-xs text-slate-400">枠をドラッグして移動、右下のハンドルで大きさを変更できます。メモの位置はSource上で維持されます。</p>
      </div>
      <div class="min-h-0 overflow-auto p-4">
        <div class="flex justify-center">
          <div class="relative inline-block select-none">
            <img ref="image" :src="imageUrl" alt="Source画像" class="block max-h-[65vh] max-w-full" draggable="false" />
            <div class="absolute cursor-move border-2 border-pink-400 bg-pink-500/15 touch-none" :style="{ left: `${rect.x * 100}%`, top: `${rect.y * 100}%`, width: `${rect.w * 100}%`, height: `${rect.h * 100}%` }" @pointerdown="startDrag('move', $event)">
              <button type="button" aria-label="右下をドラッグして範囲の大きさを変更" class="absolute -bottom-2 -right-2 h-4 w-4 cursor-nwse-resize rounded-sm border border-white bg-pink-500 touch-none" @pointerdown.stop="startDrag('resize', $event)" />
            </div>
            <span v-for="ann in state.annotations" :key="ann.id" class="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-400 ring-1 ring-black" :style="{ left: `${(original.x + ann.x * original.w) * 100}%`, top: `${(original.y + ann.y * original.h) * 100}%` }" />
          </div>
        </div>
        <div class="mt-4 flex flex-wrap gap-3 text-xs text-slate-400">
          <label v-for="edge in ([{ key: 'left', label: '左', value: rect.x }, { key: 'top', label: '上', value: rect.y }, { key: 'right', label: '右', value: rect.x + rect.w }, { key: 'bottom', label: '下', value: rect.y + rect.h }] as const)" :key="edge.key" class="flex items-center gap-1.5">
            {{ edge.label }} <input type="number" min="0" max="100" step="0.1" :value="Math.round(edge.value * 10000) / 100" class="w-20 rounded border border-[#394256] bg-[#10141c] px-2 py-1 text-slate-100" @change="setEdge(edge.key, $event)" /> %
          </label>
        </div>
        <p v-if="outsideCount" class="mt-3 text-sm text-amber-300">{{ outsideCount }}件のメモが範囲外です。メモをすべて含むように範囲を広げてください。</p>
        <p v-if="error" role="alert" class="mt-3 text-sm text-rose-300">{{ error }}</p>
      </div>
      <div class="flex justify-end gap-2 border-t border-[#30394d] p-4">
        <button type="button" :disabled="saving" class="rounded-lg border border-[#394256] px-4 py-2 text-sm text-slate-300" @click="emit('close')">キャンセル</button>
        <button type="button" :disabled="saving || outsideCount > 0" class="rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40" @click="save">{{ saving ? '保存中...' : '保存' }}</button>
      </div>
    </section>
  </div>
</template>
