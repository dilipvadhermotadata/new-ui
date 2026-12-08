import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

import TaskTypeForm from '../task-type-form.vue'

function mount() {
  return shallowMount(TaskTypeForm)
}

describe('TaskTypeForm component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('starts closed with an empty taskType', () => {
    const wrapper = mount()
    expect(wrapper.vm.taskType).toEqual({})
    expect(wrapper.vm.isOpen).toBe(false)
  })

  it('renders MPopover stub', () => {
    expect(mount().html()).toContain('stub-MPopover')
  })

  // Controlled-popover flow (same as status-form): openChange drives isOpen and resets the
  // form on open — before the content mounts — so no validation flash.
  describe('handleOpenChange', () => {
    it('opens and resets taskType to empty on open', () => {
      const wrapper = mount()
      wrapper.vm.taskType = { name: 'Bug Fix' }
      wrapper.vm.handleOpenChange(true)
      expect(wrapper.vm.isOpen).toBe(true)
      expect(wrapper.vm.taskType).toEqual({})
    })

    it('resets even when taskType has multiple fields', () => {
      const wrapper = mount()
      wrapper.vm.taskType = { name: 'A', priority: 'high', description: 'X' }
      wrapper.vm.handleOpenChange(true)
      expect(wrapper.vm.taskType).toEqual({})
    })

    it('does NOT clear the form when closing (visible=false)', () => {
      const wrapper = mount()
      wrapper.vm.taskType = { name: 'rr' }
      wrapper.vm.handleOpenChange(false)
      // Closing must not empty the required field on a still-visible form (that flashed).
      expect(wrapper.vm.isOpen).toBe(false)
      expect(wrapper.vm.taskType).toEqual({ name: 'rr' })
    })

    it('syncs isOpen from the popover openChange event', async () => {
      const wrapper = mount()
      wrapper.findComponent({ name: 'MPopover' }).vm.$emit('openChange', true)
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.isOpen).toBe(true)
    })
  })

  describe('hide', () => {
    it('closes the popover without clearing the form (cancel = no flash)', () => {
      const wrapper = mount()
      wrapper.vm.handleOpenChange(true)
      wrapper.vm.taskType = { name: 'rr' }
      wrapper.vm.hide()
      expect(wrapper.vm.isOpen).toBe(false)
      expect(wrapper.vm.taskType).toEqual({ name: 'rr' })
    })
  })

  describe('onSubmit', () => {
    it('emits submit with taskType data', () => {
      const wrapper = mount()
      wrapper.vm.taskType = { name: 'Feature' }
      wrapper.vm.onSubmit()
      expect(wrapper.emitted('submit')).toBeTruthy()
      expect(wrapper.emitted('submit')[0][0]).toEqual({ name: 'Feature' })
    })

    it('closes the popover after emit', () => {
      const wrapper = mount()
      wrapper.vm.handleOpenChange(true)
      wrapper.vm.taskType = { name: 'Test' }
      wrapper.vm.onSubmit()
      expect(wrapper.vm.isOpen).toBe(false)
    })

    it('does not emit until onSubmit is called', () => {
      expect(mount().emitted('submit')).toBeFalsy()
    })
  })
})
