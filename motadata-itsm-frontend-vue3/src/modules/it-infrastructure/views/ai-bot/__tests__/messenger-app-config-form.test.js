import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }) }))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import MessengerAppConfigForm from '../messenger-app-config-form.vue'

const defaultFormData = () => ({
  enabled: false,
  name: '',
  clientId: '',
  pageId: '',
  allowGuestUser: false,
})

describe('MessengerAppConfigForm', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(MessengerAppConfigForm, {
      props: {
        formData: defaultFormData(),
        resetForm: vi.fn(),
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name MessengerAppConfigForm', () => {
    const wrapper = shallowMount(MessengerAppConfigForm, {
      props: {
        formData: defaultFormData(),
        resetForm: vi.fn(),
      },
    })
    expect(wrapper.vm.$options.name).toBe('MessengerAppConfigForm')
  })

  it('receives formData prop as Object', () => {
    const formData = { enabled: true, name: 'Test Page', clientId: 'abc', pageId: '123', allowGuestUser: false }
    const wrapper = shallowMount(MessengerAppConfigForm, {
      props: { formData, resetForm: vi.fn() },
    })
    expect(wrapper.props('formData')).toEqual(formData)
  })

  it('receives resetForm prop as Function', () => {
    const resetFn = vi.fn()
    const wrapper = shallowMount(MessengerAppConfigForm, {
      props: { formData: defaultFormData(), resetForm: resetFn },
    })
    expect(typeof wrapper.props('resetForm')).toBe('function')
  })
})
