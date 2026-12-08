import { vi, describe, it, expect, beforeEach } from 'vitest'

const { mockChangeSuperAdmin } = vi.hoisted(() => ({
  mockChangeSuperAdmin: vi.fn(() => Promise.resolve()),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/technician/helpers', () => ({
  useTechnicianMethods: () => ({ fetchTechnicians: vi.fn() }),
}))

vi.mock('../../../users-api', () => ({
  changeSuperAdmin: mockChangeSuperAdmin,
}))

import { shallowMount } from '@vue/test-utils'
import ChangeAdminDrawer from '../change-admin-drawer.vue'

describe('ChangeAdminDrawer', () => {
  let wrapper

  const createWrapper = (props = {}) => {
    return shallowMount(ChangeAdminDrawer, {
      props: {
        id: 1,
        ...props,
      },
      global: {
        stubs: {
          FlotoAnchorLink: { template: '<div><slot /><slot name="trigger" /></div>' },
          FlotoDrawerForm: {
            template:
              '<div><slot name="header" /><slot /><slot name="actions" :submit="() => {}" :hide="() => {}" /></div>',
          },
          FlotoFormItem: {
            name: 'FlotoFormItem',
            props: ['modelValue', 'label', 'rules'],
            emits: ['update:modelValue'],
            template: '<div><slot /></div>',
          },
          FlotoTechnicianPicker: {
            name: 'FlotoTechnicianPicker',
            props: ['modelValue', 'asInput', 'excludeBlockedTechnicians'],
            emits: ['update:modelValue'],
            template: '<div />',
          },
          MCheckbox: {
            name: 'MCheckbox',
            props: ['checked'],
            emits: ['update:checked'],
            template: '<div />',
          },
          MButton: {
            template: '<button @click="$emit(\'click\')"><slot /></button>',
            emits: ['click'],
          },
          MIcon: { template: '<span />' },
        },
      },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockChangeSuperAdmin.mockResolvedValue({})
    wrapper = createWrapper()
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with drawer closed', () => {
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('emits trigger event when triggerAction is called', async () => {
    await wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('closes drawer when handleDrawer is called', async () => {
    wrapper.vm.isDrawerOpen = true
    await wrapper.vm.handleDrawer()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('calls changeSuperAdmin on handleSubmit', async () => {
    await wrapper.vm.handleSubmit()
    expect(mockChangeSuperAdmin).toHaveBeenCalledWith(wrapper.vm.formData)
  })

  it('emits change event after successful submit', async () => {
    await wrapper.vm.handleSubmit()
    expect(wrapper.emitted('change')).toBeTruthy()
  })

  it('accepts id prop', () => {
    expect(wrapper.props('id')).toBe(1)
  })

  it('initializes formData with newUserId = 0 and archive = false', () => {
    expect(wrapper.vm.formData.newUserId).toBe(0)
    expect(wrapper.vm.formData.archive).toBe(false)
  })
  // BugHunt #367: the drawer stays mounted, so a previous pick leaked into the next admin change
  describe('reopening the drawer', () => {
    it('clears the chosen technician and the archive flag', () => {
      vi.useFakeTimers()
      wrapper.vm.triggerAction()
      vi.advanceTimersByTime(400)
      wrapper.vm.formData.newUserId = 42
      wrapper.vm.formData.archive = true
      wrapper.vm.isDrawerOpen = false

      wrapper.vm.triggerAction()
      vi.advanceTimersByTime(400)
      vi.useRealTimers()

      expect(wrapper.vm.formData.newUserId).toBe(0)
      expect(wrapper.vm.formData.archive).toBe(false)
      expect(wrapper.vm.isDrawerOpen).toBe(true)
    })

    it('does not submit the previous pick after a cancelled change', async () => {
      vi.useFakeTimers()
      wrapper.vm.triggerAction()
      vi.advanceTimersByTime(400)
      wrapper.vm.formData.newUserId = 42
      wrapper.vm.formData.archive = true
      wrapper.vm.isDrawerOpen = false

      wrapper.vm.triggerAction()
      vi.advanceTimersByTime(400)
      vi.useRealTimers()
      await wrapper.vm.handleSubmit()

      expect(mockChangeSuperAdmin).toHaveBeenCalledWith({ newUserId: 0, archive: false })
    })
  })

  describe('v-model bindings', () => {
    it('FlotoTechnicianPicker: update:modelValue writes formData.newUserId', async () => {
      const w = createWrapper()
      await w.findComponent({ name: 'FlotoTechnicianPicker' }).vm.$emit('update:modelValue', 42)
      expect(w.vm.formData.newUserId).toBe(42)
    })

    it('wrapping FlotoFormItem: update:modelValue writes the same formData.newUserId field', async () => {
      const w = createWrapper()
      await w.findComponent({ name: 'FlotoFormItem' }).vm.$emit('update:modelValue', 77)
      expect(w.vm.formData.newUserId).toBe(77)
    })

    it('MCheckbox: update:checked writes formData.archive', async () => {
      const w = createWrapper()
      expect(w.vm.formData.archive).toBeFalsy()
      await w.findComponent({ name: 'MCheckbox' }).vm.$emit('update:checked', true)
      expect(w.vm.formData.archive).toBe(true)
    })
  })
})
