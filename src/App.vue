<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useScrapbookStore } from './stores/useScrapbookStore'
import HeaderBar from './components/HeaderBar.vue'
import ThemeSidebar from './components/ThemeSidebar.vue'
import ScrapGrid from './components/ScrapGrid.vue'
import ScrapDetailView from './components/ScrapDetailView.vue'
import SourceView from './components/SourceView.vue'
import NewScrapModal from './components/NewScrapModal.vue'
import ThemeManagerModal from './components/ThemeManagerModal.vue'

const { loadBundle } = useScrapbookStore()

const activeScrapId = ref<string | null>(null)
const activeSourcePage = ref<{ sourceId: string; highlightScrapId?: string | null } | null>(
  null
)
const showNewScrapModal = ref(false)
const newScrapInitialSourceId = ref<string | null>(null)
const showThemeManager = ref(false)

onMounted(() => {
  void loadBundle()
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
