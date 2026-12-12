<script setup lang="ts">
import { computed } from 'vue'
import { BookOpen, ExternalLink, Globe, MessageSquareQuote, Tag } from 'lucide-vue-next'
import { useScrapbookStore } from '../stores/useScrapbookStore'
import type { ArticleItem } from '../types/scrapbook'
import TweetEmbed from './TweetEmbed.vue'

const props = defineProps<{
  article: ArticleItem
}>()

const { themeMap, selectedThemeId, getArticleThumbnailUrl } = useScrapbookStore()

const isTweetArticle = computed(
  () =>
    props.article.kind === 'tweet' ||
    /(?:twitter\.com|x\.com)\/[^/]+\/status\/\d+/.test(props.article.url)
)

const thumbnailUrl = computed(() => getArticleThumbnailUrl(props.article))

const domainLabel = computed(() => {
  if (props.article.siteName) return props.article.siteName
  if (isTweetArticle.value) return 'X (Twitter)'
  try {
    return new URL(props.article.url).hostname
  } catch {
    return props.article.url
  }
})

const themeBadges = computed(() =>
  props.article.themeIds
    .map((id) => ({ id, name: themeMap.value.get(id)?.name ?? id }))
    .filter((t) => Boolean(t.name))
)
</script>

<template>
  <!-- Tweet Article Card -->
  <article
    v-if="isTweetArticle"
    class="group flex flex-col overflow-hidden rounded-xl border border-amber-500/25 bg-[#151a24] transition duration-200 hover:-translate-y-0.5 hover:border-amber-400/60 hover:bg-[#191f2b] hover:shadow-lg hover:shadow-black/40"
  >
    <!-- Header -->
    <div class="flex items-center justify-between gap-2 border-b border-[#222838] bg-[#10141d] px-3.5 py-2.5">
      <div class="flex min-w-0 items-center gap-1.5 text-[11px] text-slate-400">
        <span
          class="inline-flex shrink-0 items-center gap-1 rounded border border-amber-400/35 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200"
        >
          <BookOpen class="h-2.5 w-2.5 text-amber-300" />
          <span>解説記事</span>
        </span>
        <MessageSquareQuote class="h-3 w-3 shrink-0 text-sky-400" />
        <span class="truncate font-medium text-slate-300">{{ domainLabel }}</span>
        <span v-if="article.author" class="truncate text-slate-500">· {{ article.author }}</span>
      </div>
      <a
        :href="article.url"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-slate-400 transition hover:bg-[#1b2232] hover:text-amber-200"
        title="元のツイートを開く"
      >
        <span>開く</span>
        <ExternalLink class="h-3 w-3" />
      </a>
    </div>

    <!-- Tweet Embed -->
    <div class="relative w-full overflow-hidden border-b border-[#222838] bg-[#0e121a] p-2">
      <TweetEmbed :tweet-url="article.url" :compact="true" />
    </div>

    <!-- Content / Tags -->
    <div class="flex min-w-0 flex-1 flex-col justify-between gap-2 p-3.5">
      <div class="space-y-1">
        <h3 class="text-sm font-bold leading-snug text-slate-100">
          {{ article.title }}
        </h3>
        <p
          v-if="article.note || article.description"
          class="line-clamp-2 text-xs leading-relaxed text-slate-400"
        >
          {{ article.note || article.description }}
        </p>
      </div>

      <div v-if="themeBadges.length > 0" class="flex flex-wrap items-center gap-1.5 pt-0.5">
        <button
          v-for="badge in themeBadges"
          :key="badge.id"
          type="button"
          class="inline-flex items-center gap-1 rounded-md border border-[#2a3246] bg-[#10141d] px-2 py-0.5 text-[10px] font-medium text-slate-300 transition hover:border-amber-400/50 hover:text-amber-200"
          @click="selectedThemeId = badge.id"
        >
          <Tag class="h-2.5 w-2.5 text-amber-400/80" />
          <span>{{ badge.name }}</span>
        </button>
      </div>
    </div>
  </article>

  <!-- Web Article Card -->
  <a
    v-else
    :href="article.url"
    target="_blank"
    rel="noopener noreferrer"
    class="group flex flex-col overflow-hidden rounded-xl border border-amber-500/25 bg-[#151a24] transition duration-200 hover:-translate-y-0.5 hover:border-amber-400/60 hover:bg-[#191f2b] hover:shadow-lg hover:shadow-black/40"
  >
    <!-- Thumbnail (full image, unobstructed) -->
    <div
      class="relative flex aspect-[1200/630] w-full items-center justify-center overflow-hidden border-b border-[#222838] bg-[#0b0e15]"
    >
      <img
        v-if="thumbnailUrl"
        :src="thumbnailUrl"
        :alt="article.title"
        loading="lazy"
        class="h-full w-full object-contain transition duration-300 group-hover:scale-[1.02]"
      />
      <div
        v-else
        class="flex h-full w-full items-center justify-center text-amber-400/50"
      >
        <BookOpen class="h-9 w-9" />
      </div>
    </div>

    <!-- Content -->
    <div class="flex min-w-0 flex-1 flex-col justify-between gap-2.5 p-3.5">
      <div class="space-y-1.5">
        <div class="flex items-center justify-between gap-2 text-[11px] text-slate-400">
          <div class="flex min-w-0 items-center gap-1.5">
            <span
              class="inline-flex shrink-0 items-center gap-1 rounded border border-amber-400/35 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200"
            >
              <BookOpen class="h-2.5 w-2.5 text-amber-300" />
              <span>解説記事</span>
            </span>
            <Globe class="h-3 w-3 shrink-0 text-amber-400/80" />
            <span class="truncate font-medium text-slate-300">{{ domainLabel }}</span>
            <span v-if="article.author" class="truncate text-slate-500">· {{ article.author }}</span>
          </div>
          <ExternalLink class="h-3.5 w-3.5 shrink-0 text-slate-500 transition group-hover:text-amber-300" />
        </div>

        <h3 class="text-sm font-bold leading-snug text-slate-100 transition group-hover:text-amber-200">
          {{ article.title }}
        </h3>

        <p
          v-if="article.note || article.description"
          class="line-clamp-2 text-xs leading-relaxed text-slate-400"
        >
          {{ article.note || article.description }}
        </p>
      </div>

      <div v-if="themeBadges.length > 0" class="flex flex-wrap items-center gap-1.5 pt-0.5">
        <button
          v-for="badge in themeBadges"
          :key="badge.id"
          type="button"
          class="inline-flex items-center gap-1 rounded-md border border-[#2a3246] bg-[#10141d] px-2 py-0.5 text-[10px] font-medium text-slate-300 transition hover:border-amber-400/50 hover:text-amber-200"
          @click.prevent.stop="selectedThemeId = badge.id"
        >
          <Tag class="h-2.5 w-2.5 text-amber-400/80" />
          <span>{{ badge.name }}</span>
        </button>
      </div>
    </div>
  </a>
</template>
