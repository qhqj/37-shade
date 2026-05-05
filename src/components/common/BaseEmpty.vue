<script setup lang="ts">
defineProps<{
  title?: string
  description?: string
}>()
</script>

<template>
  <div class="base-empty flex flex-col items-center justify-center py-20 text-center">
    <div class="mb-4 text-3xl text-[var(--shade-faint)]">&#x1f4c1;</div>
    <h3 class="mb-2 text-sm font-medium text-[var(--shade-muted)]">
      {{ title || '暂无内容' }}
    </h3>
    <p v-if="description" class="max-w-xs text-xs text-[var(--shade-faint)]">
      {{ description }}
    </p>
  </div>
</template>
