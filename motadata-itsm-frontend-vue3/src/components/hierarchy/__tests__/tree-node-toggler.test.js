import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import TreeNodeToggler from '../TreeNodeToggler.vue'

describe('TreeNodeToggler', () => {
  it('renders without errors', () => {
    const wrapper = mount(TreeNodeToggler)
    expect(wrapper.exists()).toBe(true)
  })

  it('iconName is chevron-right when state is closed', () => {
    const wrapper = mount(TreeNodeToggler, { props: { state: 'closed' } })
    const state = wrapper.vm.$.setupState
    expect(state.iconName).toBe('chevron-right')
  })

  it('iconName is chevron-down when state is opened', () => {
    const wrapper = mount(TreeNodeToggler, { props: { state: 'opened' } })
    const state = wrapper.vm.$.setupState
    expect(state.iconName).toBe('chevron-down')
  })

  it('iconName is question when state is undefined', () => {
    const wrapper = mount(TreeNodeToggler)
    const state = wrapper.vm.$.setupState
    expect(state.iconName).toBe('question')
  })

  it('applies mx-2 class for non-question icon', () => {
    const wrapper = mount(TreeNodeToggler, { props: { state: 'closed' } })
    expect(wrapper.find('a').classes()).toContain('mx-2')
  })

  it('applies ml-2 class for question icon', () => {
    const wrapper = mount(TreeNodeToggler)
    expect(wrapper.find('a').classes()).toContain('ml-2')
  })

  it('MIcon is hidden when iconName is question', () => {
    const wrapper = mount(TreeNodeToggler)
    const icon = wrapper.findComponent({ name: 'MIcon' })
    expect(icon.attributes('style')).toContain('hidden')
  })
})
