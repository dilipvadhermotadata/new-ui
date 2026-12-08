import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@vue-flow/core', () => ({
  BaseEdge: { name: 'BaseEdge', props: ['id', 'path', 'style'], template: '<path />' },
}))
vi.mock('../superseded-layout.js', () => ({ elbowPath: vi.fn(() => 'M0,0 L1,1') }))

import { elbowPath } from '../superseded-layout.js'
import SupersededEdge from '../superseded-edge.vue'

const base = { id: 'e1', sourceX: 1, sourceY: 2, targetX: 3, targetY: 4 }
const edge = (w) => w.findComponent({ name: 'BaseEdge' })

describe('SupersededEdge', () => {
  it('draws an elbow path between the source and target handles', () => {
    const w = shallowMount(SupersededEdge, { props: base })
    expect(elbowPath).toHaveBeenCalledWith(1, 2, 3, 4)
    expect(edge(w).props('path')).toBe('M0,0 L1,1')
  })

  it('forwards the edge id', () => {
    expect(edge(shallowMount(SupersededEdge, { props: base })).props('id')).toBe('e1')
  })

  it('recomputes the path when the handles move', async () => {
    const w = shallowMount(SupersededEdge, { props: base })
    await w.setProps({ targetX: 10, targetY: 20 })
    expect(elbowPath).toHaveBeenLastCalledWith(1, 2, 10, 20)
  })

  it('uses a CSS-var stroke through the inline style, which SVG attributes would drop', () => {
    const style = edge(shallowMount(SupersededEdge, { props: base })).props('style')
    expect(style).toEqual({ stroke: 'var(--border-color-hover)', strokeWidth: 1.5 })
  })
})
