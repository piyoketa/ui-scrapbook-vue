<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useScrapbookStore } from './stores/useScrapbookStore'
import type { SourceKind } from './types/scrapbook'
import HeaderBar from './components/HeaderBar.vue'
import ThemeSidebar from './components/ThemeSidebar.vue'
import ScrapGrid from './components/ScrapGrid.vue'
import ScrapDetailView from './components/ScrapDetailView.vue'
import SourceView from './components/SourceView.vue'
import NewScrapModal from './components/NewScrapModal.vue'
import ThemeManagerModal from './components/ThemeManagerModal.vue'

const {
  loadBundle,
  selectedThemeId,
  selectedGameId,
  selectedSourceKind,
  searchQuery,
} = useScrapbookStore()

const activeScrapId = ref<string | null>(null)
const activeSourcePage = ref<{ sourceId: string; highlightScrapId?: string | null } | null>(
  null
)
const showNewScrapModal = ref(false)
const newScrapInitialSourceId = ref<string | null>(null)
const showThemeManager = ref(false)

let isApplyingPopState = false

const VALID_KINDS = new Set<SourceKind>(['screenshot', 'tweet', 'video', 'web', 'other'])

function applyUrlToState() {
  const params = new URLSearchParams(window.location.search)
  selectedThemeId.value = params.get('theme') || null
  selectedGameId.value = params.get('game') || null

  const kind = params.get('kind') as SourceKind | null
  selectedSourceKind.value = kind && VALID_KINDS.has(kind) ? kind : 'all'
  searchQuery.value = params.get('q') ?? ''

  const view = params.get('view')
  const id = params.get('id')
  const scrapParam = params.get('scrap')
  if (view === 'source' && id) {
    activeSourcePage.value = { sourceId: id, highlightScrapId: scrapParam || null }
    activeScrapId.value = null
  } else if (view === 'scrap' && id) {
    activeScrapId.value = id
    activeSourcePage.value = null
  } else {
    activeSourcePage.value = null
    activeScrapId.value = null
  }
}

function buildUrlFromState(): string {
  const params = new URLSearchParams()
  if (selectedThemeId.value) params.set('theme', selectedThemeId.value)
  if (selectedGameId.value) params.set('game', selectedGameId.value)
  if (selectedSourceKind.value !== 'all') params.set('kind', selectedSourceKind.value)
  if (searchQuery.value.trim()) params.set('q', searchQuery.value)

  if (activeSourcePage.value) {
    params.set('view', 'source')
    params.set('id', activeSourcePage.value.sourceId)
    if (activeSourcePage.value.highlightScrapId) {
      params.set('scrap', activeSourcePage.value.highlightScrapId)
    }
  } else if (activeScrapId.value) {
    params.set('view', 'scrap')
    params.set('id', activeScrapId.value)
  }

  const qs = params.toString()
  return qs ? `${window.location.pathname}?${qs}` : window.location.pathname
}

function syncUrl(replace = false) {
  if (isApplyingPopState) return
  const nextUrl = buildUrlFromState()
  const currentUrl = `${window.location.pathname}${window.location.search}`
  if (nextUrl === currentUrl) return
  if (replace) {
    window.history.replaceState(null, '', nextUrl)
  } else {
    window.history.pushState(null, '', nextUrl)
  }
}

function onPopState() {
  isApplyingPopState = true
  applyUrlToState()
  window.scrollTo({ top: 0 })
  void nextTick(() => {
    isApplyingPopState = false
  })
}

watch(
  [selectedThemeId, selectedGameId, selectedSourceKind, activeScrapId, activeSourcePage],
  () => {
    syncUrl(false)
  },
  { deep: true }
)

watch(searchQuery, () => {
  syncUrl(true)
})

onMounted(() => {
  isApplyingPopState = true
  applyUrlToState()
  void nextTick(() => {
    isApplyingPopState = false
  })
  window.addEventListener('popstate', onPopState)
  void loadBundle()
})

onBeforeUnmount(() => {
  window.removeEventListener('popstate', onPopState)
})

function openDetail(scrapId: string) {
  activeSourcePage.value = null
  activeScrapId.value = scrapId
  window.scrollTo({ top: 0 })
}

function openSource(sourceId: string, highlightScrapId?: string) {
  activeSourcePage.value = { sourceId, highlightScrapId }
  window.scrollTo({ top: 0 })
}

function backToList() {
  activeSourcePage.value = null
  activeScrapId.value = null
  window.scrollTo({ top: 0 })
}

function openNewScrap(initialSourceId: string | null = null) {
  activeSourcePage.value = null
  newScrapInitialSourceId.value = initialSourceId
  showNewScrapModal.value = true
}

function onScrapCreated(scrapId: string) {
  showNewScrapModal.value = false
  newScrapInitialSourceId.value = null
  activeScrapId.value = scrapId
  window.scrollTo({ top: 0 })
}
</script>

<template>
  <div class="min-h-screen bg-[#0d1016] text-[#e6eaf2]">
    <HeaderBar
      @open-new-scrap="openNewScrap(null)"
      @open-theme-manager="showThemeManager = true"
    />

    <!-- Source Full-Page View -->
    <SourceView
      v-if="activeSourcePage"
      :source-id="activeSourcePage.sourceId"
      :highlight-scrap-id="activeSourcePage.highlightScrapId"
      @back="backToList"
      @open-scrap="openDetail"
      @crop-from-source="(sourceId) => openNewScrap(sourceId)"
    />

    <!-- Scrap Detail Full-Page View -->
    <ScrapDetailView
      v-else-if="activeScrapId"
      :scrap-id="activeScrapId"
      @back="backToList"
      @open-source="openSource"
    />

    <!-- Main Library View -->
    <div v-else class="mx-auto flex max-w-[1680px] flex-col lg:flex-row">
      <ThemeSidebar />
      <ScrapGrid
        @open-detail="openDetail"
        @open-source="openSource"
        @open-new-scrap="openNewScrap(null)"
      />
    </div>

    <NewScrapModal
      v-if="showNewScrapModal"
      :initial-source-id="newScrapInitialSourceId"
      @close="showNewScrapModal = false"
      @created="onScrapCreated"
    />

    <ThemeManagerModal
      v-if="showThemeManager"
      @close="showThemeManager = false"
    />
  </div>
</template>
