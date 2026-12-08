import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import Option from '../option.vue'

const checkDuplicate = vi.fn(() => false)

const mountComponent = (props = {}) =>
  shallowMount(Option, {
    props: {
      modelValue: 'Alpha',
      checkDuplicate,
      ...props,
    },
  })

describe('Option', () => {
  beforeEach(() => { vi.clearAllMocks(); checkDuplicate.mockReturnValue(false) })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('initializes innerValue from modelValue', () => {
    const wrapper = mountComponent({ modelValue: 'Beta' })
    expect(wrapper.vm.$.setupState.innerValue).toBe('Beta')
  })

  it('starts in non-editing mode', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.editing).toBe(false)
  })

  it('edit() sets editing to true', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.edit()
    expect(wrapper.vm.$.setupState.editing).toBe(true)
  })

  it('cancelEdit() sets editing to false and restores value in non-addMode', () => {
    const wrapper = mountComponent({ modelValue: 'Alpha' })
    wrapper.vm.$.setupState.edit()
    wrapper.vm.$.setupState.innerValue = 'Modified'
    wrapper.vm.$.setupState.cancelEdit()
    expect(wrapper.vm.$.setupState.editing).toBe(false)
    expect(wrapper.vm.$.setupState.innerValue).toBe('Alpha')
  })

  it('cancelEdit() emits cancel in addMode', () => {
    const wrapper = mountComponent({ addMode: true })
    wrapper.vm.$.setupState.cancelEdit()
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('remove() emits remove event', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.remove()
    expect(wrapper.emitted('remove')).toBeTruthy()
  })

  it('update() emits update:modelValue when no duplicate', () => {
    checkDuplicate.mockReturnValue(false)
    const wrapper = mountComponent({ modelValue: 'Alpha' })
    wrapper.vm.$.setupState.edit()
    wrapper.vm.$.setupState.innerValue = 'NewValue'
    wrapper.vm.$.setupState.update()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toBe('NewValue')
    expect(wrapper.vm.$.setupState.editing).toBe(false)
  })

  it('addMode triggers edit on mount', () => {
    const wrapper = mountComponent({ addMode: true, modelValue: undefined })
    expect(wrapper.vm.$.setupState.editing).toBe(true)
  })

  it('isDragging=true sets editing to false via watcher', async () => {
    const wrapper = mountComponent({ modelValue: 'Alpha', isDragging: false })
    wrapper.vm.$.setupState.edit()
    await wrapper.setProps({ isDragging: true })
    expect(wrapper.vm.$.setupState.editing).toBe(false)
  })

  it('modelValue watcher updates innerValue', async () => {
    const wrapper = mountComponent({ modelValue: 'Alpha' })
    await wrapper.setProps({ modelValue: 'Updated' })
    expect(wrapper.vm.$.setupState.innerValue).toBe('Updated')
  })

  it('currentValue computed getter returns innerValue', () => {
    const wrapper = mountComponent({ modelValue: 'Test' })
    expect(wrapper.vm.$.setupState.currentValue).toBe('Test')
  })

  it('currentValue computed setter updates innerValue', () => {
    const wrapper = mountComponent({ modelValue: 'Test' })
    wrapper.vm.$.setupState.currentValue = 'Changed'
    expect(wrapper.vm.$.setupState.innerValue).toBe('Changed')
  })
})
