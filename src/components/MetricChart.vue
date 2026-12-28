<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as echarts from 'echarts'
import type { ECharts, EChartsOption } from 'echarts'
import type { Metric } from '@/types'

const props = defineProps<{ metric: Metric }>()
const chartElement = ref<HTMLElement>()
let chart: ECharts | undefined
let observer: ResizeObserver | undefined

function renderChart() {
  if (!chartElement.value) return
  if (!chart) chart = echarts.init(chartElement.value)
  const option: EChartsOption = {
    animationDuration: 420,
    grid: { top: 24, right: 18, bottom: 34, left: 58 },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      valueFormatter: (value) => `${value} ${props.metric.unit}`,
    },
    xAxis: {
      type: 'category',
      data: ['基线', '优化后'],
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#d8e0ec' } },
      axisLabel: { color: '#6e7d95', fontSize: 12 },
    },
    yAxis: {
      type: 'value',
      min: 0,
      name: props.metric.unit,
      nameTextStyle: { color: '#8a96a8', padding: [0, 0, 0, -20] },
      axisLabel: { color: '#8a96a8', fontSize: 11 },
      splitLine: { lineStyle: { color: '#edf1f6', type: 'dashed' } },
    },
    series: [{
      type: 'bar',
      barWidth: 38,
      data: [props.metric.baseline, props.metric.optimized],
      itemStyle: { color: (params) => params.dataIndex === 0 ? '#a9b9ce' : '#2f6fed', borderRadius: [6, 6, 0, 0] },
      label: { show: true, position: 'top', color: '#42526b', fontSize: 12 },
    }],
  }
  chart.setOption(option, true)
}

onMounted(async () => {
  await nextTick()
  renderChart()
  if (chartElement.value && 'ResizeObserver' in window) {
    observer = new ResizeObserver(() => chart?.resize())
    observer.observe(chartElement.value)
  }
})

watch(() => props.metric, renderChart, { deep: true })

onBeforeUnmount(() => {
  observer?.disconnect()
  chart?.dispose()
})
</script>

<template>
  <div ref="chartElement" class="metric-chart" :aria-label="`${metric.name}基线与优化后对比图`" role="img" />
</template>
