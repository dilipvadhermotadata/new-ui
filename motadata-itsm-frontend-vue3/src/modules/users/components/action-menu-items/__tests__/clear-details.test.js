import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

import { shallowMount } from '@vue/test-utils'
import ClearDetails from '../clear-details.vue'

describe('ClearDetails', () => {
  let wrapper

  const createWrapper = (props = {}) => {
    return shallowMount(ClearDetails, {
      props: {
        type: 'technician',
        ...props,
      },
      global: {
        stubs: {
          FlotoAnchorLink: { template: '<div><slot /><slot name="trigger" /></div>' },
          FlotoConfirmModal: {
            template: '<div><slot /><slot name="actions" /></div>',
          },
          MRow: { template: '<div><slot /></div>' },
          MCol: { template: '<div><slot /></div>' },
          MIcon: { template: '<span />' },
          MCheckboxGroup: {
            name: 'MCheckboxGroup',
            props: ['modelValue'],
            emits: ['update:modelValue'],
            template: '<div><slot /></div>',
          },
          MCheckbox: { template: '<div />' },
          MButton: {
            template: '<button @click="$emit(\'click\')"><slot /></button>',
            emits: ['click'],
          },
        },
      },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    wrapper = createWrapper()
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with modal closed', () => {
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('starts with empty selectedFields', () => {
    expect(wrapper.vm.selectedFields).toEqual([])
  })

  it('emits trigger event when triggerAction is called', async () => {
    await wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('emits done event when handleConfirmAction is called', async () => {
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('calls bulkClearDetailsItems with selected fields when provided', async () => {
    const bulkClearDetailsItems = vi.fn(() => Promise.resolve())
    wrapper = createWrapper({ bulkClearDetailsItems })
    wrapper.vm.selectedFields = ['userLogOnName', 'email']
    await wrapper.vm.handleConfirmAction()
    expect(bulkClearDetailsItems).toHaveBeenCalledWith(['userLogOnName', 'email'])
  })

  it('does not call bulkClearDetailsItems when no fields selected', async () => {
    const bulkClearDetailsItems = vi.fn(() => Promise.resolve())
    wrapper = createWrapper({ bulkClearDetailsItems })
    wrapper.vm.selectedFields = []
    await wrapper.vm.handleConfirmAction()
    expect(bulkClearDetailsItems).not.toHaveBeenCalled()
  })

  it('provides checkbox options for logon_name and email', () => {
    const opts = wrapper.vm.checkboxOptions
    expect(opts.length).toBe(2)
    expect(opts.map((o) => o.value)).toContain('userLogOnName')
    expect(opts.map((o) => o.value)).toContain('email')
  })
  describe('v-model bindings', () => {
    it('MCheckboxGroup: update:modelValue writes selectedFields', async () => {
      const w = createWrapper()
      expect(w.vm.selectedFields).toEqual([])
      await w
        .findComponent({ name: 'MCheckboxGroup' })
        .vm.$emit('update:modelValue', ['email', 'contactNumber'])
      expect(w.vm.selectedFields).toEqual(['email', 'contactNumber'])
    })

    it('selectedFields written via the checkbox group reaches bulkClearDetailsItems', async () => {
      const bulkClearDetailsItems = vi.fn(() => Promise.resolve({ failed: [] }))
      const w = createWrapper({ bulkClearDetailsItems })
      await w.findComponent({ name: 'MCheckboxGroup' }).vm.$emit('update:modelValue', ['email'])
      await w.vm.handleConfirmAction()
      expect(bulkClearDetailsItems).toHaveBeenCalledWith(['email'])
    })
  })
})
