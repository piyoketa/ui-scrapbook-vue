<script setup lang="ts">
import { computed, ref } from 'vue'
import { ChevronRight, Lock, Star, Video } from 'lucide-vue-next'
import '../playground/fonts.css'
import type { ButtonSpec } from '../playground/buttonSpec'
import { buildButtonOutlinePath, renderButtonSvg } from '../playground/svgShape'
import { normalizeSvgToCurrentColor } from '../playground/svgIconUtils'
import { playDisabledSe, playHoverSe, playPressSe } from '../playground/soundEffects'

const props = withDefaults(
  defineProps<{
    spec: ButtonSpec
    idPrefix: string
    forcedState?: 'normal' | 'hover' | 'pressed' | 'disabled' | 'selected'
    interactive?: boolean
  }>(),
  {
    forcedState: undefined,
    interactive: true,
  },
)

const isHovered = ref(false)
const isPressed = ref(false)
const isShaking = ref(false)

const effectiveState = computed(() => {
  if (props.forcedState) return props.forcedState
  if (props.spec.previewState !== 'interactive') return props.spec.previewState
  if (isPressed.value) return 'pressed'
  if (isHovered.value) return 'hover'
  return 'normal'
})

const rendered = computed(() => renderButtonSvg(props.spec, props.idPrefix))
const normalizedIconSvg = computed(() =>
  props.spec.iconEnabled && props.spec.iconSvg
    ? normalizeSvgToCurrentColor(props.spec.iconSvg)
    : '',
)
const clipOutlinePath = computed(() =>
  buildButtonOutlinePath(props.spec.width, props.spec.height, 0, props.spec, true),
)

const easingCss = computed(() => {
  if (props.spec.easing === 'bouncy') return 'cubic-bezier(0.34, 1.56, 0.64, 1)'
  if (props.spec.easing === 'snappy') return 'cubic-bezier(0.2, 0.9, 0.2, 1)'
  return 'cubic-bezier(0.4, 0, 0.2, 1)'
})

const wrapperStyle = computed(() => {
  const st = effectiveState.value
  const s = props.spec
  let tx = 0
  let ty = 0
  let scale = 1
  let filterParts: string[] = []
  let opacity = 1

  // Base drop shadow
  if (s.shadowOffsetX !== 0 || s.shadowHeight > 0 || s.shadowBlur > 0) {
    const sx = st === 'pressed' ? 0 : s.shadowOffsetX
    const sy = st === 'pressed' ? 1 : s.shadowHeight
    const alpha = Math.round(Math.min(1, Math.max(0, s.shadowOpacity)) * 255)
      .toString(16)
      .padStart(2, '0')
    filterParts.push(`drop-shadow(${sx}px ${sy}px ${s.shadowBlur}px ${s.shadowColor}${alpha})`)
  }

  if (st === 'hover') {
    scale = s.hoverScale
    ty = -s.hoverLift
    if (s.hoverGlow) {
      filterParts.push('brightness(1.07)')
      filterParts.push(`drop-shadow(0 0 10px ${s.ornamentColor}66)`)
    }
  } else if (st === 'pressed') {
    scale = s.pressScale
    ty = s.pressSink
    filterParts.push('brightness(0.94)')
  } else if (st === 'selected') {
    scale = 1.03
    filterParts.push(`drop-shadow(0 0 8px #fbbf24aa)`)
  } else if (st === 'disabled') {
    if (s.disabledStyle === 'solid-gray') {
      opacity = 1
      filterParts.push('grayscale(1) brightness(0.76) contrast(1.06)')
    } else {
      opacity = 0.48
      filterParts.push('grayscale(0.75)')
    }
  }

  const skew = s.skewX !== 0 ? ` skewX(${s.skewX}deg)` : ''

  return {
    width: `${s.width}px`,
    height: `${s.height}px`,
    transform: `translate(${tx}px, ${ty}px) scale(${scale})${skew}`,
    transition: `transform 180ms ${easingCss.value}, filter 180ms ease, opacity 180ms ease`,
    filter: filterParts.length > 0 ? filterParts.join(' ') : 'none',
    opacity,
  }
})

