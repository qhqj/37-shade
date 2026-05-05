<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useReaderStore } from '../../stores/useReaderStore'
import { useLibraryStore } from '../../stores/useLibraryStore'

const router = useRouter()
const reader = useReaderStore()
const library = useLibraryStore()

const title = computed(() => library.getFileById(reader.fileId)?.title || '阅读')
</script>

<template>
  <Transition name="toolbar">
    <header
      v-if="reader.toolbarVisible"
      class="reader-toolbar absolute top-0 left-0 right-0 z-20 border-b border-[var(--shade-border)] bg-white/85 px-4 py-3 shadow-[var(--shade-shadow-soft)] backdrop-blur-xl"
    >
      <div class="reader-toolbar-inner grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
        <button
          class="reader-toolbar-back inline-flex items-center gap-1.5 rounded-xl border border-[var(--shade-border)] bg-white px-3 py-1.5 text-xs text-[var(--shade-muted)] transition-colors hover:text-[var(--shade-accent-strong)]"
          @click="router.push(`/file/${reader.fileId}`)"
        >
          &larr; 返回
        </button>

        <h1 class="reader-toolbar-title truncate text-center text-sm font-semibold text-[var(--shade-text)]">
          {{ title }}
        </h1>

        <span class="reader-toolbar-page text-xs font-medium text-[var(--shade-muted)]">
          {{ reader.currentPage }} / {{ reader.totalPages }}
        </span>
      </div>
    </header>
  </Transition>
</template>

<style scoped>
.toolbar-enter-active,
.toolbar-leave-active {
  transition: transform 0.25s ease, opacity 0.25s ease;
}
.toolbar-enter-from,
.toolbar-leave-to {
  transform: translateY(-100%);
  opacity: 0;
}
</style>
