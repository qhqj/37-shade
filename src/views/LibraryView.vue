<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useLibraryStore } from '../stores/useLibraryStore'
import { useToastStore } from '../stores/useToastStore'
import { importNekosFile } from '../services/import/nekosImportService'
import NekosFileCard from '../components/library/NekosFileCard.vue'

const router = useRouter()
const library = useLibraryStore()
const toast = useToastStore()

const fileInput = ref<HTMLInputElement | null>(null)
const importing = ref(false)

const hasRealFiles = computed(() =>
  library.files.some((f) => f.filePath && f.filePath.length > 0),
)

onMounted(async () => {
  if (!library.loaded) {
    await library.hydrate()
  }
})

function triggerFileInput() {
  fileInput.value?.click()
}

async function onFileSelected(event: Event) {
  const input = event.target as HTMLInputElement
  if (!input.files || input.files.length === 0) return

  const file = input.files[0]
  importing.value = true

  try {
    const result = await importNekosFile(file)
    if (result.success && result.fileId) {
      library.addFile({
        id: result.fileId,
        name: result.fileItem?.name || file.name,
        title: result.fileItem?.title || '',
        pageCount: result.fileItem?.pageCount || 0,
        fileSize: result.fileItem?.fileSize || file.size,
        version: result.fileItem?.version || 1,
        requiresPassword: true,
        filePath: result.fileItem?.filePath || '',
        sourceType: result.fileItem?.sourceType,
        blobId: result.fileItem?.blobId,
      })
      toast.show(result.message, result.message === '图册已添加' ? 'success' : 'info')
      router.push(`/file/${result.fileId}`)
    } else {
      toast.show(result.message, 'error')
    }
  } catch {
    toast.show('图册添加失败', 'error')
  } finally {
    importing.value = false
    if (fileInput.value) {
      fileInput.value.value = ''
    }
  }
}

function openFile(fileId: string) {
  router.push(`/file/${fileId}`)
}

function goToPublish() {
  router.push('/publish')
}
</script>

<template>
  <div class="library-page w-full min-h-full overflow-x-hidden px-4 pt-5 pb-6 md:px-6 lg:px-8">
    <header class="library-header mb-6">
      <h1 class="library-title text-2xl font-bold text-[var(--shade-text)]">
        打开图册
      </h1>
      <p class="library-subtitle mt-1 text-sm text-[var(--shade-muted)]">
        选择一个图册开始阅读
      </p>
    </header>

    <div class="library-open-card mb-8 w-full min-w-0 rounded-3xl border border-[var(--shade-border)] bg-white/90 p-5 shadow-[var(--shade-shadow-soft)] md:max-w-md">
      <h3 class="library-open-title mb-1 text-base font-semibold text-[var(--shade-text)]">
        选择图册
      </h3>
      <p class="library-open-desc mb-4 text-sm text-[var(--shade-muted)]">
        选择一个图册文件开始阅读
      </p>

      <input
        ref="fileInput"
        type="file"
        accept=".nekos,application/octet-stream,application/x-nekos"
        class="hidden"
        @change="onFileSelected"
      />

      <button
        class="library-open-btn inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--shade-accent)] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all active:scale-[0.98] hover:bg-[var(--shade-accent-strong)] disabled:opacity-50"
        :disabled="importing"
        @click="triggerFileInput"
      >
        <template v-if="importing">
          <span class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
          打开中...
        </template>
        <template v-else>
          选择图册
        </template>
      </button>

      <p class="library-open-hint mt-2 text-xs text-[var(--shade-faint)]">
        仅支持 37 Shade 图册
      </p>
    </div>

    <div v-if="hasRealFiles" class="library-recent">
      <h2 class="library-recent-title mb-3 text-sm font-semibold text-[var(--shade-text)]">
        最近阅读
      </h2>
      <div class="library-recent-list flex flex-col gap-2 md:grid md:grid-cols-2 lg:grid-cols-3">
        <NekosFileCard
          v-for="file in library.files"
          :key="file.id"
          :file="file"
          @click="openFile(file.id)"
        />
      </div>
    </div>

    <div v-else class="library-empty mt-10 w-full min-w-0 rounded-3xl border border-[var(--shade-border)] bg-white/90 px-5 py-6 text-center shadow-[var(--shade-shadow-soft)]">
      <p class="library-empty-title text-sm font-medium text-[var(--shade-text)]">还没有图册</p>
      <p class="library-empty-desc mt-2 text-xs text-[var(--shade-faint)]">
        打开已有图册，或
        <button
          class="library-empty-link text-[var(--shade-accent-strong)] underline underline-offset-2 transition-colors hover:text-[var(--shade-accent)]"
          @click="goToPublish"
        >
          制作一个新的图册
        </button>
      </p>
    </div>
  </div>
</template>
