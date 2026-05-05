<script setup lang="ts">
</script>

<template>
  <div class="app-mobile-shell relative mx-auto h-dvh w-full overflow-hidden bg-[var(--shade-bg)] text-[var(--shade-text)] lg:max-w-[1024px] xl:max-w-[1280px] lg:border-x lg:border-[var(--shade-border)] lg:shadow-2xl">
    <div class="flex h-full flex-col">
      <div class="shell-content flex-1 overflow-y-auto overflow-x-hidden">
        <slot />
      </div>
      <slot name="footer" />
    </div>
    <slot name="toast" />
  </div>
</template>
