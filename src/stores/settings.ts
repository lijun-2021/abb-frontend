import { ref } from 'vue'
import { defineStore } from 'pinia'
import * as api from '@/api'
import type { CsrfResponse, LabSettings } from '@/types'

export const defaultSettings: LabSettings = {
  labName: '实验室成果展示',
  subtitle: '让每一次实验迭代都清晰可见',
  logoText: 'LAB',
}

export const useSettingsStore = defineStore('settings', () => {
  const settings = ref<LabSettings>({ ...defaultSettings })
  const loading = ref(false)
  const error = ref('')

  async function load() {
    loading.value = true
    error.value = ''
    try {
      settings.value = await api.getSettings()
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : '品牌设置加载失败'
      throw cause
    } finally {
      loading.value = false
    }
  }

  async function save(next: LabSettings, csrf?: CsrfResponse) {
    loading.value = true
    error.value = ''
    try {
      settings.value = await api.updateSettings(next, csrf)
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : '品牌设置保存失败'
      throw cause
    } finally {
      loading.value = false
    }
  }

  return { settings, loading, error, load, save }
})
