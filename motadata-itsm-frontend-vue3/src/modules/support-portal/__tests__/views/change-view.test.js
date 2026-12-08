import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: {
    name: 'FormRulesProvider',
    template: '<div class="form-rules-provider"><slot /></div>',
    props: ['moduleName'],
  },
}))
vi.mock('../../views/change-detail.vue', () => ({
  default: { name: 'ChangeDetailView', template: '<div class="change-detail" />' },
}))
vi.mock('@constants', () => ({
  default: { CHANGE: 'change', REQUEST: 'request' },
}))

import ChangeView from '../../views/change-view.vue'

describe('ChangeView (support-portal)', () => {
  const mountComponent = () => shallowMount(ChangeView, { global: { renderStubDefaultSlot: true } })

  it('has correct component name', () => {
    expect(ChangeView.name || ChangeView.__name).toBe('ChangeView')
  })

  it('wraps the change detail in a change-module form rules provider', () => {
    const wrapper = mountComponent()
    const provider = wrapper.findComponent({ name: 'FormRulesProvider' })
    expect(provider.exists()).toBe(true)
    expect(provider.props('moduleName')).toBe('change')
    expect(provider.findComponent({ name: 'ChangeDetailView' }).exists()).toBe(true)
  })
})
