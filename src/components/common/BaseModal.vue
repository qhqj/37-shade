<script setup lang="ts">
defineProps<{
  show: boolean
  title?: string
}>()

defineEmits<{
  close: []
}>()
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="show"
        class="base-modal fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4 backdrop-blur-sm"
        @click.self="$emit('close')"
      >
        <div class="modal-content w-full max-w-sm rounded-3xl border border-[var(--shade-border)] bg-white p-6 shadow-[var(--shade-shadow)]">
          <div v-if="title" class="mb-4 text-lg font-medium text-[var(--shade-text)]">
            {{ title }}
          </div>
          <slot />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}
.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
</style>
