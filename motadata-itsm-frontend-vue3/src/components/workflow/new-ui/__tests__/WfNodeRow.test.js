import { describe, it, expect, vi } from 'vitest'

// WfNodeIcon (rendered in the filled state) pulls the preference theme; mock it so
// the module import chain stays light (WfNodeIcon itself is stubbed by shallowMount).
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ theme: { value: 'light_theme' } }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import WfNodeRow from '../WfNodeRow.vue'
import WfNodeIcon from '../WfNodeIcon.vue'

describe('WfNodeRow.vue', () => {
  it('filled state: renders the node-type icon and the node title (not dashed)', () => {
    const w = shallowMountWithPlugins(WfNodeRow, {
      props: { target: { type: 'action', title: 'Create Request' } },
    })
    expect(w.text()).toContain('Create Request')

    const icon = w.findComponent(WfNodeIcon)
    expect(icon.exists()).toBe(true)
    expect(icon.props('nodeType')).toBe('action')

    // A connected node is a solid row, NOT the dashed add-box.
    expect(w.find('.wf-node-row').classes()).not.toContain('border-dashed')
  })

  it('empty state: renders the dashed add-box with the hint and no node icon', () => {
    const w = shallowMountWithPlugins(WfNodeRow, { props: { hint: 'Add a step' } })

    expect(w.text()).toContain('Add a step')
    expect(w.findComponent(WfNodeIcon).exists()).toBe(false)
    expect(w.find('.wf-node-row').classes()).toContain('border-dashed')
  })

  it('emits "activate" when the row is clicked', async () => {
    const w = shallowMountWithPlugins(WfNodeRow, { props: { hint: 'Add a step' } })
    await w.find('.wf-node-row').trigger('click')
    expect(w.emitted('activate')).toBeTruthy()
  })
})
