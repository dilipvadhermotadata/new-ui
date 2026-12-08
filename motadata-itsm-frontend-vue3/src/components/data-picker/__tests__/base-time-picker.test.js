import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'

vi.mock('@/utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (k) => k),
  getRootTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@src/i18n', () => ({
  default: { global: { locale: { value: 'en' } } },
  updateApplicationLocale: vi.fn(),
  setLanguageAttribute: vi.fn(),
  createI18n: vi.fn(),
}))

const mockOrganization = ref({ timeFormat: 'hh:mm A' })

vi.mock('@/state/organization/helpers', () => ({
  useOrganizationComputed: vi.fn(() => ({
    organization: mockOrganization,
  })),
}))

vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: vi.fn(() => ({
    user: { timeFormat: null },
    $id: 'auth',
  })),
}))

// t() fills {format} so the tests see which format the picker passes.
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p?.format ? `${k}: ${p.format}` : k),
    tc: (k) => k,
    __t: (k) => k,
  }),
}))

import TimePicker from '../_base-time-picker.vue'

const MTimePickerStub = {
  name: 'MTimePicker',
  template: '<div class="stub-MTimePicker"><slot /></div>',
  props: ['value', 'use12Hours', 'format', 'editable'],
  emits: ['change', 'input-error', 'input-reset'],
}

const mountComponent = (opts = {}) =>
  shallowMount(TimePicker, {
    ...opts,
    global: {
      ...opts.global,
      stubs: {
        MTimePicker: MTimePickerStub,
        ...(opts.global?.stubs || {}),
      },
    },
  })

describe('FlotoTimePicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockOrganization.value = { timeFormat: 'hh:mm A' }
  })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders MTimePicker component', () => {
    const wrapper = mountComponent()
    const timePicker = wrapper.findComponent({ name: 'MTimePicker' })
    expect(timePicker.exists()).toBe(true)
  })

  it('use12Hours is true when format contains A', () => {
    mockOrganization.value = { timeFormat: 'hh:mm A' }
    const wrapper = mountComponent()
    const timePicker = wrapper.findComponent({ name: 'MTimePicker' })
    expect(timePicker.props('use12Hours')).toBe(true)
  })

  it('use12Hours is false for 24h format', () => {
    mockOrganization.value = { timeFormat: 'HH:mm' }
    const wrapper = mountComponent()
    const timePicker = wrapper.findComponent({ name: 'MTimePicker' })
    expect(timePicker.props('use12Hours')).toBe(false)
  })

  it('passes modelValue as value prop', () => {
    const wrapper = mountComponent({
      props: { modelValue: '10:30 AM' },
    })
    const timePicker = wrapper.findComponent({ name: 'MTimePicker' })
    expect(timePicker.props('value')).toBe('10:30 AM')
  })

  it('handleChange emits both update:modelValue and change events', () => {
    const wrapper = mountComponent()
    const timePicker = wrapper.findComponent({ name: 'MTimePicker' })
    timePicker.vm.$emit('change', '11:00 AM', 'momentObj')

    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual(['11:00 AM'])
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0]).toEqual(['11:00 AM', 'momentObj'])
  })

  it('defaults to hh:mm A format when no timeFormat is set', () => {
    mockOrganization.value = {}
    const wrapper = mountComponent()
    const timePicker = wrapper.findComponent({ name: 'MTimePicker' })
    // Default format is 'hh:mm A' which contains 'A', so use12Hours should be true
    expect(timePicker.props('use12Hours')).toBe(true)
    expect(timePicker.props('format')).toBe('hh:mm A')
  })

  it('enables typing by default and respects inputReadOnly', () => {
    expect(mountComponent().findComponent({ name: 'MTimePicker' }).props('editable')).toBe(true)
    const readOnly = mountComponent({ props: { inputReadOnly: true } })
    expect(readOnly.findComponent({ name: 'MTimePicker' }).props('editable')).toBe(false)
  })

  it('pushes the invalid-input message to the form item and re-emits input-error', () => {
    const formItemHelper = { setExternalError: vi.fn(), clearExternalError: vi.fn() }
    const wrapper = mountComponent({ global: { provide: { formItemHelper } } })
    const timePicker = wrapper.findComponent({ name: 'MTimePicker' })
    timePicker.vm.$emit('input-error', '25:70')
    expect(formItemHelper.setExternalError).toHaveBeenCalledWith('invalid_time_input: hh:mm A')
    expect(wrapper.emitted('input-error')[0]).toEqual(['25:70', 'invalid_time_input: hh:mm A'])
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  it('clears the form item error on change', () => {
    const formItemHelper = { setExternalError: vi.fn(), clearExternalError: vi.fn() }
    const wrapper = mountComponent({ global: { provide: { formItemHelper } } })
    wrapper.findComponent({ name: 'MTimePicker' }).vm.$emit('change', '11:00 AM', 'momentObj')
    expect(formItemHelper.clearExternalError).toHaveBeenCalled()
  })

  it('clears the form item error when the typed text is discarded', () => {
    const formItemHelper = { setExternalError: vi.fn(), clearExternalError: vi.fn() }
    const wrapper = mountComponent({ global: { provide: { formItemHelper } } })
    wrapper.findComponent({ name: 'MTimePicker' }).vm.$emit('input-reset')
    expect(formItemHelper.clearExternalError).toHaveBeenCalled()
    expect(wrapper.emitted('input-reset')).toBeTruthy()
  })
})
