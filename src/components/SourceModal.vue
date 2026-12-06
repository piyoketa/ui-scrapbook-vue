<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { getAllScrapAnnotations, getScrapStates } from '../utils/scrapStates'
import {
  Check,
  Copy,
  ExternalLink,
  Film,
  Gamepad2,
  Globe,
  Image as ImageIcon,
  MessageSquareQuote,
  Save,
  Scissors,
  X,
} from 'lucide-vue-next'
import { useScrapbookStore } from '../stores/useScrapbookStore'
import { getWebSourceLabel } from '../utils/webSource'
import type { SourceItem, SourceKind } from '../types/scrapbook'

const props = defineProps<{
  sourceId: string
  highlightScrapId?: string | null
}>()

const emit = defineEmits<{
  close: []
  openScrap: [scrapId: string]
  cropFromSource: [sourceId: string]
}>()

const {
  bundle,
  sourceMap,
  gameMap,
  canEdit,
  saving,
  updateSource,
  getSourceImageUrl,
  getScrapImageUrl,
  pixelatedMode,
} = useScrapbookStore()

const source = computed(() => sourceMap.value.get(props.sourceId))
const game = computed(() =>
  source.value?.gameId ? gameMap.value.get(source.value.gameId) : undefined
)
const sourceImageUrl = computed(() =>
  source.value ? getSourceImageUrl(source.value) : null
)

const childScraps = computed(() =>
  bundle.value.scraps.filter((s) => s.sourceId === props.sourceId)
)

const editing = ref(false)
const copiedField = ref<string | null>(null)
const draft = ref<SourceItem | null>(null)

watch(
  source,
  (val) => {
    if (val) {
      draft.value = JSON.parse(JSON.stringify(val)) as SourceItem
    }
  },
  { immediate: true }
)

const kindLabels: Record<SourceKind, string> = {
  screenshot: 'ゲームスクショ',
  tweet: 'Tweet (X)',
  video: '録画 / 動画',
  web: 'Web記事 / 参考ページ',
  other: 'その他',
}

async function copyText(key: string, text: string) {
  try {
    await navigator.clipboard.writeText(text)
    copiedField.value = key
    setTimeout(() => {
      copiedField.value = null
    }, 1500)
  } catch {
    // ignore clipboard permission errors
  }
}

