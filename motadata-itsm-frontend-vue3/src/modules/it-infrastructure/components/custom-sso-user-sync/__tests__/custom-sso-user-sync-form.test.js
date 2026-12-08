import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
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

vi.mock('@/modules/plugin-server/components/plugin-picker.vue', () => ({
  default: { name: 'PluginPicker', template: '<div />' },
}))

import { shallowMount } from '@vue/test-utils'
import CustomSsoUserSyncForm from '../custom-sso-user-sync-form.vue'

const defaultProps = {
  formData: {
    name: 'Test Config',
    enabled: true,
    pluginIdentifier: null,
    notificationEmail: [],
    blockUnFoundUser: false,
  },
  resetForm: vi.fn(),
}

describe('CustomSsoUserSyncForm', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(CustomSsoUserSyncForm, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts formData prop', () => {
    const wrapper = shallowMount(CustomSsoUserSyncForm, { props: defaultProps })
    expect(wrapper.props('formData').name).toBe('Test Config')
  })

  it('accepts resetForm prop as a function', () => {
    const wrapper = shallowMount(CustomSsoUserSyncForm, { props: defaultProps })
    expect(typeof wrapper.props('resetForm')).toBe('function')
  })

  it('renders with minimal formData', () => {
    const wrapper = shallowMount(CustomSsoUserSyncForm, {
      props: {
        formData: { name: '', enabled: false },
        resetForm: vi.fn(),
      },
    })
    expect(wrapper.exists()).toBe(true)
  })
})
