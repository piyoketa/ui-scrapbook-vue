<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronUp,
  Columns2,
  Copy,
  Image as ImageIcon,
  Layers,
  Palette,
  RotateCcw,
  Shapes,
  Sliders,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-vue-next'
import { useScrapbookStore } from '../stores/useScrapbookStore'
import { getAllScrapThemeIds } from '../utils/scrapStates'
import {
  BUILTIN_SVG_ICONS,
  BUTTON_PRESETS,
  DEFAULT_BUTTON_SPEC,
  resolvePresetSpec,
  type ButtonPreset,
  type ButtonSpec,
} from '../playground/buttonSpec'
import { renderButtonSvg } from '../playground/svgShape'
import { extractImagePalette } from '../playground/colorPalette'
import PlaygroundButtonPreview from './PlaygroundButtonPreview.vue'
import clothGreenUrl from '../assets/textures/antique-cloth-green.webp?url'
import clothPurpleUrl from '../assets/textures/antique-cloth-purple.webp?url'

const emit = defineEmits<{
  back: []
}>()

const { bundle, getScrapImageUrl, getSourceImageUrl } = useScrapbookStore()

const spec = reactive<ButtonSpec>(
  structuredClone({
    ...DEFAULT_BUTTON_SPEC,
    ...(BUTTON_PRESETS[0]?.spec ?? {}),
    crossSlots: {
      ...DEFAULT_BUTTON_SPEC.crossSlots,
      ...(BUTTON_PRESETS[0]?.spec.crossSlots ?? {}),
    },
  }),
)
const activePresetId = ref<string>(BUTTON_PRESETS[0]?.id ?? 'chamfer-bevel')
const presetsOpen = ref(false)
const activeTab = ref<'shape' | 'style' | 'motion' | 'export'>('shape')
const selectedBuiltinIconId = ref<string>('fleur-de-lis')
const uploadedTextureName = ref<string>('')
const uploadedIconName = ref<string>('')

const featuredPresets = computed(() =>
  BUTTON_PRESETS.filter((p) => p.tier === 'featured').map((p) => ({
    preset: p,
    resolved: resolvePresetSpec(p),
  })),
)

const prototypePresets = computed(() =>
  BUTTON_PRESETS.filter((p) => p.tier === 'prototype').map((p) => ({
    preset: p,
    resolved: resolvePresetSpec(p),
  })),
)

const activePreset = computed(() =>
  BUTTON_PRESETS.find((p) => p.id === activePresetId.value),
)

function presetThumbScale(pSpec: ButtonSpec): number {
  return Math.min(0.46, 140 / Math.max(1, pSpec.width), 46 / Math.max(1, pSpec.height))
}

// ステージ背景
type StageBgMode = 'cloth-green' | 'cloth-purple' | 'dark' | 'light' | 'source'
const stageBgMode = ref<StageBgMode>('cloth-green')
const selectedSourceId = ref<string>('')

// A/B比較モード
const compareEnabled = ref(false)
const compareSpec = ref<ButtonSpec | null>(null)
const compareName = ref('比較案')

// リファレンススクラップ表示＆比較・パレット
const pinnedScrapId = ref<string>('')
const refCompareMode = ref<'pin' | 'side' | 'onion'>('pin')
const onionOpacity = ref(0.45)
const extractedPalette = ref<string[]>([])
const paletteTarget = ref<
  'copy' | 'bgColor' | 'bgColor2' | 'outerColor' | 'outerColor2' | 'innerColor' | 'textColor'
>('bgColor')

// コピー完了通知
const copiedKey = ref<string | null>(null)

const imageSources = computed(() =>
  bundle.value.sources.filter((s) => !!getSourceImageUrl(s)),
)

const selectedSourceUrl = computed(() => {
  if (stageBgMode.value !== 'source') return null
  const src =
    imageSources.value.find((s) => s.id === selectedSourceId.value) ??
    imageSources.value[0]
  return src ? getSourceImageUrl(src) : null
})

const buttonScraps = computed(() => {
  const all = bundle.value.scraps
  const btns = all.filter((sc) =>
    getAllScrapThemeIds(sc).some((t) => t.includes('btn') || t.includes('button')),
  )
  return btns.length > 0 ? btns : all
})

const pinnedScrapUrl = computed(() => {
  if (!pinnedScrapId.value) return null
  const sc = bundle.value.scraps.find((s) => s.id === pinnedScrapId.value)
  return sc ? getScrapImageUrl(sc) : null
})

watch(
  pinnedScrapUrl,
  async (url) => {
    extractedPalette.value = url ? await extractImagePalette(url, 8) : []
  },
  { immediate: true },
)

async function applyPaletteColor(hex: string) {
  if (paletteTarget.value !== 'copy') {
    spec[paletteTarget.value] = hex
  }
  await copyText(`pal-${hex}`, hex)
}

function syncPlaygroundUrl() {
  if (typeof window === 'undefined') return
  const params = new URLSearchParams(window.location.search)
  params.set('view', 'playground')
  params.set('preset', activePresetId.value)
  params.set('bg', stageBgMode.value)
  if (pinnedScrapId.value) {
    params.set('ref', pinnedScrapId.value)
    params.set('refMode', refCompareMode.value)
  } else {
    params.delete('ref')
    params.delete('refMode')
  }
  const nextUrl = `${window.location.pathname}?${params.toString()}`
  if (nextUrl !== `${window.location.pathname}${window.location.search}`) {
    window.history.replaceState(null, '', nextUrl)
  }
}

onMounted(() => {
  const params = new URLSearchParams(window.location.search)
  const presetParam = params.get('preset')
  if (presetParam) {
    const found = BUTTON_PRESETS.find((p) => p.id === presetParam)
    if (found) applyPreset(found)
  }
  const bgParam = params.get('bg') as StageBgMode | null
  if (
    bgParam &&
    (['cloth-green', 'cloth-purple', 'dark', 'light', 'source'] as const).includes(bgParam)
  ) {
    stageBgMode.value = bgParam
  }
  const refParam = params.get('ref')
  if (refParam) {
    pinnedScrapId.value = refParam
  }
  const refModeParam = params.get('refMode') as 'pin' | 'side' | 'onion' | null
  if (refModeParam && (['pin', 'side', 'onion'] as const).includes(refModeParam)) {
    refCompareMode.value = refModeParam
  }
})

watch([activePresetId, stageBgMode, pinnedScrapId, refCompareMode], () => {
  syncPlaygroundUrl()
})

const stageStyle = computed(() => {
  if (stageBgMode.value === 'cloth-green') {
    return {
      backgroundColor: '#173a2b',
      backgroundImage: `url("${clothGreenUrl}")`,
      backgroundRepeat: 'repeat',
      backgroundSize: '512px auto',
    }
  }
  if (stageBgMode.value === 'cloth-purple') {
    return {
      backgroundColor: '#251738',
      backgroundImage: `url("${clothPurpleUrl}")`,
      backgroundRepeat: 'repeat',
      backgroundSize: '512px auto',
    }
  }
  if (stageBgMode.value === 'light') {
    return { backgroundColor: '#e2e8f0' }
  }
  if (stageBgMode.value === 'source' && selectedSourceUrl.value) {
    return {
      backgroundImage: `url("${selectedSourceUrl.value}")`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    }
  }
  return { backgroundColor: '#0d1016' }
})

function applyPreset(preset: ButtonPreset) {
  activePresetId.value = preset.id
  const next = structuredClone({
    ...DEFAULT_BUTTON_SPEC,
    ...preset.spec,
    crossSlots: {
      ...DEFAULT_BUTTON_SPEC.crossSlots,
      ...(preset.spec.crossSlots ?? {}),
    },
  })
  Object.assign(spec, next)
}

function resetSpec() {
  const found = BUTTON_PRESETS.find((p) => p.id === activePresetId.value)
  if (found) {
    applyPreset(found)
  } else {
    Object.assign(spec, structuredClone(DEFAULT_BUTTON_SPEC))
  }
}

function pinForCompare() {
  compareSpec.value = structuredClone(spec)
  const p = BUTTON_PRESETS.find((item) => item.id === activePresetId.value)
  compareName.value = p ? p.name : 'ピン留め案'
  compareEnabled.value = true
}

const exportedSvg = computed(() => renderButtonSvg(spec, 'export').svgMarkup)

