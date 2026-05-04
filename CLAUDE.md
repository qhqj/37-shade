# CLAUDE.md

## Project

**37 Shade** 是一个基于 **Vue 3 + Vite + TypeScript + Capacitor** 的 Android 工具类 App。

核心用途：

- 将图片集合打包成自定义加密/混淆容器文件。
- 输入密码后解锁容器。
- 生成类似漫画阅读器 / EPUB 阅读器的图片画廊页面。
- 支持纵向滚动、单页翻页、阅读进度记忆。
- 后续可加入图片压缩、缩略图缓存、导出等能力。

本项目不是传统 ZIP/RAR 解压工具，核心定位是：

> 本地私密图片书 / 加密漫画阅读器。

---

## Tech Stack

- Vue 3
- Vite
- TypeScript
- Capacitor Android
- Tailwind CSS
- Composition API
- WebCrypto / 自定义轻量混淆逻辑
- Blob / ObjectURL 图片预览
- 可选：Pinia、Vue Router

---

## Product Positioning

项目安全定位必须清晰：

- 37 Shade 用于本地隐私隐藏、防普通文件管理器/图库直接查看。
- 如果当前实现使用 XOR、位运算、局部混淆，不得在 UI 或文档中宣称为强加密。
- 可以使用“加密”“密码保护”作为用户理解用语，但代码注释和技术文档中必须区分：
  - `obfuscation`：轻量混淆。
  - `encryption`：真正密码学加密，例如 AES-GCM / AES-CTR。
- 若涉及敏感内容保护，应优先使用 WebCrypto 的 AES-GCM 或 AES-CTR。

---

## Core Rules

### 1. 不要一次性读取/解密全部图片

阅读器必须按页加载：

- 当前页立即加载。
- 前后 2 页预加载。
- 超出缓存范围的页面立即释放。
- 禁止把整个容器一次性解密成图片数组。
- 禁止把所有图片一次性渲染成 `<img>`。

建议默认缓存：

```ts
const MAX_PAGE_CACHE = 5
const PRELOAD_RADIUS = 2
```

### 2. 禁止用 Base64 作为常规图片渲染方式

不要这样做：

```ts
reader.readAsDataURL(blob)
```

优先这样做：

```ts
const url = URL.createObjectURL(blob)
```

释放时：

```ts
URL.revokeObjectURL(url)
```

### 3. 图片解码内存是主要风险

压缩后的 JPG/WebP 可能只有 1MB，但解码后的 RGBA 可能是 10MB ~ 40MB。

所有阅读器逻辑都必须围绕以下原则设计：

- 少量页面缓存。
- 离屏页面销毁。
- ObjectURL 及时释放。
- 长图和超高分辨率图片要做尺寸限制或警告。
- 连续滚动模式必须使用虚拟列表或窗口化渲染。

### 4. 自定义容器必须支持随机访问

容器格式必须能通过索引找到某一页的 offset/length。

不要做成：

```text
全部图片拼接 -> 整体压缩 -> 整体加密
```

应该做成：

```text
Header
Manifest
PageChunk 1
PageChunk 2
PageChunk 3
...
```

读取第 N 页时只读第 N 页对应的 chunk。

---

## Styling Convention

项目使用 Tailwind CSS，但 class 命名必须保留业务语义。

统一格式：

```vue
<div class="业务类名 tailwind-样式1 tailwind-样式2 ...">
```

示例：

```vue
<section class="reader-page min-h-screen bg-zinc-950 text-zinc-100">
  <header class="reader-toolbar fixed top-0 left-0 right-0 z-20 flex items-center justify-between px-4 py-3">
    <button class="reader-back-button rounded-xl px-3 py-2 text-sm">
      返回
    </button>
  </header>
</section>
```

规则：

- 业务类名必须放在 class 的第一个位置。
- 业务类名使用 kebab-case。
- Tailwind 工具类放在业务类名之后。
- 不要写无意义类名，例如 `box1`、`content2`、`item-x`。
- 不要把纯样式抽象成难以理解的组件名。
- 页面根节点、核心区域、按钮、列表、阅读器容器都要有业务类名。
- 允许使用 Tailwind 任意值，但不要滥用。
- 业务类名用于定位、调试、自动化测试和未来重构，不依赖它承载主要样式。

---

## Suggested Directory Structure

