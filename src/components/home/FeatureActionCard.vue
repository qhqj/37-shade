<script setup lang="ts">
defineProps<{
  title: string
  description: string
  variant?: 'primary' | 'secondary'
}>()

defineEmits<{
  click: []
}>()
</script>

<template>
  <button
    :class="[
      'feature-action-card flex w-full min-w-0 items-center gap-4 rounded-3xl border px-5 py-5 text-left shadow-[var(--shade-shadow-soft)] transition-all active:scale-[0.98]',
      variant === 'primary'
        ? 'border-[var(--shade-accent)] bg-[var(--shade-accent)] text-white'
        : 'border-[var(--shade-border)] bg-white/90 text-[var(--shade-text)] hover:bg-white',
    ]"
    @click="$emit('click')"
  >
    <div
      :class="[
        'feature-action-card-icon flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl',
        variant === 'primary' ? 'bg-white/20 text-white' : 'bg-[var(--shade-accent-soft)] text-[var(--shade-accent-strong)]',
      ]"
    >
      <svg
        class="feature-action-card-icon-svg h-5 w-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path v-if="variant === 'primary'" d="M4 19V5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2z" />
        <path v-if="variant === 'primary'" d="M8 7h6" />
        <path v-if="variant !== 'primary'" d="M12 5v14" />
        <path v-if="variant !== 'primary'" d="M5 12h14" />
      </svg>
    </div>
    <div class="feature-action-card-copy min-w-0 flex-1">
      <h3 class="feature-action-card-title text-base font-semibold leading-tight tracking-tight">
        {{ title }}
      </h3>
      <p
        :class="[
          'feature-action-card-desc mt-1 text-sm leading-relaxed',
          variant === 'primary' ? 'text-white/80' : 'text-[var(--shade-muted)]',
        ]"
      >
        {{ description }}
      </p>
    </div>
    <span
      :class="[
        'feature-action-card-arrow text-lg',
        variant === 'primary' ? 'text-white/70' : 'text-[var(--shade-faint)]',
      ]"
    >
      &rsaquo;
    </span>
  </button>
</template>
