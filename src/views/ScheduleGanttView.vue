<script setup lang="ts">
import {computed, onMounted, ref} from 'vue'
import {getScheduleList} from '@/api/abb/schedule-api'
import type {ScheduleRecord} from '@/api/abb/schedule-api'

/* ========== 常量 ========== */
const DAY_START = 7
const DAY_END = 21
const DAY_START_MIN = DAY_START * 60
const DAY_END_MIN = DAY_END * 60
const HOUR_WIDTH = 100
const ROW_HEIGHT = 56

/* ========== 类型 ========== */
interface GanttBlock {
  id: string
  sn: string
  taskType: string
  personName: string
  area: string
  start: string
  end: string
  startMin: number
  endMin: number
  isFrozen: boolean
  raw: ScheduleRecord
}

interface GanttRow {
  key: string
  label: string
  blocks: GanttBlock[]
}

/* ========== 状态 ========== */
const selectedDate = ref<string>(
    new Date().toLocaleDateString('sv-SE', {timeZone: 'Asia/Shanghai'})
)
const viewMode = ref<'employee' | 'area'>('employee')
const lastUpdated = ref<string>('--')
const selectedBlock = ref<GanttBlock | null>(null)
const allRecords = ref<ScheduleRecord[]>([])
const loading = ref(false)
const loadError = ref(false)

/* ========== 时间轴 ========== */
const hours = computed(() => {
  const result: number[] = []
  for (let h = DAY_START; h < DAY_END; h++) result.push(h)
  return result
})

/* ========== 数据加载 ========== */
let requestId = 0

async function loadData() {
  const currentId = ++requestId
  loading.value = true
  loadError.value = false
  selectedBlock.value = null
  try {
    const res = await getScheduleList({
      pageNum: 1,
      pageSize: 500,
      planDate: selectedDate.value,
    })
    if (currentId !== requestId) return
    allRecords.value = res.list ?? []
    lastUpdated.value = new Date().toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    if (currentId !== requestId) return
    allRecords.value = []
    loadError.value = true
  } finally {
    if (currentId === requestId) {
      loading.value = false
    }
  }
}


/* ========== 色块提取 ========== */
function timeOfDayMinutes(timeStr: string): number | null {
  const match = String(timeStr || '').match(/(\d{1,2}):(\d{2})/)
  if (!match) return null
  return parseInt(match[1], 10) * 60 + parseInt(match[2], 10)
}

// 将工序区间按 selectedDate 当天截取，并限制在 07:00–21:00 时间轴内；当天无交集返回 null
function clipToSelectedDay(start: string | undefined, end: string | undefined): { startMin: number; endMin: number } | null {
  if (!start || !end) return null
  const selected = selectedDate.value
  const startDate = String(start).slice(0, 10)
  const endDate = String(end).slice(0, 10)
  if (startDate > selected || endDate < selected) return null
  const startClock = timeOfDayMinutes(start)
  const endClock = timeOfDayMinutes(end)
  if (startClock === null || endClock === null) return null
  // 前一天开始的工序从当天 00:00 起算，后一天结束的工序到当天 24:00 为止
  let startMin = startDate < selected ? 0 : startClock
  let endMin = endDate > selected ? 24 * 60 : endClock
  startMin = Math.max(startMin, DAY_START_MIN)
  endMin = Math.min(endMin, DAY_END_MIN)
  if (endMin <= startMin) return null
  return { startMin, endMin }
}

function extractBlocks(records: ScheduleRecord[]): GanttBlock[] {
  const blocks: GanttBlock[] = []
  for (const r of records) {
    const voltageRange = clipToSelectedDay(r.voltageStart, r.voltageEnd)
    if (voltageRange && r.voltagePersonName) {
      blocks.push({
        id: `${r.sn}-voltage`,
        sn: r.sn,
        taskType: '耐压',
        personName: r.voltagePersonName,
        area: r.voltageArea || '-',
        start: r.voltageStart || '',
        end: r.voltageEnd || '',
        startMin: voltageRange.startMin,
        endMin: voltageRange.endMin,
        isFrozen: !!r.isFrozen,
        raw: r,
      })
    }
    const functionRange = clipToSelectedDay(r.functionStart, r.functionEnd)
    if (functionRange && r.functionPersonName) {
      blocks.push({
        id: `${r.sn}-function`,
        sn: r.sn,
        taskType: '功能检测',
        personName: r.functionPersonName,
        area: r.functionArea || '-',
        start: r.functionStart || '',
        end: r.functionEnd || '',
        startMin: functionRange.startMin,
        endMin: functionRange.endMin,
        isFrozen: !!r.isFrozen,
        raw: r,
      })
    }
    const fatRange = clipToSelectedDay(r.fatBegin, r.fatEnd)
    if (fatRange) {
      const persons = String(r.fatPersonNames || '').split(',').map((s) => s.trim()).filter(Boolean)
      const names = persons.length ? persons : ['FAT 场次（未派工）']
      for (const p of names) {
        blocks.push({
          id: `${r.sn}-fat-${p}`,
          sn: r.sn,
          taskType: 'FAT',
          personName: p,
          area: r.fatArea || 'FAT 场次',
          start: r.fatBegin || '',
          end: r.fatEnd || '',
          startMin: fatRange.startMin,
          endMin: fatRange.endMin,
          isFrozen: !!r.isFrozen,
          raw: r,
        })
      }
    }
  }
  return blocks
}

