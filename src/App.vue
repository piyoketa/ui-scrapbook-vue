<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useScrapbookStore } from './stores/useScrapbookStore'
import HeaderBar from './components/HeaderBar.vue'
import ThemeSidebar from './components/ThemeSidebar.vue'
import ScrapGrid from './components/ScrapGrid.vue'
import ScrapDetailModal from './components/ScrapDetailModal.vue'
import SourceModal from './components/SourceModal.vue'
import NewScrapModal from './components/NewScrapModal.vue'
import ThemeManagerModal from './components/ThemeManagerModal.vue'

const { loadBundle } = useScrapbookStore()

const activeScrapId = ref<string | null>(null)
const activeSourceModal = ref<{ sourceId: string; highlightScrapId?: string | null } | null>(
  null
)
const showNewScrapModal = ref(false)
const newScrapInitialSourceId = ref<string | null>(null)
const showThemeManager = ref(false)

onMounted(() => {
  void loadBundle()
})

function openDetail(scrapId: string) {
  activeSourceModal.value = null
  activeScrapId.value = scrapId
}

function openSource(sourceId: string, highlightScrapId?: string) {
  activeSourceModal.value = { sourceId, highlightScrapId }
}

function openNewScrap(initialSourceId: string | null = null) {
  activeSourceModal.value = null
  newScrapInitialSourceId.value = initialSourceId
  showNewScrapModal.value = true
}

function onScrapCreated(scrapId: string) {
  showNewScrapModal.value = false
  newScrapInitialSourceId.value = null
  activeScrapId.value = scrapId
}
</script>

<template>
  <div class="min-h-screen bg-[#0d1016] text-[#e6eaf2]">
    <HeaderBar
      @open-new-scrap="openNewScrap(null)"
      @open-theme-manager="showThemeManager = true"
    />

    <div class="mx-auto flex max-w-[1680px] flex-col lg:flex-row">
      <ThemeSidebar />
      <ScrapGrid
        @open-detail="openDetail"
        @open-source="openSource"
        @open-new-scrap="openNewScrap(null)"
      />
    </div>

    <ScrapDetailModal
      v-if="activeScrapId"
      :scrap-id="activeScrapId"
      @close="activeScrapId = null"
      @open-source="openSource"
    />

    <SourceModal
      v-if="activeSourceModal"
      :source-id="activeSourceModal.sourceId"
      :highlight-scrap-id="activeSourceModal.highlightScrapId"
      @close="activeSourceModal = null"
      @open-scrap="openDetail"
      @crop-from-source="(sourceId) => openNewScrap(sourceId)"
    />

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
