<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { deleteProject, getProject } from '@/api'
import MetricChart from '@/components/MetricChart.vue'
import { useAuthStore } from '@/stores/auth'
import { useProjectsStore } from '@/stores/projects'
import { formatImprovement, getImprovement, improvementClass } from '@/utils/metrics'
import type { Project } from '@/types'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const projectsStore = useProjectsStore()
const project = ref<Project>()
const loading = ref(true)
const error = ref('')

const projectId = computed(() => Number(route.params.id))
const metricSummaries = computed(() => (project.value?.metrics || []).map((metric) => {
  const improvement = getImprovement(metric.baseline, metric.optimized, metric.direction)
  return { metric, improvement }
}))

onMounted(loadProject)

async function loadProject() {
  if (!Number.isInteger(projectId.value) || projectId.value <= 0) {
    error.value = '项目编号无效'
    loading.value = false
    return
  }
  loading.value = true
  error.value = ''
  try {
    project.value = await getProject(projectId.value)
    projectsStore.replace(project.value)
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '项目加载失败'
  } finally {
    loading.value = false
  }
}

async function removeProject() {
  if (!project.value) return
  try {
    await ElMessageBox.confirm(`确认删除项目“${project.value.name}”吗？删除后无法恢复。`, '删除项目', { type: 'warning', confirmButtonText: '确认删除', cancelButtonText: '取消' })
    const csrf = auth.csrf || await auth.refreshCsrf()
    await deleteProject(project.value.id, csrf)
    projectsStore.remove(project.value.id)
    ElMessage.success('项目已删除')
    await router.replace({ name: 'projects' })
  } catch (cause) {
    if (cause !== 'cancel' && cause !== 'close') ElMessage.error(cause instanceof Error ? cause.message : '删除失败')
  }
}
</script>

<template>
  <el-skeleton v-if="loading" :rows="8" animated />
  <div v-else-if="error" class="error-panel" role="alert"><p>{{ error }}</p><el-button text type="primary" @click="loadProject">重新加载</el-button></div>
  <template v-else-if="project">
    <div class="detail-header">
      <div>
        <RouterLink to="/projects" class="back-link"><el-icon><ArrowLeft /></el-icon>返回项目列表</RouterLink>
        <h2>{{ project.name }} <span v-if="project.demo" class="demo-mark">ABB demo 示例</span></h2>
        <p class="detail-description">{{ project.description || '暂无项目描述。' }}</p>
        <div class="detail-meta"><span>分类：{{ project.category || '未分类' }}</span><span>负责人：{{ project.owner }}</span><span class="status-tag" :class="project.status === '已完成' ? 'done' : 'active'"><span>●</span>{{ project.status }}</span></div>
      </div>
      <div v-if="auth.isAdmin" class="detail-actions"><el-button aria-label="编辑项目" @click="router.push({ name: 'project-edit', params: { id: project.id } })"><el-icon><Edit /></el-icon>编辑项目</el-button><el-button type="danger" plain aria-label="删除项目" @click="removeProject"><el-icon><Delete /></el-icon>删除</el-button></div>
    </div>

    <div v-if="project.metrics.length === 0" class="panel empty-state"><div><div class="empty-icon"><el-icon :size="24"><DataLine /></el-icon></div><h3>项目尚未记录指标</h3><p>可在编辑页面添加需要跟踪的指标。</p><el-button v-if="auth.isAdmin" type="primary" @click="router.push({ name: 'project-edit', params: { id: project.id } })">添加指标</el-button></div></div>
    <template v-else>
      <div class="metric-summary-grid">
        <article v-for="summary in metricSummaries" :key="summary.metric.id || summary.metric.name" class="panel metric-summary">
          <div class="metric-summary-head"><h3>{{ summary.metric.name }}</h3><span class="metric-unit">{{ summary.metric.unit }}</span></div>
          <div class="metric-values"><strong>{{ summary.metric.optimized }}</strong><span>优化后</span></div>
          <div class="improvement" :class="improvementClass(summary.improvement)"><el-icon><Top v-if="summary.improvement !== null && summary.improvement > 0" /><Bottom v-else-if="summary.improvement !== null && summary.improvement < 0" /><Minus v-else /></el-icon>{{ formatImprovement(summary.improvement) }}</div>
        </article>
      </div>
      <section class="panel">
        <div class="panel-header"><h3>指标对比</h3><span>每项指标使用独立单位轴展示</span></div>
        <div class="metric-detail-list">
          <article v-for="summary in metricSummaries" :key="`detail-${summary.metric.id || summary.metric.name}`" class="metric-detail">
            <div class="metric-detail-info"><h3>{{ summary.metric.name }}</h3><p>基线 {{ summary.metric.baseline }} {{ summary.metric.unit }} · 优化后 {{ summary.metric.optimized }} {{ summary.metric.unit }}</p><span class="direction-label">{{ summary.metric.direction === 'LOWER' ? '数值越低越好' : '数值越高越好' }}</span></div>
            <MetricChart :metric="summary.metric" />
          </article>
        </div>
      </section>
    </template>
  </template>
</template>
