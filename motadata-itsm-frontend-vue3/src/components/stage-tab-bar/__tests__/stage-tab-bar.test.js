import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import StageTabBar from '@/components/stage-tab-bar/stage-tab-bar.vue'
import MTab from '@ui/components/Tabs/Tab.vue'
import MTabPane from '@ui/components/Tabs/TabPane.vue'
import MIcon from '@ui/components/Icon/Icon.vue'

// Real MTab/MTabPane, not the setup.js stubs — the whole point of this
// component is that Ant's own `type="card"` provides the folder-tab chrome, and
// a stubbed tab proves none of it. Mapped by name rather than `false`, which
// only unstubs for the component under test and not for nested ones.
function realMount(props) {
  return mount(StageTabBar, {
    props,
    global: {
      stubs: { MTab, MTabPane },
      components: { MTab, MTabPane, MIcon },
    },
  })
}

const STAGES = [
  { key: 1, badge: 1, label: '2/4' },
  { key: 2, badge: 2, label: '0/5' },
  { key: 3, badge: 3, label: '0/2' },
]

describe('StageTabBar', () => {
  it('renders Ant card tabs, not a hand-rolled pill list', () => {
    const wrapper = realMount({ modelValue: 1, stages: STAGES })
    // `type="card"` is what supplies the white active fill, the 1px border and
    // the transparent bottom edge that welds the active tab to the panel.
    expect(wrapper.find('.ant-tabs-card').exists()).toBe(true)
    expect(wrapper.findAll('.ant-tabs-tab')).toHaveLength(3)
  })

  it('marks the tab matching modelValue active', () => {
    const wrapper = realMount({ modelValue: 2, stages: STAGES })
    const active = wrapper.find('.ant-tabs-tab-active')
    expect(active.exists()).toBe(true)
    expect(active.text()).toContain('0/5')
  })

  it('renders the badge and label through the #tab slot', () => {
    const wrapper = realMount({ modelValue: 1, stages: STAGES })
    const badges = wrapper.findAll('.stage-tab-bar__badge')
    expect(badges).toHaveLength(3)
    expect(badges[0].text()).toBe('1')
    expect(wrapper.find('.ant-tabs-tab').text()).toContain('2/4')
  })

  it('emits update:modelValue with the clicked stage key', async () => {
    const wrapper = realMount({ modelValue: 1, stages: STAGES })
    await wrapper.findAll('.ant-tabs-tab')[1].trigger('click')
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([2])
  })

  it('falls back to selection for the badge state when none is given', () => {
    const wrapper = realMount({ modelValue: 2, stages: STAGES })
    const badges = wrapper.findAll('.stage-tab-bar__badge')
    expect(badges[1].classes()).toContain('is-active')
    expect(badges[0].classes()).toContain('is-future')
  })

  it('honours explicit done/locked, but demotes the workflow-active stage', () => {
    // The solid badge marks the tab you are looking at, not where the workflow
    // currently sits, so a non-selected `active` falls back to the outlined
    // badge. `done` and `locked` still come from the approval chain.
    const wrapper = realMount({
      modelValue: 1,
      stages: [
        { key: 1, badge: 1, label: 'Level 1', state: 'done' },
        { key: 2, badge: 2, label: 'Level 2', state: 'active' },
        { key: 3, badge: 3, label: 'Level 3', state: 'locked', disabled: true },
      ],
    })
    const badges = wrapper.findAll('.stage-tab-bar__badge')
    // Selected AND done: the green check outranks the selection fill, since it
    // already reads as filled.
    expect(badges[0].classes()).toContain('is-done')
    expect(badges[1].classes()).toContain('is-future')
    expect(badges[2].classes()).toContain('is-locked')
    expect(wrapper.findAll('.ant-tabs-tab')[2].classes()).toContain('ant-tabs-tab-disabled')
  })

  it('fills the selected tab even when its workflow state is not active', () => {
    const wrapper = realMount({
      modelValue: 2,
      stages: [
        { key: 1, badge: 1, label: 'Level 1', state: 'done' },
        { key: 2, badge: 2, label: 'Level 2', state: 'future' },
        { key: 3, badge: 3, label: 'Level 3', state: 'future' },
      ],
    })
    const badges = wrapper.findAll('.stage-tab-bar__badge')
    expect(badges[1].classes()).toContain('is-active')
    expect(badges[2].classes()).toContain('is-future')
  })

  it('renders the leading label only when one is given', () => {
    expect(
      realMount({ modelValue: 1, stages: STAGES }).find('.stage-tab-bar__label').exists()
    ).toBe(false)
    const labelled = realMount({ modelValue: 1, stages: STAGES, label: 'Task Summary' })
    expect(labelled.find('.stage-tab-bar__label').text()).toBe('Task Summary')
  })
})
