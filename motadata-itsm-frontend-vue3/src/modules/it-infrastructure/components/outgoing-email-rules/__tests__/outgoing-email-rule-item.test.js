import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('moment', () => {
  const m = vi.fn(() => ({
    subtract: vi.fn().mockReturnThis(),
    startOf: vi.fn().mockReturnThis(),
    unix: vi.fn(() => 1000),
  }))
  m.fn = {}
  return { default: m }
})

vi.mock('@components/qualification/qualification-list.vue', () => ({
  default: { name: 'QualificationList', template: '<div />' },
}))

vi.mock('@components/data-picker/outgoing-mail-picker.vue', () => ({
  default: { name: 'OutgoingMailPicker', template: '<div />' },
}))

import { shallowMount } from '@vue/test-utils'
import OutgoingEmailRuleItem from '../outgoing-email-rule-item.vue'

const defaultProps = {
  qualificationOptions: [{ label: 'Status', value: 'status' }],
  item: { enabled: true, targetMailSendConfigId: 1, qualifications: { groups: [], operators: [] } },
  remove: vi.fn(),
  disabled: false,
  moduleName: 'request',
  subModuleName: undefined,
}

describe('OutgoingEmailRuleItem', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(OutgoingEmailRuleItem, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts qualificationOptions prop', () => {
    const wrapper = shallowMount(OutgoingEmailRuleItem, { props: defaultProps })
    expect(wrapper.props('qualificationOptions')).toEqual(defaultProps.qualificationOptions)
  })

  it('accepts item prop with enabled flag', () => {
    const wrapper = shallowMount(OutgoingEmailRuleItem, { props: defaultProps })
    expect(wrapper.props('item').enabled).toBe(true)
  })

  it('accepts moduleName and subModuleName props', () => {
    const wrapper = shallowMount(OutgoingEmailRuleItem, {
      props: { ...defaultProps, subModuleName: 'asset_hardware' },
    })
    expect(wrapper.props('moduleName')).toBe('request')
    expect(wrapper.props('subModuleName')).toBe('asset_hardware')
  })
})
