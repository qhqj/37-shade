<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useLibraryStore } from '../stores/useLibraryStore'
import FeatureActionCard from '../components/home/FeatureActionCard.vue'
import NekosFileCard from '../components/library/NekosFileCard.vue'

const router = useRouter()
const library = useLibraryStore()

const recentFiles = computed(() =>
  library.files.filter((file) => file.filePath || file.blobId).slice(0, 3),
)

onMounted(async () => {
  if (!library.loaded) {
    await library.hydrate()
  }
})

function openFile(fileId: string) {
  router.push(`/file/${fileId}`)
}
</script>

<template>
  <div class="home-page w-full min-h-full overflow-x-hidden px-4 pt-8 pb-6">
    <header class="home-header mb-7">
      <div class="home-badge mb-3 inline-flex items-center gap-1.5 rounded-full border border-[var(--shade-border)] bg-white/80 px-3 py-1 text-xs text-[var(--shade-accent-strong)] shadow-[var(--shade-shadow-soft)]">
        <span class="home-badge-dot h-1.5 w-1.5 rounded-full bg-[var(--shade-accent)]" />
        私密图册阅读器
      </div>
      <h1 class="home-title text-3xl font-bold text-[var(--shade-text)]">
        37 Shade
      </h1>
      <p class="home-subtitle mt-2 text-sm leading-relaxed text-[var(--shade-muted)]">
        用访问码保存和阅读你的图片图册
      </p>
    </header>

    <section class="home-actions flex flex-col gap-3">
      <FeatureActionCard
        title="打开图册"
        description="选择已有图册，输入访问码后阅读"
        variant="primary"
        @click="router.push('/read')"
      />
      <FeatureActionCard
        title="制作图册"
        description="选择图片，制作一个私密图册"
        @click="router.push('/publish')"
      />
    </section>

    <section class="home-recent mt-8">
      <div class="home-recent-header mb-3 flex items-center justify-between">
        <h2 class="home-recent-title text-sm font-semibold text-[var(--shade-text)]">
          最近阅读
        </h2>
        <button
          v-if="recentFiles.length > 0"
          class="home-recent-more text-xs font-medium text-[var(--shade-accent-strong)]"
          @click="router.push('/read')"
        >
          查看全部
        </button>
      </div>

      <div v-if="recentFiles.length > 0" class="home-recent-list flex flex-col gap-2">
        <NekosFileCard
          v-for="file in recentFiles"
          :key="file.id"
          :file="file"
          @click="openFile(file.id)"
        />
      </div>

      <div v-else class="home-empty w-full min-w-0 rounded-3xl border border-[var(--shade-border)] bg-white/90 px-5 py-6 text-center shadow-[var(--shade-shadow-soft)]">
        <p class="home-empty-title text-sm font-medium text-[var(--shade-text)]">
          还没有图册
        </p>
        <p class="home-empty-desc mt-2 text-xs leading-relaxed text-[var(--shade-faint)]">
          打开已有图册，或制作一个新的图册
        </p>
      </div>
    </section>
  </div>
</template>
