import { describe, it, expect, vi } from 'vitest'

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ theme: { value: 'light_theme' } }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import WfNodeIcon from '../WfNodeIcon.vue'

describe('WfNodeIcon.vue', () => {
  it('renders the node-type icon tile', () => {
    const w = shallowMountWithPlugins(WfNodeIcon, { props: { nodeType: 'trigger' } })
    expect(w.find('.wf-node-icon').exists()).toBe(true)
    expect(w.findComponent({ name: 'MIcon' }).exists()).toBe(true)
  })

  it('uses the md (w-7) tile by default and sm (w-5) when size=sm', () => {
    const md = shallowMountWithPlugins(WfNodeIcon, { props: { nodeType: 'action' } })
    expect(md.find('.wf-node-icon').classes()).toContain('w-7')

    const sm = shallowMountWithPlugins(WfNodeIcon, { props: { nodeType: 'action', size: 'sm' } })
    expect(sm.find('.wf-node-icon').classes()).toContain('w-5')
  })

  it('falls back to the "question" glyph for an unknown node type', () => {
    const w = shallowMountWithPlugins(WfNodeIcon, { props: { nodeType: 'not-a-real-type' } })
    expect(w.findComponent({ name: 'MIcon' }).attributes('name')).toBe('question')
  })

  it('applies a computed icon-tile style (merge has a design override)', () => {
    const w = shallowMountWithPlugins(WfNodeIcon, { props: { nodeType: 'merge' } })
    const style = w.find('.wf-node-icon').attributes('style') || ''
    expect(style).toContain('var(--merge-node')
  })
})
