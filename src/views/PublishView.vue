<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useToastStore } from '../stores/useToastStore'
import { useLibraryStore } from '../stores/useLibraryStore'
import { publishNekos } from '../services/publish/publishService'
import type { PublishProgress } from '../services/publish/publishTypes'

const router = useRouter()
const toast = useToastStore()
const library = useLibraryStore()

const title = ref('我的图册')
const password = ref('')
const selectedFiles = ref<File[]>([])
const fileInput = ref<HTMLInputElement | null>(null)
const generating = ref(false)
const progress = ref<PublishProgress | null>(null)

const fileCount = computed(() => selectedFiles.value.length)
const totalSize = computed(() =>
  selectedFiles.value.reduce((sum, f) => sum + f.size, 0),
)
const fileListPreview = computed(() =>
  selectedFiles.value.slice(0, 5).map((f) => f.name),
)
const hasMoreFiles = computed(() => selectedFiles.value.length > 5)
const canGenerate = computed(
  () => fileCount.value > 0 && password.value.length > 0 && !generating.value,
)

function formatSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const k = 1024
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  const idx = Math.min(i, units.length - 1)
  const value = bytes / Math.pow(k, idx)
  return `${value.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`
}

function onSelectFiles() {
  fileInput.value?.click()
}

function onFilesChanged(event: Event) {
  const input = event.target as HTMLInputElement
  if (input.files) {
    selectedFiles.value = Array.from(input.files)
  }
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

async function onGenerate() {
  if (!canGenerate.value) return

  generating.value = true
  progress.value = {
    current: 0,
    total: selectedFiles.value.length,
    phase: 'processing',
  }

  const result = await publishNekos(
    {
      title: title.value,
      password: password.value,
      images: selectedFiles.value,
    },
    (p) => {
      progress.value = p
    },
  )

  generating.value = false

  if (result.success && result.fileId) {
    library.addFile({
      id: result.fileId,
      name: result.filename || '',
      title: title.value,
      pageCount: result.manifest?.pageCount || 0,
      fileSize: result.blobSize || 0,
      version: result.manifest?.version || 2,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      requiresPassword: true,
      filePath: result.filePath || '',
      sourceType: result.sourceType,
      blobId: result.blobId,
    })
    toast.show(result.message, 'success')
    router.push(`/file/${result.fileId}`)
  } else {
    toast.show(result.message, 'error')
  }
}
</script>

<template>
  <div class="publish-page w-full min-h-full overflow-x-hidden px-4 pt-5 pb-6 md:px-6 lg:px-8">
    <header class="publish-header mb-6">
      <h1 class="publish-title text-2xl font-bold text-[var(--shade-text)]">
        制作图册
      </h1>
      <p class="publish-subtitle mt-1 text-sm text-[var(--shade-muted)]">
        选择图片并设置访问码
      </p>
    </header>

    <div class="publish-steps mx-auto flex w-full max-w-2xl flex-col gap-3">
      <div class="publish-step w-full min-w-0 rounded-3xl border border-[var(--shade-border)] bg-white/90 px-5 py-4 shadow-[var(--shade-shadow-soft)]">
        <div class="publish-step-header mb-2 flex items-center gap-3">
          <span class="publish-step-number flex h-6 w-6 items-center justify-center rounded-full bg-[var(--shade-accent)] text-xs font-semibold text-white">1</span>
          <h3 class="publish-step-title text-sm font-medium text-[var(--shade-text)]">图册名称</h3>
        </div>
        <div class="publish-step-body pl-9">
          <input
            v-model="title"
            class="w-full rounded-xl border border-[var(--shade-border)] bg-[var(--shade-surface-2)] px-3 py-2 text-sm text-[var(--shade-text)] outline-none transition-colors focus:border-[var(--shade-accent)]"
            placeholder="输入图册名称"
            maxlength="100"
          />
        </div>
      </div>

      <div class="publish-step w-full min-w-0 rounded-3xl border border-[var(--shade-border)] bg-white/90 px-5 py-4 shadow-[var(--shade-shadow-soft)]">
        <div class="publish-step-header mb-2 flex items-center gap-3">
          <span class="publish-step-number flex h-6 w-6 items-center justify-center rounded-full bg-[var(--shade-accent)] text-xs font-semibold text-white">2</span>
          <h3 class="publish-step-title text-sm font-medium text-[var(--shade-text)]">选择图片</h3>
        </div>
        <div class="publish-step-body pl-9">
          <input
            ref="fileInput"
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            class="hidden"
            @change="onFilesChanged"
          />
          <button
            class="publish-select-btn mb-2 rounded-2xl bg-[var(--shade-accent-soft)] px-4 py-2.5 text-sm font-medium text-[var(--shade-accent-strong)] transition-colors hover:bg-[var(--shade-accent)]/20"
            @click="onSelectFiles"
          >
            选择图片
          </button>
          <div v-if="fileCount > 0" class="publish-file-summary rounded-2xl bg-[var(--shade-surface-2)] px-3 py-2">
            <p class="publish-file-count text-xs text-[var(--shade-muted)]">
              已选择 <strong class="text-[var(--shade-text)]">{{ fileCount }}</strong> 张图片，共 <strong class="text-[var(--shade-text)]">{{ formatSize(totalSize) }}</strong>
            </p>
            <ul v-if="fileListPreview.length > 0" class="mt-1 flex flex-col gap-0.5">
              <li v-for="name in fileListPreview" :key="name" class="truncate text-xs text-[var(--shade-faint)]">
                {{ name }}
              </li>
              <li v-if="hasMoreFiles" class="text-xs text-[var(--shade-accent-strong)]">
                ...还有 {{ fileCount - 5 }} 张
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div class="publish-step w-full min-w-0 rounded-3xl border border-[var(--shade-border)] bg-white/90 px-5 py-4 shadow-[var(--shade-shadow-soft)]">
        <div class="publish-step-header mb-2 flex items-center gap-3">
          <span class="publish-step-number flex h-6 w-6 items-center justify-center rounded-full bg-[var(--shade-accent)] text-xs font-semibold text-white">3</span>
          <h3 class="publish-step-title text-sm font-medium text-[var(--shade-text)]">设置访问码</h3>
        </div>
        <div class="publish-step-body pl-9">
          <input
            v-model="password"
            type="password"
            class="w-full rounded-xl border border-[var(--shade-border)] bg-[var(--shade-surface-2)] px-3 py-2 text-sm text-[var(--shade-text)] outline-none transition-colors focus:border-[var(--shade-accent)]"
            placeholder="设置访问码"
          />
          <p class="publish-password-hint mt-2 text-xs leading-relaxed text-[var(--shade-faint)]">
            访问码用于打开图册，请自行保存
          </p>
        </div>
      </div>

      <div class="publish-step w-full min-w-0 rounded-3xl border border-[var(--shade-border)] bg-white/90 px-5 py-4 shadow-[var(--shade-shadow-soft)]">
        <div class="publish-step-header mb-1 flex items-center gap-3">
          <span class="publish-step-number flex h-6 w-6 items-center justify-center rounded-full bg-[var(--shade-accent)] text-xs font-semibold text-white">4</span>
          <h3 class="publish-step-title text-sm font-medium text-[var(--shade-text)]">保存图册</h3>
        </div>
        <p class="publish-step-desc pl-9 text-xs text-[var(--shade-faint)]">
          保存后即可用访问码打开阅读
        </p>
      </div>
    </div>

    <div
      v-if="generating && progress"
      class="publish-progress mt-4 rounded-3xl border border-[var(--shade-border)] bg-white/90 px-5 py-4 shadow-[var(--shade-shadow-soft)]"
    >
      <div class="mb-2 flex items-center justify-between text-xs text-[var(--shade-muted)]">
        <span>
          {{ progress.phase === 'processing' ? `整理图片 ${progress.current}/${progress.total}` : '保存中...' }}
        </span>
        <span>{{ Math.round((progress.current / progress.total) * 100) }}%</span>
      </div>
      <div class="h-1.5 overflow-hidden rounded-full bg-[var(--shade-border)]">
        <div
          class="h-full rounded-full bg-[var(--shade-accent)] transition-all duration-200"
          :style="{ width: `${(progress.current / progress.total) * 100}%` }"
        />
      </div>
    </div>

    <button
      class="publish-submit mt-6 mx-auto flex w-full max-w-2xl items-center justify-center gap-2 rounded-2xl bg-[var(--shade-accent)] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all active:scale-[0.98] hover:bg-[var(--shade-accent-strong)] disabled:cursor-not-allowed disabled:opacity-50"
      :disabled="!canGenerate"
      @click="onGenerate"
    >
      <template v-if="generating">
        <span class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
        制作中...
      </template>
      <template v-else>
        保存图册
      </template>
    </button>
  </div>
</template>
