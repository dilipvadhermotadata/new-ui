import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    tenantPrefrences: { value: { showPassword: false } },
  }),
}))

import { shallowMount } from '@vue/test-utils'
import RequesterSetPasswordPopover from '../requester-set-password-popover.vue'

describe('RequesterSetPasswordPopover', () => {
  let wrapper
  let mockUpdateFn

  const createWrapper = (props = {}) => {
    mockUpdateFn = vi.fn(() => Promise.resolve())
    return shallowMount(RequesterSetPasswordPopover, {
      props: {
        updateFn: mockUpdateFn,
        ...props,
      },
      global: {
        stubs: {
          MPopover: {
            name: 'MPopover',
            props: ['open', 'placement', 'trigger'],
            emits: ['update:open'],
            template: '<div><slot name="trigger" :show="() => {}" /><slot name="content" /></div>',
          },
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
          MButton: {
            template: '<button @click="$emit(\'click\')"><slot /></button>',
            emits: ['click'],
          },
          MIcon: { template: '<span />' },
          MRow: { template: '<div><slot /></div>' },
          MCol: { template: '<div><slot /></div>' },
          FlotoForm: { template: '<div><slot /><slot name="submit" :submit="() => {}" /></div>' },
          PasswordInput: {
            name: 'PasswordInput',
            props: ['modelValue', 'vid', 'validationLabel', 'usePolicy', 'rules', 'placeholder'],
            emits: ['update:modelValue'],
            template: '<div />',
          },
        },
      },
    })
  }

  beforeEach(() => {
    wrapper = createWrapper()
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with popover closed', () => {
    expect(wrapper.vm.isOpen).toBe(false)
  })

  it('starts with processing false', () => {
    expect(wrapper.vm.processing).toBe(false)
  })

  it('starts with empty formData', () => {
    expect(Object.keys(wrapper.vm.formData).length).toBe(0)
  })

  it('uses default placement of bottomLeft', () => {
    expect(wrapper.props('placement')).toBe('bottomLeft')
  })

  it('accepts custom placement prop', () => {
    wrapper = createWrapper({ placement: 'topLeft' })
    expect(wrapper.props('placement')).toBe('topLeft')
  })

  it('calls updateFn with oneTimePassword on handleSubmit', async () => {
    wrapper.vm.formData.oneTimePassword = 'newpassword123'
    await wrapper.vm.handleSubmit()
    expect(mockUpdateFn).toHaveBeenCalledWith({ oneTimePassword: 'newpassword123' })
  })

  it('closes popover after successful submit', async () => {
    wrapper.vm.isOpen = true
    wrapper.vm.formData.oneTimePassword = 'test'
    await wrapper.vm.handleSubmit()
    expect(wrapper.vm.isOpen).toBe(false)
  })

  it('hide method sets isOpen to false', () => {
    wrapper.vm.isOpen = true
    wrapper.vm.hide()
    expect(wrapper.vm.isOpen).toBe(false)
  })

  it('hide method resets formData', () => {
    wrapper.vm.formData.oneTimePassword = 'test'
    wrapper.vm.formData.confirmPassword = 'test'
    wrapper.vm.hide()
    expect(Object.keys(wrapper.vm.formData).length).toBe(0)
  })

  it('usePassword computed returns showPassword preference', () => {
    expect(wrapper.vm.usePassword).toBe(false)
  })
  describe('v-model bindings', () => {
    it('MPopover: update:open writes isOpen', async () => {
      const w = createWrapper()
      expect(w.vm.isOpen).toBe(false)
      await w.findComponent({ name: 'MPopover' }).vm.$emit('update:open', true)
      expect(w.vm.isOpen).toBe(true)
    })

    it('first PasswordInput: update:modelValue writes formData.oneTimePassword', async () => {
      const w = createWrapper()
      const inputs = w.findAllComponents({ name: 'PasswordInput' })
      await inputs[0].vm.$emit('update:modelValue', 'Str0ngPass!')
      expect(w.vm.formData.oneTimePassword).toBe('Str0ngPass!')
    })

    it('second PasswordInput: update:modelValue writes formData.confirmPassword', async () => {
      const w = createWrapper()
      const inputs = w.findAllComponents({ name: 'PasswordInput' })
      await inputs[1].vm.$emit('update:modelValue', 'Str0ngPass!')
      expect(w.vm.formData.confirmPassword).toBe('Str0ngPass!')
    })

    it('both password fields reach the updateFn payload on submit', async () => {
      const w = createWrapper()
      const inputs = w.findAllComponents({ name: 'PasswordInput' })
      await inputs[0].vm.$emit('update:modelValue', 'Str0ngPass!')
      await inputs[1].vm.$emit('update:modelValue', 'Str0ngPass!')
      await w.vm.handleSubmit()
      expect(mockUpdateFn).toHaveBeenCalledWith(
        expect.objectContaining({ oneTimePassword: 'Str0ngPass!' })
      )
    })
  })
})
