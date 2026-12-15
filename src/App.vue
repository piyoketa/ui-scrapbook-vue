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
import GameDetailView from './components/GameDetailView.vue'
import ButtonPlayground from './components/ButtonPlayground.vue'

const {
  loadBundle,
  selectedThemeId,
  selectedGameId,
  selectedSourceKind,
  searchQuery,
} = useScrapbookStore()

const activeScrapId = ref<string | null>(null)
const activeGameId = ref<string | null>(null)
const activePlayground = ref(false)
const activeSourcePage = ref<{ sourceId: string; highlightScrapId?: string | null } | null>(
  null
)
const showNewScrapModal = ref(false)
const newScrapInitialSourceId = ref<string | null>(null)
const showThemeManager = ref(false)

let isApplyingPopState = false
let savedListScrollY = 0
let savedGameScrollY = 0

function isOnMainList(): boolean {
  return !activePlayground.value && !activeSourcePage.value && !activeScrapId.value && !activeGameId.value
}

function isOnGameDetail(): boolean {
  return Boolean(activeGameId.value) && !activeSourcePage.value && !activeScrapId.value && !activePlayground.value
}

function saveCurrentScroll() {
  if (isOnMainList()) {
    savedListScrollY = window.scrollY
  } else if (isOnGameDetail()) {
    savedGameScrollY = window.scrollY
  }
}

function restoreScroll(y: number) {
  void nextTick(() => {
    requestAnimationFrame(() => {
      window.scrollTo({ top: y })
    })
  })
}

const VALID_KINDS = new Set<SourceKind>(['screenshot', 'tweet', 'video', 'web', 'other'])

function applyUrlToState() {
  const params = new URLSearchParams(window.location.search)
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  const gameMatch = window.location.pathname.slice(base.length).match(/^\/games\/([^/]+)\/?$/)
  try {
    activeGameId.value = gameMatch ? decodeURIComponent(gameMatch[1]!) : params.get('fromGame')
  } catch {
    activeGameId.value = null
  }
  selectedThemeId.value = params.get('theme') || null
  selectedGameId.value = params.get('game') || null

  const kind = params.get('kind') as SourceKind | null
  selectedSourceKind.value = kind && VALID_KINDS.has(kind) ? kind : 'all'
  searchQuery.value = params.get('q') ?? ''

  const view = params.get('view')
  const id = params.get('id')
  const scrapParam = params.get('scrap')
  if (view === 'playground') {
    activePlayground.value = true
    activeSourcePage.value = null
    activeScrapId.value = null
  } else if (view === 'source' && id) {
    activePlayground.value = false
    activeSourcePage.value = { sourceId: id, highlightScrapId: scrapParam || null }
    activeScrapId.value = null
  } else if (view === 'scrap' && id) {
    activePlayground.value = false
    activeScrapId.value = id
    activeSourcePage.value = null
  } else {
    activePlayground.value = false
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

  if (activePlayground.value) {
    params.set('view', 'playground')
  } else if (activeSourcePage.value) {
    if (activeGameId.value) params.set('fromGame', activeGameId.value)
    params.set('view', 'source')
    params.set('id', activeSourcePage.value.sourceId)
    if (activeSourcePage.value.highlightScrapId) {
      params.set('scrap', activeSourcePage.value.highlightScrapId)
    }
  } else if (activeScrapId.value) {
    if (activeGameId.value) params.set('fromGame', activeGameId.value)
    params.set('view', 'scrap')
    params.set('id', activeScrapId.value)
  }

  const qs = params.toString()
  const base = import.meta.env.BASE_URL
  const path = activeGameId.value && !activeSourcePage.value && !activeScrapId.value
    ? `${base}games/${encodeURIComponent(activeGameId.value)}`
    : base
  return qs ? `${path}?${qs}` : path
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
  saveCurrentScroll()
  isApplyingPopState = true
  applyUrlToState()
  if (isOnMainList()) {
    restoreScroll(savedListScrollY)
  } else if (isOnGameDetail()) {
    restoreScroll(savedGameScrollY)
  } else {
    window.scrollTo({ top: 0 })
  }
  void nextTick(() => {
    isApplyingPopState = false
  })
}

watch(
  [selectedThemeId, selectedGameId, selectedSourceKind, activeScrapId, activeSourcePage, activeGameId, activePlayground],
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
  saveCurrentScroll()
  activeSourcePage.value = null
  activeScrapId.value = scrapId
  window.scrollTo({ top: 0 })
}

function openSource(sourceId: string, highlightScrapId?: string) {
  saveCurrentScroll()
  activeSourcePage.value = { sourceId, highlightScrapId }
  activeScrapId.value = null
  window.scrollTo({ top: 0 })
}

function openGame(gameId: string) {
  saveCurrentScroll()
  savedGameScrollY = 0
  activeGameId.value = gameId
  activeSourcePage.value = null
  activeScrapId.value = null
  window.scrollTo({ top: 0 })
}

function openPlayground() {
  saveCurrentScroll()
  activePlayground.value = true
  activeGameId.value = null
  activeSourcePage.value = null
  activeScrapId.value = null
  window.scrollTo({ top: 0 })
}

function backToList() {
  activePlayground.value = false
  activeGameId.value = null
  activeSourcePage.value = null
  activeScrapId.value = null
  restoreScroll(savedListScrollY)
}

function backFromSource() {
  activeSourcePage.value = null
  activeScrapId.value = null
  restoreScroll(activeGameId.value ? savedGameScrollY : savedListScrollY)
}

function openNewScrap(initialSourceId: string | null = null) {
  saveCurrentScroll()
  activeSourcePage.value = null
  activeGameId.value = null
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
      :active-playground="activePlayground"
      @open-new-scrap="openNewScrap(null)"
      @open-theme-manager="showThemeManager = true"
      @open-playground="openPlayground"
    />

    <!-- Button Playground View -->
    <ButtonPlayground
      v-if="activePlayground"
      @back="backToList"
    />

    <!-- Source Full-Page View -->
    <SourceView
      v-else-if="activeSourcePage"
      :source-id="activeSourcePage.sourceId"
      :highlight-scrap-id="activeSourcePage.highlightScrapId"
      :from-game="!!activeGameId"
      @back="backFromSource"
      @open-scrap="openDetail"
      @crop-from-source="(sourceId) => openNewScrap(sourceId)"
    />

    <!-- Scrap Detail Full-Page View -->
    <ScrapDetailView
      v-else-if="activeScrapId"
      :scrap-id="activeScrapId"
      @back="backToList"
      @open-source="openSource"
      @open-game="openGame"
    />

    <GameDetailView
      v-else-if="activeGameId"
      :game-id="activeGameId"
      @back="backToList"
      @open-source="openSource"
    />

    <!-- Main Library View -->
    <div v-else class="flex w-full flex-col lg:flex-row">
      <ThemeSidebar @open-game="openGame" />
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