const exportedJson = computed(() => JSON.stringify(spec, null, 2))

const exportedCssSnippet = computed(() => {
  const svgUri = `url("data:image/svg+xml,${encodeURIComponent(exportedSvg.value)}")`
  return `.game-btn {
  position: relative;
  width: ${spec.width}px;
  height: ${spec.height}px;
  color: ${spec.textColor};
  font-size: ${spec.fontSize}px;
  font-weight: 700;
  background: transparent;
  border: none;
  cursor: pointer;
  transform: ${spec.skewX !== 0 ? `skewX(${spec.skewX}deg)` : 'none'};
  transition: transform 180ms ${
    spec.easing === 'bouncy'
      ? 'cubic-bezier(0.34, 1.56, 0.64, 1)'
      : spec.easing === 'snappy'
        ? 'cubic-bezier(0.2, 0.9, 0.2, 1)'
        : 'ease'
  };
}
.game-btn::before {
  content: "";
  position: absolute;
  inset: -${renderButtonSvg(spec, 'export').pad}px;
  background-image: ${svgUri};
  background-repeat: no-repeat;
  background-position: center;
  pointer-events: none;
}
.game-btn:hover {
  transform: translateY(-${spec.hoverLift}px) scale(${spec.hoverScale})${spec.skewX !== 0 ? ` skewX(${spec.skewX}deg)` : ''};
}
.game-btn:active {
  transform: translateY(${spec.pressSink}px) scale(${spec.pressScale})${spec.skewX !== 0 ? ` skewX(${spec.skewX}deg)` : ''};
}`
})

async function copyText(key: string, text: string) {
  try {
    await navigator.clipboard.writeText(text)
    copiedKey.value = key
    setTimeout(() => {
      if (copiedKey.value === key) copiedKey.value = null
    }, 1800)
  } catch {
    // ignore
  }
}

function onTextureFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  uploadedTextureName.value = file.name
  const reader = new FileReader()
  reader.onload = () => {
    if (typeof reader.result === 'string') {
      spec.textureImage = reader.result
      spec.texture = 'image'
    }
  }
  reader.readAsDataURL(file)
}

async function onIconFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  uploadedIconName.value = file.name
  const text = await file.text()
  spec.iconSvg = text
  spec.iconEnabled = true
  selectedBuiltinIconId.value = 'custom'
}

function onSelectBuiltinIcon(id: string) {
  selectedBuiltinIconId.value = id
  const found = BUILTIN_SVG_ICONS.find((i) => i.id === id)
  if (found) {
    spec.iconSvg = found.svg
    spec.iconEnabled = true
  }
}
</script>

