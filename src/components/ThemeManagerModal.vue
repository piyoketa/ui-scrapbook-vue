<script setup lang="ts">
import { computed, ref } from 'vue'
import { FolderTree, Gamepad2, Plus, Trash2, X } from 'lucide-vue-next'
import { useScrapbookStore } from '../stores/useScrapbookStore'
import type { GameItem, ThemeItem } from '../types/scrapbook'
import { createSlugId } from '../utils/image'
import { getThemePathLabels } from '../utils/tree'

const emit = defineEmits<{
  close: []
}>()

const { bundle, saveThemes, saveGames, saving } = useScrapbookStore()

const activeTab = ref<'themes' | 'games'>('themes')

// Theme form
const newThemeName = ref('')
const newThemeParentId = ref<string | null>(null)

// Game form
const newGameTitle = ref('')
const newGameUrl = ref('')

const sortedThemes = computed(() =>
  [...bundle.value.themes]
    .map((t) => ({
      ...t,
      pathLabel: getThemePathLabels(bundle.value.themes, t.id).join(' / '),
    }))
    .sort((a, b) => a.pathLabel.localeCompare(b.pathLabel, 'ja'))
)

async function addTheme() {
  const name = newThemeName.value.trim()
  if (!name) return
  const siblings = bundle.value.themes.filter(
    (t) => t.parentId === newThemeParentId.value
  )
  const nextOrder = siblings.reduce((max, t) => Math.max(max, t.order), 0) + 1
  const item: ThemeItem = {
    id: createSlugId('theme'),
    name,
    parentId: newThemeParentId.value,
    order: nextOrder,
  }
  await saveThemes([...bundle.value.themes, item])
  newThemeName.value = ''
}

async function renameTheme(id: string, name: string) {
  const trimmed = name.trim()
  if (!trimmed) return
  await saveThemes(
    bundle.value.themes.map((t) => (t.id === id ? { ...t, name: trimmed } : t))
  )
}

async function deleteTheme(id: string) {
  const hasChildren = bundle.value.themes.some((t) => t.parentId === id)
  if (hasChildren) {
    window.alert('子テーマが存在するため、先に子テーマを削除または移動してください。')
    return
  }
  if (!window.confirm('このテーマを削除しますか？')) return
  await saveThemes(bundle.value.themes.filter((t) => t.id !== id))
}

async function addGame() {
  const title = newGameTitle.value.trim()
  if (!title) return
  const item: GameItem = {
    id: createSlugId('game'),
    title,
    url: newGameUrl.value.trim() || undefined,
  }
  await saveGames([...bundle.value.games, item])
  newGameTitle.value = ''
  newGameUrl.value = ''
}