/* ========== 视图分组 ========== */
function sortBlocksByStart(blocks: GanttBlock[]): GanttBlock[] {
  return blocks.slice().sort((a, b) => a.startMin - b.startMin)
}

function buildEmployeeRows(blocks: GanttBlock[]): GanttRow[] {
  const map = new Map<string, GanttBlock[]>()
  for (const b of blocks) {
    if (!map.has(b.personName)) map.set(b.personName, [])
    map.get(b.personName)!.push(b)
  }
  return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b, 'zh-CN'))
      .map(([name, blks]) => ({
        key: name,
        label: name,
        blocks: sortBlocksByStart(blks),
      }))
}

function buildAreaRows(blocks: GanttBlock[]): GanttRow[] {
    const map = new Map<string, GanttBlock[]>()
    for (const b of blocks) {
      if (!map.has(b.area)) map.set(b.area, [])
      map.get(b.area)!.push(b)
    }
    return Array.from(map.entries())
        .sort(([a], [b]) => a.localeCompare(b, 'zh-CN'))
        .map(([area, blks]) => ({
          key: area,
          label: area,
          blocks: sortBlocksByStart(blks),
        }))
}

    /* ========== 计算属性 ========== */
    const rows = computed<GanttRow[]>(() => {
      const blocks = extractBlocks(allRecords.value)
      return viewMode.value === 'employee'
          ? buildEmployeeRows(blocks)
          : buildAreaRows(blocks)
    })

    /* ========== 色块样式 ========== */
    const TASK_COLORS: Record<string, string> = {
      '耐压': '#409eff',
      '功能检测': '#67c23a',
      'FAT': '#e6a23c',
    }

    function blockBaseColor(block: GanttBlock): string {
      return block.isFrozen
          ? '#909399'
          : (TASK_COLORS[block.taskType] || '#409eff')
    }

    function shadeColor(hex: string, percent: number): string {
      const clean = hex.replace('#', '')
      const full = clean.length === 3
          ? clean.split('').map((c) => c + c).join('')
          : clean
      const num = parseInt(full, 16)
      let r = (num >> 16) & 0xff
      let g = (num >> 8) & 0xff
      let b = num & 0xff
      const target = percent < 0 ? 0 : 255
      const ratio = Math.abs(percent) / 100
      r = Math.round((target - r) * ratio + r)
      g = Math.round((target - g) * ratio + g)
      b = Math.round((target - b) * ratio + b)
      return `rgb(${r}, ${g}, ${b})`
    }

    function blockStyle(block: GanttBlock) {
      const left = ((block.startMin - DAY_START_MIN) / 60) * HOUR_WIDTH
      const rawWidth = ((block.endMin - block.startMin) / 60) * HOUR_WIDTH
      const baseColor = blockBaseColor(block)
      return {
        left: `${left + 1}px`,
        width: `${Math.max(rawWidth - 2, 2)}px`,
        background: baseColor,
        borderColor: shadeColor(baseColor, -45),
      }
    }

    /* ========== 事件 ========== */
    function selectBlock(block: GanttBlock) {
      selectedBlock.value = block
    }

    function onViewModeChange() {
      selectedBlock.value = null
    }

    /* ========== 初始化 ========== */
    onMounted(() => {
      loadData()
    })
</script>

