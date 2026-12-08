import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { Position } from '@vue-flow/core'
import GraphHandles from '../graph-handles.vue'

// The real Handle needs a Vue Flow store; only the props reaching it matter here.
const stubs = {
  Handle: {
    props: ['type', 'position'],
    template: '<div :data-type="type" :data-pos="position" />',
  },
}

const mountHandles = (props = {}) => mount(GraphHandles, { props, global: { stubs } })

describe('GraphHandles', () => {
  it('renders the target above and the source below, the way a tree flows', () => {
    const w = mountHandles()
    const [target, source] = w.findAll('[data-type]')
    expect(target.attributes('data-type')).toBe('target')
    expect(target.attributes('data-pos')).toBe(Position.Top)
    expect(source.attributes('data-type')).toBe('source')
    expect(source.attributes('data-pos')).toBe(Position.Bottom)
  })

  // A node whose visual centre is not its box edge has to place its own anchors,
  // or edges meet it at the wrong point.
  it('passes each anchor position through to its handle', () => {
    const w = mountHandles({
      targetStyle: { left: '50%', top: '0px' },
      sourceStyle: { left: '50%', top: '64px', bottom: 'auto' },
    })
    const [target, source] = w.findAll('[data-type]')
    expect(target.attributes('style')).toContain('top: 0px')
    expect(source.attributes('style')).toContain('top: 64px')
    expect(source.attributes('style')).toContain('bottom: auto')
  })

  // A graph that flows the other way still needs edges to attach.
  it('lets a node flip either side', () => {
    const w = mountHandles({ targetPosition: Position.Left, sourcePosition: Position.Right })
    const [target, source] = w.findAll('[data-type]')
    expect(target.attributes('data-pos')).toBe(Position.Left)
    expect(source.attributes('data-pos')).toBe(Position.Right)
  })
})
