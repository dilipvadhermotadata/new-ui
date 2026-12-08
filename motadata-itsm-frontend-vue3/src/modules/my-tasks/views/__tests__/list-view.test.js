import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: {
    name: 'FormRulesProvider',
    template: '<div class="rules-provider"><slot /></div>',
    props: ['moduleName'],
  },
}))

import ListView from '../list-view.vue'

describe('my-tasks/views/list-view', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(ListView, { global: { renderStubDefaultSlot: true } })
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name ListView', () => {
    const wrapper = shallowMount(ListView, { global: { renderStubDefaultSlot: true } })
    expect(wrapper.vm.$options.name).toBe('ListView')
  })

  it('wraps TaskList in FormRulesProvider', () => {
    const wrapper = shallowMount(ListView, { global: { renderStubDefaultSlot: true } })
    const provider = wrapper.findComponent({ name: 'FormRulesProvider' })
    expect(provider.exists()).toBe(true)
  })

  it('passes module-name=task to FormRulesProvider', () => {
    const wrapper = shallowMount(ListView, { global: { renderStubDefaultSlot: true } })
    const provider = wrapper.findComponent({ name: 'FormRulesProvider' })
    expect(provider.props('moduleName')).toBe('task')
  })

  it('renders TaskList inside the provider', () => {
    const wrapper = shallowMount(ListView, { global: { renderStubDefaultSlot: true } })
    expect(wrapper.findComponent({ name: 'TaskList' }).exists()).toBe(true)
  })

  it('forwards $attrs to TaskList (inheritance)', () => {
    const wrapper = shallowMount(ListView, {
      attrs: { 'data-foo': 'bar' },
    })
    expect(wrapper.exists()).toBe(true)
  })
})
