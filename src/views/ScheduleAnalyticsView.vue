<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as echarts from 'echarts'
import type { BarSeriesOption, ECharts, EChartsOption } from 'echarts'
import { ElMessage } from 'element-plus'
import {
  getDailyScheduleStats,
  type DailyScheduleStats,
  type ScheduleRangeSummary,
} from '@/api/abb/schedule-api'
import {
  MAX_RANGE_DAYS,
  buildDateRange,
  emptyScheduleSummary,
  formatDateInShanghai,
} from '@/utils/schedule-analytics'

const TASK_COLORS = {
  voltage: '#2f6fed',
  function: '#1c9b70',
  fat: '#e6a23c',
}

function defaultDateRange(): [string, string] {
  const today = formatDateInShanghai()
  const startMs = Date.parse(`${today}T00:00:00+08:00`) - 6 * 24 * 60 * 60 * 1000
  return [formatDateInShanghai(new Date(startMs)), today]
}

const dateRange = ref<[string, string]>(defaultDateRange())
const loading = ref(false)
const errorMessage = ref('')
const days = ref<DailyScheduleStats[]>([])
const summary = ref<ScheduleRangeSummary>(emptyScheduleSummary())
const chartElement = ref<HTMLElement>()

const hasData = computed(() => days.value.some((day) => day.total > 0))
const rangeLabel = computed(() => (dateRange.value?.length === 2 ? `${dateRange.value[0]} 至 ${dateRange.value[1]}` : ''))

let requestId = 0
let chart: ECharts | undefined
let resizeObserver: ResizeObserver | undefined

async function loadData() {
  const range = dateRange.value
  if (!range || range.length !== 2) {
    ElMessage.warning('请选择查询日期范围')
    return
  }
  const dates = buildDateRange(range[0], range[1])
  if (dates.length === 0) {
    ElMessage.warning('开始日期不能晚于结束日期')
    return
  }
  if (dates.length > MAX_RANGE_DAYS) {
    ElMessage.warning(`一次最多查询 ${MAX_RANGE_DAYS} 天`)
    return
  }

  const currentId = ++requestId
  loading.value = true
  errorMessage.value = ''
  try {
    const res = await getDailyScheduleStats({ startDate: range[0], endDate: range[1] })
    if (currentId !== requestId) return
    days.value = res?.days ?? []
    summary.value = res?.summary ?? emptyScheduleSummary()
  } catch (err) {
    if (currentId !== requestId) return
    days.value = []
    summary.value = emptyScheduleSummary()
    const handled = Boolean((err as { handled?: boolean } | null)?.handled)
    errorMessage.value = handled
      ? '排程数据加载失败，请稍后重试'
      : (err instanceof Error ? err.message : '排程数据加载失败')
  } finally {
    if (currentId === requestId) loading.value = false
  }
}

function buildBarSeries(
  name: string,
  key: 'voltage' | 'function' | 'fat',
  color: string,
  borderRadius: [number, number, number, number],
): BarSeriesOption {
  return {
    name,
    type: 'bar',
    stack: 'total',
    barMaxWidth: 45,
    itemStyle: { color, borderRadius },
    emphasis: { focus: 'series' },
    data: days.value.map((day) => day[key]),
    label: {
      show: true,
      position: 'inside',
      color: '#ffffff',
      fontSize: 11,
      formatter: (params: any) => (Number(params.value) > 0 ? String(params.value) : ''),
    },
  }
}

function buildChartOption(): EChartsOption {
  const list = days.value
  return {
    animationDuration: 420,
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params: any) => {
        const items = Array.isArray(params) ? params : [params]
        const day = list[items[0]?.dataIndex ?? 0]
        if (!day) return ''
        const lines = items.map((item: any) => `${item.marker}${item.seriesName}：<strong>${item.value ?? 0}</strong>`)
        return [
          `<div style="margin-bottom:4px;font-weight:600;color:#1d2b43">${day.date}</div>`,
          ...lines,
          `<div style="margin-top:4px;padding-top:4px;border-top:1px solid #eef1f5">任务合计：<strong>${day.total}</strong></div>`,
          `<div>涉及柜体：<strong>${day.cabinets}</strong> 台</div>`,
        ].join('<br/>')
      },
    },
    legend: {
      bottom: 0,
      itemWidth: 12,
      itemHeight: 8,
      textStyle: { color: '#718098', fontSize: 12 },
    },
    grid: { left: 12, right: 18, top: 28, bottom: 44, containLabel: true },
    xAxis: {
      type: 'category',
      data: list.map((day) => day.date.slice(5)),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#dfe6ef' } },
      axisLabel: { color: '#718098', fontSize: 12 },
    },
    yAxis: {
      type: 'value',
      name: '任务数',
      minInterval: 1,
      nameTextStyle: { color: '#93a0b2', fontSize: 12 },
      axisLabel: { color: '#718098', fontSize: 12 },
      splitLine: { lineStyle: { color: '#edf1f6', type: 'dashed' } },
    },
    series: [
      buildBarSeries('耐压', 'voltage', TASK_COLORS.voltage, [0, 0, 4, 4]),
      buildBarSeries('功能检测', 'function', TASK_COLORS.function, [0, 0, 0, 0]),
      buildBarSeries('FAT', 'fat', TASK_COLORS.fat, [4, 4, 0, 0]),
    ],
  }
}

function disposeChart() {
  resizeObserver?.disconnect()
  resizeObserver = undefined
  chart?.dispose()
  chart = undefined
}

function renderChart() {
  if (!chartElement.value) return
  if (!chart) chart = echarts.init(chartElement.value)
  chart.setOption(buildChartOption(), true)
  if (!resizeObserver && 'ResizeObserver' in window) {
    resizeObserver = new ResizeObserver(() => chart?.resize())
    resizeObserver.observe(chartElement.value)
  }
}

