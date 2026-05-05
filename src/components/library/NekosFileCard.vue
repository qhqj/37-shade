<script setup lang="ts">
import type { NekosFileItem } from '../../types'

defineProps<{
  file: NekosFileItem
}>()

defineEmits<{
  click: []
}>()
</script>

<template>
  <button
    class="nekos-file-card flex w-full items-center gap-3 rounded-3xl border border-[var(--shade-border)] bg-white/90 px-4 py-3 text-left shadow-[var(--shade-shadow-soft)] transition-all hover:bg-white active:scale-[0.99]"
    @click="$emit('click')"
  >
    <div class="nekos-file-card-icon flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-2xl bg-[var(--shade-accent-soft)] text-[var(--shade-accent-strong)]">
      <svg
        class="nekos-file-card-icon-svg h-5 w-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M6 3h9l3 3v15H6z" />
        <path d="M15 3v4h4" />
        <path d="M9 13h6" />
        <path d="M9 17h4" />
      </svg>
    </div>
    <div class="nekos-file-card-info flex min-w-0 flex-1 flex-col gap-1">
      <h3 class="nekos-file-card-title truncate text-sm font-medium text-[var(--shade-text)]">
        {{ file.title }}
      </h3>
      <div class="nekos-file-card-meta flex items-center gap-2 text-xs text-[var(--shade-faint)]">
        <span class="nekos-file-card-count">{{ file.pageCount }} 张图片</span>
        <span class="text-[var(--shade-border-strong)]">·</span>
        <span class="nekos-file-card-size">{{ (file.fileSize / 1024 / 1024).toFixed(1) }} MB</span>
      </div>
    </div>
    <span class="nekos-file-card-action text-xs font-medium text-[var(--shade-accent-strong)]">继续</span>
  </button>
</template>
