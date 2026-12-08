import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import SupersededCenterNode from '../superseded-center-node.vue'

// The global MTooltip stub only renders the default slot; render the trigger
// too so the title text is reachable the same way as the real component shows it.
const stubs = {
  GraphHandles: true,
  MTooltip: { template: '<div class="m-tooltip"><slot name="trigger" /><slot /></div>' },
  MIcon: { props: ['name'], template: '<i :data-icon="name" />' },
}

const mountNode = (data = {}) => mount(SupersededCenterNode, { props: { data }, global: { stubs } })

describe('SupersededCenterNode', () => {
  it('has the expected component name', () => {
    expect(SupersededCenterNode.name).toBe('SupersededCenterNode')
  })

  it('renders the title', () => {
    expect(mountNode({ title: 'Current Patch' }).find('.superseded-center__title').text()).toBe(
      'Current Patch'
    )
  })

  it('falls back to a placeholder when there is no title', () => {
    expect(mountNode({}).find('.superseded-center__title').text()).toBe('---')
  })

  it('prefers displayId for the id line', () => {
    expect(
      mountNode({ displayId: 'KBX-1', kbId: 'KB-1' }).find('.superseded-center__id').text()
    ).toBe('KBX-1')
  })

  it('falls back to kbId when displayId is missing', () => {
    expect(mountNode({ kbId: 'KB-1' }).find('.superseded-center__id').text()).toBe('KB-1')
  })

  it('falls back to a placeholder when neither displayId nor kbId is present', () => {
    expect(mountNode({}).find('.superseded-center__id').text()).toBe('---')
  })

  it('renders the graph handles so edges can attach', () => {
    expect(mountNode({}).findComponent({ name: 'GraphHandles' }).exists()).toBe(true)
  })

  // Unlike SupersededNode, the centre card is never a toggle target: it has no
  // childCount/onToggle contract and renders no clickable control at all.
  it('renders no button or clickable badge — the centre never expands', () => {
    const w = mountNode({ title: 'x', childCount: 5, onToggle: () => {} })
    expect(w.find('button').exists()).toBe(false)
    expect(w.findComponent({ name: 'MButton' }).exists()).toBe(false)
  })

  it('never renders a navigation link — it represents the page you are already on', () => {
    const w = mountNode({ title: 'x' })
    expect(w.find('a').exists()).toBe(false)
    expect(w.findComponent({ name: 'RouterLink' }).exists()).toBe(false)
  })
})
