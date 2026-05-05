import { NEKOS_MAGIC, NEKOS_VERSION, NEKOS_EXTENSION } from './nekosTypes'

export const NEKOS_FORMAT_DESCRIPTION = `
.nekos 是 37 Shade 自定义图片容器格式。

文件结构:
  [Header]     - 12 bytes: magic(5) + version(1) + manifestOffset(4) + manifestLength(2)
  [Manifest]   - JSON 元信息，记录图片索引、偏移量、大小等
  [PageChunk]  - 单张图片数据，支持按页随机访问

Header 字段:
  magic          ${NEKOS_MAGIC} (5 bytes)
  version        ${NEKOS_VERSION} (1 byte)
  manifestOffset (4 bytes, uint32 LE)
  manifestLength (2 bytes, uint16 LE)

Manifest 包含:
  - title, pageCount, createdAt
  - pages[]: index, name, mime, offset, length, obfuscation

当前版本: v${NEKOS_VERSION}
文件扩展名: ${NEKOS_EXTENSION}
`.trim()
