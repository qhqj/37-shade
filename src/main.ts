import { createApp } from 'vue'
import { createPinia } from 'pinia'
import './style.css'
import App from './App.vue'
import router from './app/router'
import { bootstrapApp } from './app/bootstrap'
import { useToastStore } from './stores/useToastStore'

async function startApp() {
  const app = createApp(App)
  app.use(createPinia())
  app.use(router)
  app.mount('#app')

  // Bootstrap persistence layer
  const result = await bootstrapApp()
  if (!result.success) {
    const toast = useToastStore()
    toast.show('存储初始化失败，部分功能不可用', 'error')
  }
}

startApp()
