// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('Petri legend', () => {
  it('shows the loaded token colors in a separate draggable zoom layer', () => {
    const dir = resolve(process.cwd(), 'public/simulation')
    window.eval(readFileSync(resolve(dir, 'd3.min.js'), 'utf8'))
    window.eval('var $ = { getJSON: function () {} };')
    window.eval(readFileSync(resolve(dir, 'test3.js'), 'utf8'))
    window.eval(`
      svg = d3.select(document.body).append('svg');
      g1 = svg.append('g');
      token_json = [{ tk_color: 'raw' }, { tk_color: 'raw' }];
      colors = d3.scaleOrdinal().domain(allplace_color).range(d3.schemeCategory10);
      creatLegend(colors);
    `)
    const layer = document.querySelector('.legend-layer')!
    expect(layer).not.toBeNull()
    expect(layer.querySelectorAll('.legend')).toHaveLength(1)
    expect(layer.textContent).toContain('raw')
    expect(layer.querySelector('circle')?.style.fill).toBe('#1f77b4')
    expect(window.eval("!!svg.select('.legend-panel').on('mousedown.drag')")).toBe(true)
  })
})
