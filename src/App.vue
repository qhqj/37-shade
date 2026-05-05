<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { RouterView, useRouter } from 'vue-router'
import { App as CapApp } from '@capacitor/app'
import AppMobileShell from './components/app/AppMobileShell.vue'
import AppTabBar from './components/app/AppTabBar.vue'
import BaseToast from './components/common/BaseToast.vue'
import LicenseDialog from './components/common/LicenseDialog.vue'
import { useReaderStore } from './stores/useReaderStore'
import { useSettingsStore } from './stores/useSettingsStore'

const router = useRouter()
const readerStore = useReaderStore()
const settingsStore = useSettingsStore()

const showLicenseDialog = ref(false)

watch(
  () => settingsStore.hydrated,
  (hydrated) => {
    if (hydrated && !settingsStore.licenseAgreed) {
      showLicenseDialog.value = true
    }
  },
  { immediate: true },
)

function onLicenseAgreed(dontShowAgain: boolean) {
  showLicenseDialog.value = false
  if (dontShowAgain) {
    settingsStore.setLicenseAgreed(true)
  }
}

onMounted(async () => {
  try {
    await CapApp.addListener('backButton', () => {
      if (readerStore.isFullscreen) {
        readerStore.exitFullscreen()
        return
      }

      const path = router.currentRoute.value.path

      if (path === '/home') {
        CapApp.exitApp()
        return
      }

      router.back()
    })
  } catch {
    console.info('[App] Capacitor back button not available (running in browser)')
  }
})
</script>

<template>
  <AppMobileShell>
    <RouterView />
    <template #footer>
      <AppTabBar />
    </template>
    <template #toast>
      <BaseToast />
    </template>
  </AppMobileShell>

  <LicenseDialog
    v-if="showLicenseDialog"
    @agree="onLicenseAgreed"
  />
</template>