<template>
  <div class="gantt-page">
    <!-- 工具栏 -->
    <div class="gantt-toolbar">
      <el-date-picker
          v-model="selectedDate"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="选择日期"
          @change="loadData"
      />
      <el-radio-group v-model="viewMode" @change="onViewModeChange">
        <el-radio-button value="employee">员工视图</el-radio-button>
        <el-radio-button value="area">区域视图</el-radio-button>
      </el-radio-group>
      <span class="update-time">数据更新：{{ lastUpdated }}</span>
    </div>

    <!-- 甘特图主体 -->
    <div class="gantt-wrapper">
      <!-- Y 轴标签列 -->
      <div class="gantt-labels">
        <div class="label-header">
          <span>{{ viewMode === 'employee' ? '员工' : '区域' }}</span>
        </div>
        <div
            v-for="row in rows"
            :key="row.key"
            class="label-row"
            :title="row.label"
        >
          {{ row.label }}
        </div>
        <div v-if="rows.length === 0" class="label-empty">暂无数据</div>
      </div>

      <!-- 时间轴 + 色块区域 -->
      <div class="gantt-chart" ref="chartRef">
        <!-- 时间刻度头 -->
        <div class="time-header">
          <div
              v-for="h in hours"
              :key="h"
              class="time-slot"
              :style="{ width: HOUR_WIDTH + 'px' }"
          >
            {{ h }}:00
          </div>
        </div>

        <!-- 色块行 -->
        <div class="chart-body">
          <div
              v-for="row in rows"
              :key="row.key"
              class="chart-row"
              :style="{ height: ROW_HEIGHT + 'px' }"
          >
            <div
                v-for="block in row.blocks"
                :key="block.id"
                class="gantt-block"
                :class="{ frozen: block.isFrozen }"
                :style="blockStyle(block)"
                @click="selectBlock(block)"
            >
              <span class="block-sn">{{ block.sn }}</span>
              <span class="block-type">{{ block.taskType }}</span>
              <span
                  v-if="viewMode === 'area'"
                  class="block-person"
              >{{ block.personName }}</span>
            </div>
          </div>
          <div v-if="rows.length === 0 && !loading" class="chart-empty">
            {{ loadError ? '加载失败，请检查后端服务' : '当天无排程数据' }}
          </div>
          <div v-if="loading" class="chart-empty">
            <el-icon class="is-loading" :size="20">
              <Loading/>
            </el-icon>
            <span>加载中...</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部任务明细表 -->
    <div v-if="selectedBlock" class="detail-section">
      <h4 class="detail-title">任务明细</h4>
      <el-table :data="[selectedBlock.raw]" border size="small" stripe>
        <el-table-column prop="sn" label="SN" width="120"/>
        <el-table-column label="任务类型" width="100">
          <template #default>{{ selectedBlock.taskType }}</template>
        </el-table-column>
        <el-table-column prop="voltagePersonName" label="耐压负责人" width="110"/>
        <el-table-column prop="functionPersonName" label="功能负责人" width="110"/>
        <el-table-column label="FAT 小组" width="150">
          <template #default>{{ selectedBlock.raw.fatPersonNames || '—' }}</template>
        </el-table-column>
        <el-table-column label="区域" width="120">
          <template #default>{{ selectedBlock.area }}</template>
        </el-table-column>
        <el-table-column label="时间段" min-width="200">
          <template #default>{{ selectedBlock.start }} ~ {{ selectedBlock.end }}</template>
        </el-table-column>
        <el-table-column label="状态" width="80" align="center">
          <template #default>
            <el-tag
                :type="selectedBlock.isFrozen ? 'info' : 'success'"
                size="small"
            >
              {{ selectedBlock.isFrozen ? '已冻结' : '正常' }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<style scoped>
.gantt-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: calc(100vh - 180px);
}

/* 工具栏 */
.gantt-toolbar {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

.update-time {
  margin-left: auto;
  font-size: 12px;
  color: #909399;
}

/* 甘特图主体 */
.gantt-wrapper {
  display: flex;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  overflow: hidden;
  background: #fff;
  flex: 1;
  min-height: 400px;
}

/* Y 轴标签列 */
.gantt-labels {
  width: 120px;
  flex-shrink: 0;
  background: #fafafa;
  border-right: 1px solid #ebeef5;
}

.label-header {
  height: 36px;
  line-height: 36px;
  text-align: center;
  font-size: 12px;
  color: #909399;
  border-bottom: 1px solid #ebeef5;
  background: #f5f7fa;
}

.label-row {
  height: 56px;
  line-height: 56px;
  padding: 0 10px;
  font-size: 13px;
  border-bottom: 1px solid #f0f0f0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.label-empty {
  padding: 24px 8px;
  text-align: center;
  font-size: 13px;
  color: #c0c4cc;
}

/* 时间轴区域 */
.gantt-chart {
  flex: 1;
  overflow-x: auto;
  min-width: 0;
}

.time-header {
  display: flex;
  height: 36px;
  border-bottom: 1px solid #ebeef5;
  background: #f5f7fa;
  min-width: 100%;
}

.time-slot {
  flex-shrink: 0;
  text-align: center;
  line-height: 36px;
  font-size: 12px;
  color: #909399;
  border-right: 1px dashed #f0f0f0;
}

.chart-body {
  position: relative;
}

.chart-row {
  position: relative;
  border-bottom: 1px solid #f0f0f0;
}

.chart-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 48px;
  font-size: 13px;
  color: #c0c4cc;
}

/* 色块 */
.gantt-block {
  position: absolute;
  top: 8px;
  height: 40px;
  box-sizing: border-box;
  border: 2.25px solid rgba(0, 0, 0, 0.4);
  border-radius: 6px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.12);
  color: #fff;
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 0 8px;
  cursor: pointer;
  overflow: hidden;
  white-space: nowrap;
  transition: filter 0.15s, box-shadow 0.15s;
  z-index: 1;
}

.gantt-block.frozen {
  opacity: 0.6;
}

.gantt-block:hover {
  filter: brightness(1.15);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  z-index: 2;
}

.block-sn {
  font-weight: 600;
}

.block-type {
  opacity: 0.9;
}

.block-person {
  opacity: 0.8;
  font-size: 10px;
}

/* 底部明细表 */
.detail-section {
  margin-top: 8px;
}

.detail-title {
  margin: 0 0 8px;
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}
</style>
