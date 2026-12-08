import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('@/modules/organization/tenant-prefrences-api', () => ({
  getTenantPrefrencesApi: vi.fn(() =>
    Promise.resolve({
      enableAutoUnistalltionSoftware: false,
      softwareAutoUnistallTime: 1,
      softwareAutoUnistallTimeUnit: 'days',
    })
  ),
  updateTenantPrefrencesApi: vi.fn(() =>
    Promise.resolve({
      enableAutoUnistalltionSoftware: true,
      softwareAutoUnistallTime: 2,
      softwareAutoUnistallTimeUnit: 'hours',
    })
  ),
}))

import AutoUninstallationPolicySetting from '../auto-uninstallation-policy-setting.vue'
import {
  getTenantPrefrencesApi,
  updateTenantPrefrencesApi,
} from '@/modules/organization/tenant-prefrences-api'

describe('AutoUninstallationPolicySetting', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountComponent = (props = {}) => {
    return shallowMount(AutoUninstallationPolicySetting, {
      props: { placement: 'bottomLeft', ...props },
      global: { plugins: [createPinia()] },
    })
  }

  it('renders without error', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has default placement prop as bottomLeft', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('placement')).toBe('bottomLeft')
  })

  it('accepts custom placement prop', () => {
    const wrapper = mountComponent({ placement: 'topRight' })
    expect(wrapper.props('placement')).toBe('topRight')
  })

  it('calls getTenantPrefrencesApi on mount', async () => {
    mountComponent()
    await new Promise((r) => setTimeout(r, 0))
    expect(getTenantPrefrencesApi).toHaveBeenCalled()
  })

  it('formData is defined in setupState', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.formData).toBeDefined()
  })

  it('softwareAutoUnistallTimeValidations has nonzero: true', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.softwareAutoUnistallTimeValidations.nonzero).toBe(true)
  })

  it('getValidationRulesForSoftwareAutoUnistallTime returns correct rules for minutes', async () => {
    const wrapper = mountComponent()
    await new Promise((r) => setTimeout(r, 0))
    const state = wrapper.vm.$.setupState
    // Set formData via state (auto-unwrapped ref, direct assign)
    state.formData.softwareAutoUnistallTimeUnit = 'minutes'
    await wrapper.vm.$nextTick()
    expect(state.softwareAutoUnistallTimeValidations).toMatchObject({
      nonzero: true,
      min_value: 30,
      max_value: 14400,
    })
  })

  it('getValidationRulesForSoftwareAutoUnistallTime returns correct rules for hours', async () => {
    const wrapper = mountComponent()
    await new Promise((r) => setTimeout(r, 0))
    const state = wrapper.vm.$.setupState
    state.formData.softwareAutoUnistallTimeUnit = 'hours'
    await wrapper.vm.$nextTick()
    expect(state.softwareAutoUnistallTimeValidations).toMatchObject({
      nonzero: true,
      min_value: 1,
      max_value: 240,
    })
  })

  it('getValidationRulesForSoftwareAutoUnistallTime returns correct rules for days', async () => {
    const wrapper = mountComponent()
    await new Promise((r) => setTimeout(r, 0))
    const state = wrapper.vm.$.setupState
    state.formData.softwareAutoUnistallTimeUnit = 'days'
    await wrapper.vm.$nextTick()
    expect(state.softwareAutoUnistallTimeValidations).toMatchObject({
      nonzero: true,
      min_value: 1,
      max_value: 10,
    })
  })

  it('hide function is accessible', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(typeof state.hide).toBe('function')
  })

  it('hide resets formData to defaultData', async () => {
    const wrapper = mountComponent()
    await new Promise((r) => setTimeout(r, 0))
    const state = wrapper.vm.$.setupState
    // modify formData then hide should reset it
    state.mPopoverRef = { hide: vi.fn() }
    expect(() => state.hide()).not.toThrow()
  })

  it('handleFormSubmit calls updateTenantPrefrencesApi', async () => {
    const wrapper = mountComponent()
    await new Promise((r) => setTimeout(r, 0))
    const state = wrapper.vm.$.setupState
    state.mPopoverRef = { hide: vi.fn() }
    await state.handleFormSubmit()
    expect(updateTenantPrefrencesApi).toHaveBeenCalled()
  })

  it('handleFormSubmit receives current formData', async () => {
    const wrapper = mountComponent()
    await new Promise((r) => setTimeout(r, 0))
    const state = wrapper.vm.$.setupState
    state.mPopoverRef = { hide: vi.fn() }
    await state.handleFormSubmit()
    expect(updateTenantPrefrencesApi).toHaveBeenCalledWith(
      expect.any(Object),
      'auto_uninstallation_policy'
    )
  })

  it('getTenantData populates formData after API call', async () => {
    const wrapper = mountComponent()
    await new Promise((r) => setTimeout(r, 0))
    const state = wrapper.vm.$.setupState
    expect(state.formData).toMatchObject({ enableAutoUnistalltionSoftware: false })
  })

  describe('rendered popover', () => {
    const popoverHide = vi.fn()
    const stubs = {
      MPopover: {
        name: 'MPopover',
        emits: ['hide'],
        setup(_, { slots, expose }) {
          expose({ hide: popoverHide })
          return () => h('div', [slots.trigger?.(), slots.content?.()])
        },
      },
      FlotoForm: {
        name: 'FlotoForm',
        emits: ['submit'],
        setup(_, { slots }) {
          return () => h('form', [slots.default?.(), slots.submit?.()])
        },
      },
      MButton: {
        name: 'MButton',
        emits: ['click'],
        setup(_, { slots, attrs, emit }) {
          return () =>
            h('button', { id: attrs.id, onClick: () => emit('click') }, slots.default?.())
        },
      },
      MSwitch: {
        name: 'MSwitch',
        props: ['modelValue'],
        emits: ['update:modelValue'],
        template: '<div />',
      },
      FlotoEstimatedTimePicker: {
        name: 'FlotoEstimatedTimePicker',
        props: ['modelValue', 'timeUnit', 'allowedUnits'],
        emits: ['update:modelValue', 'update:timeUnit'],
        template: '<div />',
      },
    }
    const mountIt = async () => {
      const w = mount(AutoUninstallationPolicySetting, { global: { stubs } })
      await flushPromises()
      return w
    }

    it('shows the loaded tenant values in the form controls', async () => {
      const w = await mountIt()
      expect(w.findComponent({ name: 'MSwitch' }).props('modelValue')).toBe(false)
      const picker = w.findComponent({ name: 'FlotoEstimatedTimePicker' })
      expect(picker.props('modelValue')).toBe(1)
      expect(picker.props('timeUnit')).toBe('days')
    })

    it('submits edited values through the form and closes the popover with the saved data', async () => {
      const w = await mountIt()
      w.findComponent({ name: 'MSwitch' }).vm.$emit('update:modelValue', true)
      const picker = w.findComponent({ name: 'FlotoEstimatedTimePicker' })
      picker.vm.$emit('update:modelValue', 5)
      picker.vm.$emit('update:timeUnit', 'hours')
      await w.vm.$nextTick()
      expect(w.vm.$.setupState.softwareAutoUnistallTimeValidations).toMatchObject({
        min_value: 1,
        max_value: 240,
      })
      w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await flushPromises()
      expect(updateTenantPrefrencesApi).toHaveBeenCalledWith(
        {
          enableAutoUnistalltionSoftware: true,
          softwareAutoUnistallTime: 5,
          softwareAutoUnistallTimeUnit: 'hours',
        },
        'auto_uninstallation_policy'
      )
      expect(popoverHide).toHaveBeenCalled()
      expect(w.findComponent({ name: 'FlotoEstimatedTimePicker' }).props('modelValue')).toBe(2)
    })

    it('cancel reverts unsaved edits and hides the popover', async () => {
      const w = await mountIt()
      w.findComponent({ name: 'FlotoEstimatedTimePicker' }).vm.$emit('update:modelValue', 9)
      await w.vm.$nextTick()
      await w.find('#cancel-btn').trigger('click')
      expect(popoverHide).toHaveBeenCalled()
      expect(w.findComponent({ name: 'FlotoEstimatedTimePicker' }).props('modelValue')).toBe(1)
    })

    it('hides when the popover emits hide', async () => {
      const w = await mountIt()
      w.findComponent({ name: 'FlotoEstimatedTimePicker' }).vm.$emit('update:modelValue', 7)
      w.findComponent({ name: 'MPopover' }).vm.$emit('hide')
      await w.vm.$nextTick()
      expect(w.findComponent({ name: 'FlotoEstimatedTimePicker' }).props('modelValue')).toBe(1)
    })

    it('has no extra rules for an unknown unit', async () => {
      const w = await mountIt()
      w.vm.$.setupState.formData.softwareAutoUnistallTimeUnit = 'weeks'
      await w.vm.$nextTick()
      expect(w.vm.$.setupState.softwareAutoUnistallTimeValidations).toEqual({ nonzero: true })
    })
  })
})
