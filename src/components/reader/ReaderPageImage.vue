<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps<{
  pageNumber: number
  isActive: boolean
  imageUrl?: string
  status?: 'unloaded' | 'loading' | 'loaded' | 'error'
  aspectRatio?: number
}>()

const emit = defineEmits<{
  click: []
  mounted: [pageNumber: number, el: HTMLElement]
  unmounted: [pageNumber: number]
  measured: [pageNumber: number, width: number, height: number]
}>()

const rootEl = ref<HTMLElement | null>(null)

const DEFAULT_ASPECT = 0.75

function onImgLoad(e: Event) {
  const img = e.target as HTMLImageElement
  if (img.naturalWidth > 0 && img.naturalHeight > 0) {
    emit('measured', props.pageNumber, img.naturalWidth, img.naturalHeight)
  }
}

onMounted(() => {
  if (rootEl.value) {
    emit('mounted', props.pageNumber, rootEl.value)
  }
})

onBeforeUnmount(() => {
  emit('unmounted', props.pageNumber)
})
</script>

<template>
  <button
    ref="rootEl"
    class="reader-page-image relative mx-auto block w-full max-w-full cursor-pointer overflow-hidden bg-transparent"
    :data-page-number="pageNumber"
    :style="{ aspectRatio: String(aspectRatio || DEFAULT_ASPECT) }"
    @click="emit('click')"
  >
    <img
      v-if="imageUrl"
      :src="imageUrl"
      :alt="`Page ${pageNumber}`"
      class="reader-page-image-img absolute inset-0 block h-full w-full object-contain"
      @load="onImgLoad"
    />
    <span
      v-else
      class="reader-page-image-placeholder absolute inset-0 mx-2 flex items-center justify-center rounded-2xl bg-white/80 text-2xl font-medium text-[var(--shade-faint)]"
    >
      Page {{ pageNumber }}
    </span>
    <span
      v-if="status === 'loading'"
      class="reader-page-image-loading pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/40 px-3 py-1 text-xs text-white"
    >
      加载中
    </span>
  </button>
</template>
