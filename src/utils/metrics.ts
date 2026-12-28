import type { MetricDirection } from '@/types'

export function getImprovement(
  baseline: number,
  optimized: number,
  direction: MetricDirection,
): number | null {
  if (baseline === 0) return null
  const delta = direction === 'LOWER' ? baseline - optimized : optimized - baseline
  return (delta / Math.abs(baseline)) * 100
}

export function formatImprovement(value: number | null): string {
  if (value === null) return '不可计算'
  if (Object.is(value, -0) || value === 0) return '0%'
  const rounded = Math.round(value * 10) / 10
  return `${rounded > 0 ? '+' : ''}${rounded}%`
}

export function improvementClass(value: number | null): 'positive' | 'negative' | 'neutral' {
  if (value === null || value === 0) return 'neutral'
  return value > 0 ? 'positive' : 'negative'
}
