import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'

const mockGetTenantPreferences = vi.fn().mockResolvedValue({})

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key }),
}))

vi.mock('moment', () => {
  const m = () => ({
    valueOf: () => 1000,
    subtract: () => ({ valueOf: () => 999 }),
    add: () => ({ valueOf: () => 1001 }),
  })
  m.valueOf = () => 1000
  return { default: m }
})

const authState = await vi.hoisted(async () => {
  const { ref } = await import('vue')
  return { isPortalLogin: ref(false) }
})
vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: authState.isPortalLogin }),
}))

vi.mock('@modules/organization/tenant-prefrences-api', () => ({
  getTenantPrefrencesApi: (...args) => mockGetTenantPreferences(...args),
}))

import DoNotDisturbForm from '../do-not-disturb-form.vue'

describe('DoNotDisturbForm', () => {
  beforeEach(() => {
    mockGetTenantPreferences.mockClear()
    mockGetTenantPreferences.mockResolvedValue({})
  })

  const mountComponent = (props = {}) =>
    shallowMount(DoNotDisturbForm, {
      props: {
        modelValue: { doNotDisturb: false, enableDndSchedule: false },
        ...props,
      },
    })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('has component name DoNotDisturbForm', () => {
    expect(mountComponent().vm.$options.name).toBe('DoNotDisturbForm')
  })

  it('calls getTenantPrefrencesApi on mount', async () => {
    mountComponent()
    await flushPromises()
    expect(mockGetTenantPreferences).toHaveBeenCalledTimes(1)
  })

  it('sets isDoNotDisturbDisabled based on tenant preference', async () => {
    mockGetTenantPreferences.mockResolvedValue({
      allowTechnicianToChangeDoNotDisturb: false,
    })
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.vm.$.setupState.isDoNotDisturbDisabled).toBe(true)
  })

  it('enables control when tenant allows it', async () => {
    mockGetTenantPreferences.mockResolvedValue({
      allowTechnicianToChangeDoNotDisturb: true,
    })
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.vm.$.setupState.isDoNotDisturbDisabled).toBe(false)
  })

  it('returns modelValue from computed data', () => {
    const val = { doNotDisturb: true, enableDndSchedule: true }
    const wrapper = mountComponent({ modelValue: val })
    expect(wrapper.vm.$.setupState.data).toEqual(val)
  })

  describe('full render', () => {
    const mountFull = (modelValue) => mount(DoNotDisturbForm, { props: { modelValue } })

    it('shows start and end pickers only when schedule is enabled', async () => {
      const off = mountFull({ doNotDisturb: false, enableDndSchedule: false })
      await flushPromises()
      expect(off.findAllComponents({ name: 'FlotoDatePicker' })).toHaveLength(0)
      const on = mountFull({ doNotDisturb: false, enableDndSchedule: true, startAt: 5 })
      await flushPromises()
      expect(on.findAllComponents({ name: 'FlotoDatePicker' })).toHaveLength(2)
    })

    it('writes switch and picker updates to the model', async () => {
      const model = { doNotDisturb: false, enableDndSchedule: true, startAt: 1, endAt: 2 }
      const wrapper = mountFull(model)
      await flushPromises()
      const switches = wrapper.findAllComponents({ name: 'MSwitch' })
      switches[0].vm.$emit('update:checked', true)
      const pickers = wrapper.findAllComponents({ name: 'FlotoDatePicker' })
      pickers[0].vm.$emit('update:modelValue', 100)
      pickers[1].vm.$emit('update:modelValue', 200)
      wrapper.findAllComponents({ name: 'FlotoFormItem' })[2].vm.$emit('update:modelValue', 101)
      await flushPromises()
      expect(model.doNotDisturb).toBe(true)
      expect(model.endAt).toBe(200)
      expect(model.startAt).toBe(101)
    })

    it('hides the switches for portal login', async () => {
      authState.isPortalLogin.value = true
      const wrapper = mountFull({ enableDndSchedule: false })
      await flushPromises()
      authState.isPortalLogin.value = false
      expect(wrapper.findAllComponents({ name: 'MSwitch' })).toHaveLength(0)
    })

    it('sets data through the computed setter', () => {
      const wrapper = mountFull({ enableDndSchedule: false })
      wrapper.vm.$.setupState.data = { doNotDisturb: true }
      expect(wrapper.emitted('update:modelValue')[0][0]).toEqual({ doNotDisturb: true })
    })
  })
})
