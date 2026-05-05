<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useReaderStore } from '../stores/useReaderStore'
import { useLibraryStore } from '../stores/useLibraryStore'
import { useToastStore } from '../stores/useToastStore'
import { readAppFile } from '../services/files/appFileService'
import { getBlob } from '../services/files/webBlobStore'
import { NekosReader } from '../services/nekos/nekosReader'
import { base64ToUint8 } from '../utils/bytes'
import { NekosError, ErrorCodes } from '../utils/errors'
import type { NekosFileItem } from '../types'
import ReaderToolbar from '../components/reader/ReaderToolbar.vue'
import ReaderBottomBar from '../components/reader/ReaderBottomBar.vue'
import ReaderPageImage from '../components/reader/ReaderPageImage.vue'
import ReaderFullscreenViewer from '../components/reader/ReaderFullscreenViewer.vue'

const route = useRoute()
const router = useRouter()
const reader = useReaderStore()
const library = useLibraryStore()
const toast = useToastStore()

const fileId = computed(() => route.params.id as string)

const nekosReader = ref<NekosReader | null>(null)
const passwordUnlocked = ref(false)
const showPasswordDialog = ref(false)
const passwordInput = ref('')
const pageCache = ref<Record<number, string>>({})
const isRealFile = ref(false)
const loadingPage = ref(false)

const totalPages = computed(() => reader.totalPages)
const currentImageUrl = computed(() => pageCache.value[reader.currentPage] || '')

const scrollBuffer = 5
const pages = computed(() => {
  if (reader.mode === 'vertical-scroll') {
    if (isRealFile.value) {
      const max = Math.min(reader.currentPage + scrollBuffer, totalPages.value)
      const arr: number[] = []
      for (let i = 1; i <= max; i++) arr.push(i)
      return arr
    }
    const arr: number[] = []
    for (let i = 1; i <= totalPages.value; i++) arr.push(i)
    return arr
  }
  return [reader.currentPage]
})

function resetReader() {
  for (const url of Object.values(pageCache.value)) {
    URL.revokeObjectURL(url)
  }
  pageCache.value = {}
  if (nekosReader.value) {
    nekosReader.value.close()
    nekosReader.value = null
  }
  passwordUnlocked.value = false
  showPasswordDialog.value = false
  passwordInput.value = ''
  isRealFile.value = false
  initialLoadDone = false
}

watch(fileId, (newId, oldId) => {
  if (oldId && newId !== oldId) {
    resetReader()
    tryOpenRealFile()
  }
})

async function loadPage(pageNum: number): Promise<void> {
  if (!nekosReader.value || !nekosReader.value.isOpen) return
  if (pageCache.value[pageNum]) return

  try {
    loadingPage.value = true
    const blob = await nekosReader.value.readPage(pageNum - 1) // 0-indexed
    const url = URL.createObjectURL(blob)
    pageCache.value[pageNum] = url
  } catch (e) {
    const msg = e instanceof NekosError ? e.message : '页面加载失败'
    toast.show(msg, 'error')
  } finally {
    loadingPage.value = false
  }
}

function cleanupPageCache() {
  const keep = new Set([
    reader.currentPage - 1,
    reader.currentPage,
    reader.currentPage + 1,
  ])
  for (const key of Object.keys(pageCache.value)) {
    const page = parseInt(key, 10)
    if (!keep.has(page)) {
      URL.revokeObjectURL(pageCache.value[page])
      delete pageCache.value[page]
    }
  }
}

async function ensurePagesLoaded() {
  const toLoad = [
    reader.currentPage,
    reader.currentPage - 1,
    reader.currentPage + 1,
  ]
  if (reader.mode === 'vertical-scroll') {
    for (let i = reader.currentPage; i <= Math.min(reader.currentPage + scrollBuffer, totalPages.value); i++) {
      toLoad.push(i)
    }
  }
  const unique = [...new Set(toLoad.filter((p) => p >= 1 && p <= totalPages.value))]
  await Promise.all(unique.map((p) => loadPage(p)))
  cleanupPageCache()
}

let initialLoadDone = false
let loadingGuard = false

watch(
  () => reader.currentPage,
  async () => {
    if (!initialLoadDone) return
    if (!isRealFile.value || !nekosReader.value?.isOpen) return
    if (loadingGuard) return
    loadingGuard = true
    try {
      await ensurePagesLoaded()
    } finally {
      loadingGuard = false
    }
  },
)

async function loadAndOpenReader(file: NekosFileItem, password: string): Promise<NekosReader> {
  let blob: Blob | null = null

  if (file.sourceType === 'web-blob' || file.blobId) {
    const blobId = file.blobId || file.filePath || ''
    blob = blobId ? getBlob(blobId) : null
    if (!blob) {
      throw new NekosError('临时图册已失效，请重新打开', ErrorCodes.FILE_READ_FAILED)
    }
  }

  if (!blob && file.filePath) {
    const b64 = await readAppFile(file.filePath)
    if (!b64) {
      throw new NekosError('无法读取这个图册', ErrorCodes.FILE_READ_FAILED)
    }
    const bytes = base64ToUint8(b64)
    blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/octet-stream' })
  }

  if (!blob) {
    throw new NekosError('无法读取这个图册', ErrorCodes.FILE_READ_FAILED)
  }

  const nr = new NekosReader()
  await nr.open(blob, password)
  return nr
}

