<script setup lang="ts">
defineProps<{
  label: string
  value: string
}>()
</script>

<template>
  <div class="info-card flex items-center justify-between rounded-2xl border border-[var(--shade-border)] bg-white/90 px-4 py-3 shadow-[var(--shade-shadow-soft)]">
    <span class="info-card-label text-xs text-[var(--shade-muted)]">{{ label }}</span>
    <span class="info-card-value text-xs font-medium text-[var(--shade-text)]">{{ value }}</span>
  </div>
</template>
