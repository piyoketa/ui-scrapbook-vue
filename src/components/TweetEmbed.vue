<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ExternalLink, Loader2, MessageSquareQuote } from 'lucide-vue-next'

const props = defineProps<{
  tweetUrl: string
  compact?: boolean
}>()

const rootRef = ref<HTMLElement | null>(null)
const containerRef = ref<HTMLElement | null>(null)
const isVisible = ref(false)
const loading = ref(true)
const failed = ref(false)

let observer: IntersectionObserver | null = null

const tweetId = computed(() => {
  const match = /(?:twitter\.com|x\.com)\/[^/]+\/status\/(\d+)/.exec(props.tweetUrl)
  return match?.[1] ?? null
})

interface TwttrGlobal {
  widgets?: {
    createTweet: (
      id: string,
      el: HTMLElement,
      options?: Record<string, unknown>
    ) => Promise<HTMLElement | undefined>
  }
}

function loadTwitterWidgetsScript(): Promise<TwttrGlobal | null> {
  const win = window as unknown as { twttr?: TwttrGlobal }
  if (win.twttr?.widgets) {
    return Promise.resolve(win.twttr)
  }

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://platform.twitter.com/widgets.js"]'
    )
    if (existing) {
      existing.addEventListener('load', () => resolve(win.twttr ?? null), { once: true })
      existing.addEventListener('error', () => resolve(null), { once: true })
      setTimeout(() => resolve(win.twttr ?? null), 4000)
      return
    }

    const script = document.createElement('script')
    script.src = 'https://platform.twitter.com/widgets.js'
    script.async = true
    script.charset = 'utf-8'
    script.onload = () => resolve(win.twttr ?? null)
    script.onerror = () => resolve(null)
    document.head.appendChild(script)
  })
}

async function renderEmbed() {
  if (!isVisible.value || !containerRef.value) return
  containerRef.value.innerHTML = ''
  failed.value = false

  if (!tweetId.value) {
    loading.value = false
    failed.value = true
    return
  }

  loading.value = true
  try {
    const twttr = await loadTwitterWidgetsScript()
    if (!twttr?.widgets || !containerRef.value) {
      failed.value = true
      return
    }
    const options: Record<string, unknown> = {
      theme: 'dark',
      lang: 'ja',
      dnt: true,
      align: 'center',
    }
    if (props.compact) {
      options.conversation = 'none'
    }
    const el = await twttr.widgets.createTweet(tweetId.value, containerRef.value, options)
    if (!el) {
      failed.value = true
    }
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

watch(
  () => [props.tweetUrl, isVisible.value],
  () => {
    if (isVisible.value) {
      void renderEmbed()
    }
  }
)

onMounted(() => {
  if (typeof IntersectionObserver === 'undefined' || !rootRef.value) {
    isVisible.value = true
    return
  }
  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        isVisible.value = true
        observer?.disconnect()
        observer = null
      }
    },
    { rootMargin: '200px' }
  )
  observer.observe(rootRef.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
})
</script>

<template>
  <div
    ref="rootRef"
    class="flex flex-col items-center justify-center rounded-xl bg-[#0e121a]"
    :class="compact ? 'p-1' : 'border border-[#262d3d] p-4'"
  >
    <div v-if="loading" class="flex items-center gap-2 py-8 text-xs text-slate-400">
      <Loader2 class="h-4 w-4 animate-spin text-sky-400" />
      <span>X (Tweet) を読み込み中...</span>
    </div>

    <div ref="containerRef" class="w-full max-w-[550px]" />

    <div v-if="failed" class="flex flex-col items-center gap-3 py-6 px-3 text-center">
      <MessageSquareQuote class="h-8 w-8 text-sky-400/80" />
      <p class="text-xs text-slate-300">
        X埋め込みの読み込みに失敗しました。
      </p>
      <a
        :href="tweetUrl"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-medium text-sky-200 hover:bg-sky-500/25"
      >
        <span>X (Twitter) で直接開く</span>
        <ExternalLink class="h-3.5 w-3.5" />
      </a>
    </div>
  </div>
</template>
