<script setup lang="ts">
</script>

<template>
  <div class="app-mobile-shell relative mx-auto h-dvh w-full max-w-[430px] overflow-hidden bg-[var(--shade-bg)] text-[var(--shade-text)]">
    <div class="flex h-full flex-col">
      <div class="shell-content flex-1 overflow-y-auto overflow-x-hidden">
        <slot />
      </div>
      <slot name="footer" />
    </div>
    <slot name="toast" />
  </div>
</template>
