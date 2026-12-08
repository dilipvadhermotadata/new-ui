import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))

vi.mock('@/modules/support-portal/helpers/field-access', () => ({
  getFieldByRequesterAccess: vi.fn((fields) => fields),
}))

vi.mock('../additional-info.vue', () => ({
  default: { name: 'AdditionalInfo', template: '<div />' },
}))

vi.mock('@/constants', () => ({
  default: { REQUEST: 'request', PROJECT: 'project', TASK: 'task', PURCHASE: 'purchase' },
}))

vi.mock('@/state/form', () => ({
  useFormStore: () => ({
    getFields: vi.fn(() => [{ id: 1, paramName: 'field1' }]),
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: { value: false },
    user: { value: {} },
  }),
}))

import AdditionalInfoExpandable from '../additional-info-expandable.vue'

describe('AdditionalInfoExpandable', () => {
  it('renders without errors', () => {
    const wrapper = mount(AdditionalInfoExpandable, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mount(AdditionalInfoExpandable, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.props('disabled')).toBe(false)
    expect(wrapper.props('defaultExpanded')).toBe(false)
    expect(wrapper.props('isApproval')).toBe(false)
    expect(wrapper.props('colSize')).toBe(8)
    expect(wrapper.props('isFormRulesAvailable')).toBe(false)
  })

  it('computes additionalInfoDisabled based on disabled prop', () => {
    const wrapper = mount(AdditionalInfoExpandable, {
      props: { moduleName: 'request', disabled: true },
    })
    const ss = wrapper.vm.$.setupState
    expect(ss.additionalInfoDisabled).toBe(true)
  })

  it('computes giveExternalUpdateOptoin', () => {
    const wrapper = mount(AdditionalInfoExpandable, {
      props: { moduleName: 'request', disabled: false, isFormRulesAvailable: true },
    })
    const ss = wrapper.vm.$.setupState
    expect(ss.giveExternalUpdateOptoin).toBe(true)
  })
})
