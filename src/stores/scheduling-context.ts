import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import * as api from '@/api/abb-scheduling'
import type { ScheduleRunResponse } from '@/types/scheduling'

const contextStorageKey = 'abb-scheduling-context'

export const useSchedulingContextStore = defineStore('scheduling-context', () => {
  const context = ref<ScheduleRunResponse | null>(readStoredContext())
  const history = ref<ScheduleRunResponse[]>([])
  const loading = ref(false)
  const error = ref('')
  const lastLoadedAt = ref('')
  const run_id = computed(() => context.value?.run_id ?? '')

  function setContext(next: ScheduleRunResponse | null) {
    context.value = next
    error.value = ''
    lastLoadedAt.value = new Date().toISOString()
    if (next) localStorage.setItem(contextStorageKey, JSON.stringify(next))
    else localStorage.removeItem(contextStorageKey)
  }

  async function loadCurrent() {
    loading.value = true
    error.value = ''
    try {
      const result = await api.getCurrentSchedule()
      setContext(result)
      return context.value
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : '当前排程结果加载失败'
      throw cause
    } finally {
      loading.value = false
    }
  }

  async function loadRun(id: string) {
    loading.value = true
    error.value = ''
    try {
      const next = await api.getScheduleRun(id)
      setContext(next)
      return next
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : '排程运行加载失败'
      throw cause
    } finally {
      loading.value = false
    }
  }

  async function loadHistory() {
    try {
      history.value = await api.getScheduleRuns()
      return history.value
    } catch {
      history.value = []
      return history.value
    }
  }

  return { context, history, run_id, loading, error, lastLoadedAt, setContext, loadCurrent, loadRun, loadHistory }
})

function readStoredContext(): ScheduleRunResponse | null {
  try {
    const value = localStorage.getItem(contextStorageKey)
    return value ? JSON.parse(value) as ScheduleRunResponse : null
  } catch {
    return null
  }
}
