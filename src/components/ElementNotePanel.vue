<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Edit3,
  Eye,
  Link2,
  Save,
  Sparkles,
} from 'lucide-vue-next'
import { useScrapbookStore } from '../stores/useScrapbookStore'
import type { ThemeItem } from '../types/scrapbook'
import { parseMarkdownBlocks } from '../utils/markdown'
import { getAllScrapAnnotations } from '../utils/scrapStates'
import { getDescendantThemeIds } from '../utils/tree'

const {
  bundle,
  themeMap,
  selectedThemeId,
  canEdit,
  saving,
  saveElementNote,
} = useScrapbookStore()

const collapsed = ref(false)
const editing = ref(false)
const draftText = ref('')
const justSaved = ref(false)
const justCopiedResearch = ref(false)
const textareaRef = ref<HTMLTextAreaElement | null>(null)

// Find the root UI element corresponding to the selected theme
const activeElementTheme = computed<ThemeItem | null>(() => {
  if (!selectedThemeId.value) return null
  let curr = themeMap.value.get(selectedThemeId.value)
  const visited = new Set<string>()
  while (curr && !visited.has(curr.id)) {
    visited.add(curr.id)
    if (curr.kind === 'element' || !curr.parentId) {
      return curr
    }
    curr = themeMap.value.get(curr.parentId)
  }
  return null
})

const childThemes = computed(() => {
  if (!activeElementTheme.value) return []
  const allowed = getDescendantThemeIds(bundle.value.themes, activeElementTheme.value.id)
  return bundle.value.themes.filter((t) => allowed.has(t.id) && t.id !== activeElementTheme.value!.id)
})

const storedNote = computed(() => {
  if (!activeElementTheme.value) return ''
  return bundle.value.notes?.[activeElementTheme.value.id] ?? ''
})

watch(
  () => activeElementTheme.value?.id,
  () => {
    editing.value = false
    draftText.value = storedNote.value
  },
  { immediate: true }
)

watch(storedNote, (val) => {
  if (!editing.value) {
    draftText.value = val
  }
})

const blocks = computed(() =>
  parseMarkdownBlocks(editing.value ? draftText.value : storedNote.value, bundle.value.themes)
)

const isDirty = computed(() => draftText.value !== storedNote.value)

async function handleSave() {
  if (!activeElementTheme.value || !canEdit.value) return
  await saveElementNote(activeElementTheme.value.id, draftText.value)
  editing.value = false
  justSaved.value = true
  setTimeout(() => {
    justSaved.value = false
  }, 1500)
}

function startEdit() {
  draftText.value = storedNote.value
  editing.value = true
  collapsed.value = false
  void nextTick(() => {
    textareaRef.value?.focus()
  })
}

function insertThemeLink(theme: ThemeItem) {
  const token = `[[${theme.name}]]`
  const el = textareaRef.value
  if (!el) {
    draftText.value += (draftText.value.endsWith('\n') || !draftText.value ? '' : ' ') + token
    return
  }
  const start = el.selectionStart
  const end = el.selectionEnd
  const before = draftText.value.slice(0, start)
  const after = draftText.value.slice(end)
  draftText.value = before + token + after
  void nextTick(() => {
    el.focus()
    const pos = start + token.length
    el.setSelectionRange(pos, pos)
  })
}

function handleLinkClick(themeId: string | null) {
  if (!themeId) return
  selectedThemeId.value = selectedThemeId.value === themeId ? null : themeId
}

async function copyForDeepResearch() {
  if (!activeElementTheme.value) return
  const elTheme = activeElementTheme.value
  const lines: string[] = [
    `# UI要素「${elTheme.name}」の分析サマリ（DeepResearch用）`,
    '',
    '## 現在の知見メモ',
    storedNote.value.trim() || '（メモ未記入）',
    '',
    '## 収集済みの観点・手段と実例コメント',
  ]

  const perspectives = bundle.value.themes.filter((t) => t.parentId === elTheme.id)
  for (const p of perspectives) {
    lines.push(`### 観点: ${p.name}`)
    const methods = bundle.value.themes.filter((t) => t.parentId === p.id)
    if (methods.length === 0) {
      lines.push('- （手段タグ未登録）')
      continue
    }
    for (const m of methods) {
      const comments: string[] = []
      for (const scrap of bundle.value.scraps) {
        for (const ann of getAllScrapAnnotations(scrap)) {
          if (ann.themeIds.includes(m.id) && ann.comment.trim()) {
            comments.push(`  - [${scrap.title}] ${ann.comment.trim()}`)
          }
        }
      }
      lines.push(`- 手段「${m.name}」（実例 ${comments.length}件）`)
      lines.push(...comments)
    }
    lines.push('')
  }

  lines.push(
    '---',
    `上記の「${elTheme.name}」に関するUIデザインの分析について、不足している評価観点や具体的な表現手段があれば提案・調査してください。`
  )

  await navigator.clipboard.writeText(lines.join('\n'))
  justCopiedResearch.value = true
  setTimeout(() => {
    justCopiedResearch.value = false
  }, 2000)
}
</script>

