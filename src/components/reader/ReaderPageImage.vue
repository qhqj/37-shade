<script setup lang="ts">
defineProps<{
  pageNumber: number
  isActive: boolean
  imageUrl?: string
}>()

const emit = defineEmits<{
  click: []
}>()
</script>

<template>
  <button
    class="reader-page-image mx-auto flex w-full max-w-full cursor-pointer items-center justify-center overflow-hidden bg-transparent transition-opacity active:opacity-90"
    @click="emit('click')"
  >
    <img
      v-if="imageUrl"
      :src="imageUrl"
      :alt="`Page ${pageNumber}`"
      class="reader-page-image-img block h-auto w-full object-contain"
    />
    <span
      v-else
      class="reader-page-image-placeholder mx-2 flex aspect-[3/4] w-[calc(100%-1rem)] items-center justify-center rounded-2xl bg-white/80 text-2xl font-medium text-[var(--shade-faint)]"
    >
      Page {{ pageNumber }}
    </span>
  </button>
</template>
