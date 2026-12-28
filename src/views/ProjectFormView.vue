<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { createProject, getProject, updateProject } from '@/api'
import { useAuthStore } from '@/stores/auth'
import { useProjectsStore } from '@/stores/projects'
import type { MetricDirection, Project, ProjectPayload, ProjectStatus } from '@/types'

interface MetricForm {
  name: string
  unit: string
  baseline: number | undefined
  optimized: number | undefined
  direction: MetricDirection
}

const route = useRoute()
const router = useRouter()
const projectsStore = useProjectsStore()
const auth = useAuthStore()
const formRef = ref<FormInstance>()
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const form = reactive({ name: '', category: '', description: '', owner: '', status: '进行中' as ProjectStatus, demo: false, metrics: [] as MetricForm[] })
const rules: FormRules = {
  name: [{ required: true, message: '请输入项目名称', trigger: 'blur' }],
  owner: [{ required: true, message: '请输入负责人', trigger: 'blur' }],
}
const editing = computed(() => route.name === 'project-edit')
const title = computed(() => editing.value ? '编辑项目' : '新增项目')
const submitLabel = computed(() => editing.value ? '保存修改' : '创建项目')

onMounted(async () => {
  if (!editing.value) return
  const id = Number(route.params.id)
  if (!Number.isInteger(id) || id <= 0) {
    error.value = '项目编号无效'
    return
  }
  loading.value = true
  try {
    const project = await getProject(id)
    Object.assign(form, { name: project.name, category: project.category, description: project.description, owner: project.owner, status: project.status, demo: project.demo, metrics: project.metrics.map(({ id: _id, ...metric }) => ({ ...metric })) })
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '项目加载失败'
  } finally {
    loading.value = false
  }
})

function addMetric() {
  form.metrics.push({ name: '', unit: '', baseline: undefined, optimized: undefined, direction: 'LOWER' })
}

function removeMetric(index: number) {
  form.metrics.splice(index, 1)
}

function validateMetrics() {
  for (const [index, metric] of form.metrics.entries()) {
    if (!metric.name.trim()) return `请填写第 ${index + 1} 项指标名称`
    if (!Number.isFinite(metric.baseline) || !Number.isFinite(metric.optimized) || (metric.baseline as number) < 0 || (metric.optimized as number) < 0) return `第 ${index + 1} 项指标的数值必须是非负有限数`
  }
  return ''
}

function payload(): ProjectPayload {
  return {
    name: form.name.trim(), category: form.category.trim(), description: form.description.trim(), owner: form.owner.trim(), status: form.status, demo: form.demo,
    metrics: form.metrics.map((metric) => ({ name: metric.name.trim(), unit: metric.unit.trim(), baseline: metric.baseline as number, optimized: metric.optimized as number, direction: metric.direction })),
  }
}

