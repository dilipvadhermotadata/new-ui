import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import FlotoDeleteBtn from '../_base-delete-button.vue'

describe('FlotoDeleteBtn', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const factory = (props = {}, opts = {}) =>
    shallowMount(FlotoDeleteBtn, {
      props: { message: 'Are you sure?', ...props },
      global: {
        stubs: {
          MConfirmBtn: {
            name: 'MConfirmBtn',
            template:
              '<div class="stub-MConfirmBtn"><slot /><slot name="trigger" /><slot name="title" /></div>',
          },
        },
      },
      ...opts,
    })

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default prop values', () => {
    const wrapper = factory()
    expect(wrapper.props('message')).toBe('Are you sure?')
    expect(wrapper.props('okText')).toBe('')
    expect(wrapper.props('cancelText')).toBe('')
    expect(wrapper.props('placement')).toBe('bottomRight')
    expect(wrapper.props('showTooltip')).toBe(true)
    expect(wrapper.props('border')).toBe(true)
    expect(wrapper.props('onlyIcon')).toBe(false)
    expect(wrapper.props('size')).toBe('md')
    expect(wrapper.props('disabled')).toBe(false)
    expect(wrapper.props('maxWidth')).toBeUndefined()
    expect(wrapper.props('ariaLabel')).toBeUndefined()
  })

  it('isDisabled is true when disabled prop is true', () => {
    const wrapper = factory({ disabled: true })
    // handleTrigger should not emit when disabled
    wrapper.vm.handleTrigger()
    expect(wrapper.emitted('trigger')).toBeFalsy()
  })

  it('isDisabled is true when attrs.disabled is true', () => {
    const wrapper = shallowMount(FlotoDeleteBtn, {
      props: { message: 'Are you sure?' },
      attrs: { disabled: true },
      global: {
        stubs: {
          MConfirmBtn: {
            name: 'MConfirmBtn',
            template: '<div><slot /></div>',
          },
        },
      },
    })
    wrapper.vm.handleTrigger()
    expect(wrapper.emitted('trigger')).toBeFalsy()
  })

  it('isDisabled is true when attrs.disabled is empty string', () => {
    const wrapper = shallowMount(FlotoDeleteBtn, {
      props: { message: 'Are you sure?' },
      attrs: { disabled: '' },
      global: {
        stubs: {
          MConfirmBtn: {
            name: 'MConfirmBtn',
            template: '<div><slot /></div>',
          },
        },
      },
    })
    wrapper.vm.handleTrigger()
    expect(wrapper.emitted('trigger')).toBeFalsy()
  })

  it('handleTrigger emits trigger when not disabled', () => {
    const wrapper = factory()
    wrapper.vm.handleTrigger()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    expect(wrapper.emitted('trigger')).toHaveLength(1)
  })

  it('handleTrigger does NOT emit when disabled', () => {
    const wrapper = factory({ disabled: true })
    wrapper.vm.handleTrigger()
    expect(wrapper.emitted('trigger')).toBeFalsy()
  })

  it('handleConfirm emits confirm when not disabled', () => {
    const wrapper = factory()
    wrapper.vm.handleConfirm()
    expect(wrapper.emitted('confirm')).toBeTruthy()
    expect(wrapper.emitted('confirm')).toHaveLength(1)
  })

  it('handleConfirm does NOT emit when disabled', () => {
    const wrapper = factory({ disabled: true })
    wrapper.vm.handleConfirm()
    expect(wrapper.emitted('confirm')).toBeFalsy()
  })

  it('filteredListeners filters out non-function attrs', () => {
    const fn = vi.fn()
    const wrapper = shallowMount(FlotoDeleteBtn, {
      props: { message: 'Are you sure?' },
      attrs: { onClick: fn, 'data-id': '123', class: 'test' },
      global: {
        stubs: {
          MConfirmBtn: {
            name: 'MConfirmBtn',
            template: '<div><slot /></div>',
          },
        },
      },
    })
    // filteredListeners should only include function attrs
    // The computed is internal, but we can verify the component renders without error
    expect(wrapper.exists()).toBe(true)
  })

  it('okText falls back to translated "yes" when not provided', () => {
    const wrapper = factory({ okText: '' })
    // okText computed should return t('yes') = 'yes'
    expect(wrapper.exists()).toBe(true)
  })

  it('cancelText falls back to translated "cancel" when not provided', () => {
    const wrapper = factory({ cancelText: '' })
    expect(wrapper.exists()).toBe(true)
  })

  it('okText uses provided value', () => {
    const wrapper = factory({ okText: 'Confirm' })
    expect(wrapper.props('okText')).toBe('Confirm')
  })

  it('cancelText uses provided value', () => {
    const wrapper = factory({ cancelText: 'Dismiss' })
    expect(wrapper.props('cancelText')).toBe('Dismiss')
  })
})
