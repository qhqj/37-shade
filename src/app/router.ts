import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import LibraryView from '../views/LibraryView.vue'
import PublishView from '../views/PublishView.vue'
import FileDetailView from '../views/FileDetailView.vue'
import ReaderView from '../views/ReaderView.vue'
import SettingsView from '../views/SettingsView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/home' },
    { path: '/home', name: 'home', component: HomeView },
    { path: '/read', name: 'read', component: LibraryView },
    { path: '/publish', name: 'publish', component: PublishView },
    { path: '/file/:id', name: 'file-detail', component: FileDetailView },
    { path: '/reader/:id', name: 'reader', component: ReaderView },
    { path: '/settings', name: 'settings', component: SettingsView },
    { path: '/:pathMatch(.*)*', redirect: '/home' },
  ],
})

export default router
