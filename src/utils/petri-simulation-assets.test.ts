import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const simulationDir = resolve(process.cwd(), 'public/simulation')
const htmlPath = resolve(simulationDir, '4.14.html')

describe('local Petri simulation assets', () => {
  it('keeps the 4.14 entry self-contained and free of network/WebSocket hooks', () => {
    expect(existsSync(htmlPath)).toBe(true)

    const html = readFileSync(htmlPath, 'utf8')
    expect(html).toContain('id="simulation-stage"')
    expect(html).toContain('./jquery.js')
    expect(html).toContain('./d3.min.js')
    expect(html).toContain('./test3.js')
    expect(html).toContain('./fold.js')
    expect(html).toContain('./make_macro_places.js')
    expect(html).toContain('./button.js')
    expect(html).not.toMatch(/https?:\/\//i)
    expect(html).not.toMatch(/WebSocketTest|WebSocket|ws:\/\//i)
    expect(html).not.toContain('ganttchart.js')

    const script = readFileSync(resolve(simulationDir, 'test3.js'), 'utf8')
    expect(script).toContain('d3.select("#simulation-stage").append("svg")')
    expect(script).not.toMatch(/WebSocket|ws:\/\//i)
    expect(script).not.toMatch(/dagre/i)
    expect(script).not.toContain('100000')
  })

  it('ships every script and static JSON file referenced by the local entry', () => {
    const html = readFileSync(htmlPath, 'utf8')
    const references = [...html.matchAll(/(?:src|href)=["']\.\/([^"']+)["']/g)].map((match) => match[1])

    for (const reference of references) {
      expect(existsSync(resolve(simulationDir, reference))).toBe(true)
    }

    for (const dataFile of ['position.json', 'trans.json', 'place.json', 'token.json']) {
      expect(existsSync(resolve(simulationDir, dataFile))).toBe(true)
    }
  })
})