```text
src/
  app/
    bootstrap.ts
    router.ts
  assets/
  components/
    common/
      AppButton.vue
      AppDialog.vue
      AppToast.vue
    reader/
      ReaderViewport.vue
      ReaderPage.vue
      ReaderToolbar.vue
      PageProgressBar.vue
    library/
      LibraryGrid.vue
      LibraryItem.vue
    packer/
      ImageImportPanel.vue
      BuildProgressPanel.vue
  config/
    appConfig.ts
  services/
    container/
      shadeContainerReader.ts
      shadeContainerWriter.ts
      shadeManifest.ts
    crypto/
      passwordKey.ts
      obfuscation.ts
      aes.ts
    reader/
      pageCacheService.ts
      pagePreloadService.ts
      readingProgressService.ts
    image/
      imageCompressService.ts
      imageMetaService.ts
    storage/
      fileAccessService.ts
      appCacheService.ts
  stores/
    useLibraryStore.ts
    useReaderStore.ts
    usePackerStore.ts
    useSettingsStore.ts
  types/
    container.ts
    reader.ts
    settings.ts
  utils/
    assert.ts
    bytes.ts
    errors.ts
    formatFileSize.ts
    objectUrl.ts
  views/
    HomeView.vue
    ReaderView.vue
    PackerView.vue
    SettingsView.vue
```

---

## Container Format Direction

推荐扩展名：

```text
.shade
```

推荐 magic：

```text
37SH
```

MVP 可使用轻量混淆：

- Manifest 使用密码派生 key 后混淆或加密。
- 图片 chunk 按文件大小局部混淆。
- 每张图片保留 offset/length/mime/regions。
- 解锁后只读取当前页 chunk，还原后生成 Blob URL。

更正式的版本可升级为：

- Manifest: AES-GCM
- PageChunk: AES-CTR 局部加密或 AES-GCM 全量加密
- 密钥派生：PBKDF2-SHA256

---

## TypeScript Rules

- 不允许无意义 `any`。
- 如果必须兼容第三方返回，先定义 `unknown`，再做类型收窄。
- 所有 service 函数必须声明返回类型。
- 所有异步流程必须处理错误。
- 文件读写、解密、图片压缩都必须返回业务错误类型，避免裸抛字符串。
- 不要把文件处理逻辑塞进 Vue 组件。
- Vue 组件负责 UI 状态和事件分发；复杂逻辑放到 service/store。

示例：

```ts
export interface ShadePage {
  index: number
  name: string
  mime: string
  offset: number
  length: number
  regions: ShadeRegion[]
}

export interface ShadeRegion {
  start: number
  length: number
}
```

---

## Vue Rules

- 使用 `<script setup lang="ts">`。
- 使用 Composition API。
- 组件 props/emits 必须显式声明类型。
- 不要在组件中直接写复杂二进制处理。
- 不要在模板中写复杂表达式。
- 大型页面拆分为 view + feature components。
- 弹窗、toast、loading 尽量统一组件化。

---

## Reader Rules

阅读器至少支持：

- 单页模式。
- 纵向连续滚动模式。
- 点击左/右区域翻页。
- 点击中间区域显示/隐藏工具栏。
- 记录阅读进度。
- 页面加载失败时可重试。
- 密码错误时明确提示。

阅读器必须避免：

- 全量加载页面。
- 全量生成缩略图。
- Base64 渲染。
- 持久保存密码。
- 在公共目录写入解密图片。

---

## File and Cache Rules

- 密码不得写入 localStorage、IndexedDB 或文件。
- 解密后的图片默认不落盘。
- 如后续使用临时缓存，只允许写入 App 私有 cache。
- App 启动时清理历史临时文件。
- 退出阅读器时释放 ObjectURL。
- 删除书籍时只删除容器文件和对应阅读进度，不影响用户原图。

---

## Commands

常用命令：

```bash
npm run dev
npm run build
npx cap sync android
npx cap open android
```

如果新增 Capacitor 插件，执行：

```bash
npm run build
npx cap sync android
```

---

## Agent Working Rules

当修改代码时：

1. 先确认当前文件结构。
2. 只改和任务直接相关的文件。
3. 保留现有架构和命名风格。
4. 不要大规模重写，除非任务明确要求。
5. 修改后说明：
   - 改了哪些文件。
   - 解决了什么问题。
   - 是否有兼容性风险。
   - 如何测试。
6. 不要引入大型依赖，除非收益明确。
7. 不要把 Web 端可跑但 Android WebView 高风险的实现直接合入。

---

## First Milestone

第一阶段目标：

- 创建 Vue + Capacitor + Tailwind 项目。
- 完成基础页面：
  - 首页 / Library
  - 打包页 / Packer
  - 阅读页 / Reader
  - 设置页 / Settings
- 先用普通图片数组模拟阅读器。
- 完成阅读器缓存、翻页、纵向滚动。
- 再接入 `.shade` 容器读取。

先做阅读体验，再做容器格式。
