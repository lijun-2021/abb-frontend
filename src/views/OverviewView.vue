<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useProjectsStore } from '@/stores/projects'

const store = useProjectsStore()
const stats = computed(() => {
  const projects = store.projects
  return {
    total: projects.length,
    active: projects.filter((project) => project.status === '进行中').length,
    completed: projects.filter((project) => project.status === '已完成').length,
    metrics: projects.reduce((total, project) => total + project.metrics.length, 0),
  }
})
const recentProjects = computed(() => [...store.projects].sort((a, b) => b.id - a.id).slice(0, 5))
const categorySummary = computed(() => {
  const counts = new Map<string, number>()
  for (const project of store.projects) counts.set(project.category || '未分类', (counts.get(project.category || '未分类') || 0) + 1)
  return [...counts.entries()].sort((a, b) => b[1] - a[1])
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
</script>

<template>
  <div class="page-intro">
    <div>
      <h2>成果总览</h2>
      <p>从项目与指标的真实记录中查看当前实验室成果结构。</p>
    </div>
    <div class="intro-actions">
      <el-button aria-label="刷新项目数据" :loading="store.loading" @click="refresh"><el-icon><Refresh /></el-icon>刷新数据</el-button>
    </div>
  </div>

  <div v-if="store.error" class="error-panel" role="alert">
    <p>{{ store.error }}</p>
    <el-button text type="primary" @click="refresh">重新加载</el-button>
  </div>
  <el-skeleton v-else-if="store.loading && !store.loaded" :rows="6" animated />
  <template v-else>
    <div class="stat-grid" aria-label="项目统计">
      <article class="panel stat-card"><div class="stat-icon"><el-icon><FolderOpened /></el-icon></div><div class="stat-label">项目总数</div><div class="stat-value">{{ stats.total }}</div><div class="stat-foot">来自项目接口</div></article>
      <article class="panel stat-card"><div class="stat-icon"><el-icon><VideoPlay /></el-icon></div><div class="stat-label">进行中</div><div class="stat-value">{{ stats.active }}</div><div class="stat-foot">当前实验项目</div></article>
      <article class="panel stat-card"><div class="stat-icon"><el-icon><CircleCheck /></el-icon></div><div class="stat-label">已完成</div><div class="stat-value">{{ stats.completed }}</div><div class="stat-foot">已归档成果</div></article>
      <article class="panel stat-card"><div class="stat-icon"><el-icon><DataLine /></el-icon></div><div class="stat-label">指标记录</div><div class="stat-value">{{ stats.metrics }}</div><div class="stat-foot">项目指标总量</div></article>
    </div>

    <div v-if="store.projects.length === 0" class="panel empty-state">
      <div><div class="empty-icon"><el-icon :size="24"><FolderOpened /></el-icon></div><h3>还没有项目成果</h3><p>项目数据将从服务端加载并显示在这里。</p><RouterLink to="/projects" class="el-button el-button--primary">查看项目列表</RouterLink></div>
    </div>
    <div v-else class="overview-grid">
      <section class="panel">
        <div class="panel-header"><h3>最近项目</h3><RouterLink to="/projects" class="text-link">查看全部 <el-icon><ArrowRight /></el-icon></RouterLink></div>
        <div class="project-list">
          <div v-for="project in recentProjects" :key="project.id" class="project-row">
            <div class="project-row-main"><RouterLink :to="{ name: 'project-detail', params: { id: project.id } }">{{ project.name }}<span v-if="project.demo" class="demo-mark">ABB demo 示例</span></RouterLink><div class="project-meta"><span>{{ project.category || '未分类' }}</span><span>{{ project.owner }}</span></div></div>
            <span class="status-tag" :class="project.status === '已完成' ? 'done' : 'active'"><span>●</span>{{ project.status }}</span>
          </div>
        </div>
      </section>
      <section class="panel">
        <div class="panel-header"><h3>项目分类</h3><span>按当前项目统计</span></div>
        <div class="category-summary">
          <div v-for="([name, count]) in categorySummary" :key="name" class="category-line"><span>{{ name }}</span><strong>{{ count }}</strong><div class="category-bar"><span :style="{ width: `${(count / stats.total) * 100}%` }" /></div></div>
        </div>
      </section>
    </div>
  </template>
</template>

<style scoped>
.text-link { display: inline-flex; align-items: center; gap: 3px; color: #2f6fed; font-size: 12px; }
</style>
