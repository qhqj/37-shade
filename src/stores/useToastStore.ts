import { defineStore } from 'pinia'
import type { ToastMessage } from '../types'

export const useToastStore = defineStore('toast', {
  state: () => ({
    messages: [] as ToastMessage[],
  }),

  actions: {
    show(text: string, type: ToastMessage['type'] = 'info') {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      this.messages.push({ id, text, type })
      setTimeout(() => this.dismiss(id), 3000)
    },

    dismiss(id: string) {
      this.messages = this.messages.filter((m) => m.id !== id)
    },
  },
})
