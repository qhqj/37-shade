<script setup lang="ts">
import { useToastStore } from '../../stores/useToastStore'

const toast = useToastStore()
</script>

<template>
  <div class="base-toast pointer-events-none absolute inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2">
    <TransitionGroup name="toast">
      <div
        v-for="msg in toast.messages"
        :key="msg.id"
        :class="[
          'toast-item pointer-events-auto rounded-xl px-4 py-2 text-sm shadow-[var(--shade-shadow-soft)]',
          msg.type === 'error'
            ? 'border border-[var(--shade-danger)] bg-white text-[var(--shade-danger)]'
            : msg.type === 'success'
              ? 'border border-[var(--shade-success)] bg-white text-[var(--shade-success)]'
              : 'border border-[var(--shade-border)] bg-white text-[var(--shade-text)]',
        ]"
      >
        {{ msg.text }}
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.3s ease;
}
.toast-enter-from {
  opacity: 0;
  transform: translateY(12px);
}
.toast-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
