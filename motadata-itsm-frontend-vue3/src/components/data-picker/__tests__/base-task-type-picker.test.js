import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockTaskTypeOptions = {
  value: [
    { key: 1, text: 'Implementation', systemName: 'Implementation' },
    { key: 2, text: 'Review', systemName: 'Review' },
    { key: 3, text: 'Approval', systemName: 'Approval' },
  ],
}

const mockInitTaskType = vi.fn()

vi.mock('@/state/task', () => ({
  useTaskComputed: vi.fn(() => ({
    taskTypeOptions: mockTaskTypeOptions,
  })),
  useTaskMethods: vi.fn(() => ({
    initTaskType: mockInitTaskType,
  })),
}))

import TaskTypePicker from '../_base-task-type-picker.vue'

describe('FlotoTaskTypePicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const factory = (props = {}, attrs = {}) =>
    shallowMount(TaskTypePicker, {
      props,
      attrs,
      global: {
        stubs: {
          FlotoDropdownPicker: {
            name: 'FlotoDropdownPicker',
            template: '<div class="stub-FlotoDropdownPicker"><slot /></div>',
            props: ['options', 'searchable', 'multiple', 'mandatory', 'modelValue'],
          },
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = factory()
    expect(wrapper.props('modelValue')).toBeUndefined()
    expect(wrapper.props('searchable')).toBe(true)
    expect(wrapper.props('excludedTypes')).toEqual([])
    expect(wrapper.props('mandatory')).toBe(false)
    expect(wrapper.props('multiple')).toBe(false)
  })

  it('passes options from store to FlotoDropdownPicker', () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('options')).toHaveLength(3)
    expect(picker.props('options')[0].text).toBe('Implementation')
  })

  it('filters options based on excludedTypes by systemName', () => {
    const wrapper = factory({ excludedTypes: ['review'] })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const options = picker.props('options')
    expect(options).toHaveLength(2)
    expect(options.map((o) => o.systemName)).not.toContain('Review')
  })

  it('handleUpdate emits update:model-value', async () => {
    const wrapper = factory()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    await picker.vm.$emit('update:model-value', 2)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:model-value')).toBeTruthy()
    expect(wrapper.emitted('update:model-value')[0]).toEqual([2])
  })

  it('setDefaultValue emits default when mandatory and no value', async () => {
    const wrapper = factory({ mandatory: true })
    await wrapper.vm.$nextTick()
    // On mount, setDefaultValue should find 'Implementation' and emit
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0]).toEqual([1])
    expect(wrapper.emitted('set-default-value')).toBeTruthy()
    expect(wrapper.emitted('set-default-value')[0]).toEqual([1])
  })

  it('setDefaultValue does not emit when value already set', async () => {
    const wrapper = factory({ mandatory: true, modelValue: 2 })
    await wrapper.vm.$nextTick()
    // Should not emit because modelValue is already set
    expect(wrapper.emitted('set-default-value')).toBeFalsy()
  })

  it('passes searchable prop to FlotoDropdownPicker', () => {
    const wrapper = factory({ searchable: false })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('searchable')).toBe(false)
  })

  it('self-heals: warms task types on mount when options are empty (cold load)', () => {
    mockTaskTypeOptions.value = []
    factory()
    expect(mockInitTaskType).toHaveBeenCalledTimes(1)
  })

  it('self-heals: does not warm when task types are already loaded', () => {
    mockTaskTypeOptions.value = [{ key: 1, text: 'Implementation', systemName: 'Implementation' }]
    factory()
    expect(mockInitTaskType).not.toHaveBeenCalled()
  })
})
