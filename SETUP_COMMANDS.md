# 37 Shade 初始化命令

以下命令用于从零创建项目。

## 1. 创建 Vue 3 + Vite + TypeScript 项目

```bash
npm create vite@latest 37-shade -- --template vue-ts
cd 37-shade
npm install
```

## 2. 安装 Tailwind CSS

当前推荐使用 Tailwind 的 Vite 插件方式：

```bash
npm install tailwindcss @tailwindcss/vite
```

修改 `vite.config.ts`：

```ts
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
})
```

修改 `src/style.css`：

```css
@import "tailwindcss";
```

确保 `src/main.ts` 引入了样式：

```ts
import './style.css'
```

## 3. 安装基础依赖

```bash
npm install vue-router pinia
```

## 4. 安装 Capacitor

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
```

初始化 Capacitor：

```bash
npx cap init "37 Shade" "com.thirtysevenshade.app" --web-dir=dist
```

注意：Android package id 不要使用以数字开头的包名片段，所以不要写成 `com.37shade.app`。

## 5. 构建并添加 Android 平台

```bash
npm run build
npx cap add android
npx cap sync android
```

打开 Android Studio：

```bash
npx cap open android
```

## 6. 后续同步流程

每次修改 Web 代码后：

```bash
npm run build
npx cap sync android
```

如果只是调 Web：

```bash
npm run dev -- --host 127.0.0.1 --port 5174
```

## 7. 推荐建立目录

```bash
mkdir src\app
mkdir src\components
mkdir src\components\common
mkdir src\components\reader
mkdir src\components\library
mkdir src\components\packer
mkdir src\config
mkdir src\services
mkdir src\services\container
mkdir src\services\crypto
mkdir src\services\reader
mkdir src\services\image
mkdir src\services\storage
mkdir src\stores
mkdir src\types
mkdir src\utils
mkdir src\views
```

PowerShell 下也可以使用：

```powershell
New-Item -ItemType Directory -Force `
  src/app, `
  src/components/common, `
  src/components/reader, `
  src/components/library, `
  src/components/packer, `
  src/config, `
  src/services/container, `
  src/services/crypto, `
  src/services/reader, `
  src/services/image, `
  src/services/storage, `
  src/stores, `
  src/types, `
  src/utils, `
  src/views
```

## 8. 推荐 package scripts

可在 `package.json` 里加入：

```json
{
  "scripts": {
    "dev": "vite",
    "dev:local": "vite --host 127.0.0.1 --port 5174",
    "build": "vue-tsc -b && vite build",
    "preview": "vite preview",
    "cap:sync": "npm run build && npx cap sync android",
    "cap:open": "npx cap open android"
  }
}
```
