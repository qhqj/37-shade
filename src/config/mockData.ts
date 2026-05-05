import type { NekosFileItem } from '../types'

export const mockFiles: NekosFileItem[] = [
  {
    id: 'nekos-001',
    name: 'comic-chapter-01.nekos',
    title: '漫画第一章：启程',
    pageCount: 24,
    fileSize: 15_728_640,
    version: 1,
    createdAt: Date.now() - 7 * 86400_000,
    updatedAt: Date.now() - 3 * 86400_000,
    requiresPassword: true,
  },
  {
    id: 'nekos-002',
    name: 'art-collection.nekos',
    title: '插画合集 2025',
    pageCount: 48,
    fileSize: 42_100_352,
    version: 1,
    createdAt: Date.now() - 30 * 86400_000,
    updatedAt: Date.now() - 14 * 86400_000,
    requiresPassword: false,
  },
  {
    id: 'nekos-003',
    name: 'manga-vol-01.nekos',
    title: '短篇漫画集 Vol.1',
    pageCount: 12,
    fileSize: 8_388_608,
    version: 1,
    createdAt: Date.now() - 60 * 86400_000,
    updatedAt: Date.now() - 60 * 86400_000,
    requiresPassword: true,
  },
]
