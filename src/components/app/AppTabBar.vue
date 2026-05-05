<script setup lang="ts">
import { computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useReaderStore } from '../../stores/useReaderStore'

const router = useRouter()
const route = useRoute()
const readerStore = useReaderStore()

const tabs = [
  {
    path: '/home',
    label: '首页',
    icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-4 0a1 1 0 01-1-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 01-1 1',
  },
  {
    path: '/publish',
    label: '发布',
    icon: 'M12 4v16m8-8H4',
  },
  {
    path: '/settings',
    label: '设置',
    icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z',
  },
]

const visible = computed(() => {
  if (route.path.startsWith('/reader')) {
    return !readerStore.isFullscreen
  }
  return true
})

function isActive(path: string) {
  if (path === '/home') {
    return route.path === '/' || route.path === '/home'
  }
  return route.path.startsWith(path)
}
</script>

<template>
  <nav
    v-if="visible"
    class="app-tab-bar flex w-full shrink-0 border-t border-[var(--shade-border)] bg-white pb-[env(safe-area-inset-bottom)]"
  >
    <button
      v-for="tab in tabs"
      :key="tab.path"
      :class="[
        'app-tab flex flex-1 flex-col items-center gap-0.5 pt-2 pb-2 transition-colors',
        isActive(tab.path)
          ? 'text-[var(--shade-accent-strong)]'
          : 'text-[var(--shade-faint)] hover:text-[var(--shade-accent)]',
      ]"
      @click="router.push(tab.path)"
    >
      <div class="tab-icon-wrap relative flex items-center justify-center">
        <svg
          class="tab-icon h-6 w-6"
          :class="isActive(tab.path) ? 'stroke-[2.5]' : 'stroke-[1.8]'"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path :d="tab.icon" />
        </svg>
      </div>
      <span
        :class="[
          'tab-label text-[10px] leading-none',
          isActive(tab.path) ? 'font-bold' : 'font-medium',
        ]"
      >
        {{ tab.label }}
      </span>
    </button>
  </nav>
</template>
