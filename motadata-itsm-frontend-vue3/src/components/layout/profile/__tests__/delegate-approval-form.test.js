import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'

const mockGetDelegateApproval = vi.fn().mockResolvedValue({})

vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (key) => key }),
}))

vi.mock('moment', () => {
  const m = () => ({ valueOf: () => 1000 })
  m.valueOf = () => 1000
  return { default: m }
})

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: { value: { id: 1 } },
  }),
}))

vi.mock('../api', () => ({
  getDelegateApprovalApi: (...args) => mockGetDelegateApproval(...args),
}))

import DelegateApprovalForm from '../delegate-approval-form.vue'

describe('DelegateApprovalForm', () => {
  beforeEach(() => {
    mockGetDelegateApproval.mockClear()
    mockGetDelegateApproval.mockResolvedValue({})
  })

  const mountComponent = (props = {}) =>
    shallowMount(DelegateApprovalForm, {
      props: {
        modelValue: { enabled: false },
        ...props,
      },
    })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('has component name DelegateApprovalForm', () => {
    expect(mountComponent().vm.$options.name).toBe('DelegateApprovalForm')
  })

  it('fetches delegate approval data on mount with user id', async () => {
    mountComponent()
    await flushPromises()
    expect(mockGetDelegateApproval).toHaveBeenCalledWith(1)
  })

  it('fetches delegate approval data with resourceId when provided', async () => {
    mountComponent({ resourceId: 99 })
    await flushPromises()
    expect(mockGetDelegateApproval).toHaveBeenCalledWith(99)
  })

  it('emits update:modelValue after fetch', async () => {
    const apiData = { enabled: true, userId: 10 }
    mockGetDelegateApproval.mockResolvedValue(apiData)
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(apiData)
  })

  it('respects disabled prop', () => {
    const wrapper = mountComponent({ disabled: true })
    expect(wrapper.vm.$.props.disabled).toBe(true)
  })

  describe('full render (enabled)', () => {
    const mountFull = (modelValue, props = {}) =>
      mount(DelegateApprovalForm, { props: { modelValue, ...props } })

    it('renders delegate, dates and comment fields only when enabled', async () => {
      const off = mountFull({ enabled: false })
      await flushPromises()
      expect(off.findAllComponents({ name: 'FlotoFormItem' })).toHaveLength(1)
      const on = mountFull({ enabled: true, id: 0, userId: 5, startTime: 1, endTime: 2 })
      await flushPromises()
      expect(on.findAllComponents({ name: 'FlotoFormItem' })).toHaveLength(5)
    })

    it('forwards switch update to modelValue emit', async () => {
      const model = { enabled: true, userId: 5 }
      mockGetDelegateApproval.mockResolvedValue(model)
      const wrapper = mountFull(model)
      await flushPromises()
      wrapper.findComponent({ name: 'MSwitch' }).vm.$emit('update:checked', false)
      await flushPromises()
      expect(model.enabled).toBe(false)
    })

    it('mutates the bound data when pickers emit', async () => {
      const model = { enabled: true, id: 3, userId: 5, startTime: 10, endTime: 20 }
      mockGetDelegateApproval.mockResolvedValue(model)
      const wrapper = mountFull(model, { disabled: true })
      await flushPromises()
      wrapper.findComponent({ name: 'FlotoRequesterPicker' }).vm.$emit('update:modelValue', 9)
      const pickers = wrapper.findAllComponents({ name: 'FlotoDatePicker' })
      pickers[0].vm.$emit('update:modelValue', 11)
      pickers[1].vm.$emit('update:modelValue', 22)
      await flushPromises()
      expect(model.userId).toBe(9)
      expect(model.startTime).toBe(11)
      expect(model.endTime).toBe(22)
    })

    it('updates comment through the form item', async () => {
      const model = { enabled: true, comment: '' }
      mockGetDelegateApproval.mockResolvedValue(model)
      const wrapper = mountFull(model)
      await flushPromises()
      const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
      items[items.length - 1].vm.$emit('update:modelValue', 'hello')
      await flushPromises()
      expect(model.comment).toBe('hello')
    })

    it('sets the data computed through its setter', async () => {
      const wrapper = mountFull({ enabled: false })
      await flushPromises()
      wrapper.vm.$.setupState.data = { enabled: true }
      expect(wrapper.emitted('update:modelValue').at(-1)[0]).toEqual({ enabled: true })
    })
  })
})
