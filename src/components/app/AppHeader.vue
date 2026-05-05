<script setup lang="ts">
defineProps<{
  title: string
  showBack?: boolean
}>()

defineEmits<{
  back: []
}>()
</script>

<template>
  <header class="app-header flex items-center gap-3 px-4 py-3">
    <button
      v-if="showBack"
      class="app-header-back flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--shade-border)] text-sm text-[var(--shade-muted)] transition-colors hover:text-[var(--shade-accent-strong)]"
      @click="$emit('back')"
    >
      &larr;
    </button>
    <h1 class="app-header-title text-lg font-medium text-[var(--shade-text)]">
      {{ title }}
    </h1>
  </header>
</template>
