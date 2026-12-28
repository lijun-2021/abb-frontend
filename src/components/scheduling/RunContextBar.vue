<script setup lang="ts">
import type { ScheduleRunResponse } from '@/types/scheduling'
import { formatDateTime } from '@/utils/scheduling'

const props = defineProps<{
  context: ScheduleRunResponse | null
  history?: ScheduleRunResponse[]
  loading?: boolean
  actionLoading?: boolean
  canRun?: boolean
  stale?: boolean
}>()

const emit = defineEmits<{ run: []; selectRun: [run_id: string] }>()

function statusLabel(status: string) {
  return ({ QUEUED: '排队中', RUNNING: '运行中', VALIDATING: '校验中', PUBLISHED: '已发布', INFEASIBLE: '无可行结果', FAILED: '失败', STALE: '旧结果' } as Record<string, string>)[status] ?? status
}
</script>

<template>
  <section class="schedule-context-bar panel" aria-label="排程运行上下文">
    <div class="schedule-context-main">
      <div class="context-mark" :class="{ 'context-mark-empty': !context }"><el-icon><Connection /></el-icon></div>
      <div>
        <div class="context-title-row">
          <strong>{{ context ? `运行 ${context.run_id}` : '尚未选择排程运行' }}</strong>
          <el-tag v-if="context?.is_demo" size="small" type="warning">DEMO</el-tag>
          <el-tag v-if="context?.stale || props.stale" size="small" type="danger">旧结果</el-tag>
          <el-tag v-if="context" size="small" :type="context.status === 'PUBLISHED' ? 'success' : context.status === 'FAILED' || context.status === 'INFEASIBLE' ? 'danger' : 'info'">{{ statusLabel(context.status) }}</el-tag>
        </div>
        <p v-if="context" class="context-meta">
          快照 {{ context.input_snapshot_id }} · 规则 {{ context.rule_version ?? '—' }} · 模型 {{ context.model_version ?? '—' }} · 算法 {{ context.algorithm_name ?? '—' }} · 发布 {{ formatDateTime(context.published_at) }}
        </p>
        <p v-else class="context-meta">运行 Demo 排程后，首页、看板和甘特图会共享同一份结果。</p>
      </div>
    </div>
    <div class="schedule-context-actions">
      <span v-if="context?.is_demo" class="simulation-note">固定演示日期，时间轴为模拟数据</span>
      <el-select v-if="props.history?.length" class="history-select" :model-value="context?.run_id" aria-label="切换历史排程运行" placeholder="切换历史运行" @change="(value: string) => emit('selectRun', value)"><el-option v-for="run in props.history" :key="run.run_id" :label="`${run.run_id} · ${statusLabel(run.status)}`" :value="run.run_id" /></el-select>
      <el-button type="primary" :loading="actionLoading" :disabled="loading || canRun === false" @click="emit('run')"><el-icon><VideoPlay /></el-icon>运行Demo排程</el-button>
    </div>
  </section>
</template>