function syncChart() {
  if (!hasData.value) {
    disposeChart()
    return
  }
  nextTick(() => renderChart())
}

watch([days, hasData], syncChart)

onMounted(() => {
  loadData()
})

onBeforeUnmount(() => {
  disposeChart()
})
</script>

<template>
  <div class="analytics-page">
    <div class="filter-panel panel analytics-filter">
      <el-icon class="filter-icon"><Calendar /></el-icon>
      <el-date-picker
        v-model="dateRange"
        type="daterange"
        value-format="YYYY-MM-DD"
        range-separator="至"
        start-placeholder="开始日期"
        end-placeholder="结束日期"
        :clearable="false"
        style="width: 280px"
        @change="loadData"
      />
      <el-button type="primary" :loading="loading" @click="loadData">
        <el-icon><Search /></el-icon>
        <span>查询报表</span>
      </el-button>
      <span class="result-count">最多查询 {{ MAX_RANGE_DAYS }} 天 · 任务按开始日期归集</span>
    </div>

    <div v-if="errorMessage" class="error-panel analytics-error" role="alert">
      <p>{{ errorMessage }}</p>
      <el-button type="primary" plain @click="loadData">重试</el-button>
    </div>

    <div class="analytics-stat-grid">
      <article class="panel stat-card">
        <div class="stat-icon"><el-icon><List /></el-icon></div>
        <div class="stat-label">排程任务总数</div>
        <div class="stat-value">{{ summary.total }}<small>项</small></div>
        <div class="stat-foot">耐压 {{ summary.voltage }} · 功能检测 {{ summary.function }} · FAT {{ summary.fat }}</div>
      </article>
      <article class="panel stat-card">
        <div class="stat-icon stat-icon-green"><el-icon><Box /></el-icon></div>
        <div class="stat-label">涉及柜体数</div>
        <div class="stat-value">{{ summary.cabinets }}<small>台</small></div>
        <div class="stat-foot">按柜号去重统计</div>
      </article>
      <article class="panel stat-card">
        <div class="stat-icon stat-icon-orange"><el-icon><Clock /></el-icon></div>
        <div class="stat-label">延期任务</div>
        <div class="stat-value">{{ summary.late }}<small>项</small></div>
        <div class="stat-foot">任务结束时间晚于交付截止</div>
      </article>
      <article class="panel stat-card">
        <div class="stat-icon stat-icon-gray"><el-icon><Lock /></el-icon></div>
        <div class="stat-label">已冻结任务</div>
        <div class="stat-value">{{ summary.frozen }}<small>项</small></div>
        <div class="stat-foot">计划已锁定，不参与重排</div>
      </article>
      <article class="panel stat-card">
        <div class="stat-icon stat-icon-red"><el-icon><Warning /></el-icon></div>
        <div class="stat-label">异常柜体</div>
        <div class="stat-value">{{ summary.abnormalCabinets }}<small>台</small></div>
        <div class="stat-foot">异常挂起 / 待复测</div>
      </article>
    </div>

    <section class="panel analytics-chart-panel">
      <div class="panel-header">
        <h3>每日排程任务量</h3>
        <span>{{ rangeLabel }} · 共 {{ days.length }} 天</span>
      </div>
      <div v-loading="loading" class="analytics-chart-body">
        <div
          v-if="hasData"
          ref="chartElement"
          class="analytics-chart"
          role="img"
          aria-label="每日排程任务量堆叠柱状图"
        />
        <div v-else class="empty-state">
          <div class="empty-icon"><el-icon :size="24"><DataAnalysis /></el-icon></div>
          <h3>该时间段暂无排程数据</h3>
          <p>请调整日期范围后重新查询</p>
        </div>
      </div>
    </section>

    <div class="panel dashboard-footnote">
      <el-icon><InfoFilled /></el-icon>
      <p>统计口径：耐压、功能检测、FAT 任务按各自开始日期归集，跨天任务仅计入开始当天；FAT 每台柜体每天最多计 1 项；柜体与异常柜体按柜号去重。</p>
    </div>
  </div>
</template>

<style scoped>
.analytics-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.analytics-filter {
  margin-bottom: 0;
  padding: 14px 16px;
}

.filter-icon {
  color: var(--muted);
  font-size: 16px;
}

.analytics-error {
  margin: 0;
}

.analytics-stat-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 14px;
}

.analytics-stat-grid .stat-card {
  min-height: 160px;
}

.analytics-stat-grid .stat-value small {
  margin-left: 4px;
  color: #9aa7b8;
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0;
}

.stat-icon-green {
  color: var(--green);
  background: var(--green-pale);
}

.stat-icon-orange {
  color: #b8791c;
  background: #fff4df;
}

.stat-icon-gray {
  color: #6f7f94;
  background: #eef2f7;
}

.stat-icon-red {
  color: var(--red);
  background: var(--red-pale);
}

.analytics-chart-panel {
  overflow: hidden;
}

.analytics-chart-body {
  min-height: 420px;
  padding: 8px 16px 14px;
}

.analytics-chart {
  width: 100%;
  height: 400px;
}

.analytics-page .dashboard-footnote {
  margin-top: 0;
}

@media (max-width: 1180px) {
  .analytics-stat-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 700px) {
  .analytics-stat-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 9px;
  }

  .analytics-filter {
    align-items: flex-start;
  }

  .analytics-filter .result-count {
    width: 100%;
    margin-left: 0;
  }

  .analytics-chart-body {
    padding: 6px 8px 10px;
  }

  .analytics-chart {
    height: 320px;
  }
}
</style>
