import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('../folder-picker.vue', () => ({
  default: {
    name: 'FolderPicker',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div class="folder-picker-stub" />',
  },
}))

import RestoreBtn from '../restore-btn.vue'

// Local stubs that render BOTH slots so the trigger+content template branches execute
const MPopoverStub = {
  name: 'MPopover',
  emits: ['openChange'],
  template: '<div class="local-popover"><slot name="trigger" /><slot name="content" /></div>',
  methods: { hide: vi.fn() },
}
const FlotoFormStub = {
  name: 'FlotoForm',
  emits: ['submit'],
  template: '<form class="local-form" @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
}

const mountWithSlots = (options = {}) =>
  mount(RestoreBtn, {
    global: {
      stubs: {
        MPopover: MPopoverStub,
        FlotoForm: FlotoFormStub,
        FlotoFormItem: { template: '<div class="local-form-item"><slot /></div>' },
        MButton: { template: '<button class="local-btn" type="button"><slot /></button>' },
        MIcon: { template: '<i class="local-icon" />' },
      },
      ...(options.global || {}),
    },
    ...options,
  })

describe('RestoreBtn', () => {
  it('renders without errors', () => {
    const wrapper = mount(RestoreBtn)
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.find('.stub-MPopover').exists()).toBe(true)
  })

  it('renders trigger + content slot contents when MPopover slots are realized', () => {
    const wrapper = mountWithSlots()
    // Trigger button (with icon) + content form + FolderPicker are now in the DOM
    expect(wrapper.find('.local-popover').exists()).toBe(true)
    expect(wrapper.find('.local-form').exists()).toBe(true)
    expect(wrapper.find('.folder-picker-stub').exists()).toBe(true)
    expect(wrapper.find('.local-icon').exists()).toBe(true)
  })

  it('submit on the rendered FlotoForm triggers handleFormSubmit', async () => {
    const wrapper = mountWithSlots()
    await wrapper.find('.local-form').trigger('submit')
    expect(wrapper.emitted('confirm')).toBeTruthy()
  })

  it('emits "confirm" with the selected folderId on form submit', async () => {
    const wrapper = mount(RestoreBtn)
    wrapper.vm.folderId = 42
    wrapper.vm.handleFormSubmit()
    expect(wrapper.emitted('confirm')).toBeTruthy()
    expect(wrapper.emitted('confirm')[0]).toEqual([42])
  })

  it('hides the popover after submit when ref exposes hide()', () => {
    const wrapper = mount(RestoreBtn)
    const hide = vi.fn()
    wrapper.vm.mPopoverRef = { hide }
    wrapper.vm.folderId = 1
    wrapper.vm.handleFormSubmit()
    expect(hide).toHaveBeenCalled()
  })

  it('does not throw if popover ref has no hide method', () => {
    const wrapper = mount(RestoreBtn)
    wrapper.vm.mPopoverRef = {}
    wrapper.vm.folderId = 1
    expect(() => wrapper.vm.handleFormSubmit()).not.toThrow()
  })

  it('clears folderId when the popover closes', () => {
    const wrapper = mount(RestoreBtn)
    wrapper.vm.folderId = 99
    wrapper.vm.onOpenChange(false)
    expect(wrapper.vm.folderId).toBeUndefined()
  })

  it('keeps folderId when the popover opens', () => {
    const wrapper = mount(RestoreBtn)
    wrapper.vm.folderId = 99
    wrapper.vm.onOpenChange(true)
    expect(wrapper.vm.folderId).toBe(99)
  })
})