async function deleteGame(id: string) {
  if (!window.confirm('このゲームをマスタから削除しますか？')) return
  await saveGames(bundle.value.games.filter((g) => g.id !== id))
}
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
    @click.self="emit('close')"
  >
    <div
      class="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#2a3245] bg-[#121620] shadow-2xl"
    >
      <!-- Header -->
      <div class="flex items-center justify-between border-b border-[#232938] bg-[#151a25] px-5 py-3.5">
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition"
            :class="
              activeTab === 'themes'
                ? 'bg-indigo-500/20 text-indigo-200 ring-1 ring-indigo-500/40'
                : 'text-slate-400 hover:text-slate-200'
            "
            @click="activeTab = 'themes'"
          >
            <FolderTree class="h-3.5 w-3.5" />
            階層テーマ管理
          </button>
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition"
            :class="
              activeTab === 'games'
                ? 'bg-indigo-500/20 text-indigo-200 ring-1 ring-indigo-500/40'
                : 'text-slate-400 hover:text-slate-200'
            "
            @click="activeTab = 'games'"
          >
            <Gamepad2 class="h-3.5 w-3.5" />
            ゲーム管理
          </button>
        </div>

        <button
          type="button"
          class="rounded-lg border border-[#2c3448] bg-[#1a202d] p-2 text-slate-300 hover:text-white"
          @click="emit('close')"
        >
          <X class="h-4 w-4" />
        </button>
      </div>

      <!-- Body -->
      <div class="flex-1 overflow-y-auto p-5 space-y-5">
        <template v-if="activeTab === 'themes'">
          <form
            class="flex flex-wrap items-end gap-2 rounded-xl border border-[#262d3d] bg-[#161b26] p-3.5"
            @submit.prevent="addTheme"
          >
            <div class="min-w-[160px] flex-1">
              <label class="mb-1 block text-[11px] text-slate-400">親テーマ</label>
              <select
                v-model="newThemeParentId"
                class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] px-2.5 py-1.5 text-xs text-slate-100 outline-none"
              >
                <option :value="null">（ルート直下）</option>
                <option v-for="t in sortedThemes" :key="t.id" :value="t.id">
                  {{ t.pathLabel }}
                </option>
              </select>
            </div>
            <div class="min-w-[180px] flex-1">
              <label class="mb-1 block text-[11px] text-slate-400">新しいテーマ名</label>
              <input
                v-model="newThemeName"
                type="text"
                placeholder="例：枠線の処理方法"
                class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] px-2.5 py-1.5 text-xs text-slate-100 outline-none focus:border-indigo-500"
              />
            </div>
            <button
              type="submit"
              :disabled="saving || !newThemeName.trim()"
              class="inline-flex items-center gap-1 rounded-lg bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-400 disabled:opacity-40"
            >
              <Plus class="h-3.5 w-3.5" />
              追加
            </button>
          </form>

          <div class="space-y-1.5">
            <div
              v-for="t in sortedThemes"
              :key="t.id"
              class="flex items-center justify-between gap-2 rounded-lg border border-[#242b3c] bg-[#151a24] px-3 py-2"
            >
              <div class="min-w-0 flex-1">
                <p class="text-[10px] text-slate-500">{{ t.pathLabel }}</p>
                <input
                  :value="t.name"
                  type="text"
                  class="mt-0.5 w-full bg-transparent text-xs font-medium text-slate-100 outline-none focus:text-indigo-200"
                  @change="renameTheme(t.id, ($event.target as HTMLInputElement).value)"
                />
              </div>
              <button
                type="button"
                class="rounded p-1.5 text-slate-500 hover:bg-rose-500/15 hover:text-rose-400"
                @click="deleteTheme(t.id)"
              >
                <Trash2 class="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </template>

        <template v-else>
          <form
            class="flex flex-wrap items-end gap-2 rounded-xl border border-[#262d3d] bg-[#161b26] p-3.5"
            @submit.prevent="addGame"
          >
            <div class="min-w-[160px] flex-1">
              <label class="mb-1 block text-[11px] text-slate-400">ゲームタイトル</label>
              <input
                v-model="newGameTitle"
                type="text"
                placeholder="例：リーサルダンジョン"
                class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] px-2.5 py-1.5 text-xs text-slate-100 outline-none"
              />
            </div>
            <div class="min-w-[200px] flex-1">
              <label class="mb-1 block text-[11px] text-slate-400">URL (Steam等)</label>
              <input
                v-model="newGameUrl"
                type="url"
                placeholder="https://store.steampowered.com/..."
                class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] px-2.5 py-1.5 text-xs text-slate-100 outline-none"
              />
            </div>
            <button
              type="submit"
              :disabled="saving || !newGameTitle.trim()"
              class="inline-flex items-center gap-1 rounded-lg bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-400 disabled:opacity-40"
            >
              <Plus class="h-3.5 w-3.5" />
              追加
            </button>
          </form>

          <div class="space-y-1.5">
            <div
              v-for="g in bundle.games"
              :key="g.id"
              class="flex items-center justify-between gap-2 rounded-lg border border-[#242b3c] bg-[#151a24] px-3 py-2"
            >
              <div class="min-w-0 flex-1">
                <p class="text-xs font-semibold text-slate-100">{{ g.title }}</p>
                <p v-if="g.url" class="truncate text-[11px] text-slate-400">{{ g.url }}</p>
              </div>
              <button
                type="button"
                class="rounded p-1.5 text-slate-500 hover:bg-rose-500/15 hover:text-rose-400"
                @click="deleteGame(g.id)"
              >
                <Trash2 class="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>
