<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useRouter } from 'vue-router'
import { deleteProject } from '@/api'
import { useAuthStore } from '@/stores/auth'
import { useProjectsStore } from '@/stores/projects'
import type { Project } from '@/types'

const router = useRouter()
const auth = useAuthStore()
const store = useProjectsStore()
const query = ref('')
const category = ref('')
const status = ref('')

const filteredProjects = computed(() => {
  const needle = query.value.trim().toLowerCase()
  return store.projects.filter((project) => {
    const matchesText = !needle || [project.name, project.description, project.owner, project.category].some((value) => value.toLowerCase().includes(needle))
    return matchesText && (!category.value || project.category === category.value) && (!status.value || project.status === status.value)
  })
})

onMounted(async () => {
  try {
    await store.load()
  } catch {
    // The visible error panel contains the server message.
  }
})

async function refresh() {
  try {
    await store.load(true)
  } catch {
    // The visible error panel contains the server message.
  }
}

function projectInitial(project: Project) {
  return project.name.trim().slice(0, 1) || '项'
}

async function removeProject(project: Project) {
  try {
    await ElMessageBox.confirm(`确认删除项目“${project.name}”吗？删除后无法恢复。`, '删除项目', { type: 'warning', confirmButtonText: '确认删除', cancelButtonText: '取消' })
    const csrf = auth.csrf || await auth.refreshCsrf()
    await deleteProject(project.id, csrf)
    store.remove(project.id)
    ElMessage.success('项目已删除')
  } catch (cause) {
    if (cause !== 'cancel' && cause !== 'close') ElMessage.error(cause instanceof Error ? cause.message : '删除失败')
  }
}
</script>

<template>
  <div class="page-intro">
    <div><h2>项目成果</h2><p>搜索、筛选并进入项目，逐项查看指标优化结果。</p></div>
    <div class="intro-actions"><el-button aria-label="刷新项目列表" :loading="store.loading" @click="refresh"><el-icon><Refresh /></el-icon>刷新</el-button><el-button v-if="auth.isAdmin" type="primary" aria-label="新增项目" @click="router.push({ name: 'project-create' })"><el-icon><Plus /></el-icon>新增项目</el-button></div>
  </div>
  <div v-if="store.error" class="error-panel" role="alert"><p>{{ store.error }}</p><el-button text type="primary" @click="refresh">重新加载</el-button></div>
  <el-skeleton v-else-if="store.loading && !store.loaded" :rows="8" animated />
  <template v-else>
    <div class="panel filter-panel">
      <el-input v-model="query" clearable aria-label="搜索项目" placeholder="搜索项目名称、负责人或描述"><template #prefix><el-icon><Search /></el-icon></template></el-input>
      <el-select v-model="category" clearable aria-label="按分类筛选" placeholder="全部分类"><el-option v-for="item in store.categories" :key="item" :label="item" :value="item" /></el-select>
      <el-select v-model="status" clearable aria-label="按状态筛选" placeholder="全部状态"><el-option label="进行中" value="进行中" /><el-option label="已完成" value="已完成" /></el-select>
      <span class="result-count">显示 {{ filteredProjects.length }} / {{ store.projects.length }} 个项目</span>
    </div>
    <div v-if="store.projects.length === 0" class="panel empty-state"><div><div class="empty-icon"><el-icon :size="24"><FolderOpened /></el-icon></div><h3>还没有项目成果</h3><p>创建第一个项目后，它会出现在这里。</p><el-button v-if="auth.isAdmin" type="primary" @click="router.push({ name: 'project-create' })">新增项目</el-button></div></div>
    <div v-else-if="filteredProjects.length === 0" class="panel empty-state"><div><div class="empty-icon"><el-icon :size="24"><Search /></el-icon></div><h3>没有匹配的项目</h3><p>试试调整搜索词或筛选条件。</p><el-button @click="query = ''; category = ''; status = ''">清除筛选</el-button></div></div>
    <div v-else class="panel project-table">
      <el-table :data="filteredProjects" row-key="id" table-layout="auto">
        <el-table-column label="项目" min-width="245"><template #default="{ row }"><div class="project-name-cell"><span class="project-initial">{{ projectInitial(row) }}</span><RouterLink :to="{ name: 'project-detail', params: { id: row.id } }">{{ row.name }}<span v-if="row.demo" class="demo-mark">ABB demo 示例</span></RouterLink></div></template></el-table-column>
        <el-table-column prop="category" label="分类" min-width="110"><template #default="{ row }">{{ row.category || '未分类' }}</template></el-table-column>
        <el-table-column prop="owner" label="负责人" min-width="110" />
        <el-table-column label="状态" min-width="100"><template #default="{ row }"><span class="status-tag" :class="row.status === '已完成' ? 'done' : 'active'"><span>●</span>{{ row.status }}</span></template></el-table-column>
        <el-table-column label="指标" min-width="80" align="center"><template #default="{ row }">{{ row.metrics.length }}</template></el-table-column>
        <el-table-column v-if="auth.isAdmin" label="操作" width="118" fixed="right"><template #default="{ row }"><div class="table-actions"><el-button text type="primary" aria-label="编辑项目" title="编辑项目" @click="router.push({ name: 'project-edit', params: { id: row.id } })"><el-icon><Edit /></el-icon></el-button><el-button text type="danger" aria-label="删除项目" title="删除项目" @click="removeProject(row)"><el-icon><Delete /></el-icon></el-button></div></template></el-table-column>
      </el-table>
    </div>
  </template>
</template>
