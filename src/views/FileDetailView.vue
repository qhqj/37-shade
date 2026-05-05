<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useLibraryStore } from '../stores/useLibraryStore'
import { useToastStore } from '../stores/useToastStore'
import { formatBytes } from '../utils/formatBytes'
import { shareNekosFile } from '../services/share/nekosShareService'
import InfoCard from '../components/common/InfoCard.vue'

const route = useRoute()
const router = useRouter()
const library = useLibraryStore()
const toast = useToastStore()

const fileId = computed(() => route.params.id as string)
const file = computed(() => library.getFileById(fileId.value))
const isRealFile = computed(() => !!(file.value && file.value.filePath))
const showTechInfo = ref(false)
const sharing = ref(false)

function startReading() {
  router.push(`/reader/${fileId.value}`)
}

function goBack() {
  router.push('/read')
}

function toggleTechInfo() {
  showTechInfo.value = !showTechInfo.value
}

function buildShareFilename(title: string, fallback: string): string {
  const sanitized = title.replace(/[\\/:*?"<>|]+/g, '_').trim()
  const base = sanitized || fallback || 'nekos'
  return base.endsWith('.nekos') ? base : `${base}.nekos`
}

async function handleShare() {
  if (sharing.value) return
  const item = file.value
  if (!item) return
  if (!item.filePath && !item.blobId) {
    toast.show('无法读取这个图册', 'error')
    return
  }

  sharing.value = true
  try {
    const result = await shareNekosFile({
      id: item.id,
      title: item.title,
      filename: buildShareFilename(item.title, item.name),
      filePath: item.filePath,
      blobId: item.blobId,
      sourceType: item.sourceType,
    })
    toast.show(result.message, result.success ? 'success' : 'error')
  } catch (e) {
    console.error('[FileDetail] Share failed:', e)
    toast.show('分享失败，请稍后重试', 'error')
  } finally {
    sharing.value = false
  }
}
</script>

<template>
  <div class="file-detail-page w-full min-h-full overflow-x-hidden px-4 pt-5 pb-6 md:px-6 lg:px-8">
    <header class="file-detail-header mb-6 flex items-center gap-3">
      <button
        class="file-detail-back flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--shade-border)] bg-white text-sm text-[var(--shade-muted)] transition-colors hover:text-[var(--shade-accent-strong)]"
        @click="goBack"
      >
        &larr;
      </button>
      <h1 class="file-detail-title text-lg font-medium text-[var(--shade-text)]">
        图册详情
      </h1>
    </header>

    <div v-if="!file" class="file-detail-empty py-20 text-center text-sm text-[var(--shade-faint)]">
      图册未找到
    </div>

    <template v-if="file">
      <section class="file-detail-summary mb-5 w-full min-w-0 rounded-3xl border border-[var(--shade-border)] bg-white/90 p-5 shadow-[var(--shade-shadow-soft)]">
        <div class="file-detail-summary-icon mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--shade-accent-soft)] text-[var(--shade-accent-strong)]">
          <svg
            class="file-detail-summary-svg h-6 w-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M6 3h9l3 3v15H6z" />
            <path d="M15 3v4h4" />
            <path d="M9 13h6" />
            <path d="M9 17h4" />
          </svg>
        </div>
        <h2 class="file-detail-name text-xl font-semibold text-[var(--shade-text)]">
          {{ file.title }}
        </h2>
        <p class="file-detail-summary-meta mt-2 text-sm text-[var(--shade-muted)]">
          {{ file.pageCount }} 张图片 · {{ formatBytes(file.fileSize) }}
        </p>
      </section>

      <div class="file-detail-info mb-4 flex flex-col gap-2">
        <InfoCard label="图片数量" :value="`${file.pageCount} 张`" />
        <InfoCard label="大小" :value="formatBytes(file.fileSize)" />
        <InfoCard
          label="需要访问码"
          :value="file.requiresPassword ? '是' : '否'"
        />
      </div>

      <div class="file-detail-tech mb-8">
        <button
          class="file-detail-more flex w-full items-center justify-between rounded-2xl border border-[var(--shade-border)] bg-white/90 px-4 py-2.5 text-sm text-[var(--shade-muted)] transition-colors hover:bg-white"
          @click="toggleTechInfo"
        >
          <span>更多信息</span>
          <span class="transition-transform duration-200" :class="showTechInfo ? 'rotate-180' : ''">&#x25BC;</span>
        </button>
        <div
          v-if="showTechInfo"
          class="mt-2 flex flex-col gap-2 rounded-xl border border-[var(--shade-border)] bg-white px-4 py-3"
        >
          <InfoCard label="格式版本" :value="`v${file.version}`" />
          <InfoCard
            v-if="isRealFile"
            label="文件路径"
            :value="file.filePath || ''"
          />
          <InfoCard label="内部ID" :value="file.id" />
        </div>
      </div>

      <div class="file-detail-actions mx-auto flex w-full max-w-md flex-col gap-3 md:flex-row">
        <button
          class="file-detail-start flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[var(--shade-accent)] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all active:scale-[0.98] hover:bg-[var(--shade-accent-strong)]"
          @click="startReading"
        >
          开始阅读
        </button>
        <button
          class="file-detail-share flex flex-1 items-center justify-center gap-2 rounded-2xl border border-[var(--shade-border-strong)] bg-white px-5 py-3 text-sm font-medium text-[var(--shade-accent-strong)] transition-colors hover:bg-[var(--shade-accent-soft)] disabled:cursor-not-allowed disabled:opacity-60"
          :disabled="sharing"
          @click="handleShare"
        >
          {{ sharing ? '正在分享…' : '分享图册' }}
        </button>
        <button
          class="file-detail-back-btn hidden items-center justify-center gap-2 rounded-2xl border border-[var(--shade-border)] bg-white/70 px-5 py-3 text-sm font-medium text-[var(--shade-muted)] transition-colors hover:text-[var(--shade-accent-strong)] md:flex md:flex-1"
          @click="goBack"
        >
          返回
        </button>
      </div>
    </template>
  </div>
</template>
