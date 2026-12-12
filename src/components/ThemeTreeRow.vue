<script setup lang="ts">
import { ref } from 'vue'
import { ChevronDown, ChevronRight, Compass, Folder, Layers, Tag } from 'lucide-vue-next'
import type { ThemeTreeNode } from '../types/scrapbook'

const props = defineProps<{
  node: ThemeTreeNode
  selectedId: string | null
}>()

const emit = defineEmits<{
  select: [id: string]
}>()

const expanded = ref(false)
</script>

<template>
  <div>
    <div
      class="group flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs transition cursor-pointer"
      :class="
        selectedId === node.id
          ? 'bg-indigo-500/20 text-indigo-200 ring-1 ring-indigo-500/40'
          : 'text-slate-300 hover:bg-[#1a202d] hover:text-slate-100'
      "
      :style="{ paddingLeft: `${node.depth * 14 + 8}px` }"
      @click="emit('select', node.id)"
    >
      <button
        v-if="node.children.length > 0"
        type="button"
        class="rounded p-0.5 text-slate-500 hover:bg-[#252d3e] hover:text-slate-200"
        @click.stop="expanded = !expanded"
        :aria-label="expanded ? '折りたたむ' : '展開する'"
      >
        <ChevronDown v-if="expanded" class="h-3.5 w-3.5" />
        <ChevronRight v-else class="h-3.5 w-3.5" />
      </button>
      <span v-else class="w-4 shrink-0" />

      <Layers
        v-if="node.kind === 'element'"
        class="h-3.5 w-3.5 shrink-0 text-indigo-400"
      />
      <Compass
        v-else-if="node.kind === 'perspective'"
        class="h-3.5 w-3.5 shrink-0 text-amber-400/85"
      />
      <Folder
        v-else-if="node.children.length > 0"
        class="h-3.5 w-3.5 shrink-0 text-indigo-400/80"
      />
      <Tag v-else class="h-3 w-3 shrink-0 text-slate-500 group-hover:text-indigo-400/80" />

      <span class="flex-1 truncate font-medium">{{ node.name }}</span>

      <span
        class="rounded-full px-1.5 py-0.5 text-[10px] font-medium tabular-nums"
        :class="
          selectedId === node.id
            ? 'bg-indigo-500/30 text-indigo-200'
            : 'bg-[#1d2332] text-slate-400'
        "
      >
        {{ node.totalCount }}
      </span>
    </div>

    <div v-if="expanded && node.children.length > 0" class="mt-0.5 space-y-0.5">
      <ThemeTreeRow
        v-for="child in node.children"
        :key="child.id"
        :node="child"
        :selected-id="selectedId"
        @select="(id) => emit('select', id)"
      />
    </div>
  </div>
</template>
