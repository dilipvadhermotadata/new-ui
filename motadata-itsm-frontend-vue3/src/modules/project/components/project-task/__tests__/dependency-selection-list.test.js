import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import DependencySelectionList from '../dependency-selection-list.vue'

const baseTasks = [
  { taskId: 1, name: 'T-001', subject: 'Task One' },
  { taskId: 2, name: 'T-002', subject: 'Task Two' },
  { taskId: 3, name: 'T-003', subject: 'Task Three' },
]

describe('DependencySelectionList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(DependencySelectionList, {
      props: { modelValue: [], tasks: baseTasks },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders all tasks as checkboxes', () => {
    const wrapper = shallowMount(DependencySelectionList, {
      props: { modelValue: [], tasks: baseTasks },
    })
    const checkboxes = wrapper.findAll('input[type="checkbox"]')
    expect(checkboxes).toHaveLength(3)
  })

  it('renders search input', () => {
    const wrapper = shallowMount(DependencySelectionList, {
      props: { modelValue: [], tasks: baseTasks },
    })
    expect(wrapper.findComponent({ name: 'MInput' }).exists()).toBe(true)
  })

  it('shows empty message when no tasks', () => {
    const wrapper = shallowMount(DependencySelectionList, {
      props: { modelValue: [], tasks: [] },
    })
    expect(wrapper.text()).toContain('No related tasks')
  })

  it('checks selected items based on modelValue', () => {
    const wrapper = shallowMount(DependencySelectionList, {
      props: { modelValue: [1, 2], tasks: baseTasks },
    })
    const checkboxes = wrapper.findAll('input[type="checkbox"]')
    expect(checkboxes[0].element.checked).toBe(true)
    expect(checkboxes[1].element.checked).toBe(true)
    expect(checkboxes[2].element.checked).toBe(false)
  })

  it('emits update:modelValue when checkbox toggled', async () => {
    const wrapper = shallowMount(DependencySelectionList, {
      props: { modelValue: [], tasks: baseTasks },
    })
    const checkboxes = wrapper.findAll('input[type="checkbox"]')
    await checkboxes[0].setValue(true)
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toContain(1)
  })

  it('displays task name and subject in labels', () => {
    const wrapper = shallowMount(DependencySelectionList, {
      props: { modelValue: [], tasks: baseTasks },
    })
    expect(wrapper.text()).toContain('T-001')
    expect(wrapper.text()).toContain('Task One')
  })

  it('uses default props', () => {
    const wrapper = shallowMount(DependencySelectionList)
    expect(wrapper.exists()).toBe(true)
  })

  it('filters tasks by search term (case-insensitive substring on name)', async () => {
    const wrapper = shallowMount(DependencySelectionList, {
      props: { modelValue: [], tasks: baseTasks },
    })
    const input = wrapper.findComponent({ name: 'MInput' })
    input.vm.$emit('update:value', 'T-001')
    await wrapper.vm.$nextTick()
    const checkboxes = wrapper.findAll('input[type="checkbox"]')
    expect(checkboxes).toHaveLength(1)
  })

  it('filters tasks by subject substring', async () => {
    const wrapper = shallowMount(DependencySelectionList, {
      props: { modelValue: [], tasks: baseTasks },
    })
    const input = wrapper.findComponent({ name: 'MInput' })
    input.vm.$emit('update:value', 'Three')
    await wrapper.vm.$nextTick()
    const checkboxes = wrapper.findAll('input[type="checkbox"]')
    expect(checkboxes).toHaveLength(1)
  })

  it('shows "No related tasks" when search yields no match', async () => {
    const wrapper = shallowMount(DependencySelectionList, {
      props: { modelValue: [], tasks: baseTasks },
    })
    const input = wrapper.findComponent({ name: 'MInput' })
    input.vm.$emit('update:value', 'zzz-no-match')
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('No related tasks')
  })

  it('emits update:modelValue without the id when checkbox unchecked', async () => {
    const wrapper = shallowMount(DependencySelectionList, {
      props: { modelValue: [1, 2], tasks: baseTasks },
    })
    const checkboxes = wrapper.findAll('input[type="checkbox"]')
    await checkboxes[0].setValue(false)
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const last = emitted[emitted.length - 1][0]
    expect(last).not.toContain(1)
    expect(last).toContain(2)
  })

  it('updates internalSelected when modelValue prop changes', async () => {
    const wrapper = shallowMount(DependencySelectionList, {
      props: { modelValue: [1], tasks: baseTasks },
    })
    await wrapper.setProps({ modelValue: [2, 3] })
    const checkboxes = wrapper.findAll('input[type="checkbox"]')
    expect(checkboxes[0].element.checked).toBe(false)
    expect(checkboxes[1].element.checked).toBe(true)
    expect(checkboxes[2].element.checked).toBe(true)
  })

  it('prunes selections when tasks list changes and emits update', async () => {
    const wrapper = shallowMount(DependencySelectionList, {
      props: { modelValue: [1, 2, 3], tasks: baseTasks },
    })
    await wrapper.setProps({ tasks: [{ taskId: 1, name: 'T-001', subject: 'Task One' }] })
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const last = emitted[emitted.length - 1][0]
    expect(last).toEqual([1])
  })

  it('handles null modelValue prop without crashing', () => {
    const wrapper = shallowMount(DependencySelectionList, {
      props: { modelValue: null, tasks: baseTasks },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('handles null tasks list when filtering', async () => {
    const wrapper = shallowMount(DependencySelectionList, {
      props: { modelValue: [], tasks: null },
    })
    const input = wrapper.findComponent({ name: 'MInput' })
    input.vm.$emit('update:value', 'foo')
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('No related tasks')
  })
})