async function saveEdits() {
  if (!draft.value || !canEdit.value) return
  await updateSource(draft.value)
  editing.value = false
}
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5 backdrop-blur-sm"
    @click.self="emit('close')"
  >
    <div
      v-if="source && draft"
      class="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#2a3245] bg-[#121620] shadow-2xl"
    >
      <!-- Header -->
      <div
        class="flex flex-wrap items-center justify-between gap-3 border-b border-[#232938] bg-[#151a25] px-5 py-3.5"
      >
        <div class="flex items-center gap-2.5 min-w-0">
          <span
            class="inline-flex items-center gap-1 rounded-md border border-indigo-500/40 bg-indigo-500/15 px-2 py-0.5 text-[11px] font-semibold text-indigo-200"
          >
            <ImageIcon v-if="source.kind === 'screenshot'" class="h-3 w-3" />
            <MessageSquareQuote v-else-if="source.kind === 'tweet'" class="h-3 w-3" />
            <Film v-else-if="source.kind === 'video'" class="h-3 w-3" />
            <Globe v-else class="h-3 w-3" />
            {{ kindLabels[source.kind] }}
          </span>
          <h2 class="truncate text-base font-bold text-slate-100">
            {{ source.title }}
          </h2>
        </div>

        <div class="flex items-center gap-2">
          <button
            v-if="canEdit && sourceImageUrl"
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/25"
            @click="emit('cropFromSource', source.id)"
          >
            <Scissors class="h-3.5 w-3.5" />
            <span>このSourceから別の箇所を切り抜く</span>
          </button>

          <button
            v-if="canEdit && !editing"
            type="button"
            class="rounded-lg border border-[#2c3448] bg-[#1a202d] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-[#232b3b]"
            @click="editing = true"
          >
            出典情報を編集
          </button>

          <button
            type="button"
            class="rounded-lg border border-[#2c3448] bg-[#1a202d] p-2 text-slate-300 hover:bg-[#232b3b] hover:text-white"
            @click="emit('close')"
          >
            <X class="h-4 w-4" />
          </button>
        </div>
      </div>

      <!-- Content -->
      <div class="flex-1 overflow-y-auto p-5 space-y-6">
        <!-- Full Image Preview with Crop Highlights -->
        <div
          v-if="sourceImageUrl"
          class="checker-stage relative flex justify-center overflow-hidden rounded-xl border border-[#262d3d] p-4"
        >
          <div class="relative inline-block max-w-full">
            <img
              :src="sourceImageUrl"
              :alt="source.title"
              class="max-h-[52vh] w-auto rounded object-contain"
              :class="{ pixelated: pixelatedMode }"
            />

            <!-- Highlight boxes for all scraps from this source -->
            <button
              v-for="scrap in childScraps"
              :key="scrap.id"
              type="button"
              v-show="scrap.crop.rectInSource"
              class="group absolute transition"
              :class="
                scrap.id === highlightScrapId
                  ? 'border-2 border-pink-400 bg-pink-500/15 shadow-[0_0_0_2px_rgba(0,0,0,0.6)]'
                  : 'border border-indigo-400/70 bg-indigo-500/10 hover:border-pink-400 hover:bg-pink-500/15'
              "
              :style="
                scrap.crop.rectInSource
                  ? {
                      left: `${scrap.crop.rectInSource.x * 100}%`,
                      top: `${scrap.crop.rectInSource.y * 100}%`,
                      width: `${scrap.crop.rectInSource.w * 100}%`,
                      height: `${scrap.crop.rectInSource.h * 100}%`,
                    }
                  : undefined
              "
              :title="`切り抜きを開く: ${scrap.title}`"
              @click="emit('openScrap', scrap.id)"
            >
              <span
                class="pointer-events-none absolute -top-6 left-0 whitespace-nowrap rounded bg-[#0d1016]/90 px-1.5 py-0.5 text-[10px] font-medium text-slate-100 opacity-0 shadow group-hover:opacity-100"
                :class="{ 'opacity-100 text-pink-200': scrap.id === highlightScrapId }"
              >
                {{ scrap.title }}
              </span>
            </button>
          </div>
        </div>

        <!-- Edit Form or Read-only Metadata -->
        <div
          v-if="editing && canEdit"
          class="rounded-xl border border-[#2a3347] bg-[#161b26] p-4 space-y-4"
        >
          <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-400">
            出典 (Source) メタデータ編集
          </h3>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label class="mb-1 block text-xs text-slate-400">タイトル</label>
              <input
                v-model="draft.title"
                type="text"
                class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label class="mb-1 block text-xs text-slate-400">出典種別</label>
              <select
                v-model="draft.kind"
                class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-500"
              >
                <option value="screenshot">ゲームスクショ</option>
                <option value="tweet">Tweet (X)</option>
                <option value="video">録画 / 動画</option>
                <option value="web">Web記事 / ページ</option>
                <option value="other">その他</option>
              </select>
            </div>

            <div>
              <label class="mb-1 block text-xs text-slate-400">ゲーム</label>
              <select
                v-model="draft.gameId"
                class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-500"
              >
                <option :value="null">（指定なし）</option>
                <option v-for="g in bundle.games" :key="g.id" :value="g.id">
                  {{ g.title }}
                </option>
              </select>
            </div>

            <div>
              <label class="mb-1 block text-xs text-slate-400">Tweet URL (X)</label>
              <input
                v-model="draft.origin.tweetUrl"
                type="url"
                placeholder="https://x.com/..."
                class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label class="mb-1 block text-xs text-slate-400">ローカル動画 PATH</label>
              <input
                v-model="draft.origin.localVideoPath"
                type="text"
                placeholder="E:\Captures\game_recording.mp4"
                class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 font-mono text-xs text-slate-100 outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label class="mb-1 block text-xs text-slate-400">動画タイムスタンプ / Web URL</label>
              <div class="grid grid-cols-3 gap-2">
                <input
                  v-model="draft.origin.videoTimestamp"
                  type="text"
                  placeholder="01:23"
                  class="rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 text-xs text-slate-100 outline-none focus:border-indigo-500"
                />
                <input
                  v-model="draft.origin.webUrl"
                  type="url"
                  placeholder="https://..."
                  class="col-span-2 rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 text-xs text-slate-100 outline-none focus:border-indigo-500"
                />
              </div>
            </div>
            <div>
              <label class="mb-1 block text-xs text-slate-400">Web記事タイトル</label>
              <input v-model="draft.origin.webTitle" type="text" class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-500" />
            </div>
            <div>
              <label class="mb-1 block text-xs text-slate-400">Webサイト名</label>
              <input v-model="draft.origin.webSiteName" type="text" class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-500" />
            </div>
          </div>

          <div>
            <label class="mb-1 block text-xs text-slate-400">出典メモ</label>
            <textarea
              v-model="draft.note"
              rows="2"
              class="w-full rounded-lg border border-[#2d3548] bg-[#0e121a] p-2.5 text-xs text-slate-100 outline-none focus:border-indigo-500"
            />
          </div>

          <div class="flex justify-end gap-2">
            <button
              type="button"
              class="rounded-lg border border-[#2d3548] px-3 py-1.5 text-xs text-slate-300 hover:bg-[#222938]"
              @click="editing = false"
            >
              キャンセル
            </button>
            <button
              type="button"
              :disabled="saving"
              class="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-400"
              @click="saveEdits"
            >
              <Save class="h-3.5 w-3.5" />
              <span>保存</span>
            </button>
          </div>
        </div>

        <!-- Read-only Info Cards -->
        <div v-else class="grid grid-cols-1 gap-3 md:grid-cols-2">
          <!-- Game -->
          <div
            v-if="game"
            class="flex items-center justify-between rounded-xl border border-[#242b3c] bg-[#161b26] p-3.5"
          >
            <div class="min-w-0">
              <div class="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Gamepad2 class="h-3.5 w-3.5 text-indigo-400" />
                <span>ゲームタイトル</span>
              </div>
              <p class="mt-1 truncate text-sm font-semibold text-slate-100">{{ game.title }}</p>
            </div>
            <a
              v-if="game.url"
              :href="game.url"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1 rounded-lg border border-[#2d3548] bg-[#1c2333] px-2.5 py-1.5 text-xs text-indigo-300 hover:border-indigo-400/50"
            >
              <span>ストア等</span>
              <ExternalLink class="h-3 w-3" />
            </a>
          </div>

          <!-- Tweet URL -->
          <div
            v-if="source.origin.tweetUrl"
            class="flex items-center justify-between gap-3 rounded-xl border border-[#242b3c] bg-[#161b26] p-3.5"
          >
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5 text-[11px] text-slate-400">
                <MessageSquareQuote class="h-3.5 w-3.5 text-sky-400" />
                <span>出典 Tweet (X)</span>
              </div>
              <p class="mt-1 truncate text-xs text-sky-300">{{ source.origin.tweetUrl }}</p>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                class="rounded-lg border border-[#2d3548] bg-[#1c2333] p-1.5 text-slate-300 hover:text-white"
                title="URLをコピー"
                @click="copyText('tweet', source.origin.tweetUrl!)"
              >
                <Check v-if="copiedField === 'tweet'" class="h-3.5 w-3.5 text-emerald-400" />
                <Copy v-else class="h-3.5 w-3.5" />
              </button>
              <a
                :href="source.origin.tweetUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/15 px-2.5 py-1.5 text-xs font-medium text-sky-200 hover:bg-sky-500/25"
              >
                <span>開く</span>
                <ExternalLink class="h-3 w-3" />
              </a>
            </div>
          </div>

          <!-- Local Video Path -->
          <div
            v-if="source.origin.localVideoPath"
            class="flex items-center justify-between gap-3 rounded-xl border border-[#242b3c] bg-[#161b26] p-3.5"
          >
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Film class="h-3.5 w-3.5 text-amber-400" />
                <span>ローカル動画 PATH</span>
                <span
                  v-if="source.origin.videoTimestamp"
                  class="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300"
                >
                  {{ source.origin.videoTimestamp }}
                </span>
              </div>
              <p class="mt-1 truncate font-mono text-xs text-slate-200">
                {{ source.origin.localVideoPath }}
              </p>
            </div>
            <button
              type="button"
              class="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#2d3548] bg-[#1c2333] px-2.5 py-1.5 text-xs text-slate-200 hover:border-amber-400/50"
              @click="copyText('video', source.origin.localVideoPath!)"
            >
              <Check v-if="copiedField === 'video'" class="h-3.5 w-3.5 text-emerald-400" />
              <Copy v-else class="h-3.5 w-3.5" />
              <span>{{ copiedField === 'video' ? 'コピー済み' : 'パスをコピー' }}</span>
            </button>
          </div>

          <!-- Web URL -->
          <div
            v-if="source.origin.webUrl"
            class="flex items-center justify-between gap-3 rounded-xl border border-[#242b3c] bg-[#161b26] p-3.5"
          >
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Globe class="h-3.5 w-3.5 text-emerald-400" />
                <span>Web出典 URL</span>
              </div>
              <p v-if="getWebSourceLabel(source.origin)" class="mt-1 text-sm font-medium text-slate-200">{{ getWebSourceLabel(source.origin) }}</p>
              <p class="mt-1 break-all text-xs text-slate-400">{{ source.origin.webUrl }}</p>
            </div>
            <a
              :href="source.origin.webUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#2d3548] bg-[#1c2333] px-2.5 py-1.5 text-xs text-emerald-300"
            >
              <span>開く</span>
              <ExternalLink class="h-3 w-3" />
            </a>
          </div>
        </div>

        <p
          v-if="source.note && !editing"
          class="rounded-xl border border-[#242b3c] bg-[#151a24] p-3.5 text-xs leading-relaxed text-slate-300"
        >
          {{ source.note }}
        </p>

        <!-- Derived Scraps -->
        <div>
          <h3 class="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
            このSourceから作成された切り抜き ({{ childScraps.length }}件)
          </h3>
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <button
              v-for="item in childScraps"
              :key="item.id"
              type="button"
              class="flex flex-col overflow-hidden rounded-xl border text-left transition"
              :class="
                item.id === highlightScrapId
                  ? 'border-pink-500/60 bg-[#1c2231]'
                  : 'border-[#242b3c] bg-[#161b26] hover:border-indigo-500/50'
              "
              @click="emit('openScrap', item.id)"
            >
              <div class="checker-stage flex h-24 items-center justify-center p-2">
                <img
                  :src="getScrapImageUrl(item, getScrapStates(item)[0])"
                  :alt="item.title"
                  class="max-h-full max-w-full object-contain"
                  :class="{ pixelated: pixelatedMode }"
                />
              </div>
              <div class="p-2.5">
                <p class="truncate text-xs font-medium text-slate-200">{{ item.title }}</p>
                <p class="mt-0.5 text-[10px] text-slate-400">
                  メモ {{ getAllScrapAnnotations(item).length }}件
                  <span v-if="getScrapStates(item).length > 1" class="ml-1 text-indigo-300">
                    ({{ getScrapStates(item).length }}状態)
                  </span>
                </p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
