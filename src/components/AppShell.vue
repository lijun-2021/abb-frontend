<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { useSettingsStore } from '@/stores/settings'
import { useSchedulingContextStore } from '@/stores/scheduling-context'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const settingsStore = useSettingsStore()
const scheduling = useSchedulingContextStore()
const collapsed = ref(false)

const navigation = [
  { name: 'schedule-overview', label: '排程看板', icon: 'DataBoard' },
  { name: 'schedule-gantt', label: '资源甘特图', icon: 'Calendar' },
  { name: 'schedule-analytics', label: '排程数据看板', icon: 'DataAnalysis' },
  { name: 'schedule-dashboard', label: '人员管理', icon: 'User' },
  { name: 'schedule-petri', label: 'Petri网仿真', icon: 'Monitor' },
  { name: 'settings', label: '实验室设置', icon: 'Tools' },
]

const schedulingRoutes = new Set(['schedule-overview', 'schedule-gantt', 'schedule-analytics', 'schedule-dashboard', 'schedule-petri'])

const currentLabel = computed(() => {
  return navigation.find((item) => item.name === route.name)?.label ?? '页面'
})

const subtitles: Record<string, string> = {
  'schedule-overview': '查看和管理所有排程任务',
  'schedule-gantt': '按资源和员工展示排程甘特图',
  'schedule-analytics': '按日期范围展示每日排程任务量与汇总指标',
  'schedule-dashboard': '管理检测人员信息与技能配置',
  'schedule-petri': 'Petri 网仿真与流程分析',
  'settings': '配置实验室参数与系统设置',
}

function getSubtitle() {
  return subtitles[route.name as string] ?? ''
}

function navigationTarget(name: string) {
  return schedulingRoutes.has(name) && scheduling.run_id
    ? { name, query: { run_id: scheduling.run_id } }
    : { name }
}

onMounted(async () => {
  try {
    await settingsStore.load()
  } catch {
    // The default anonymous brand remains visible while the API error is shown on settings.
  }
})

async function handleLogout() {
  try {
    await auth.signOut()
  } catch (cause) {
    ElMessage.error(cause instanceof Error ? cause.message : '注销失败')
  } finally {
    await router.replace({ name: 'login' })
  }
}
</script>

<template>
  <div class="app-shell" :class="{ 'is-collapsed': collapsed }">
    <aside class="sidebar">
      <div class="brand-block">
        <div class="brand-mark" aria-hidden="true">{{ settingsStore.settings.logoText || 'LAB' }}</div>
        <div v-if="!collapsed" class="brand-copy">
          <strong>{{ settingsStore.settings.labName }}</strong>
          <span>{{ settingsStore.settings.subtitle }}</span>
        </div>
      </div>

      <nav class="side-nav" aria-label="主导航">
        <RouterLink
          v-for="item in navigation"
          :key="item.name"
          :to="navigationTarget(item.name)"
          class="nav-item"
          :class="{ active: route.name === item.name }"
          :aria-label="item.label"
        >
          <el-icon :size="18"><component :is="item.icon" /></el-icon>
          <span v-if="!collapsed">{{ item.label }}</span>
        </RouterLink>
      </nav>

      <div class="sidebar-foot">
        <div v-if="!collapsed" class="role-note">
          <span class="status-dot" />
          <span>{{ auth.isAdmin ? '管理员模式' : '只读查看' }}</span>
        </div>
        <button class="collapse-button" type="button" :aria-label="collapsed ? '展开侧栏' : '收起侧栏'" @click="collapsed = !collapsed">
          <el-icon><DArrowLeft v-if="!collapsed" /><DArrowRight v-else /></el-icon>
          <span v-if="!collapsed">收起侧栏</span>
        </button>
      </div>
    </aside>

    <section class="main-area">
      <header class="topbar">
        <div>
          <p class="breadcrumb">实验室空间 / {{ currentLabel }}</p>
          <div class="title-row">
            <h1>{{ currentLabel }}</h1>
            <span class="topbar-subtitle">{{ getSubtitle() }}</span>
          </div>
        </div>
        <div class="topbar-actions">
          <div class="user-avatar" aria-hidden="true">{{ auth.user?.username?.charAt(0)?.toUpperCase() || 'A' }}</div>
          <span class="user-role">{{ auth.user?.username }} · {{ auth.isAdmin ? 'ADMIN' : 'VIEWER' }}</span>
          <el-button class="logout-button" text type="primary" aria-label="注销" @click="handleLogout">
            <el-icon><SwitchButton /></el-icon>
            <span>注销</span>
          </el-button>
        </div>
      </header>
      <main class="content-area">
        <RouterView />
      </main>
    </section>
  </div>
</template>
