<script setup lang="ts">
import { ref } from 'vue'

const emit = defineEmits<{
  agree: [dontShowAgain: boolean]
}>()

const dontShowAgain = ref(false)
</script>

<template>
  <div class="license-dialog-overlay fixed inset-0 z-50 flex items-center justify-center bg-[var(--shade-bg)]/95 px-4 backdrop-blur-sm">
    <div class="license-dialog w-full max-w-sm rounded-3xl border border-[var(--shade-border)] bg-white/95 px-5 py-6 shadow-xl">
      <div class="license-dialog-icon mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--shade-accent-soft)] text-[var(--shade-accent-strong)]">
        <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      </div>

      <h2 class="license-dialog-title mb-1 text-center text-base font-semibold text-[var(--shade-text)]">
        开源协议
      </h2>
      <p class="license-dialog-subtitle mb-4 text-center text-xs text-[var(--shade-muted)]">
        Apache License 2.0
      </p>

      <div class="license-dialog-body mb-5 max-h-48 overflow-y-auto rounded-2xl bg-[var(--shade-surface-2)] px-4 py-3 text-xs leading-relaxed text-[var(--shade-muted)]">
        <p class="mb-2">
          本程序基于 <strong class="text-[var(--shade-text)]">Apache License 2.0</strong> 开源。
        </p>
        <p class="mb-2">
          依据本许可证（"许可证"）授权使用本软件。你可以在遵守以下条款的前提下使用、复制、修改、合并、出版发行、散布、再许可及/或销售软件副本：
        </p>
        <ul class="mb-2 list-inside list-disc space-y-1">
          <li>必须保留原始版权声明、许可证文本及免责声明</li>
          <li>修改后的文件必须附有明显声明说明已被修改</li>
          <li>不得使用本项目的名称或贡献者名称来推广衍生品</li>
        </ul>
        <p>
          软件按"原样"提供，不附带任何明示或默示的担保。在任何情况下，作者或版权持有人均不对因使用本软件而产生的任何索赔、损害或其他责任负责。
        </p>
      </div>

      <label class="license-dialog-checkbox mb-4 flex cursor-pointer items-center gap-2.5 rounded-xl px-1 py-1">
        <input
          v-model="dontShowAgain"
          type="checkbox"
          class="h-4 w-4 accent-[var(--shade-accent)]"
        />
        <span class="text-xs text-[var(--shade-faint)]">不再展示此协议</span>
      </label>

      <button
        class="license-dialog-agree w-full rounded-2xl bg-[var(--shade-accent)] py-3 text-sm font-semibold text-white shadow-sm transition-all active:scale-[0.98] hover:bg-[var(--shade-accent-strong)]"
        @click="emit('agree', dontShowAgain)"
      >
        我已阅读并同意
      </button>

      <p class="license-dialog-hint mt-3 text-center text-xs text-[var(--shade-faint)]">
        完整协议见项目根目录 LICENSE 文件
      </p>
    </div>
  </div>
</template>
