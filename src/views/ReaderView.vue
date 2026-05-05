<script setup lang="ts">
import { ref, computed, nextTick, onMounted, onUnmounted, watch } from 'vue'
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

type PageStatus = 'unloaded' | 'loading' | 'loaded' | 'error'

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
const pageUrls = ref<Record<number, string>>({})
const pageStatuses = ref<Record<number, PageStatus>>({})
const pageAspects = ref<Record<number, number>>({})
const isRealFile = ref(false)
const loadingPage = ref(false)
const fullscreenPage = ref<number | null>(null)
const readerViewport = ref<HTMLElement | null>(null)

const totalPages = computed(() => reader.totalPages)
const currentImageUrl = computed(() => pageUrls.value[reader.currentPage] || '')
const fullscreenImageUrl = computed(() => {
  const page = fullscreenPage.value ?? reader.currentPage
  return pageUrls.value[page] || ''
})

const pages = computed(() => {
  const arr: number[] = []
  for (let i = 1; i <= totalPages.value; i++) arr.push(i)
  return arr
})

const LOAD_BEFORE = 2
const LOAD_AFTER = 3
const RELEASE_BEFORE = 5
const RELEASE_AFTER = 6
const MAX_ACTIVE_LOADS = 2
let pageObserver: IntersectionObserver | null = null
let activeLoads = 0
const loadingSet = new Set<number>()
const loadQueue: number[] = []
const pageElements = new Map<number, HTMLElement>()
let observerRafId: number | null = null
let pendingPrimaryPage: number | null = null
let lastVisiblePage = 0
let initialScrollDone = false

function resetReader() {
  releaseAllPages()
  pageObserver?.disconnect()
  pageObserver = null
  pageElements.clear()
  loadQueue.length = 0
  loadingSet.clear()
  activeLoads = 0
  if (observerRafId !== null) {
    cancelAnimationFrame(observerRafId)
    observerRafId = null
  }
  pendingPrimaryPage = null
  lastVisiblePage = 0
  initialScrollDone = false
  pageAspects.value = {}
  if (nekosReader.value) {
    nekosReader.value.close()
    nekosReader.value = null
  }
  passwordUnlocked.value = false
  showPasswordDialog.value = false
  passwordInput.value = ''
  isRealFile.value = false
  fullscreenPage.value = null
  initialLoadDone = false
}

watch(fileId, (newId, oldId) => {
  if (oldId && newId !== oldId) {
    resetReader()
    tryOpenRealFile()
  }
})

async function loadPageNow(pageNum: number): Promise<void> {
  if (!nekosReader.value || !nekosReader.value.isOpen) return
  if (pageNum < 1 || pageNum > totalPages.value) return
  if (pageUrls.value[pageNum] || loadingSet.has(pageNum)) return

  try {
    loadingPage.value = true
    loadingSet.add(pageNum)
    pageStatuses.value = { ...pageStatuses.value, [pageNum]: 'loading' }
    const blob = await nekosReader.value.readPage(pageNum - 1) // 0-indexed

    if (!pageAspects.value[pageNum] && typeof createImageBitmap === 'function') {
      try {
        const bitmap = await createImageBitmap(blob)
        if (bitmap.width > 0 && bitmap.height > 0) {
          pageAspects.value = {
            ...pageAspects.value,
            [pageNum]: bitmap.width / bitmap.height,
          }
        }
        bitmap.close()
      } catch {
        // fall back to <img onload> measurement on the element
      }
    }

    const url = URL.createObjectURL(blob)
    pageUrls.value = { ...pageUrls.value, [pageNum]: url }
    pageStatuses.value = { ...pageStatuses.value, [pageNum]: 'loaded' }
  } catch (e) {
    pageStatuses.value = { ...pageStatuses.value, [pageNum]: 'error' }
    const msg = e instanceof NekosError ? e.message : '页面加载失败'
    toast.show(msg, 'error')
  } finally {
    loadingSet.delete(pageNum)
    loadingPage.value = false
    if (!reader.isFullscreen) {
      releaseFarPages(reader.currentPage)
    }
  }
}

function queueLoadPage(pageNum: number) {
  if (pageNum < 1 || pageNum > totalPages.value) return
  if (pageUrls.value[pageNum] || loadingSet.has(pageNum)) return
  if (!loadQueue.includes(pageNum)) {
    loadQueue.push(pageNum)
  }
  void drainLoadQueue()
}

async function drainLoadQueue() {
  while (activeLoads < MAX_ACTIVE_LOADS && loadQueue.length > 0) {
    const page = loadQueue.shift()
    if (!page) return
    if (pageUrls.value[page] || loadingSet.has(page)) continue
    activeLoads += 1
    void loadPageNow(page).finally(() => {
      activeLoads -= 1
      void drainLoadQueue()
    })
  }
}

function releasePage(pageNum: number) {
  const url = pageUrls.value[pageNum]
  if (!url) return
  URL.revokeObjectURL(url)
  const nextUrls = { ...pageUrls.value }
  delete nextUrls[pageNum]
  pageUrls.value = nextUrls
  pageStatuses.value = { ...pageStatuses.value, [pageNum]: 'unloaded' }
}

function releaseAllPages() {
  for (const url of Object.values(pageUrls.value)) {
    URL.revokeObjectURL(url)
  }
  pageUrls.value = {}
  pageStatuses.value = {}
}

