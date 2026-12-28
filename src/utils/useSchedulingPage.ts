import { onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { useSchedulingContextStore } from '@/stores/scheduling-context'
import { createScheduleRun } from '@/api/abb-scheduling'
import { ApiError } from '@/api/http'

export function useSchedulingPage() {
  const route = useRoute()
  const router = useRouter()
  const auth = useAuthStore()
  const scheduling = useSchedulingContextStore()

  async function syncRunQuery() {
    const run_id = scheduling.run_id
    if (!run_id || route.query.run_id === run_id) return
    await router.replace({ query: { ...route.query, run_id } })
  }

  async function loadContext() {
    try {
      const requested_run_id = typeof route.query.run_id === 'string' ? route.query.run_id : ''
      if (requested_run_id) {
        await scheduling.loadRun(requested_run_id)
      } else {
        await scheduling.loadCurrent()
      }
      await scheduling.loadHistory()
      await syncRunQuery()
      return scheduling.context
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) {
        scheduling.setContext(null)
        return scheduling.context
      }
      throw cause
    }
  }

  async function runDemo() {
    if (!auth.isAdmin) {
      ElMessage.warning('VIEWER 角色只能查看排程结果')
      return null
    }
    try {
      const csrf = auth.csrf || await auth.refreshCsrf()
      const run = await createScheduleRun({ scenario: 'BASE' }, csrf)
      scheduling.setContext(run)
      await scheduling.loadHistory()
      await syncRunQuery()
      ElMessage.success(run.status === 'PUBLISHED' ? 'Demo 排程已发布' : 'Demo 排程已提交')
      return run
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Demo 排程提交失败'
      scheduling.error = message
      ElMessage.error(message)
      return null
    }
  }

  async function selectRun(run_id: string) {
    if (run_id === scheduling.run_id) return
    await router.push({ query: { ...route.query, run_id } })
  }

  onMounted(() => { void loadContext().catch(() => undefined) })
  watch(() => route.query.run_id, (next, previous) => {
    if (next !== previous) void loadContext().catch(() => undefined)
  })
  return { route, router, auth, scheduling, loadContext, runDemo, selectRun }
}