async function handlePasswordConfirm() {
  if (!passwordInput.value) {
    toast.show('请输入访问码', 'info')
    return
  }

  try {
    const file = library.getFileById(fileId.value)
    if (!file || (!file.filePath && !file.blobId)) {
      toast.show('无法读取这个图册', 'error')
      return
    }

    const nr = await loadAndOpenReader(file, passwordInput.value)
    nekosReader.value = nr

    await reader.setRealFileInfo(nr.manifest.pageCount)
    passwordUnlocked.value = true
    showPasswordDialog.value = false

    await ensurePagesLoaded()
    initialLoadDone = true
  } catch (e) {
    if (e instanceof NekosError) {
      toast.show(e.message, 'error')
    } else {
      console.error('[Reader] Failed to open file:', e)
      toast.show('访问码不正确', 'error')
    }
  }
}

function handlePasswordBack() {
  resetReader()
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push('/read')
  }
}

async function tryOpenRealFile() {
  const file = library.getFileById(fileId.value)

  if (!file || (!file.filePath && !file.blobId)) {
    isRealFile.value = false
    await reader.openFile(fileId.value)
    initialLoadDone = true
    return
  }

  isRealFile.value = true

  showPasswordDialog.value = true
  await reader.openFile(fileId.value)
}

onMounted(async () => {
  document.addEventListener('keydown', handleKeydown)
  await tryOpenRealFile()
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown)
  reader.flushProgress()
  if (reader.isFullscreen) {
    reader.exitFullscreen()
  }
  for (const url of Object.values(pageCache.value)) {
    URL.revokeObjectURL(url)
  }
  pageCache.value = {}
  if (nekosReader.value) {
    nekosReader.value.close()
    nekosReader.value = null
  }
})

function handlePageClick(event: MouseEvent) {
  if (showPasswordDialog.value) return

  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const x = event.clientX - rect.left
  const w = rect.width

  if (x < w * 0.3) {
    reader.prevPage()
  } else if (x > w * 0.7) {
    reader.nextPage()
  } else {
    reader.toggleToolbar()
  }
}

function onImageClick() {
  reader.enterFullscreen()
}

function handleKeydown(e: KeyboardEvent) {
  if (reader.isFullscreen) return
  if (e.key === 'ArrowLeft') {
    if (reader.direction === 'ltr') reader.prevPage()
    else reader.nextPage()
  } else if (e.key === 'ArrowRight') {
    if (reader.direction === 'ltr') reader.nextPage()
    else reader.prevPage()
  } else if (e.key === ' ') {
    e.preventDefault()
    reader.toggleToolbar()
  }
}
</script>

<template>
  <div class="reader-page relative h-full overflow-hidden bg-[#edf8f7]">
    <ReaderToolbar />

    <Transition name="page-fade">
      <div
        v-if="showPasswordDialog"
        class="password-dialog-overlay absolute inset-0 z-50 flex items-center justify-center bg-[#edf8f7]/95 px-4 backdrop-blur-sm"
      >
        <div
          class="password-dialog w-full max-w-[320px] rounded-3xl border border-[var(--shade-border)] bg-white/95 px-5 py-5 shadow-xl"
          @click.stop
        >
          <div class="password-dialog-header mb-4 flex items-center justify-between">
            <button
              class="password-dialog-back rounded-2xl border border-[var(--shade-border)] bg-white px-3 py-1.5 text-xs text-[var(--shade-muted)] transition-colors hover:text-[var(--shade-accent-strong)]"
              @click="handlePasswordBack"
            >
              返回
            </button>
            <span class="password-dialog-spacer h-8 w-12" />
          </div>
          <h3 class="password-dialog-title mb-1 text-center text-sm font-semibold text-[var(--shade-text)]">
            打开图册
          </h3>
          <p class="password-dialog-desc mb-4 text-center text-xs text-[var(--shade-muted)]">
            输入访问码后继续阅读
          </p>
          <input
            v-model="passwordInput"
            type="password"
            class="password-dialog-input mb-4 w-full rounded-xl border border-[var(--shade-border)] bg-[var(--shade-surface-2)] px-3 py-2.5 text-sm text-[var(--shade-text)] outline-none transition-colors focus:border-[var(--shade-accent)]"
            placeholder="输入访问码"
            @keyup.enter="handlePasswordConfirm"
          />
          <button
            class="password-dialog-submit w-full rounded-xl bg-[var(--shade-accent)] py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--shade-accent-strong)]"
            @click="handlePasswordConfirm"
          >
            打开
          </button>
        </div>
      </div>
    </Transition>

    <main
      class="reader-viewport h-full overflow-y-auto overflow-x-hidden px-0 pt-14 pb-16"
      @click="handlePageClick"
    >
      <TransitionGroup
        v-if="reader.mode === 'vertical-scroll' && !showPasswordDialog"
        name="page-list"
        tag="div"
        class="reader-scroll-container flex flex-col gap-1"
      >
        <ReaderPageImage
          v-for="p in pages"
          :key="p"
          :page-number="p"
          :is-active="p === reader.currentPage"
          :image-url="pageCache[p] || undefined"
          @click="onImageClick"
        />
      </TransitionGroup>

      <Transition v-else-if="!showPasswordDialog" name="page-fade" mode="out-in">
        <ReaderPageImage
          :key="reader.currentPage"
          :page-number="reader.currentPage"
          :is-active="true"
          :image-url="currentImageUrl || undefined"
          @click="onImageClick"
        />
      </Transition>
    </main>

    <ReaderBottomBar />

    <ReaderFullscreenViewer
      v-if="reader.isFullscreen"
      :image-url="currentImageUrl || undefined"
    />
  </div>
</template>

<style scoped>
.page-fade-enter-active,
.page-fade-leave-active {
  transition: opacity 0.2s ease;
}
.page-fade-enter-from,
.page-fade-leave-to {
  opacity: 0;
}

.page-list-enter-active,
.page-list-leave-active {
  transition: opacity 0.2s ease;
}
.page-list-enter-from,
.page-list-leave-to {
  opacity: 0;
}
</style>