async function save() {
  const valid = await formRef.value?.validate()
  if (!valid) return
  const metricError = validateMetrics()
  if (metricError) {
    ElMessage.error(metricError)
    return
  }
  saving.value = true
  try {
    const data = payload()
    const csrf = auth.csrf || await auth.refreshCsrf()
    const project: Project = editing.value ? await updateProject(Number(route.params.id), data, csrf) : await createProject(data, csrf)
    projectsStore.replace(project)
    ElMessage.success(editing.value ? '项目已保存' : '项目已创建')
    await router.replace({ name: 'project-detail', params: { id: project.id } })
  } catch (cause) {
    ElMessage.error(cause instanceof Error ? cause.message : '保存失败')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="page-intro"><div><RouterLink to="/projects" class="back-link"><el-icon><ArrowLeft /></el-icon>返回项目列表</RouterLink><h2>{{ title }}</h2><p>填写项目基础信息，并维护一组可独立比较的实验指标。</p></div></div>
  <div v-if="error" class="error-panel" role="alert"><p>{{ error }}</p><el-button text type="primary" @click="router.push({ name: 'projects' })">返回项目列表</el-button></div>
  <el-skeleton v-else-if="loading" :rows="10" animated />
  <div v-else class="panel form-panel">
    <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="project-form" @submit.prevent="save">
      <div class="form-grid">
        <el-form-item label="项目名称" prop="name"><el-input id="project-name" v-model="form.name" name="projectName" maxlength="120" show-word-limit placeholder="请输入项目名称" /></el-form-item>
        <el-form-item label="负责人" prop="owner"><el-input id="project-owner" v-model="form.owner" name="projectOwner" maxlength="80" placeholder="请输入负责人" /></el-form-item>
        <el-form-item label="项目分类"><el-input id="project-category" v-model="form.category" name="projectCategory" maxlength="80" placeholder="例如：排程优化" /></el-form-item>
        <el-form-item label="项目状态"><el-select id="project-status" v-model="form.status" name="projectStatus" aria-label="项目状态" class="w-full"><el-option label="进行中" value="进行中" /><el-option label="已完成" value="已完成" /></el-select></el-form-item>
        <el-form-item label="项目描述" class="full-field"><el-input id="project-description" v-model="form.description" name="projectDescription" type="textarea" :rows="4" maxlength="500" show-word-limit placeholder="描述项目目标、实验范围或主要结论" /></el-form-item>
        <el-form-item class="full-field"><el-checkbox id="project-demo" v-model="form.demo" name="projectDemo">标记为 ABB demo 示例</el-checkbox></el-form-item>
      </div>

      <section class="metric-editor">
        <div class="metric-editor-head"><h3>指标配置</h3><el-button type="primary" plain size="small" aria-label="新增指标" @click="addMetric"><el-icon><Plus /></el-icon>新增指标</el-button></div>
        <div v-if="form.metrics.length === 0" class="empty-state"><div><div class="empty-icon"><el-icon :size="22"><DataLine /></el-icon></div><h3>暂未添加指标</h3><p>添加指标后，详情页会展示基线与优化后的独立对比图。</p><el-button type="primary" plain size="small" @click="addMetric">添加第一项指标</el-button></div></div>
        <div v-for="(metric, index) in form.metrics" :key="index" class="metric-row">
          <el-form-item :label="index === 0 ? '指标名称' : ''"><el-input v-model="metric.name" :aria-label="`第${index + 1}项指标名称`" placeholder="例如：完工时间" /></el-form-item>
          <el-form-item :label="index === 0 ? '单位' : ''"><el-input v-model="metric.unit" :aria-label="`第${index + 1}项指标单位`" placeholder="小时" /></el-form-item>
          <el-form-item :label="index === 0 ? '基线值' : ''"><el-input-number v-model="metric.baseline" :aria-label="`第${index + 1}项指标基线值`" :min="0" :precision="6" controls-position="right" /></el-form-item>
          <el-form-item :label="index === 0 ? '优化后' : ''"><el-input-number v-model="metric.optimized" :aria-label="`第${index + 1}项指标优化后值`" :min="0" :precision="6" controls-position="right" /></el-form-item>
          <el-form-item :label="index === 0 ? '改善方向' : ''"><el-select v-model="metric.direction" :aria-label="`第${index + 1}项指标改善方向`"><el-option label="越低越好" value="LOWER" /><el-option label="越高越好" value="HIGHER" /></el-select></el-form-item>
          <el-button class="metric-remove" text type="danger" aria-label="删除指标" title="删除指标" @click="removeMetric(index)"><el-icon><Delete /></el-icon></el-button>
        </div>
      </section>
      <div class="form-actions"><el-button aria-label="返回项目列表" @click="router.push({ name: 'projects' })">取消</el-button><el-button type="primary" :loading="saving" native-type="submit" aria-label="保存项目">{{ submitLabel }}</el-button></div>
    </el-form>
  </div>
</template>

<style scoped>
.w-full { width: 100%; }
</style>
