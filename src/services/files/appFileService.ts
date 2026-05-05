import { APP_DIRS, type AppDirectory, type AppFileEntry } from './appFileTypes'
import { getAppBasePath, buildFilePath } from './filePathService'
import { deleteBlob, getBase64, putBase64 } from './webBlobStore'
import { isNativePlatform } from '../../utils/platform'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let fsPlugin: any = null

async function getFs(): Promise<any> {
  if (fsPlugin) return fsPlugin

  if (isNativePlatform()) {
    const { Filesystem, Directory } = await import('@capacitor/filesystem')
    fsPlugin = {
      mkdir: (opts: { path: string; recursive?: boolean }) =>
        Filesystem.mkdir({ ...opts, directory: Directory.Data }),
      writeFile: (opts: { path: string; data: string; recursive?: boolean }) =>
        Filesystem.writeFile({ ...opts, directory: Directory.Data }),
      readFile: (opts: { path: string }) =>
        Filesystem.readFile({ ...opts, directory: Directory.Data }),
      deleteFile: (opts: { path: string }) =>
        Filesystem.deleteFile({ ...opts, directory: Directory.Data }),
      readdir: (opts: { path: string }) =>
        Filesystem.readdir({ ...opts, directory: Directory.Data }),
      stat: (opts: { path: string }) =>
        Filesystem.stat({ ...opts, directory: Directory.Data }),
      getUri: (opts: { path: string }) =>
        Filesystem.getUri({ ...opts, directory: Directory.Data }),
    }
  } else {
    // Web fallback
    fsPlugin = {
      async mkdir() { /* no-op on web */ },
      async writeFile(opts: { path: string; data: string }) {
        putBase64(opts.path, opts.data)
      },
      async readFile(opts: { path: string }) {
        return { data: getBase64(opts.path) ?? '' }
      },
      async deleteFile(opts: { path: string }) {
        deleteBlob(opts.path)
      },
      async readdir() { return { files: [] } },
      async stat(opts: { path: string }) {
        const data = getBase64(opts.path)
        return { size: data ? data.length : 0, mtime: Date.now() }
      },
      async getUri(opts: { path: string }) { return { uri: opts.path } },
    }
  }

  return fsPlugin
}

export async function ensureAppDirectories(): Promise<void> {
  try {
    const fs = await getFs()
    const base = getAppBasePath()
    await fs.mkdir({ path: base, recursive: true })
    for (const dir of Object.values(APP_DIRS)) {
      await fs.mkdir({ path: buildFilePath(base, dir), recursive: true })
    }
  } catch (e) {
    console.warn('[Files] Failed to create app directories:', e)
  }
}

export async function writeAppFile(path: string, data: string): Promise<void> {
  const fs = await getFs()
  await fs.writeFile({ path, data, recursive: true })
}

export async function readAppFile(path: string): Promise<string> {
  const fs = await getFs()
  const result = await fs.readFile({ path })
  return result.data as string
}

export async function deleteAppFile(path: string): Promise<void> {
  const fs = await getFs()
  await fs.deleteFile({ path })
}

export async function listAppFiles(dir: AppDirectory): Promise<AppFileEntry[]> {
  const fs = await getFs()
  const fullPath = buildFilePath(getAppBasePath(), dir)
  try {
    const result = await fs.readdir({ path: fullPath })
    return result.files.map((f: { name: string; size: number; mtime: number }) => ({
      name: f.name,
      path: buildFilePath(fullPath, f.name),
      size: f.size,
      modifiedAt: f.mtime,
    }))
  } catch {
    return []
  }
}

export async function clearPageCache(): Promise<void> {
  const fs = await getFs()
  const cachePath = buildFilePath(getAppBasePath(), 'files/cache/pages')
  try {
    const result = await fs.readdir({ path: cachePath })
    for (const file of result.files) {
      await fs.deleteFile({ path: buildFilePath(cachePath, file.name) })
    }
  } catch {
    // directory doesn't exist or is empty
  }
}

export async function getAppFileUri(path: string): Promise<string> {
  const fs = await getFs()
  const result = await fs.getUri({ path })
  return result.uri
}