const labelStyle = computed(() => {
  const s = props.spec
  const fontMap = {
    sans: 'system-ui, -apple-system, sans-serif',
    serif: "var(--rs-font-game, 'Roge Sevens Numerals', 'EB Garamond', 'Kaisei Tokumin', serif)",
    mono: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    pixel: "'MaruMonica', monospace",
  }
  return {
    fontSize: `${s.fontSize}px`,
    fontFamily: fontMap[s.fontStyle],
    fontWeight: s.fontWeight,
    color: s.textColor,
    WebkitTextStroke:
      s.textStrokeWidth > 0 ? `${s.textStrokeWidth}px ${s.textStrokeColor}` : undefined,
    paintOrder: s.textStrokeWidth > 0 ? 'stroke fill' : undefined,
    transform: s.skewX !== 0 ? `skewX(${-s.skewX}deg)` : undefined,
  }
})

function onEnter() {
  if (!props.interactive || props.forcedState) return
  if (props.spec.previewState === 'disabled') return
  isHovered.value = true
  if (props.spec.soundEnabled && props.spec.previewState === 'interactive') {
    playHoverSe()
  }
}

function onLeave() {
  isHovered.value = false
  isPressed.value = false
}

function onPointerDown() {
  if (!props.interactive || props.forcedState) return
  if (props.spec.previewState === 'disabled') {
    if (props.spec.soundEnabled) playDisabledSe()
    if (props.spec.disabledShake) {
      isShaking.value = false
      requestAnimationFrame(() => {
        isShaking.value = true
      })
    }
    return
  }
  isPressed.value = true
  if (props.spec.soundEnabled && props.spec.previewState === 'interactive') {
    playPressSe()
  }
}

function onPointerUp() {
  isPressed.value = false
}
</script>

