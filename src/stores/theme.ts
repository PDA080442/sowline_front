import { ref } from 'vue'
import { defineStore } from 'pinia'

const STORAGE_KEY = 'sowline-theme'

export type ThemeMode = 'light' | 'dark'

const readMode = (): ThemeMode => (localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light')

export const useThemeStore = defineStore('theme', () => {
  const mode = ref<ThemeMode>(readMode())

  const apply = () => {
    document.documentElement.dataset.theme = mode.value
    localStorage.setItem(STORAGE_KEY, mode.value)
  }

  const setMode = (next: ThemeMode) => {
    mode.value = next
    apply()
  }

  const toggle = () => {
    setMode(mode.value === 'dark' ? 'light' : 'dark')
  }

  apply()

  return { mode, apply, setMode, toggle }
})