<template>
  <section
    v-if="activeElementTheme"
    class="mb-5 overflow-hidden rounded-xl border border-[#252d40] bg-[#121722]"
  >
    <!-- Header Bar -->
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#202738] bg-[#151b28] px-4 py-2.5">
      <div class="flex items-center gap-2">
        <BookOpen class="h-4 w-4 text-indigo-400" />
        <button
          type="button"
          class="text-xs font-bold text-slate-100 hover:text-indigo-300"
          @click="selectedThemeId = activeElementTheme.id"
          title="このUI要素全体で絞り込む"
        >
          {{ activeElementTheme.name }} — 知見メモ
        </button>
        <span
          v-if="selectedThemeId && selectedThemeId !== activeElementTheme.id"
          class="rounded-full border border-indigo-400/40 bg-indigo-500/15 px-2 py-0.5 text-[10px] font-medium text-indigo-200"
        >
          絞り込み中: {{ themeMap.get(selectedThemeId)?.name }}
        </span>
      </div>

      <div class="flex items-center gap-1.5">
        <button
          type="button"
          class="inline-flex items-center gap-1 rounded-lg border border-[#2c3448] bg-[#1a202e] px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:border-indigo-400/50 hover:text-indigo-200"
          title="DeepResearch等に渡すためのサマリMarkdownをコピー"
          @click="copyForDeepResearch"
        >
          <Check v-if="justCopiedResearch" class="h-3 w-3 text-emerald-400" />
          <Sparkles v-else class="h-3 w-3 text-amber-300" />
          <span>{{ justCopiedResearch ? 'コピー済み' : 'DeepResearch用コピー' }}</span>
        </button>

        <template v-if="canEdit">
          <button
            v-if="!editing"
            type="button"
            class="inline-flex items-center gap-1 rounded-lg border border-[#2c3448] bg-[#1a202e] px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:border-indigo-400/50 hover:text-white"
            @click="startEdit"
          >
            <Edit3 class="h-3 w-3" />
            <span>編集</span>
          </button>
          <template v-else>
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-lg border border-[#2c3448] bg-[#1a202e] px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:text-white"
              @click="editing = false"
            >
              <Eye class="h-3 w-3" />
              <span>プレビュー</span>
            </button>
            <button
              type="button"
              :disabled="saving || !isDirty"
              class="inline-flex items-center gap-1 rounded-lg bg-indigo-500 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-indigo-400 disabled:opacity-45"
              @click="handleSave"
            >
              <Save class="h-3 w-3" />
              <span>{{ saving ? '保存中...' : '保存' }}</span>
            </button>
          </template>
        </template>

        <span v-if="justSaved" class="inline-flex items-center gap-1 text-[11px] text-emerald-400">
          <Check class="h-3 w-3" />
          保存
        </span>

        <button
          type="button"
          class="rounded-lg p-1 text-slate-400 hover:bg-[#1e2536] hover:text-slate-200"
          :aria-label="collapsed ? 'メモを開く' : 'メモを折りたたむ'"
          @click="collapsed = !collapsed"
        >
          <ChevronDown v-if="collapsed" class="h-4 w-4" />
          <ChevronUp v-else class="h-4 w-4" />
        </button>
      </div>
    </div>

    <!-- Body -->
    <div v-if="!collapsed" class="p-4">
      <!-- Editor -->
      <div v-if="editing" class="space-y-3">
        <!-- Quick Theme Link Inserter -->
        <div v-if="childThemes.length > 0" class="flex flex-wrap items-center gap-1.5">
          <span class="inline-flex items-center gap-1 text-[11px] text-slate-400">
            <Link2 class="h-3 w-3" />
            リンク挿入:
          </span>
          <button
            v-for="t in childThemes"
            :key="t.id"
            type="button"
            class="rounded-md border px-2 py-0.5 text-[11px] transition"
            :class="
              t.kind === 'perspective'
                ? 'border-amber-500/30 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
                : 'border-indigo-500/30 bg-indigo-500/10 text-indigo-200 hover:bg-indigo-500/20'
            "
            @click="insertThemeLink(t)"
          >
            + {{ t.name }}
          </button>
        </div>

        <textarea
          ref="textareaRef"
          v-model="draftText"
          rows="10"
          placeholder="Markdownで知見を記入... 例: [[立体感の出し方]] や [[ボタンの下に影を出す]] で観点・手段へリンクできます。"
          class="w-full rounded-lg border border-[#2a3347] bg-[#0d1119] p-3 font-mono text-xs leading-relaxed text-slate-200 outline-none focus:border-indigo-500/60"
        />
        <p class="text-[11px] text-slate-500">
          ヒント: <code class="text-slate-300">[[観点名]]</code> や
          <code class="text-slate-300">[[手段名]]</code> と書くと、クリックでその切り抜きだけに絞り込めるリンクになります。
        </p>
      </div>

      <!-- Markdown Preview -->
      <div v-else>
        <div v-if="storedNote.trim()" class="space-y-1.5 text-xs leading-relaxed text-slate-300">
          <template v-for="(block, bIdx) in blocks" :key="bIdx">
            <div v-if="block.type === 'spacer'" class="h-1.5" />

            <component
              :is="block.type === 'heading' ? `h${block.level}` : 'div'"
              v-else-if="block.type === 'heading'"
              class="font-bold text-slate-100"
              :class="{
                'text-sm mt-2 mb-1': block.level === 1,
                'text-[13px] mt-2.5 mb-1 text-indigo-200': block.level === 2,
                'text-xs mt-2 text-slate-200': block.level === 3,
              }"
            >
              <template v-for="(seg, sIdx) in block.segments" :key="sIdx">
                <strong v-if="seg.type === 'bold'" class="font-semibold text-white">{{ seg.text }}</strong>
                <code v-else-if="seg.type === 'code'" class="rounded bg-[#1c2333] px-1 py-0.5 font-mono text-[11px] text-sky-300">{{ seg.text }}</code>
                <button
                  v-else-if="seg.type === 'themeLink'"
                  type="button"
                  class="mx-0.5 inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium transition align-baseline"
                  :class="
                    seg.themeId && selectedThemeId === seg.themeId
                      ? 'border-indigo-400 bg-indigo-500/30 text-white'
                      : seg.themeId
                        ? 'border-indigo-500/35 bg-indigo-500/15 text-indigo-200 hover:border-indigo-400 hover:bg-indigo-500/25'
                        : 'border-slate-600/40 bg-slate-800/40 text-slate-400 cursor-default'
                  "
                  @click="handleLinkClick(seg.themeId)"
                >
                  <Link2 class="h-2.5 w-2.5" />
                  <span>{{ seg.label }}</span>
                </button>
                <span v-else>{{ seg.text }}</span>
              </template>
            </component>

            <div
              v-else-if="block.type === 'listItem'"
              class="flex items-start gap-2"
              :style="{ paddingLeft: `${block.indent * 16}px` }"
            >
              <span class="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-indigo-400/70" />
              <div class="flex-1">
                <template v-for="(seg, sIdx) in block.segments" :key="sIdx">
                  <strong v-if="seg.type === 'bold'" class="font-semibold text-white">{{ seg.text }}</strong>
                  <code v-else-if="seg.type === 'code'" class="rounded bg-[#1c2333] px-1 py-0.5 font-mono text-[11px] text-sky-300">{{ seg.text }}</code>
                  <button
                    v-else-if="seg.type === 'themeLink'"
                    type="button"
                    class="mx-0.5 inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium transition align-baseline"
                    :class="
                      seg.themeId && selectedThemeId === seg.themeId
                        ? 'border-indigo-400 bg-indigo-500/30 text-white'
                        : seg.themeId
                          ? 'border-indigo-500/35 bg-indigo-500/15 text-indigo-200 hover:border-indigo-400 hover:bg-indigo-500/25'
                          : 'border-slate-600/40 bg-slate-800/40 text-slate-400 cursor-default'
                    "
                    @click="handleLinkClick(seg.themeId)"
                  >
                    <Link2 class="h-2.5 w-2.5" />
                    <span>{{ seg.label }}</span>
                  </button>
                  <span v-else>{{ seg.text }}</span>
                </template>
              </div>
            </div>

            <blockquote
              v-else-if="block.type === 'quote'"
              class="border-l-2 border-indigo-500/50 pl-3 text-slate-400 italic"
            >
              <template v-for="(seg, sIdx) in block.segments" :key="sIdx">
                <span>{{ seg.type === 'themeLink' ? seg.label : seg.text }}</span>
              </template>
            </blockquote>

            <p v-else>
              <template v-for="(seg, sIdx) in block.segments" :key="sIdx">
                <strong v-if="seg.type === 'bold'" class="font-semibold text-white">{{ seg.text }}</strong>
                <code v-else-if="seg.type === 'code'" class="rounded bg-[#1c2333] px-1 py-0.5 font-mono text-[11px] text-sky-300">{{ seg.text }}</code>
                <button
                  v-else-if="seg.type === 'themeLink'"
                  type="button"
                  class="mx-0.5 inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium transition align-baseline"
                  :class="
                    seg.themeId && selectedThemeId === seg.themeId
                      ? 'border-indigo-400 bg-indigo-500/30 text-white'
                      : seg.themeId
                        ? 'border-indigo-500/35 bg-indigo-500/15 text-indigo-200 hover:border-indigo-400 hover:bg-indigo-500/25'
                        : 'border-slate-600/40 bg-slate-800/40 text-slate-400 cursor-default'
                  "
                  @click="handleLinkClick(seg.themeId)"
                >
                  <Link2 class="h-2.5 w-2.5" />
                  <span>{{ seg.label }}</span>
                </button>
                <span v-else>{{ seg.text }}</span>
              </template>
            </p>
          </template>
        </div>

        <div v-else class="flex items-center justify-between text-xs text-slate-400">
          <span>このUI要素の知見メモはまだありません。</span>
          <button
            v-if="canEdit"
            type="button"
            class="inline-flex items-center gap-1 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-2.5 py-1 text-xs font-medium text-indigo-200 hover:bg-indigo-500/20"
            @click="startEdit"
          >
            <Edit3 class="h-3 w-3" />
            <span>メモを作成する</span>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