<template>
  <button
    type="button"
    class="relative inline-flex select-none items-center justify-center bg-transparent p-0 outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
    :class="[
      effectiveState === 'disabled' ? 'cursor-not-allowed' : 'cursor-pointer',
      isShaking ? 'animate-btn-shake' : '',
    ]"
    :style="wrapperStyle"
    @mouseenter="onEnter"
    @mouseleave="onLeave"
    @pointerdown="onPointerDown"
    @pointerup="onPointerUp"
    @animationend="isShaking = false"
  >
    <!-- 動的 SVG シルエット・枠・テクスチャ・オーナメント -->
    <img
      v-if="rendered.isPixelated"
      :src="rendered.dataUri"
      alt=""
      aria-hidden="true"
      class="pointer-events-none absolute max-w-none"
      :style="{
        left: `${-rendered.pad}px`,
        top: `${-rendered.pad}px`,
        width: `${rendered.totalWidth}px`,
        height: `${rendered.totalHeight}px`,
        imageRendering: 'pixelated',
      }"
    />
    <div
      v-else
      class="pointer-events-none absolute"
      :style="{
        left: `${-rendered.pad}px`,
        top: `${-rendered.pad}px`,
        width: `${rendered.totalWidth}px`,
        height: `${rendered.totalHeight}px`,
      }"
      v-html="rendered.svgMarkup"
    />

    <!-- ホバー光沢スイープ (輪郭でクリップ) -->
    <div
      v-if="spec.sheenSweep && effectiveState === 'hover'"
      class="pointer-events-none absolute inset-0 overflow-hidden"
      :style="{ clipPath: `path('${clipOutlinePath}')` }"
    >
      <div class="animate-btn-sheen absolute -inset-y-4 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/45 to-transparent" />
    </div>

    <!-- ラベル＆装飾アイコン -->
    <span
      class="relative z-10 inline-flex items-center justify-center px-4 text-center font-bold leading-snug tracking-wide drop-shadow-[0_1px_0_rgba(255,255,255,0.25)]"
      :class="spec.iconPosition === 'right' ? 'flex-row-reverse' : 'flex-row'"
      :style="{ ...labelStyle, gap: `${spec.iconGap}px` }"
    >
      <span
        v-if="normalizedIconSvg"
        class="inline-flex shrink-0 items-center justify-center"
        :style="{
          width: `${spec.iconSize}px`,
          height: `${spec.iconSize}px`,
          color: spec.iconColor,
        }"
        v-html="normalizedIconSvg"
      />
      <span>{{ spec.label }}</span>
    </span>

    <!-- 右端ナビゲーション矢印 (>) -->
    <ChevronRight
      v-if="spec.rightChevron"
      class="pointer-events-none absolute right-4 top-1/2 z-10 h-5 w-5 -translate-y-1/2"
      :style="{ color: spec.rightChevronColor }"
      :stroke-width="2"
    />

    <!-- 枠跨ぎスロット：上タブ -->
    <span
      v-if="spec.crossSlots.topTab"
      class="pointer-events-none absolute -top-3.5 left-1/2 z-20 -translate-x-1/2 rounded-t-md border-2 px-3 py-0.5 text-[11px] font-bold shadow-sm"
      :style="{
        backgroundColor: spec.bgColor,
        borderColor: spec.outerColor,
        color: spec.textColor,
      }"
    >
      {{ spec.crossSlots.topTabText || 'タブ' }}
    </span>

    <!-- 枠跨ぎスロット：右上 ×ボタン -->
    <span
      v-if="spec.crossSlots.closeBtn"
      class="pointer-events-none absolute -right-2.5 -top-2.5 z-20 flex h-6 w-6 items-center justify-center rounded-md border-2 text-xs font-bold shadow"
      :style="{
        backgroundColor: spec.outerColor,
        borderColor: spec.bgColor,
        color: spec.bgColor,
      }"
    >
      ×
    </span>

    <!-- 枠跨ぎスロット：下部決定バッジ -->
    <span
      v-if="spec.crossSlots.bottomBadge"
      class="pointer-events-none absolute -bottom-3.5 left-1/2 z-20 -translate-x-1/2 rounded-md border-2 px-3.5 py-0.5 text-[11px] font-bold shadow"
      :style="{
        backgroundColor: spec.outerColor,
        borderColor: spec.bgColor,
        color: spec.bgColor,
      }"
    >
      {{ spec.crossSlots.bottomBadgeText || '決定ボタン' }}
    </span>

    <!-- 枠跨ぎスロット：右下アイコンバッジ -->
    <span
      v-if="spec.crossSlots.bottomRightBadge"
      class="pointer-events-none absolute -bottom-3 -right-2.5 z-20 flex h-8 w-10 items-center justify-center rounded-lg border-[2.5px] border-[#1f1916] bg-white text-[#1f1916] shadow-md"
    >
      <Video v-if="spec.crossSlots.bottomRightBadgeIcon === 'video'" class="h-4 w-4 fill-current" />
      <Star v-else-if="spec.crossSlots.bottomRightBadgeIcon === 'star'" class="h-4 w-4 fill-current" />
      <Lock v-else class="h-4 w-4" />
    </span>
  </button>
</template>

<style scoped>
@keyframes btn-sheen {
  0% {
    transform: translateX(-160%) skewX(-18deg);
  }
  100% {
    transform: translateX(360%) skewX(-18deg);
  }
}

.animate-btn-sheen {
  animation: btn-sheen 0.65s ease-out forwards;
}

@keyframes btn-shake {
  0%,
  100% {
    transform: translateX(0);
  }
  20% {
    transform: translateX(-5px);
  }
  40% {
    transform: translateX(5px);
  }
  60% {
    transform: translateX(-3px);
  }
  80% {
    transform: translateX(3px);
  }
}

.animate-btn-shake {
  animation: btn-shake 0.3s ease-in-out;
}
</style>
