# 37 Shade 项目需求文档

## 1. 项目概述

**37 Shade** 是一个本地图片加密/混淆阅读器 App。

技术栈：

- Vue 3
- Vite
- TypeScript
- Capacitor Android
- Tailwind CSS

产品形态：

> 用户可以把多张图片打包成一个 `.shade` 文件。该文件不能被普通图库或文件管理器直接预览。用户在 App 内输入密码后，可以像看漫画一样阅读里面的图片。

---

## 2. 项目目标

### 核心目标

- 提供一个本地私密图片书格式。
- 支持密码保护。
- 支持类似漫画阅读器的浏览体验。
- 支持移动端低内存环境下稳定运行。
- 支持后续扩展图片压缩、缩略图、导出等功能。

### 非目标

第一版不做：

- RAR / 7z / ZIP 通用解压器。
- 云同步。
- 在线账号系统。
- DRM。
- 高安全保险箱级别的加密承诺。
- 视频文件支持。
- 多端同步。
- 在线分享。

---

## 3. 用户场景

### 场景 1：创建私密图片书

用户选择一组 JPG/PNG/WebP 图片，设置标题和密码，生成一个 `.shade` 文件。

用户期望：

- 系统图库不会扫描出里面的图片。
- 文件管理器不能直接打开。
- 改扩展名也不能直接预览。
- App 内输入密码后可以阅读。

### 场景 2：阅读 `.shade` 文件

用户打开 `.shade` 文件，输入密码后进入阅读器。

用户期望：

- 可以纵向连续滚动。
- 可以左右翻页。
- 可以记住上次阅读进度。
- 图片加载要快。
- 大图不要导致 App 崩溃。

### 场景 3：压缩后打包

用户选择图片后，可以选择压缩质量和最大宽度，再生成 `.shade` 文件。

用户期望：

- 可以减少文件体积。
- 可以看到生成进度。
- 可以保留合理清晰度。

---

## 4. MVP 范围

第一版建议只做以下能力：

```text
1. 创建 .shade 文件
2. 打开 .shade 文件
3. 输入密码解锁
4. 阅读图片
5. 单页翻页
6. 纵向滚动
7. 阅读进度记忆
8. 当前页附近预加载
9. ObjectURL 释放
10. 基础错误提示
```

可后置：

```text
1. 图片压缩
2. 缩略图缓存
3. 批量导出
4. AES-GCM 强加密模式
5. 主题切换
6. 阅读统计
7. 双页模式
```

---

## 5. 文件格式设计

推荐扩展名：

```text
.shade
```

推荐 magic：

```text
37SH
```

建议结构：

```text
[Header]
[Protected Manifest]
[Image Chunk 1]
[Image Chunk 2]
[Image Chunk 3]
...
```

### Header

Header 用于判断是否为 37 Shade 文件，并定位 Manifest。

示例字段：

```ts
interface ShadeHeader {
  magic: '37SH'
  version: number
  manifestOffset: number
  manifestLength: number
  salt: string
  kdf: 'PBKDF2-SHA256'
  mode: 'obfuscation-v1' | 'aes-v1'
}
```

### Manifest

Manifest 解锁后包含书籍和图片索引。

```ts
interface ShadeManifest {
  version: number
  title: string
  createdAt: number
  updatedAt: number
  coverIndex: number
  pageCount: number
  pages: ShadePage[]
}
```

### Page

```ts
interface ShadePage {
  index: number
  name: string
  mime: 'image/jpeg' | 'image/png' | 'image/webp'
  originalSize: number
  storedSize: number
  offset: number
  length: number
  width?: number
  height?: number
  regions: ShadeRegion[]
}
```

### Region

```ts
interface ShadeRegion {
  start: number
  length: number
}
```

---

## 6. 混淆策略

本项目第一版可以采用“局部混淆”，目标是防普通预览，而不是抵抗专业破解。

### 小图

```text
size <= 512KB
混淆全部内容
```

### 中图

```text
512KB < size <= 5MB
混淆：
- 前 256KB
- 中间 2 段，每段 64KB
- 末尾 64KB
```

### 大图

```text
5MB < size <= 50MB
混淆：
- 前 512KB
- 中间 6 段，每段 128KB
- 末尾 128KB
```

### 超大图

```text
size > 50MB
混淆：
- 前 1MB
- 中间 8~16 段，每段 128KB
- 末尾 256KB
```

### 密钥处理

不要直接使用密码字符串做 XOR。

建议：

```text
password
  -> PBKDF2-SHA256
  -> 生成 key bytes
  -> 根据 key 生成混淆区域和字节流
```

最低要求：

- 每个容器有独立 salt。
- 相同密码在不同文件中生成不同 key。
- Manifest 至少要被密码保护，避免直接看到文件名、数量、类型、offset。

---

## 7. 阅读器设计

### 阅读模式

第一版：

- 单页翻页。
- 纵向连续滚动。

后续：

- 双页模式。
- 横向连续滚动。
- 右向左阅读。
- 自动裁边。
- 亮度控制。

### 交互

- 点击左侧：上一页。
- 点击右侧：下一页。
- 点击中间：显示/隐藏工具栏。
- 顶部工具栏：返回、标题、模式切换。
- 底部工具栏：页码、进度条。
- 密码错误：提示并保留在解锁页。
- 页面加载失败：提供重试。

---

## 8. 内存策略

这是项目最关键的技术要求。

### 禁止

```text
- 一次性读取整个 .shade 文件
- 一次性还原所有图片
- 一次性渲染所有图片
- 长期保存 Base64 图片
- 持久化保存密码
```

### 必须

```text
- 当前页按需读取
- 前后 2 页预加载
- 最多缓存 5~7 页
- 离开缓存范围释放 ObjectURL
- 返回首页时清空阅读器缓存
```

