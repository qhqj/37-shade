<script setup lang="ts">
import type { ReaderMode } from '../../types'

defineProps<{
  mode: ReaderMode
}>()

const emit = defineEmits<{
  'update:mode': [mode: ReaderMode]
}>()
</script>

<template>
  <div class="reader-mode-switch flex overflow-hidden rounded-xl border border-[var(--shade-border)] bg-white text-xs">
    <button
      :class="[
        'reader-mode-switch-btn px-3 py-1.5 transition-colors',
        mode === 'single-page'
          ? 'bg-[var(--shade-accent)] text-white'
          : 'bg-transparent text-[var(--shade-muted)] hover:text-[var(--shade-accent-strong)]',
      ]"
      @click="emit('update:mode', 'single-page')"
    >
      单页
    </button>
    <button
      :class="[
        'reader-mode-switch-btn px-3 py-1.5 transition-colors',
        mode === 'vertical-scroll'
          ? 'bg-[var(--shade-accent)] text-white'
          : 'bg-transparent text-[var(--shade-muted)] hover:text-[var(--shade-accent-strong)]',
      ]"
      @click="emit('update:mode', 'vertical-scroll')"
    >
      滚动
    </button>
  </div>
</template>
