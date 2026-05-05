<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useReaderStore } from '../../stores/useReaderStore'
import { getMediaSaveService } from '../../services/media/mediaSaveService'
import { useToastStore } from '../../stores/useToastStore'

const props = defineProps<{
  imageUrl?: string
  pageNumber: number
  totalPages: number
}>()

const emit = defineEmits<{
  close: []
  goToPage: [page: number]
}>()

const reader = useReaderStore()
const toast = useToastStore()

const showSaveDialog = ref(false)
let longPressTimer: ReturnType<typeof setTimeout> | null = null

function handleClick(event: MouseEvent) {
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const x = event.clientX - rect.left
  const w = rect.width

  if (x < w * 0.3 && props.pageNumber > 1) {
    emit('goToPage', props.pageNumber - 1)
  } else if (x > w * 0.7 && props.pageNumber < props.totalPages) {
    emit('goToPage', props.pageNumber + 1)
  } else {
    reader.toggleFullscreenToolbar()
  }
}

function onPointerDown() {
  longPressTimer = setTimeout(() => {
    showSaveDialog.value = true
  }, 600)
}

function onPointerUp() {
  if (longPressTimer) {
    clearTimeout(longPressTimer)
    longPressTimer = null
  }
}

function onPointerLeave() {
  if (longPressTimer) {
    clearTimeout(longPressTimer)
    longPressTimer = null
  }
}

async function handleSave() {
  showSaveDialog.value = false
  const service = getMediaSaveService()
  const result = await service.saveImageToGallery({ type: 'mock', data: '' })
  toast.show(result.message, result.success ? 'success' : 'info')
}

function handleCancelSave() {
  showSaveDialog.value = false
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    emit('close')
  } else if (e.key === 'ArrowLeft' && props.pageNumber > 1) {
    emit('goToPage', props.pageNumber - 1)
  } else if (e.key === 'ArrowRight' && props.pageNumber < props.totalPages) {
    emit('goToPage', props.pageNumber + 1)
  }
}

onMounted(() => {
  document.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown)
  if (longPressTimer) clearTimeout(longPressTimer)
})
</script>

<template>
  <div
    class="reader-fullscreen absolute inset-0 z-30 flex flex-col bg-black select-none"
    @click="handleClick"
    @pointerdown="onPointerDown"
    @pointerup="onPointerUp"
    @pointerleave="onPointerLeave"
  >
    <div class="flex flex-1 items-center justify-center overflow-hidden">
      <img
        v-if="imageUrl"
        :src="imageUrl"
        :class="[
          'h-full w-full',
          reader.fitMode === 'stretch' ? 'object-fill' : 'object-contain',
        ]"
        alt="page"
      />
      <span
        v-else
        class="text-6xl font-bold text-white/10"
      >
        {{ reader.currentPage }}
      </span>
    </div>

    <!-- Top toolbar -->
    <Transition name="fs-fade">
      <div
        v-if="reader.fullscreenToolbarVisible"
        class="absolute top-0 left-0 right-0 z-40 flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent px-4 pb-6 pt-3"
        @click.stop
      >
        <button
          class="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-sm text-white backdrop-blur-sm transition-colors hover:bg-white/25"
          @click="emit('close')"
        >
          &larr;
        </button>

        <span class="text-xs font-medium text-white/80">
          {{ pageNumber }} / {{ totalPages }}
        </span>

        <div class="flex items-center gap-2">
          <button
            class="rounded-full bg-white/15 px-3 py-1 text-xs text-white/80 backdrop-blur-sm transition-colors hover:bg-white/25"
            @click.stop="reader.setFitMode(reader.fitMode === 'contain' ? 'stretch' : 'contain')"
          >
            {{ reader.fitMode === 'contain' ? '留黑' : '拉伸' }}
          </button>
          <button
            class="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-sm text-white/80 backdrop-blur-sm transition-colors hover:bg-white/25"
            @click.stop="showSaveDialog = true"
          >
            &darr;
          </button>
        </div>
      </div>
    </Transition>

    <!-- Bottom progress indicator -->
    <Transition name="fs-fade">
      <div
        v-if="reader.fullscreenToolbarVisible"
        class="absolute bottom-0 left-0 right-0 z-40 bg-gradient-to-t from-black/70 to-transparent px-4 pt-6 pb-2"
        @click.stop
      >
        <div class="mx-auto h-0.5 max-w-md overflow-hidden rounded-full bg-white/15">
          <div
            class="h-full rounded-full bg-white/50 transition-all duration-200"
            :style="{ width: `${reader.progress * 100}%` }"
          />
        </div>
      </div>
    </Transition>

    <!-- Save confirmation dialog -->
    <Transition name="fs-fade">
      <div
        v-if="showSaveDialog"
        class="absolute inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
        @click.stop
      >
        <div class="mx-4 w-64 rounded-2xl bg-zinc-900 px-5 py-5 shadow-xl">
          <p class="mb-4 text-center text-sm text-white/90">
            保存当前图片到相册？
          </p>
          <div class="flex gap-3">
            <button
              class="flex-1 rounded-xl bg-white/10 py-2.5 text-sm text-white/70 transition-colors hover:bg-white/20"
              @click="handleCancelSave"
            >
              取消
            </button>
            <button
              class="flex-1 rounded-xl bg-white py-2.5 text-sm font-medium text-black transition-colors hover:bg-white/90"
              @click="handleSave"
            >
              保存
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.fs-fade-enter-active,
.fs-fade-leave-active {
  transition: opacity 0.2s ease;
}
.fs-fade-enter-from,
.fs-fade-leave-to {
  opacity: 0;
}
</style>