### 推荐缓存参数

```ts
const PRELOAD_RADIUS = 2
const MAX_PAGE_CACHE = 5
```

### ObjectURL 管理

每个页面加载后：

```text
bytes -> Blob -> ObjectURL -> img
```

页面释放时：

```ts
URL.revokeObjectURL(url)
```

---

## 9. 临时文件策略

第一版默认不使用解密临时文件。

推荐流程：

```text
读取 chunk
还原 bytes
生成 Blob URL
显示
离开缓存范围后释放
```

后续如需优化性能，可以加入 App 私有缓存目录：

- 只缓存缩略图或最近页面。
- 不写入公共 Downloads/Pictures。
- App 启动时清理旧缓存。
- 退出阅读时清理本次解密缓存。

---

## 10. 图片压缩需求

第一版可后置。

后续可支持：

```text
输出格式：
- 保持原格式
- WebP
- JPEG

质量：
- 高：0.9
- 中：0.75
- 低：0.6

最大宽度：
- 不限制
- 1600
- 1920
- 2560
```

实现建议：

```text
Blob -> createImageBitmap -> Canvas -> toBlob
```

注意：

- PNG 转 JPEG/WebP 可能丢失透明背景。
- 超大图压缩时必须显示进度。
- 批量压缩必须逐张处理，不要并发过高。

---

## 11. 页面需求

### HomeView

功能：

- 打开 `.shade` 文件。
- 创建新的 `.shade` 文件。
- 显示最近阅读记录。
- 进入设置页。

### PackerView

功能：

- 选择多张图片。
- 显示图片列表。
- 支持拖动排序或按文件名排序。
- 输入标题。
- 设置密码。
- 生成 `.shade` 文件。
- 显示打包进度。

### ReaderView

功能：

- 输入密码解锁。
- 显示阅读器。
- 支持翻页和滚动。
- 显示当前页码。
- 记录阅读进度。
- 释放页面缓存。

### SettingsView

功能：

- 默认阅读模式。
- 默认预加载页数。
- 默认压缩质量。
- 缓存清理。
- 关于 37 Shade。
- 安全定位说明。

---

## 12. 数据持久化

可以持久化：

```text
- 最近打开文件记录
- 阅读进度
- 用户偏好
- 默认压缩设置
- 默认阅读模式
```

禁止持久化：

```text
- 用户密码
- 解密后的原图
- 明文 manifest
```

阅读进度示例：

```ts
interface ReadingProgress {
  fileId: string
  title: string
  currentPage: number
  totalPages: number
  updatedAt: number
}
```

---

## 13. 样式规范

项目使用 Tailwind CSS。

所有核心元素 class 格式：

```vue
class="业务类名 样式1 样式2 样式3"
```

示例：

```vue
<main class="home-page min-h-screen bg-zinc-950 px-4 py-6 text-zinc-100">
  <section class="home-action-panel rounded-2xl bg-zinc-900 p-4 shadow-lg">
    <button class="home-open-button w-full rounded-xl bg-white px-4 py-3 text-zinc-950">
      打开 Shade 文件
    </button>
  </section>
</main>
```

要求：

- 业务类名放第一位。
- 使用 kebab-case。
- 不要只有 Tailwind 工具类。
- 不要使用无意义类名。
- 同一类组件命名保持一致。

---

## 14. 验收标准

### 创建文件

- 可以选择多张图片。
- 可以生成 `.shade` 文件。
- 生成过程中有进度反馈。
- 生成后的文件不能被普通图库直接预览。
- 错误输入有明确提示。

### 打开文件

- 可以识别合法 `.shade` 文件。
- 非法文件有明确错误。
- 密码错误有明确错误。
- 正确密码可进入阅读器。

### 阅读器

- 单页翻页正常。
- 纵向滚动正常。
- 当前页码显示正确。
- 快速翻页不崩溃。
- 返回首页后缓存释放。
- 重新打开后恢复阅读进度。

### 内存

- 100 张图片的文件不应一次性渲染 100 个完整图片。
- 阅读过程中缓存页数受控。
- 大图加载失败时不应导致白屏或 App 崩溃。

---

## 15. 开发阶段建议

### 阶段 1：项目骨架

- 创建 Vue + Vite + TS 项目。
- 接入 Tailwind。
- 接入 Capacitor。
- 建立基础目录。
- 建立路由和页面。

### 阶段 2：阅读器 UI

- 先用普通图片 mock 数据。
- 完成单页翻页。
- 完成纵向滚动。
- 完成工具栏。
- 完成进度条。

### 阶段 3：缓存机制

- 实现 PageCacheService。
- ObjectURL 创建和释放。
- 前后页预加载。
- 快速翻页测试。

### 阶段 4：容器读取

- 实现 Header 解析。
- 实现 Manifest 解锁。
- 实现按 offset/length 读取页面。
- 实现页面还原。

### 阶段 5：容器生成

- 选择图片。
- 生成 Manifest。
- 写入 Header。
- 写入图片 chunks。
- 输出 `.shade` 文件。

### 阶段 6：Android 真机验证

- 文件选择。
- 文件保存。
- 大图阅读。
- 低内存测试。
- 横竖屏和返回键处理。

---

## 16. 版本规划

### v0.1

- 项目骨架
- 基础 UI
- Mock 阅读器

### v0.2

- 页面缓存
- 翻页和滚动
- 阅读进度

### v0.3

- `.shade` 读取
- 密码解锁
- 图片还原显示

### v0.4

- `.shade` 创建
- 图片导入
- 打包进度

### v0.5

- Android 真机文件访问
- 稳定性优化
- 错误处理完善

### v1.0

- 稳定创建和阅读 `.shade`
- 可发布 APK
