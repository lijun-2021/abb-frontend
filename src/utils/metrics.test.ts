import { describe, expect, it } from 'vitest'
import { getImprovement } from './metrics'

describe('getImprovement', () => {
  it('calculates lower-is-better improvement as positive', () => {
    expect(getImprovement(100, 75, 'LOWER')).toBe(25)
  })

  it('calculates higher-is-better improvement as positive', () => {
    expect(getImprovement(80, 100, 'HIGHER')).toBe(25)
  })

  it('returns null when the baseline is zero', () => {
    expect(getImprovement(0, 10, 'HIGHER')).toBeNull()
  })

  it('returns zero when values are unchanged', () => {
    expect(getImprovement(12, 12, 'LOWER')).toBe(0)
  })

  it('returns a negative value when optimization is worse', () => {
    expect(getImprovement(100, 120, 'LOWER')).toBe(-20)
    expect(getImprovement(80, 60, 'HIGHER')).toBe(-25)
  })
})
