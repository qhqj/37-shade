<script setup lang="ts">
import { RouterView } from 'vue-router'
import AppMobileShell from './components/app/AppMobileShell.vue'
import AppTabBar from './components/app/AppTabBar.vue'
import BaseToast from './components/common/BaseToast.vue'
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
</template>
