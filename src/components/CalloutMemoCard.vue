<script setup lang="ts">
import { Check, GripVertical, Tag, Trash2 } from 'lucide-vue-next'
import type { AnnotationItem, ThemeItem } from '../types/scrapbook'
import { getThemePathLabels } from '../utils/tree'

const props = defineProps<{
  annotation: AnnotationItem
  index: number
  isHighlighted: boolean
  isEditing: boolean
  canEdit: boolean
  themes: ThemeItem[]
  themeMap: Map<string, ThemeItem>
  flatThemeOptions: Array<{ id: string; label: string }>
}>()

const emit = defineEmits<{
  hover: [id: string | null]
  select: [id: string]
  toggleEdit: [id: string]
  remove: [id: string]
  updateComment: [id: string, comment: string]
  toggleTheme: [id: string, themeId: string]
}>()

function onThemeSelect(e: Event) {
  const select = e.target as HTMLSelectElement
  if (select.value) {
    emit('toggleTheme', props.annotation.id, select.value)
    select.value = ''
  }
}
</script>

<template>
  <div
    class="rounded-xl border p-3.5 transition duration-150"
    :class="
      isHighlighted
        ? 'border-pink-500/60 bg-[#1c2231] shadow-lg shadow-pink-500/10'
        : 'border-[#272e3f] bg-[#151a24] hover:border-slate-500/60'
    "
    @mouseenter="emit('hover', annotation.id)"
    @mouseleave="emit('hover', null)"
    @click="emit('select', annotation.id)"
  >
    <div class="mb-2 flex items-center justify-between gap-2">
      <span
        class="inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold"
        :class="
          isHighlighted
            ? 'bg-pink-500 text-white'
            : 'bg-pink-500/20 text-pink-300'
        "
      >
        {{ index }}
      </span>

      <div v-if="canEdit" class="flex items-center gap-1">
        <GripVertical
          class="h-3.5 w-3.5 text-slate-600"
          title="画像上のピンをドラッグして位置移動"
        />
        <button
          type="button"
          class="rounded px-1.5 py-0.5 text-[11px] text-slate-400 hover:bg-[#252d3f] hover:text-slate-100"
          @click.stop="emit('toggleEdit', annotation.id)"
        >
          <Check v-if="isEditing" class="h-3.5 w-3.5 text-emerald-400" />
          <span v-else>編集</span>
        </button>
        <button
          type="button"
          class="rounded p-1 text-slate-500 hover:bg-rose-500/15 hover:text-rose-400"
          title="メモを削除"
          @click.stop="emit('remove', annotation.id)"
        >
          <Trash2 class="h-3.5 w-3.5" />
        </button>
      </div>
    </div>

    <template v-if="canEdit && isEditing">
      <textarea
        :value="annotation.comment"
        rows="3"
        placeholder="この箇所のUIの工夫や気づきをメモ..."
        class="w-full rounded-lg border border-[#313a4f] bg-[#0f131b] p-2 text-xs leading-relaxed text-slate-100 outline-none focus:border-pink-400/70"
        @input="emit('updateComment', annotation.id, ($event.target as HTMLTextAreaElement).value)"
      />

      <div class="mt-2.5">
        <div class="mb-1 flex items-center gap-1 text-[10px] font-semibold text-slate-400">
          <Tag class="h-3 w-3" />
          <span>テーマを割り当て</span>
        </div>
        <div class="mb-1.5 flex flex-wrap gap-1">
          <button
            v-for="tid in annotation.themeIds"
            :key="tid"
            type="button"
            class="inline-flex items-center gap-1 rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] text-indigo-200 ring-1 ring-indigo-500/40 hover:bg-rose-500/20 hover:text-rose-200"
            title="クリックで解除"
            @click.stop="emit('toggleTheme', annotation.id, tid)"
          >
            <span>{{ themeMap.get(tid)?.name ?? tid }}</span>
            <span>×</span>
          </button>
        </div>
        <select
          class="w-full rounded-md border border-[#2d3548] bg-[#10141c] px-2 py-1 text-[11px] text-slate-200 outline-none"
          value=""
          @change="onThemeSelect"
        >
          <option value="">+ テーマを追加...</option>
          <option
            v-for="opt in flatThemeOptions"
            :key="opt.id"
            :value="opt.id"
            :disabled="annotation.themeIds.includes(opt.id)"
          >
            {{ opt.label }}
          </option>
        </select>
      </div>
    </template>

    <template v-else>
      <p class="whitespace-pre-wrap text-xs leading-relaxed text-slate-200">
        {{ annotation.comment || '（メモ未入力）' }}
      </p>
      <div v-if="annotation.themeIds.length > 0" class="mt-2.5 flex flex-wrap gap-1">
        <span
          v-for="tid in annotation.themeIds"
          :key="tid"
          class="rounded border border-[#2d3548] bg-[#1c2333] px-1.5 py-0.5 text-[10px] text-indigo-200"
          :title="getThemePathLabels(themes, tid).join(' / ')"
        >
          {{ themeMap.get(tid)?.name ?? tid }}
        </span>
      </div>
    </template>
  </div>
</template>