<template>
  <div class="flex w-full flex-col gap-4 px-4 py-4 lg:px-6">
    <!-- Top Subheader -->
    <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#232938] bg-[#131823] px-4 py-2.5">
      <div class="flex items-center gap-3">
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border border-[#283144] bg-[#19202e] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-indigo-400/50 hover:text-white"
          @click="emit('back')"
        >
          <ArrowLeft class="h-3.5 w-3.5" />
          ライブラリへ戻る
        </button>
        <div>
          <h2 class="flex items-center gap-2 text-sm font-bold text-slate-100">
            <Sparkles class="h-4 w-4 text-amber-400" />
            ボタン・シルエット実験室（Playground）
          </h2>
          <p class="text-[11px] text-slate-400">
            8観点の知見と動的SVGシルエットを組み合わせて、押せる状態で試行錯誤できます
          </p>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition"
          :class="
            spec.soundEnabled
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
              : 'border-[#283144] bg-[#19202e] text-slate-400 hover:text-slate-200'
          "
          @click="spec.soundEnabled = !spec.soundEnabled"
        >
          <Volume2 v-if="spec.soundEnabled" class="h-3.5 w-3.5" />
          <VolumeX v-else class="h-3.5 w-3.5" />
          SE {{ spec.soundEnabled ? 'ON' : 'OFF' }}
        </button>

        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border border-[#283144] bg-[#19202e] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-amber-400/50 hover:text-amber-200"
          title="現在の状態をA/B比較用にピン留めする"
          @click="pinForCompare"
        >
          <Columns2 class="h-3.5 w-3.5 text-amber-400" />
          比較用にピン留め
        </button>

        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border border-[#283144] bg-[#19202e] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
          @click="resetSpec"
        >
          <RotateCcw class="h-3.5 w-3.5" />
          リセット
        </button>
      </div>
    </div>

    <!-- Collapsible Preset Drawer -->
    <div class="rounded-xl border border-[#232938] bg-[#121620]">
      <button
        type="button"
        class="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition hover:bg-[#161c2a]"
        @click="presetsOpen = !presetsOpen"
      >
        <div class="flex flex-wrap items-center gap-2 text-xs">
          <span class="font-semibold text-slate-400">プリセット:</span>
          <span class="rounded-md border border-amber-400/50 bg-amber-500/15 px-2 py-0.5 font-semibold text-amber-200">
            {{ activePreset?.name ?? 'カスタム' }}
          </span>
          <span v-if="activePreset?.description" class="hidden text-[11px] text-slate-400 sm:inline">
            — {{ activePreset.description }}
          </span>
        </div>
        <span class="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#283144] bg-[#19202e] px-2.5 py-1 text-[11px] font-medium text-slate-300">
          <span>{{ presetsOpen ? '閉じる' : 'サムネイルから選ぶ' }}</span>
          <ChevronUp v-if="presetsOpen" class="h-3.5 w-3.5" />
          <ChevronDown v-else class="h-3.5 w-3.5" />
        </span>
      </button>

      <div v-if="presetsOpen" class="space-y-4 border-t border-[#232938] p-3.5">
        <!-- Upper: Featured Presets -->
        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold text-slate-300">おすすめプリセット</span>
          </div>
          <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            <button
              v-for="item in featuredPresets"
              :key="item.preset.id"
              type="button"
              class="group flex flex-col overflow-hidden rounded-xl border text-left transition"
              :class="
                activePresetId === item.preset.id
                  ? 'border-amber-400/70 bg-amber-500/10 ring-1 ring-amber-400/40'
                  : 'border-[#262d3d] bg-[#171c28] hover:border-slate-500'
              "
              :title="item.preset.description"
              @click="applyPreset(item.preset)"
            >
              <div
                class="flex h-[68px] w-full items-center justify-center overflow-hidden border-b border-[#232938]"
                :style="{
                  backgroundColor: '#173a2b',
                  backgroundImage: `url(&quot;${clothGreenUrl}&quot;)`,
                  backgroundRepeat: 'repeat',
                  backgroundSize: '256px auto',
                }"
              >
                <div
                  class="pointer-events-none origin-center"
                  :style="{ transform: `scale(${presetThumbScale(item.resolved)})` }"
                >
                  <PlaygroundButtonPreview
                    :spec="item.resolved"
                    :id-prefix="`thumb-${item.preset.id}`"
                    forced-state="normal"
                    :interactive="false"
                  />
                </div>
              </div>
              <div class="px-2.5 py-1.5">
                <div class="truncate text-xs font-semibold text-slate-200 group-hover:text-white">
                  {{ item.preset.name }}
                </div>
                <div class="text-[10px] text-slate-400">{{ item.preset.category }}</div>
              </div>
            </button>
          </div>
        </div>

        <!-- Lower: Prototype Silhouettes -->
        <div class="space-y-2 border-t border-[#232938] pt-3">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold text-slate-400">
              試作シルエット（プロトタイプ）
            </span>
          </div>
          <div class="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
            <button
              v-for="item in prototypePresets"
              :key="item.preset.id"
              type="button"
              class="group flex flex-col overflow-hidden rounded-lg border text-left transition"
              :class="
                activePresetId === item.preset.id
                  ? 'border-amber-400/70 bg-amber-500/10 ring-1 ring-amber-400/40'
                  : 'border-[#242b3a] bg-[#151a24] opacity-90 hover:border-slate-500 hover:opacity-100'
              "
              :title="item.preset.description"
              @click="applyPreset(item.preset)"
            >
              <div
                class="flex h-[56px] w-full items-center justify-center overflow-hidden border-b border-[#232938]"
                :style="{
                  backgroundColor: '#173a2b',
                  backgroundImage: `url(&quot;${clothGreenUrl}&quot;)`,
                  backgroundRepeat: 'repeat',
                  backgroundSize: '256px auto',
                }"
              >
                <div
                  class="pointer-events-none origin-center"
                  :style="{ transform: `scale(${presetThumbScale(item.resolved) * 0.88})` }"
                >
                  <PlaygroundButtonPreview
                    :spec="item.resolved"
                    :id-prefix="`thumb-${item.preset.id}`"
                    forced-state="normal"
                    :interactive="false"
                  />
                </div>
              </div>
              <div class="px-2 py-1">
                <div class="truncate text-[11px] font-medium text-slate-300 group-hover:text-white">
                  {{ item.preset.name }}
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Main 2-Column Workspace -->
    <div class="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <!-- Left: Stage & State Strip (7 cols) -->
      <div class="flex flex-col gap-4 lg:col-span-7">
        <!-- Stage Toolbar -->
        <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#232938] bg-[#131823] px-3 py-2 text-xs">
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="text-slate-400">背景:</span>
            <button
              v-for="bg in [
                { id: 'cloth-green', label: '緑布' },
                { id: 'cloth-purple', label: '紫布' },
                { id: 'dark', label: 'ダーク' },
                { id: 'light', label: 'ライト' },
                { id: 'source', label: 'ゲーム画面' },
              ] as const"
              :key="bg.id"
              type="button"
              class="rounded-md px-2 py-1 text-xs transition"
              :class="
                stageBgMode === bg.id
                  ? 'bg-indigo-500/25 text-indigo-200 ring-1 ring-indigo-500/50'
                  : 'bg-[#19202e] text-slate-400 hover:text-slate-200'
              "
              @click="stageBgMode = bg.id"
            >
              {{ bg.label }}
            </button>

            <select
              v-if="stageBgMode === 'source' && imageSources.length > 0"
              v-model="selectedSourceId"
              class="ml-1 max-w-[180px] rounded-md border border-[#2a3347] bg-[#19202e] px-2 py-1 text-xs text-slate-200 outline-none"
            >
              <option value="">最初のスクショ</option>
              <option v-for="src in imageSources" :key="src.id" :value="src.id">
                {{ src.title }}
              </option>
            </select>
          </div>

          <div class="flex items-center gap-1.5">
            <ImageIcon class="h-3.5 w-3.5 text-slate-400" />
            <select
              v-model="pinnedScrapId"
              class="max-w-[190px] rounded-md border border-[#2a3347] bg-[#19202e] px-2 py-1 text-xs text-slate-200 outline-none"
            >
              <option value="">参考スクラップ表示なし</option>
              <option v-for="sc in buttonScraps" :key="sc.id" :value="sc.id">
                {{ sc.title }}
              </option>
            </select>
          </div>
        </div>

        <!-- Reference Comparison & Auto Palette Bar -->
        <div
          v-if="pinnedScrapUrl"
          class="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#232938] bg-[#121722] px-3 py-2 text-xs"
        >
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="text-slate-400">比較:</span>
            <button
              v-for="rm in [
                { id: 'pin', label: '右上ピン' },
                { id: 'side', label: '等倍並置' },
                { id: 'onion', label: '重ね比較' },
              ] as const"
              :key="rm.id"
              type="button"
              class="rounded-md px-2 py-1 text-[11px] transition"
              :class="
                refCompareMode === rm.id
                  ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/50'
                  : 'bg-[#19202e] text-slate-400 hover:text-slate-200'
              "
              @click="refCompareMode = rm.id"
            >
              {{ rm.label }}
            </button>
            <label v-if="refCompareMode === 'onion'" class="ml-1 flex items-center gap-1.5 text-[11px] text-slate-300">
              <span>透過</span>
              <input v-model.number="onionOpacity" type="range" min="0.1" max="0.9" step="0.05" class="w-20 accent-amber-400" />
            </label>
          </div>

          <div v-if="extractedPalette.length > 0" class="flex flex-wrap items-center gap-1.5">
            <span class="text-[11px] text-slate-400">抽出色→</span>
            <select
              v-model="paletteTarget"
              class="rounded border border-[#2a3347] bg-[#19202e] px-1.5 py-0.5 text-[11px] text-slate-200 outline-none"
            >
              <option value="bgColor">背景色1</option>
              <option value="bgColor2">背景色2</option>
              <option value="outerColor">外枠上色</option>
              <option value="outerColor2">外枠下色</option>
              <option value="innerColor">内枠色1</option>
              <option value="textColor">文字色</option>
              <option value="copy">コピーのみ</option>
            </select>
            <button
              v-for="hex in extractedPalette"
              :key="hex"
              type="button"
              class="h-5 w-5 rounded border border-white/25 shadow-sm transition hover:scale-110"
              :style="{ backgroundColor: hex }"
              :title="`${hex} を適用・コピー`"
              @click="applyPaletteColor(hex)"
            />
          </div>
        </div>

        <!-- Preview Stage -->
        <div
          class="relative flex min-h-[340px] flex-col items-center justify-center gap-8 overflow-hidden rounded-2xl border border-[#262d3d] p-8 shadow-inner transition-colors"
          :style="stageStyle"
        >
          <!-- Backdrop Dimmer when Source Image is active -->
          <div
            v-if="stageBgMode === 'source' && selectedSourceUrl"
            class="pointer-events-none absolute inset-0 bg-black/20"
          />

          <!-- Pinned Reference Scrap (Top-Right Pin Mode) -->
          <div
            v-if="pinnedScrapUrl && refCompareMode === 'pin'"
            class="absolute right-3 top-3 z-20 flex flex-col gap-1 rounded-lg border border-white/15 bg-[#0f131c]/85 p-2 backdrop-blur"
          >
            <div class="flex items-center justify-between gap-2 text-[10px] text-slate-300">
              <span>参考スクラップ</span>
              <button
                type="button"
                class="text-slate-400 hover:text-white"
                @click="pinnedScrapId = ''"
              >
                ×
              </button>
            </div>
            <img
              :src="pinnedScrapUrl"
              alt="参考スクラップ"
              class="max-h-28 max-w-[180px] rounded object-contain"
            />
          </div>

          <!-- Interactive Button(s) -->
          <div class="relative z-10 flex flex-wrap items-center justify-center gap-10">
            <div class="flex flex-col items-center gap-3">
              <span
                v-if="(compareEnabled && compareSpec) || (pinnedScrapUrl && refCompareMode === 'side')"
                class="rounded-full bg-black/45 px-2.5 py-0.5 text-[10px] font-medium text-amber-200 backdrop-blur"
              >
                再現ボタン
              </span>
              <div class="relative inline-flex items-center justify-center">
                <PlaygroundButtonPreview :spec="spec" id-prefix="main" />
                <!-- Onion-Skin Overlay -->
                <img
                  v-if="pinnedScrapUrl && refCompareMode === 'onion'"
                  :src="pinnedScrapUrl"
                  alt="オニオンスキン参考"
                  class="pointer-events-none absolute inset-0 z-30 h-full w-full object-fill"
                  :style="{ opacity: onionOpacity }"
                />
              </div>
            </div>

            <!-- Side-by-Side Reference Scrap -->
            <div
              v-if="pinnedScrapUrl && refCompareMode === 'side'"
              class="flex flex-col items-center gap-3"
            >
              <span class="rounded-full bg-black/45 px-2.5 py-0.5 text-[10px] font-medium text-cyan-200 backdrop-blur">
                参考切り抜き（実寸）
              </span>
              <img
                :src="pinnedScrapUrl"
                alt="参考切り抜き"
                class="max-h-[180px] max-w-[360px] object-contain shadow-sm"
              />
            </div>

            <div
              v-if="compareEnabled && compareSpec"
              class="flex flex-col items-center gap-3"
            >
              <div class="flex items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-0.5 text-[10px] font-medium text-slate-200 backdrop-blur">
                <span>{{ compareName }}</span>
                <button
                  type="button"
                  class="text-slate-400 hover:text-white"
                  @click="compareEnabled = false"
                >
                  ×
                </button>
              </div>
              <PlaygroundButtonPreview :spec="compareSpec" id-prefix="cmp" />
            </div>
          </div>

          <!-- Hint -->
          <div class="relative z-10 rounded-full bg-black/40 px-3 py-1 text-[11px] text-slate-200/90 backdrop-blur">
            状態: <strong class="text-amber-300">{{ spec.previewState }}</strong>
            （ホバー・クリックして手触りを確認できます）
          </div>
        </div>

        <!-- 5 States Strip -->
        <div class="rounded-xl border border-[#232938] bg-[#131823] p-3">
          <div class="mb-2.5 flex items-center justify-between">
            <span class="text-xs font-semibold text-slate-300">
              ステータス表現の一覧比較（Normal / Hover / Pressed / Selected / Disabled）
            </span>
          </div>
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div
              v-for="st in (['normal', 'hover', 'pressed', 'selected', 'disabled'] as const)"
              :key="st"
              class="flex flex-col items-center justify-center gap-2 rounded-lg border border-[#232a3a] px-2 py-4"
              :style="{
                backgroundColor: '#173a2b',
                backgroundImage: `url(&quot;${clothGreenUrl}&quot;)`,
                backgroundRepeat: 'repeat',
                backgroundSize: '512px auto',
              }"
            >
              <div class="flex h-16 items-center justify-center">
                <div class="origin-center scale-[0.55]">
                  <PlaygroundButtonPreview
                    :spec="spec"
                    :id-prefix="`st-${st}`"
                    :forced-state="st"
                    :interactive="false"
                  />
                </div>
              </div>
              <span class="text-[10px] font-medium uppercase tracking-wider text-slate-300">
                {{ st }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Right: Parameter Inspector (5 cols) -->
      <div class="flex flex-col rounded-2xl border border-[#232938] bg-[#131823] lg:col-span-5">
        <!-- Tabs -->
        <div class="grid grid-cols-4 border-b border-[#232938] p-1.5 text-xs font-medium">
          <button
            v-for="tab in [
              { id: 'shape', label: 'シルエット', icon: Shapes },
              { id: 'style', label: '質感・枠', icon: Palette },
              { id: 'motion', label: '動き・SE', icon: Sliders },
              { id: 'export', label: '書き出し', icon: Layers },
            ] as const"
            :key="tab.id"
            type="button"
            class="flex items-center justify-center gap-1.5 rounded-lg py-2 transition"
            :class="
              activeTab === tab.id
                ? 'bg-indigo-500/20 text-indigo-200 ring-1 ring-indigo-500/40'
                : 'text-slate-400 hover:bg-[#19202e] hover:text-slate-200'
            "
            @click="activeTab = tab.id"
          >
            <component :is="tab.icon" class="h-3.5 w-3.5" />
            <span>{{ tab.label }}</span>
          </button>
        </div>

        <!-- Tab Content -->
        <div class="flex-1 space-y-5 overflow-y-auto p-4 text-xs lg:max-h-[680px]">
          <!-- TAB 1: シルエット -->
          <template v-if="activeTab === 'shape'">
            <!-- 基本サイズ・テキスト -->
            <section class="space-y-2.5">
              <h3 class="font-semibold text-slate-200">基本サイズ・ラベル</h3>
              <div class="grid grid-cols-3 gap-2">
                <label class="space-y-1">
                  <span class="text-slate-400">ラベル</span>
                  <input
                    v-model="spec.label"
                    type="text"
                    class="w-full rounded-md border border-[#2a3347] bg-[#0f141e] px-2.5 py-1.5 text-slate-100 outline-none focus:border-indigo-400"
                  />
                </label>
                <label class="space-y-1">
                  <span class="text-slate-400">書体</span>
                  <select
                    v-model="spec.fontStyle"
                    class="w-full rounded-md border border-[#2a3347] bg-[#0f141e] px-2 py-1.5 text-slate-100 outline-none"
                  >
                    <option value="serif">明朝</option>
                    <option value="sans">ゴシック</option>
                    <option value="mono">等幅</option>
                    <option value="pixel">ドット (マルモニカ)</option>
                  </select>
                </label>
                <label class="space-y-1">
                  <span class="text-slate-400">太さ</span>
                  <select
                    v-model.number="spec.fontWeight"
                    class="w-full rounded-md border border-[#2a3347] bg-[#0f141e] px-2 py-1.5 text-slate-100 outline-none"
                  >
                    <option :value="400">細字 (400)</option>
                    <option :value="500">中 (500)</option>
                    <option :value="700">太字 (700)</option>
                  </select>
                </label>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <label class="space-y-1">
                  <div class="flex justify-between text-slate-400">
                    <span>幅</span><span>{{ spec.width }}px</span>
                  </div>
                  <input v-model.number="spec.width" type="range" min="120" max="360" step="2" class="w-full accent-indigo-400" />
                </label>
                <label class="space-y-1">
                  <div class="flex justify-between text-slate-400">
                    <span>高さ</span><span>{{ spec.height }}px</span>
                  </div>
                  <input v-model.number="spec.height" type="range" min="40" max="150" step="2" class="w-full accent-indigo-400" />
                </label>
              </div>
            </section>

            <!-- 四隅・傾き -->
            <section class="space-y-2.5 border-t border-[#232938] pt-3">
              <h3 class="font-semibold text-slate-200">角形状・傾き</h3>
              <div class="grid grid-cols-4 gap-1.5">
                <button
                  v-for="c in [
                    { id: 'round', label: '角丸' },
                    { id: 'chamfer', label: '面取り' },
                    { id: 'notch', label: '円弧欠き' },
                    { id: 'step', label: 'ステップ' },
                  ] as const"
                  :key="c.id"
                  type="button"
                  class="rounded-md border py-1.5 text-center transition"
                  :class="
                    spec.cornerStyle === c.id
                      ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                      : 'border-[#283144] bg-[#171d2a] text-slate-400 hover:text-slate-200'
                  "
                  @click="spec.cornerStyle = c.id"
                >
                  {{ c.label }}
                </button>
              </div>
              <div class="grid grid-cols-4 gap-1.5">
                <button
                  v-for="cp in [
                    { id: 'all', label: '全角' },
                    { id: 'diag-tl-br', label: '対角 ↘' },
                    { id: 'diag-tr-bl', label: '対角 ↙' },
                    { id: 'top-only', label: '上のみ' },
                  ] as const"
                  :key="cp.id"
                  type="button"
                  class="rounded-md border py-1 text-center text-[11px] transition"
                  :class="
                    spec.cornerPattern === cp.id
                      ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                      : 'border-[#283144] bg-[#171d2a] text-slate-400 hover:text-slate-200'
                  "
                  @click="spec.cornerPattern = cp.id"
                >
                  {{ cp.label }}
                </button>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <label class="space-y-1">
                  <div class="flex justify-between text-slate-400">
                    <span>{{ spec.cornerPattern === 'all' ? '角サイズ' : '主角サイズ' }}</span><span>{{ spec.cornerSize }}px</span>
                  </div>
                  <input v-model.number="spec.cornerSize" type="range" min="0" max="60" class="w-full accent-amber-400" />
                </label>
                <label v-if="spec.cornerPattern !== 'all'" class="space-y-1">
                  <div class="flex justify-between text-slate-400">
                    <span>別角サイズ</span><span>{{ spec.cornerSizeAlt }}px</span>
                  </div>
                  <input v-model.number="spec.cornerSizeAlt" type="range" min="0" max="60" class="w-full accent-amber-400" />
                </label>
                <label class="space-y-1">
                  <div class="flex justify-between text-slate-400">
                    <span>平行四辺形 (Skew)</span><span>{{ spec.skewX }}°</span>
                  </div>
                  <input v-model.number="spec.skewX" type="range" min="-25" max="25" class="w-full accent-amber-400" />
                </label>
                <label class="space-y-1">
                  <div class="flex justify-between text-slate-400">
                    <span>ドット絵化 (Pixel)</span>
                    <span>{{ spec.pixelSize > 1 ? `${spec.pixelSize}px` : 'OFF' }}</span>
                  </div>
                  <input v-model.number="spec.pixelSize" type="range" min="0" max="6" step="1" class="w-full accent-cyan-400" />
                </label>
              </div>
            </section>

            <!-- 辺えぐれ・フキダシ -->
            <section class="space-y-2.5 border-t border-[#232938] pt-3">
              <h3 class="font-semibold text-slate-200">辺の切り欠き・フキダシ</h3>
              <div class="grid grid-cols-2 gap-2.5">
                <label class="space-y-1">
                  <span class="text-slate-400">チケットえぐれ</span>
                  <select
                    v-model="spec.edgeNotch"
                    class="w-full rounded-md border border-[#2a3347] bg-[#0f141e] px-2 py-1.5 text-slate-100 outline-none"
                  >
                    <option value="none">なし</option>
                    <option value="lr">左右中央</option>
                    <option value="all">4辺中央</option>
                    <option value="asymmetric">左2・右1（非対称）</option>
                  </select>
                </label>
                <label class="space-y-1">
                  <span class="text-slate-400">フキダシしっぽ</span>
                  <select
                    v-model="spec.tail"
                    class="w-full rounded-md border border-[#2a3347] bg-[#0f141e] px-2 py-1.5 text-slate-100 outline-none"
                  >
                    <option value="none">なし</option>
                    <option value="bottom-triangle">下中央（鋭角）</option>
                    <option value="bottom-diamond">下中央（ワイド）</option>
                  </select>
                </label>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <label class="space-y-1">
                  <div class="flex justify-between text-slate-400">
                    <span>えぐれ半径</span><span>{{ spec.edgeNotchRadius }}px</span>
                  </div>
                  <input v-model.number="spec.edgeNotchRadius" type="range" min="5" max="20" class="w-full accent-amber-400" />
                </label>
                <label class="space-y-1">
                  <div class="flex justify-between text-slate-400">
                    <span>しっぽサイズ</span><span>{{ spec.tailSize }}px</span>
                  </div>
                  <input v-model.number="spec.tailSize" type="range" min="6" max="24" class="w-full accent-amber-400" />
                </label>
              </div>
            </section>

            <!-- オーナメント・枠跨ぎ -->
            <section class="space-y-2.5 border-t border-[#232938] pt-3">
              <h3 class="font-semibold text-slate-200">はみ出し装飾・枠跨ぎパーツ</h3>
              <div class="grid grid-cols-5 gap-1.5">
                <button
                  v-for="orn in [
                    { id: 'none', label: 'なし' },
                    { id: 'arabesque', label: '四隅唐草' },
                    { id: 'arrow', label: '角矢印' },
                    { id: 'bracket', label: 'コーナー金具' },
                    { id: 'rivet', label: '鋲' },
                  ] as const"
                  :key="orn.id"
                  type="button"
                  class="rounded-md border py-1.5 text-center transition"
                  :class="
                    spec.cornerOrnament === orn.id
                      ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                      : 'border-[#283144] bg-[#171d2a] text-slate-400 hover:text-slate-200'
                  "
                  @click="spec.cornerOrnament = orn.id"
                >
                  {{ orn.label }}
                </button>
              </div>

              <div v-if="spec.cornerOrnament !== 'none'" class="grid grid-cols-2 gap-3">
                <label class="space-y-1">
                  <div class="flex justify-between text-slate-400">
                    <span>装飾サイズ</span><span>{{ spec.ornamentSize }}px</span>
                  </div>
                  <input v-model.number="spec.ornamentSize" type="range" min="16" max="54" class="w-full accent-amber-400" />
                </label>
                <label class="space-y-1">
                  <div class="flex justify-between text-slate-400">
                    <span>外へのはみ出し</span><span>{{ spec.ornamentOffset }}px</span>
                  </div>
                  <input v-model.number="spec.ornamentOffset" type="range" min="-6" max="16" class="w-full accent-amber-400" />
                </label>
              </div>

              <div class="flex flex-wrap gap-3 pt-1">
                <label class="flex cursor-pointer items-center gap-1.5 text-slate-300">
                  <input v-model="spec.edgeDiamond" type="checkbox" class="accent-amber-400" />
                  上下中央ダイヤ記号
                </label>
                <label class="flex cursor-pointer items-center gap-1.5 text-slate-300">
                  <input v-model="spec.crossSlots.topTab" type="checkbox" class="accent-amber-400" />
                  上タブ跨ぎ
                </label>
                <label class="flex cursor-pointer items-center gap-1.5 text-slate-300">
                  <input v-model="spec.crossSlots.closeBtn" type="checkbox" class="accent-amber-400" />
                  右上×跨ぎ
                </label>
                <label class="flex cursor-pointer items-center gap-1.5 text-slate-300">
                  <input v-model="spec.crossSlots.bottomBadge" type="checkbox" class="accent-amber-400" />
                  下部バッジ跨ぎ
                </label>
                <label class="flex cursor-pointer items-center gap-1.5 text-slate-300">
                  <input v-model="spec.crossSlots.bottomRightBadge" type="checkbox" class="accent-amber-400" />
                  右下アイコン跨ぎ
                </label>
                <select
                  v-if="spec.crossSlots.bottomRightBadge"
                  v-model="spec.crossSlots.bottomRightBadgeIcon"
                  class="rounded border border-[#2a3347] bg-[#0f141e] px-2 py-0.5 text-xs text-slate-200 outline-none"
                >
                  <option value="video">動画アイコン</option>
                  <option value="star">星アイコン</option>
                  <option value="lock">鍵アイコン</option>
                </select>
              </div>
            </section>
          </template>

          <!-- TAB 2: 質感・枠 -->
          <template v-else-if="activeTab === 'style'">
            <section class="space-y-2.5">
              <h3 class="font-semibold text-slate-200">塗り・透過フェード</h3>
              <div class="grid grid-cols-5 gap-1.5">
                <button
                  v-for="fm in [
                    { id: 'solid', label: 'ベタ塗り' },
                    { id: 'gradient', label: '上下グラデ' },
                    { id: 'twotone-curve', label: '2トーン曲線' },
                    { id: 'fade-x', label: '左右フェード' },
                    { id: 'fade-y', label: '下フェード' },
                  ] as const"
                  :key="fm.id"
                  type="button"
                  class="rounded-md border py-1.5 text-center transition"
                  :class="
                    spec.fillMode === fm.id
                      ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-200'
                      : 'border-[#283144] bg-[#171d2a] text-slate-400 hover:text-slate-200'
                  "
                  @click="spec.fillMode = fm.id"
                >
                  {{ fm.label }}
                </button>
              </div>
              <div v-if="spec.fillMode === 'gradient' || spec.outerColor2" class="grid grid-cols-3 gap-1.5">
                <button
                  v-for="gd in [
                    { id: 'vertical', label: '縦 ↓' },
                    { id: 'horizontal', label: '横 →' },
                    { id: 'diagonal', label: '斜め ↘' },
                  ] as const"
                  :key="gd.id"
                  type="button"
                  class="rounded-md border py-1 text-center text-[11px] transition"
                  :class="
                    spec.gradientDirection === gd.id
                      ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-200'
                      : 'border-[#283144] bg-[#171d2a] text-slate-400 hover:text-slate-200'
                  "
                  @click="spec.gradientDirection = gd.id"
                >
                  グラデ: {{ gd.label }}
                </button>
              </div>
              <div class="grid grid-cols-4 gap-2">
                <label class="space-y-1">
                  <span class="text-slate-400">背景色1</span>
                  <input v-model="spec.bgColor" type="color" class="h-8 w-full cursor-pointer rounded border border-[#2a3347] bg-[#0f141e]" />
                </label>
                <label class="space-y-1">
                  <div class="flex items-center justify-between text-slate-400">
                    <span>中間色</span>
                    <button
                      v-if="spec.bgColor3"
                      type="button"
                      class="text-[10px] text-slate-400 hover:text-white"
                      @click="spec.bgColor3 = ''"
                    >
                      解除
                    </button>
                  </div>
                  <input
                    :value="spec.bgColor3 || spec.bgColor"
                    type="color"
                    class="h-8 w-full cursor-pointer rounded border border-[#2a3347] bg-[#0f141e]"
                    @input="spec.bgColor3 = ($event.target as HTMLInputElement).value"
                  />
                </label>
                <label class="space-y-1">
                  <span class="text-slate-400">背景色2</span>
                  <input v-model="spec.bgColor2" type="color" class="h-8 w-full cursor-pointer rounded border border-[#2a3347] bg-[#0f141e]" />
                </label>
                <label class="space-y-1">
                  <span class="text-slate-400">文字色</span>
                  <input v-model="spec.textColor" type="color" class="h-8 w-full cursor-pointer rounded border border-[#2a3347] bg-[#0f141e]" />
                </label>
              </div>
              <label class="flex cursor-pointer items-center gap-2 text-slate-300">
                <input v-model="spec.radialHighlight" type="checkbox" class="accent-indigo-400" />
                パール光沢（中央ラジアルハイライト）
              </label>
              <div class="grid grid-cols-2 gap-3">
                <label class="space-y-1">
                  <div class="flex justify-between text-slate-400">
                    <span>文字縁取り太さ</span><span>{{ spec.textStrokeWidth }}px</span>
                  </div>
                  <input v-model.number="spec.textStrokeWidth" type="range" min="0" max="6" step="0.5" class="w-full accent-indigo-400" />
                </label>
                <label class="space-y-1">
                  <span class="text-slate-400">文字縁取り色</span>
                  <input v-model="spec.textStrokeColor" type="color" class="h-7 w-full cursor-pointer rounded border border-[#2a3347] bg-[#0f141e]" />
                </label>
              </div>
              <label class="block space-y-1.5">
                <div class="flex justify-between text-slate-400">
                  <span>テクスチャ</span>
                </div>
                <div class="grid grid-cols-5 gap-1.5">
                  <button
                    v-for="tx in [
                      { id: 'none', label: 'なし' },
                      { id: 'paper', label: '紙ノイズ' },
                      { id: 'stripes', label: '斜線' },
                      { id: 'dots', label: 'ドット' },
                      { id: 'image', label: '画像' },
                    ] as const"
                    :key="tx.id"
                    type="button"
                    class="rounded-md border py-1.5 text-center transition"
                    :class="
                      spec.texture === tx.id
                        ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-200'
                        : 'border-[#283144] bg-[#171d2a] text-slate-400 hover:text-slate-200'
                    "
                    @click="spec.texture = tx.id"
                  >
                    {{ tx.label }}
                  </button>
                </div>
              </label>

              <div
                v-if="spec.texture === 'paper'"
                class="grid grid-cols-2 gap-3 rounded-lg border border-[#283144] bg-[#0f141e] p-2.5"
              >
                <label class="space-y-1">
                  <div class="flex justify-between text-slate-400">
                    <span>紙ノイズ量 (std)</span><span>{{ spec.paperGrainStd }}</span>
                  </div>
                  <input v-model.number="spec.paperGrainStd" type="range" min="0" max="4" step="0.2" class="w-full accent-indigo-400" />
                </label>
                <label class="space-y-1">
                  <div class="flex justify-between text-slate-400">
                    <span>シード</span><span>{{ spec.paperSeed }}</span>
                  </div>
                  <input v-model.number="spec.paperSeed" type="range" min="1" max="20" step="1" class="w-full accent-indigo-400" />
                </label>
              </div>

              <div
                v-if="spec.texture === 'image'"
                class="space-y-2.5 rounded-lg border border-[#283144] bg-[#0f141e] p-2.5"
              >
                <div class="flex items-center justify-between gap-2">
                  <label class="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-indigo-400/40 bg-indigo-500/15 px-2.5 py-1 text-[11px] font-medium text-indigo-200 hover:bg-indigo-500/25">
                    <span>テクスチャ画像を選択</span>
                    <input
                      type="file"
                      accept="image/*"
                      class="hidden"
                      @change="onTextureFileChange"
                    />
                  </label>
                  <span class="truncate text-[11px] text-slate-400">
                    {{ uploadedTextureName || (spec.textureImage ? '画像読み込み済み' : '未選択') }}
                  </span>
                </div>
                <div class="grid grid-cols-2 gap-3">
                  <label class="space-y-1">
                    <div class="flex justify-between text-slate-400">
                      <span>タイルサイズ</span><span>{{ spec.textureScale }}px</span>
                    </div>
                    <input v-model.number="spec.textureScale" type="range" min="16" max="200" step="2" class="w-full accent-indigo-400" />
                  </label>
                  <label class="space-y-1">
                    <div class="flex justify-between text-slate-400">
                      <span>濃さ</span><span>{{ Math.round(spec.textureOpacity * 100) }}%</span>
                    </div>
                    <input v-model.number="spec.textureOpacity" type="range" min="0.05" max="1" step="0.05" class="w-full accent-indigo-400" />
                  </label>
                </div>
                <label class="flex items-center justify-between gap-2">
                  <span class="text-slate-400">合成モード</span>
                  <select
                    v-model="spec.textureBlend"
                    class="rounded border border-[#2a3347] bg-[#161c28] px-2 py-1 text-slate-200 outline-none"
                  >
                    <option value="multiply">multiply（乗算・馴染む）</option>
                    <option value="overlay">overlay（コントラスト）</option>
                    <option value="soft-light">soft-light（柔らかめ）</option>
                    <option value="normal">normal（そのまま）</option>
                  </select>
                </label>
              </div>
            </section>

            <!-- 装飾 SVG アイコン -->
            <section class="space-y-2.5 border-t border-[#232938] pt-3">
              <div class="flex items-center justify-between">
                <h3 class="font-semibold text-slate-200">装飾アイコン（SVG）</h3>
                <div class="flex items-center gap-3">
                  <label class="flex cursor-pointer items-center gap-1.5 text-slate-300">
                    <input v-model="spec.rightChevron" type="checkbox" class="accent-amber-400" />
                    右端 &gt; 矢印
                  </label>
                  <label class="flex cursor-pointer items-center gap-1.5 text-slate-300">
                    <input v-model="spec.iconEnabled" type="checkbox" class="accent-amber-400" />
                    表示する
                  </label>
                </div>
              </div>

              <div v-if="spec.iconEnabled" class="space-y-2.5 rounded-lg border border-[#283144] bg-[#0f141e] p-2.5">
                <div class="flex flex-wrap items-center gap-2">
                  <select
                    :value="selectedBuiltinIconId"
                    class="flex-1 rounded border border-[#2a3347] bg-[#161c28] px-2 py-1 text-slate-200 outline-none"
                    @change="onSelectBuiltinIcon(($event.target as HTMLSelectElement).value)"
                  >
                    <option v-for="ic in BUILTIN_SVG_ICONS" :key="ic.id" :value="ic.id">
                      {{ ic.name }}
                    </option>
                    <option v-if="selectedBuiltinIconId === 'custom'" value="custom">
                      読み込み済み: {{ uploadedIconName }}
                    </option>
                  </select>

                  <label class="inline-flex cursor-pointer items-center rounded border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-500/25">
                    <span>SVG読込</span>
                    <input
                      type="file"
                      accept=".svg,image/svg+xml"
                      class="hidden"
                      @change="onIconFileChange"
                    />
                  </label>
                </div>

                <div v-if="spec.fillMode === 'gradient' || spec.outerColor2" class="grid grid-cols-3 gap-1.5">
                <button
                  v-for="gd in [
                    { id: 'vertical', label: '縦 ↓' },
                    { id: 'horizontal', label: '横 →' },
                    { id: 'diagonal', label: '斜め ↘' },
                  ] as const"
                  :key="gd.id"
                  type="button"
                  class="rounded-md border py-1 text-center text-[11px] transition"
                  :class="
                    spec.gradientDirection === gd.id
                      ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-200'
                      : 'border-[#283144] bg-[#171d2a] text-slate-400 hover:text-slate-200'
                  "
                  @click="spec.gradientDirection = gd.id"
                >
                  グラデ: {{ gd.label }}
                </button>
              </div>
              <div class="grid grid-cols-3 gap-2">
                  <label class="space-y-1">
                    <span class="text-slate-400">配置</span>
                    <select
                      v-model="spec.iconPosition"
                      class="w-full rounded border border-[#2a3347] bg-[#161c28] px-2 py-1 text-slate-200 outline-none"
                    >
                      <option value="left">左</option>
                      <option value="right">右</option>
                    </select>
                  </label>
                  <label class="space-y-1">
                    <span class="text-slate-400">アイコン色</span>
                    <input v-model="spec.iconColor" type="color" class="h-7 w-full cursor-pointer rounded border border-[#2a3347] bg-[#161c28]" />
                  </label>
                  <label class="space-y-1">
                    <div class="flex justify-between text-slate-400">
                      <span>サイズ</span><span>{{ spec.iconSize }}px</span>
                    </div>
                    <input v-model.number="spec.iconSize" type="range" min="12" max="40" class="w-full accent-amber-400" />
                  </label>
                </div>

                <label class="block space-y-1">
                  <div class="flex justify-between text-slate-400">
                    <span>文字との間隔</span><span>{{ spec.iconGap }}px</span>
                  </div>
                  <input v-model.number="spec.iconGap" type="range" min="2" max="24" class="w-full accent-amber-400" />
                </label>
              </div>
            </section>

            <section class="space-y-2.5 border-t border-[#232938] pt-3">
              <h3 class="font-semibold text-slate-200">枠線・二重枠・立体感</h3>
              <div v-if="spec.fillMode === 'gradient' || spec.outerColor2" class="grid grid-cols-3 gap-1.5">
                <button
                  v-for="gd in [
                    { id: 'vertical', label: '縦 ↓' },
                    { id: 'horizontal', label: '横 →' },
                    { id: 'diagonal', label: '斜め ↘' },
                  ] as const"
                  :key="gd.id"
                  type="button"
                  class="rounded-md border py-1 text-center text-[11px] transition"
                  :class="
                    spec.gradientDirection === gd.id
                      ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-200'
                      : 'border-[#283144] bg-[#171d2a] text-slate-400 hover:text-slate-200'
                  "
                  @click="spec.gradientDirection = gd.id"
                >
                  グラデ: {{ gd.label }}
                </button>
              </div>
              <div class="grid grid-cols-3 gap-2">
                <label class="space-y-1">
                  <div class="flex justify-between text-slate-400">
                    <span>外枠太さ</span><span>{{ spec.outerWidth }}px</span>
                  </div>
                  <input v-model.number="spec.outerWidth" type="range" min="0" max="8" step="0.5" class="w-full accent-indigo-400" />
                </label>
                <label class="space-y-1">
                  <div class="flex justify-between text-slate-400">
                    <span>内枠太さ</span><span>{{ spec.innerWidth }}px</span>
                  </div>
                  <input v-model.number="spec.innerWidth" type="range" min="0" max="8" step="0.5" class="w-full accent-indigo-400" />
                </label>
                <label class="space-y-1">
                  <div class="flex justify-between text-slate-400">
                    <span>内枠位置</span><span>{{ spec.innerOffset }}px</span>
                  </div>
                  <input v-model.number="spec.innerOffset" type="range" min="2" max="16" step="1" class="w-full accent-indigo-400" />
                </label>
              </div>
              <div class="grid grid-cols-4 gap-2">
                <label class="space-y-1">
                  <span class="text-slate-400">外枠上色</span>
                  <input v-model="spec.outerColor" type="color" class="h-8 w-full cursor-pointer rounded border border-[#2a3347] bg-[#0f141e]" />
                </label>
                <label class="space-y-1">
                  <div class="flex items-center justify-between text-slate-400">
                    <span>外枠下色</span>
                    <button
                      v-if="spec.outerColor2"
                      type="button"
                      class="text-[10px] text-slate-400 hover:text-white"
                      @click="spec.outerColor2 = ''"
                    >
                      解除
                    </button>
                  </div>
                  <input
                    :value="spec.outerColor2 || spec.outerColor"
                    type="color"
                    class="h-8 w-full cursor-pointer rounded border border-[#2a3347] bg-[#0f141e]"
                    @input="spec.outerColor2 = ($event.target as HTMLInputElement).value"
                  />
                </label>
                <label class="space-y-1">
                  <span class="text-slate-400">内枠色1</span>
                  <input v-model="spec.innerColor" type="color" class="h-8 w-full cursor-pointer rounded border border-[#2a3347] bg-[#0f141e]" />
                </label>
                <label class="space-y-1">
                  <div class="flex items-center justify-between text-slate-400">
                    <span>内枠色2</span>
                    <button
                      v-if="spec.innerColor2"
                      type="button"
                      class="text-[10px] text-slate-400 hover:text-white"
                      @click="spec.innerColor2 = ''"
                    >
                      解除
                    </button>
                  </div>
                  <input
                    :value="spec.innerColor2 || spec.innerColor"
                    type="color"
                    class="h-8 w-full cursor-pointer rounded border border-[#2a3347] bg-[#0f141e]"
                    @input="spec.innerColor2 = ($event.target as HTMLInputElement).value"
                  />
                </label>
              </div>
              <div v-if="spec.outerColor2" class="grid grid-cols-3 gap-1.5">
                <button
                  v-for="gd in [
                    { id: 'vertical', label: '縦 ↓' },
                    { id: 'horizontal', label: '横 →' },
                    { id: 'diagonal', label: '斜め ↘' },
                  ] as const"
                  :key="gd.id"
                  type="button"
                  class="rounded-md border py-1 text-center text-[11px] transition"
                  :class="
                    spec.outerGradientDirection === gd.id
                      ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-200'
                      : 'border-[#283144] bg-[#171d2a] text-slate-400 hover:text-slate-200'
                  "
                  @click="spec.outerGradientDirection = gd.id"
                >
                  外枠: {{ gd.label }}
                </button>
              </div>
              <div v-if="spec.innerColor2" class="grid grid-cols-3 gap-1.5">
                <button
                  v-for="gd in [
                    { id: 'vertical', label: '縦 ↓' },
                    { id: 'horizontal', label: '横 →' },
                    { id: 'diagonal', label: '斜め ↘' },
                  ] as const"
                  :key="gd.id"
                  type="button"
                  class="rounded-md border py-1 text-center text-[11px] transition"
                  :class="
                    spec.innerGradientDirection === gd.id
                      ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-200'
                      : 'border-[#283144] bg-[#171d2a] text-slate-400 hover:text-slate-200'
                  "
                  @click="spec.innerGradientDirection = gd.id"
                >
                  内枠: {{ gd.label }}
                </button>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <label class="space-y-1">
                  <span class="text-slate-400">装飾色</span>
                  <input v-model="spec.ornamentColor" type="color" class="h-8 w-full cursor-pointer rounded border border-[#2a3347] bg-[#0f141e]" />
                </label>
                <label class="space-y-1">
                  <span class="text-slate-400">シャドウ色</span>
                  <input v-model="spec.shadowColor" type="color" class="h-8 w-full cursor-pointer rounded border border-[#2a3347] bg-[#0f141e]" />
                </label>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <label class="space-y-1">
                  <div class="flex justify-between text-slate-400">
                    <span>下辺リム強調</span><span>{{ spec.outerBottomExtra }}px</span>
                  </div>
                  <input v-model.number="spec.outerBottomExtra" type="range" min="0" max="6" step="0.5" class="w-full accent-indigo-400" />
                </label>
                <label class="space-y-1">
                  <div class="flex justify-between text-slate-400">
                    <span>シャドウ濃さ</span><span>{{ Math.round(spec.shadowOpacity * 100) }}%</span>
                  </div>
                  <input v-model.number="spec.shadowOpacity" type="range" min="0" max="1" step="0.05" class="w-full accent-indigo-400" />
                </label>
              </div>
              <div class="grid grid-cols-3 gap-2">
                <label class="space-y-1">
                  <div class="flex justify-between text-slate-400">
                    <span>シャドウ横(X)</span><span>{{ spec.shadowOffsetX }}px</span>
                  </div>
                  <input v-model.number="spec.shadowOffsetX" type="range" min="-8" max="8" step="0.5" class="w-full accent-indigo-400" />
                </label>
                <label class="space-y-1">
                  <div class="flex justify-between text-slate-400">
                    <span>シャドウ縦(Y)</span><span>{{ spec.shadowHeight }}px</span>
                  </div>
                  <input v-model.number="spec.shadowHeight" type="range" min="0" max="12" step="0.5" class="w-full accent-indigo-400" />
                </label>
                <label class="space-y-1">
                  <div class="flex justify-between text-slate-400">
                    <span>ぼかし</span><span>{{ spec.shadowBlur }}px</span>
                  </div>
                  <input v-model.number="spec.shadowBlur" type="range" min="0" max="16" step="0.5" class="w-full accent-indigo-400" />
                </label>
              </div>
              <div class="flex flex-wrap gap-x-4 gap-y-2 pt-1 text-slate-300">
                <label class="flex cursor-pointer items-center gap-1.5">
                  <input v-model="spec.bevelLighting" type="checkbox" class="accent-indigo-400" />
                  上下ベベル立体感
                </label>
                <label class="flex cursor-pointer items-center gap-1.5">
                  <input v-model="spec.innerGlow" type="checkbox" class="accent-indigo-400" />
                  内側全周発光（ゼリー）
                </label>
                <label class="flex cursor-pointer items-center gap-1.5">
                  <input v-model="spec.glossHighlight" type="checkbox" class="accent-indigo-400" />
                  ツヤ点
                </label>
                <select
                  v-if="spec.glossHighlight"
                  v-model="spec.glossPosition"
                  class="rounded border border-[#2a3347] bg-[#0f141e] px-2 py-0.5 text-xs text-slate-200 outline-none"
                >
                  <option value="tl">左上</option>
                  <option value="tr">右上</option>
                </select>
              </div>
            </section>
          </template>

          <!-- TAB 3: 動き・SE -->
          <template v-else-if="activeTab === 'motion'">
            <section class="space-y-2.5">
              <h3 class="font-semibold text-slate-200">プレビュー状態</h3>
              <div class="grid grid-cols-3 gap-1.5">
                <button
                  v-for="st in [
                    { id: 'interactive', label: '対話（自動）' },
                    { id: 'normal', label: 'Normal固定' },
                    { id: 'hover', label: 'Hover固定' },
                    { id: 'pressed', label: 'Pressed固定' },
                    { id: 'selected', label: 'Selected固定' },
                    { id: 'disabled', label: 'Disabled固定' },
                  ] as const"
                  :key="st.id"
                  type="button"
                  class="rounded-md border py-1.5 text-center transition"
                  :class="
                    spec.previewState === st.id
                      ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-200'
                      : 'border-[#283144] bg-[#171d2a] text-slate-400 hover:text-slate-200'
                  "
                  @click="spec.previewState = st.id"
                >
                  {{ st.label }}
                </button>
              </div>
              <div class="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  v-for="ds in [
                    { id: 'fade', label: 'Disabled: 半透明グレー' },
                    { id: 'solid-gray', label: 'Disabled: 不透明グレー' },
                  ] as const"
                  :key="ds.id"
                  type="button"
                  class="rounded-md border py-1.5 text-center text-[11px] transition"
                  :class="
                    spec.disabledStyle === ds.id
                      ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-200'
                      : 'border-[#283144] bg-[#171d2a] text-slate-400 hover:text-slate-200'
                  "
                  @click="spec.disabledStyle = ds.id"
                >
                  {{ ds.label }}
                </button>
              </div>
            </section>

            <section class="space-y-2.5 border-t border-[#232938] pt-3">
              <h3 class="font-semibold text-slate-200">ホバー＆押下リアクション</h3>
              <div class="grid grid-cols-2 gap-3">
                <label class="space-y-1">
                  <div class="flex justify-between text-slate-400">
                    <span>ホバー拡大</span><span>{{ spec.hoverScale }}x</span>
                  </div>
                  <input v-model.number="spec.hoverScale" type="range" min="1" max="1.15" step="0.01" class="w-full accent-indigo-400" />
                </label>
                <label class="space-y-1">
                  <div class="flex justify-between text-slate-400">
                    <span>ホバー浮き上がり</span><span>{{ spec.hoverLift }}px</span>
                  </div>
                  <input v-model.number="spec.hoverLift" type="range" min="0" max="10" class="w-full accent-indigo-400" />
                </label>
                <label class="space-y-1">
                  <div class="flex justify-between text-slate-400">
                    <span>押下縮小</span><span>{{ spec.pressScale }}x</span>
                  </div>
                  <input v-model.number="spec.pressScale" type="range" min="0.88" max="1" step="0.01" class="w-full accent-indigo-400" />
                </label>
                <label class="space-y-1">
                  <div class="flex justify-between text-slate-400">
                    <span>押下沈み込み</span><span>{{ spec.pressSink }}px</span>
                  </div>
                  <input v-model.number="spec.pressSink" type="range" min="0" max="10" class="w-full accent-indigo-400" />
                </label>
              </div>

              <label class="block space-y-1 pt-1">
                <span class="text-slate-400">イージング（手触り）</span>
                <div class="grid grid-cols-3 gap-1.5">
                  <button
                    v-for="ez in [
                      { id: 'bouncy', label: 'ぷにっと弾力' },
                      { id: 'snappy', label: 'キレ重視' },
                      { id: 'standard', label: '標準' },
                    ] as const"
                    :key="ez.id"
                    type="button"
                    class="rounded-md border py-1.5 text-center transition"
                    :class="
                      spec.easing === ez.id
                        ? 'border-indigo-400/60 bg-indigo-500/20 text-indigo-200'
                        : 'border-[#283144] bg-[#171d2a] text-slate-400 hover:text-slate-200'
                    "
                    @click="spec.easing = ez.id"
                  >
                    {{ ez.label }}
                  </button>
                </div>
              </label>

              <div class="flex flex-col gap-2 pt-1 text-slate-300">
                <label class="flex cursor-pointer items-center gap-2">
                  <input v-model="spec.hoverGlow" type="checkbox" class="accent-indigo-400" />
                  ホバー時の発光・明度アップ
                </label>
                <label class="flex cursor-pointer items-center gap-2">
                  <input v-model="spec.sheenSweep" type="checkbox" class="accent-indigo-400" />
                  ホバー時の光沢スイープ演出
                </label>
                <label class="flex cursor-pointer items-center gap-2">
                  <input v-model="spec.disabledShake" type="checkbox" class="accent-indigo-400" />
                  Disabled クリック時の拒否シェイク
                </label>
              </div>
            </section>
          </template>

          <!-- TAB 4: 書き出し -->
          <template v-else>
            <section class="space-y-3">
              <div class="space-y-1.5">
                <div class="flex items-center justify-between">
                  <span class="font-semibold text-slate-200">CSS（SVG埋め込み）</span>
                  <button
                    type="button"
                    class="inline-flex items-center gap-1 rounded border border-[#2a3347] bg-[#19202e] px-2 py-1 text-[11px] text-slate-200 hover:border-indigo-400"
                    @click="copyText('css', exportedCssSnippet)"
                  >
                    <Check v-if="copiedKey === 'css'" class="h-3 w-3 text-emerald-400" />
                    <Copy v-else class="h-3 w-3" />
                    {{ copiedKey === 'css' ? 'コピー済み' : 'コピー' }}
                  </button>
                </div>
                <pre class="max-h-36 overflow-auto rounded-lg border border-[#232938] bg-[#0b0e14] p-2.5 text-[11px] text-slate-300">{{ exportedCssSnippet }}</pre>
              </div>

              <div class="space-y-1.5">
                <div class="flex items-center justify-between">
                  <span class="font-semibold text-slate-200">SVG コード</span>
                  <button
                    type="button"
                    class="inline-flex items-center gap-1 rounded border border-[#2a3347] bg-[#19202e] px-2 py-1 text-[11px] text-slate-200 hover:border-indigo-400"
                    @click="copyText('svg', exportedSvg)"
                  >
                    <Check v-if="copiedKey === 'svg'" class="h-3 w-3 text-emerald-400" />
                    <Copy v-else class="h-3 w-3" />
                    {{ copiedKey === 'svg' ? 'コピー済み' : 'コピー' }}
                  </button>
                </div>
                <pre class="max-h-28 overflow-auto rounded-lg border border-[#232938] bg-[#0b0e14] p-2.5 text-[11px] text-slate-300">{{ exportedSvg }}</pre>
              </div>

              <div class="space-y-1.5">
                <div class="flex items-center justify-between">
                  <span class="font-semibold text-slate-200">仕様 JSON</span>
                  <button
                    type="button"
                    class="inline-flex items-center gap-1 rounded border border-[#2a3347] bg-[#19202e] px-2 py-1 text-[11px] text-slate-200 hover:border-indigo-400"
                    @click="copyText('json', exportedJson)"
                  >
                    <Check v-if="copiedKey === 'json'" class="h-3 w-3 text-emerald-400" />
                    <Copy v-else class="h-3 w-3" />
                    {{ copiedKey === 'json' ? 'コピー済み' : 'コピー' }}
                  </button>
                </div>
                <pre class="max-h-28 overflow-auto rounded-lg border border-[#232938] bg-[#0b0e14] p-2.5 text-[11px] text-slate-300">{{ exportedJson }}</pre>
              </div>
            </section>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>
