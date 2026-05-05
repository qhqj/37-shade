<script setup lang="ts">
import { useReaderStore } from '../../stores/useReaderStore'

const reader = useReaderStore()
</script>

<template>
  <Transition name="bottombar">
    <footer
      v-if="reader.toolbarVisible"
      class="reader-bottom-bar absolute bottom-0 left-0 right-0 z-20 bg-white/70 px-4 py-3 backdrop-blur-xl"
    >
      <div class="reader-bottom-bar-track h-1 overflow-hidden rounded-full bg-[var(--shade-accent-soft)]">
        <div
          class="reader-bottom-bar-fill h-full rounded-full bg-[var(--shade-accent)] transition-all duration-200"
          :style="{ width: `${reader.progress * 100}%` }"
        />
      </div>
    </footer>
  </Transition>
</template>

<style scoped>
.bottombar-enter-active,
.bottombar-leave-active {
  transition: transform 0.25s ease, opacity 0.25s ease;
}
.bottombar-enter-from,
.bottombar-leave-to {
  transform: translateY(100%);
  opacity: 0;
}
</style>
