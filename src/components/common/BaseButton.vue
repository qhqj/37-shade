<script setup lang="ts">
defineProps<{
  variant?: 'primary' | 'secondary' | 'ghost'
  disabled?: boolean
}>()

defineEmits<{
  click: []
}>()
</script>

<template>
  <button
    :class="[
      'base-button inline-flex items-center justify-center rounded-2xl px-5 py-2.5 text-sm font-medium transition-all active:scale-[0.98]',
      variant === 'primary'
        ? 'bg-[var(--shade-accent)] text-white hover:bg-[var(--shade-accent-strong)]'
        : variant === 'secondary'
          ? 'border border-[var(--shade-border-strong)] bg-white text-[var(--shade-accent-strong)] hover:bg-[var(--shade-accent-soft)]'
          : 'bg-transparent text-[var(--shade-muted)] hover:text-[var(--shade-accent-strong)]',
      disabled && 'opacity-50 pointer-events-none',
    ]"
    :disabled="disabled"
    @click="$emit('click')"
  >
    <slot />
  </button>
</template>
