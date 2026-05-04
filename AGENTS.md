# AGENTS.md

## Project: 37 Shade

37 Shade 是一个 Vue 3 + Vite + TypeScript + Capacitor Android App，用于创建和阅读自定义密码保护图片容器。

目标形态：

- 用户选择多张图片。
- App 打包成 `.shade` 文件。
- 文件内容不能被系统图库或普通文件管理器直接预览。
- 用户输入密码后进入漫画/画廊阅读器。
- 支持纵向滚动、分页阅读、阅读进度记忆。
- 图片按需解密/还原，避免高内存占用。

---

## Stack

- Vue 3
- Vite
- TypeScript
- Capacitor Android
- Tailwind CSS
- Composition API
- WebCrypto
- Blob / ObjectURL

---

## Non-negotiable Constraints

### 1. Styling

所有 Vue 模板中的主要元素都必须采用：

```vue
class="业务类名 tailwind-class-1 tailwind-class-2 ..."
```

示例：

```vue
<div class="reader-viewport relative h-screen overflow-hidden bg-zinc-950">
```

要求：

- 第一个 class 是业务类名。
- 业务类名使用 kebab-case。
- Tailwind 工具类跟在后面。
- 不要只有 Tailwind class 而没有业务类名。
- 不要使用 `box1`、`item2` 这类无语义名称。

### 2. Memory

禁止：

- 一次性读取整个容器。
- 一次性解密所有图片。
- 一次性渲染所有图片。
- 将图片转 Base64 后长期保存。
- 将密码写入持久化存储。

必须：

- 当前页按需加载。
- 前后少量页面预加载。
- 离开缓存范围后释放 ObjectURL。
- 连续滚动模式使用虚拟化或窗口化渲染。
- 大图处理需要进度和错误反馈。

### 3. Security Wording

如果实现是 XOR、位运算、局部混淆：

- 代码中命名为 `obfuscation`。
- 不要称为 strong encryption。
- UI 可以使用“密码保护”“本地隐藏”等用户可理解表达。
- 技术文档必须注明：这是防普通预览，不是高安全保险箱。

如果实现 AES-GCM/AES-CTR：

- 可以命名为 `encryption`。
- 密钥派生必须使用 PBKDF2 或更合适的 KDF。
- 每个容器/页面必须有独立 salt/iv/counter。

---

## Expected Architecture

```text
src/services/container/
  shadeContainerReader.ts
  shadeContainerWriter.ts
  shadeManifest.ts

src/services/crypto/
  passwordKey.ts
  obfuscation.ts
  aes.ts

src/services/reader/
  pageCacheService.ts
  pagePreloadService.ts
  readingProgressService.ts

src/services/image/
  imageCompressService.ts
  imageMetaService.ts

src/stores/
  useReaderStore.ts
  usePackerStore.ts
  useSettingsStore.ts
```

---

## Container Invariants

`.shade` 容器必须支持随机访问。

推荐结构：

```text
Header
Protected Manifest
Image Chunk 1
Image Chunk 2
Image Chunk 3
...
```

Manifest 至少包含：

```ts
interface ShadeManifest {
  version: number
  title: string
  createdAt: number
  pageCount: number
  pages: ShadePage[]
}

interface ShadePage {
  index: number
  name: string
  mime: 'image/jpeg' | 'image/png' | 'image/webp'
  size: number
  offset: number
  length: number
  regions: ShadeRegion[]
}

interface ShadeRegion {
  start: number
  length: number
}
```

读取页面时：

```text
读取 Header
解锁 Manifest
根据 index 找到 offset/length
只读取当前页面 chunk
按 regions 还原内容
生成 Blob URL
显示图片
```

---

## UI Pages

建议页面：

```text
HomeView.vue
  - 最近打开
  - 创建 Shade 文件
  - 打开 Shade 文件

PackerView.vue
  - 选择图片
  - 排序
  - 设置密码
  - 可选压缩
  - 生成 .shade

ReaderView.vue
  - 解锁
  - 阅读
  - 工具栏
  - 页面进度
  - 模式切换

SettingsView.vue
  - 阅读模式默认值
  - 缓存策略
  - 图片压缩默认值
  - 关于安全定位
```

---

## Implementation Preferences

- service 层纯 TypeScript，尽量不依赖 Vue。
- store 负责跨组件状态。
- view 负责页面组合。
- component 负责 UI。
- 文件访问、容器解析、加密/混淆、图片压缩分别隔离。
- 新增功能时先补类型，再写 service，再接 UI。

---

## Error Handling

必须对以下错误给出明确业务提示：

- 密码错误。
- 文件格式错误。
- 容器版本不支持。
- 图片解码失败。
- 文件读取失败。
- 存储空间不足。
- Android 权限或文件访问失败。
- 内存压力导致加载失败。

不要直接把原始异常对象展示给用户。

---

## Testing Checklist

每次改动阅读器或容器逻辑后，至少手动验证：

- 小图包。
- 大图包。
- PNG 包。
- JPG 包。
- WebP 包。
- 错误密码。
- 快速翻页。
- 纵向滚动。
- 返回首页后 ObjectURL 是否释放。
- Android 真机是否正常打开文件。
- 低内存情况下是否崩溃。

---

## Do Not Do

- 不要引入 ZIP/RAR/7z 作为第一版核心。
- 不要为了省事把所有图片读进内存。
- 不要用 localStorage 存储图片二进制。
- 不要保存用户密码。
- 不要让 Vue 组件直接处理复杂字节数组。
- 不要把容器格式写死在 UI 层。
- 不要把“轻量混淆”包装成强安全加密。
- 不要在没有必要时引入 UI 框架。