function releaseFarPages(centerPage: number) {
  const keepStart = Math.max(1, centerPage - RELEASE_BEFORE)
  const keepEnd = Math.min(totalPages.value, centerPage + RELEASE_AFTER)
  const fullscreenKeep = fullscreenPage.value
  for (const key of Object.keys(pageUrls.value)) {
    const page = Number(key)
    if (page === fullscreenKeep) continue
    if (page < keepStart || page > keepEnd) {
      releasePage(page)
    }
  }
}

function ensurePagesAround(centerPage: number) {
  const start = Math.max(1, centerPage - LOAD_BEFORE)
  const end = Math.min(totalPages.value, centerPage + LOAD_AFTER)
  for (let page = start; page <= end; page++) {
    queueLoadPage(page)
  }
  releaseFarPages(centerPage)
}

function onPageMeasured(page: number, width: number, height: number) {
  if (width <= 0 || height <= 0) return
  const ratio = width / height
  if (pageAspects.value[page] === ratio) return
  pageAspects.value = { ...pageAspects.value, [page]: ratio }
}

function getPageFromElement(el: Element): number {
  const value = (el as HTMLElement).dataset.pageNumber
  return Number(value) || 0
}

function flushObserverUpdate() {
  observerRafId = null
  const page = pendingPrimaryPage
  pendingPrimaryPage = null
  if (!page) return
  ensurePagesAround(page)
  if (page === lastVisiblePage) return
  lastVisiblePage = page
  if (page !== reader.currentPage) {
    reader.goToPage(page)
  }
}

function setupPageObserver() {
  pageObserver?.disconnect()
  pageObserver = new IntersectionObserver(
    (entries) => {
      let primary: { page: number; top: number } | null = null
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const page = getPageFromElement(entry.target)
        if (!page) continue
        const top = entry.boundingClientRect.top
        if (!primary || Math.abs(top) < Math.abs(primary.top)) {
          primary = { page, top }
        }
      }
      if (!primary) return
      pendingPrimaryPage = primary.page
      if (observerRafId !== null) return
      observerRafId = requestAnimationFrame(flushObserverUpdate)
    },
    {
      root: readerViewport.value,
      rootMargin: '800px 0px',
      threshold: 0.01,
    },
  )

  for (const el of pageElements.values()) {
    pageObserver.observe(el)
  }
}

function registerPageElement(page: number, el: HTMLElement) {
  pageElements.set(page, el)
  pageObserver?.observe(el)
}

function unregisterPageElement(page: number) {
  const el = pageElements.get(page)
  if (el) {
    pageObserver?.unobserve(el)
  }
  pageElements.delete(page)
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
      ensurePagesAround(reader.currentPage)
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
    reader.setMode('vertical-scroll')
    passwordUnlocked.value = true
    showPasswordDialog.value = false

    await nextTick()
    setupPageObserver()
    ensurePagesAround(reader.currentPage)
    if (!initialScrollDone) {
      pageElements.get(reader.currentPage)?.scrollIntoView({ block: 'start' })
      initialScrollDone = true
    }
    lastVisiblePage = reader.currentPage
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
  reader.setMode('vertical-scroll')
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
  pageObserver?.disconnect()
  pageObserver = null
  if (observerRafId !== null) {
    cancelAnimationFrame(observerRafId)
    observerRafId = null
  }
  releaseAllPages()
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

async function onImageClick() {
  fullscreenPage.value = reader.currentPage
  if (!pageUrls.value[reader.currentPage]) {
    await loadPageNow(reader.currentPage)
  }
  reader.enterFullscreen()
}

async function onPageImageClick(page: number) {
  fullscreenPage.value = page
  if (!pageUrls.value[page]) {
    await loadPageNow(page)
  }
  reader.enterFullscreen()
}

async function showFullscreenPage(page: number) {
  fullscreenPage.value = page
  if (!pageUrls.value[page]) {
    await loadPageNow(page)
  }
  reader.goToPage(page)
  ensurePagesAround(page)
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

function closeFullscreen() {
  fullscreenPage.value = null
  reader.exitFullscreen()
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
      ref="readerViewport"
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
          :image-url="pageUrls[p] || undefined"
          :status="pageStatuses[p] || 'unloaded'"
          :aspect-ratio="pageAspects[p]"
          @mounted="registerPageElement"
          @unmounted="unregisterPageElement"
          @measured="onPageMeasured"
          @click="onPageImageClick(p)"
        />
      </TransitionGroup>

      <Transition v-else-if="!showPasswordDialog" name="page-fade" mode="out-in">
        <ReaderPageImage
          :key="reader.currentPage"
          :page-number="reader.currentPage"
          :is-active="true"
          :image-url="currentImageUrl || undefined"
          :status="pageStatuses[reader.currentPage] || 'unloaded'"
          :aspect-ratio="pageAspects[reader.currentPage]"
          @measured="onPageMeasured"
          @click="onImageClick"
        />
      </Transition>
    </main>

    <ReaderBottomBar />

    <ReaderFullscreenViewer
      v-if="reader.isFullscreen"
      :image-url="fullscreenImageUrl || undefined"
      :page-number="fullscreenPage ?? reader.currentPage"
      :total-pages="reader.totalPages"
      @close="closeFullscreen"
      @go-to-page="showFullscreenPage"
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
