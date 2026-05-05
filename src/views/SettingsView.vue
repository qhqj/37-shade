<script setup lang="ts">
import { ref } from 'vue'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useToastStore } from '../stores/useToastStore'

const settings = useSettingsStore()
const toast = useToastStore()

const showLicense = ref(false)
const showDisclaimer = ref(false)
const contactEmail = 'qinghuaqiangji@gmail.com'

async function copyEmail() {
  try {
    await navigator.clipboard.writeText(contactEmail)
    toast.show('邮箱已复制', 'success')
  } catch {
    toast.show(contactEmail, 'info')
  }
}
</script>

<template>
  <div class="settings-page w-full min-h-full overflow-x-hidden px-4 pt-5 pb-6">
    <header class="settings-header mb-6">
      <h1 class="settings-title text-2xl font-bold text-[var(--shade-text)]">
        阅读偏好
      </h1>
      <p class="settings-subtitle mt-1 text-sm text-[var(--shade-muted)]">
        调整阅读和保存习惯
      </p>
    </header>

    <section class="settings-section flex flex-col gap-4">
      <div class="settings-group w-full min-w-0 rounded-3xl border border-[var(--shade-border)] bg-white/90 p-5 shadow-[var(--shade-shadow-soft)]">
        <h2 class="settings-group-title mb-3 text-sm font-semibold text-[var(--shade-text)]">
          阅读
        </h2>
        <div class="settings-item flex items-center justify-between py-2.5">
          <span class="settings-item-label text-sm text-[var(--shade-text)]">阅读方式</span>
          <select
            :value="settings.defaultMode"
            class="rounded-xl border border-[var(--shade-border)] bg-[var(--shade-surface-2)] px-3 py-1.5 text-sm text-[var(--shade-text)]"
            @change="settings.setDefaultMode(($event.target as HTMLSelectElement).value as any)"
          >
            <option value="vertical-scroll">连续滚动</option>
            <option value="single-page">单页</option>
          </select>
        </div>

        <div class="settings-item flex items-center justify-between border-t border-[var(--shade-border)] py-2.5">
          <span class="settings-item-label text-sm text-[var(--shade-text)]">阅读方向</span>
          <select
            :value="settings.defaultDirection"
            class="rounded-xl border border-[var(--shade-border)] bg-[var(--shade-surface-2)] px-3 py-1.5 text-sm text-[var(--shade-text)]"
            @change="settings.setDefaultDirection(($event.target as HTMLSelectElement).value as any)"
          >
            <option value="ltr">从左到右</option>
            <option value="rtl">从右到左</option>
          </select>
        </div>

        <div class="settings-item flex items-center justify-between border-t border-[var(--shade-border)] py-2.5">
          <span class="settings-item-label text-sm text-[var(--shade-text)]">提前准备页数</span>
          <div class="flex items-center gap-3">
            <input
              type="range"
              min="1"
              max="10"
              :value="settings.preloadPages"
              class="w-24 accent-[var(--shade-accent)]"
              @input="settings.setPreloadPages(Number(($event.target as HTMLInputElement).value))"
            />
            <span class="w-6 text-center text-sm text-[var(--shade-muted)]">{{ settings.preloadPages }}</span>
          </div>
        </div>
      </div>

      <div class="settings-group w-full min-w-0 rounded-3xl border border-[var(--shade-border)] bg-white/90 p-5 shadow-[var(--shade-shadow-soft)]">
        <h2 class="settings-group-title mb-3 text-sm font-semibold text-[var(--shade-text)]">
          存储
        </h2>
        <div class="settings-item flex items-center justify-between py-2.5">
          <span class="settings-item-label text-sm text-[var(--shade-text)]">保持屏幕常亮</span>
          <input
            type="checkbox"
            :checked="settings.keepScreenOn"
            class="h-4 w-4 accent-[var(--shade-accent)]"
            @change="settings.setKeepScreenOn(($event.target as HTMLInputElement).checked)"
          />
        </div>
        <div class="settings-item flex items-center justify-between border-t border-[var(--shade-border)] py-2.5">
          <span class="settings-item-label text-sm text-[var(--shade-text)]">清理临时缓存</span>
          <button
            class="rounded-xl border border-[var(--shade-border)] px-3 py-1.5 text-xs text-[var(--shade-muted)] transition-colors hover:text-[var(--shade-accent-strong)]"
            @click="toast.show('清理功能将在下一阶段实现', 'info')"
          >
            清理
          </button>
        </div>
      </div>

      <div class="settings-group w-full min-w-0 rounded-3xl border border-[var(--shade-accent)]/30 bg-white/90 p-5 shadow-[var(--shade-shadow-soft)]">
        <h2 class="settings-group-title mb-2 text-sm font-semibold text-[var(--shade-text)]">
          关于
        </h2>
        <p class="settings-group-desc text-xs leading-relaxed text-[var(--shade-muted)]">
          37 Shade 会在本地处理图册内容。访问码用于打开图册，请妥善保存。
        </p>
        <button
          class="settings-contact mt-4 flex w-full items-center justify-between rounded-2xl border border-[var(--shade-border)] bg-white px-4 py-3 text-left transition-colors hover:bg-[var(--shade-surface-2)]"
          @click="copyEmail"
        >
          <span class="settings-contact-label text-sm text-[var(--shade-text)]">联系邮箱</span>
          <span class="settings-contact-value truncate pl-3 text-xs font-medium text-[var(--shade-accent-strong)]">{{ contactEmail }}</span>
        </button>

        <div class="settings-about-actions mt-3 flex flex-col gap-2">
          <button
            class="settings-about-toggle flex w-full items-center justify-between rounded-2xl border border-[var(--shade-border)] bg-white px-4 py-3 text-sm text-[var(--shade-text)] transition-colors hover:bg-[var(--shade-surface-2)]"
            @click="showLicense = !showLicense"
          >
            <span class="settings-about-toggle-label">开源协议</span>
            <span class="settings-about-toggle-icon text-xs text-[var(--shade-faint)]">{{ showLicense ? '收起' : '查看' }}</span>
          </button>
          <div
            v-if="showLicense"
            class="settings-about-panel rounded-2xl border border-[var(--shade-border)] bg-[var(--shade-surface-2)] px-4 py-3 text-xs leading-relaxed text-[var(--shade-muted)]"
          >
            <p class="settings-about-panel-title font-medium text-[var(--shade-text)]">Apache License 2.0</p>
            <p class="settings-about-panel-copy mt-2">
              本项目基于 Apache License 2.0 开源。你可以在遵守协议条款的前提下使用、修改和分发本项目。
            </p>
            <p class="settings-about-panel-copy mt-2">
              软件按“原样”提供，不附带明示或暗示担保。完整协议见项目根目录 LICENSE。
            </p>
          </div>

          <button
            class="settings-about-toggle flex w-full items-center justify-between rounded-2xl border border-[var(--shade-border)] bg-white px-4 py-3 text-sm text-[var(--shade-text)] transition-colors hover:bg-[var(--shade-surface-2)]"
            @click="showDisclaimer = !showDisclaimer"
          >
            <span class="settings-about-toggle-label">免责声明</span>
            <span class="settings-about-toggle-icon text-xs text-[var(--shade-faint)]">{{ showDisclaimer ? '收起' : '查看' }}</span>
          </button>
          <div
            v-if="showDisclaimer"
            class="settings-about-panel rounded-2xl border border-[var(--shade-border)] bg-[var(--shade-surface-2)] px-4 py-3 text-xs leading-relaxed text-[var(--shade-muted)]"
          >
            <p class="settings-about-panel-copy">
              37 Shade 主要用于本地保存和阅读私密图册，不承诺提供保险箱级别的数据安全。
            </p>
            <p class="settings-about-panel-copy mt-2">
              请自行妥善保存访问码，并确认你有权处理所使用的图片内容。因文件丢失、访问码遗忘、设备或系统环境变化造成的损失，项目作者不承担责任。
            </p>
            <p class="settings-about-panel-copy mt-2">
              完整说明见项目根目录 DISCLAIMER.md。
            </p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
