import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@components/qualification/qualification-list.vue', () => ({
  default: { name: 'QualificationList', template: '<div />' },
}))

vi.mock('@constants', () => ({ default: { REQUEST: 'request' } }))

import RemoteOfficeQualificationDrawer from '../remote-office-qualification-drawer.vue'

describe('RemoteOfficeQualificationDrawer', () => {
  it('renders without errors', () => {
    const wrapper = mount(RemoteOfficeQualificationDrawer)
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mount(RemoteOfficeQualificationDrawer)
    expect(wrapper.props('qualificationOptions')).toEqual([])
    expect(wrapper.props('modelValue')).toEqual({})
  })

  it('isDrawerOpen starts as false', () => {
    const wrapper = mount(RemoteOfficeQualificationDrawer)
    const ss = wrapper.vm.$.setupState
    expect(ss.isDrawerOpen).toBe(false)
  })

  it('handleSubmit emits update:model-value', () => {
    const wrapper = mount(RemoteOfficeQualificationDrawer)
    const ss = wrapper.vm.$.setupState
    ss.handleSubmit()
    expect(wrapper.emitted('update:model-value')).toBeTruthy()
  })

  it('cancelAction sets isDrawerOpen to false', () => {
    const wrapper = mount(RemoteOfficeQualificationDrawer)
    const ss = wrapper.vm.$.setupState
    ss.isDrawerOpen = true
    ss.cancelAction()
    expect(ss.isDrawerOpen).toBe(false)
  })
})
