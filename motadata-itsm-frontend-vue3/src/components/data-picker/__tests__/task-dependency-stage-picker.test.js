import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/utils/get-module-translator', async (importOriginal) => ({
  ...(await importOriginal()),
  getRootTranslator: () => (key, params) => (params ? `${key}_${params.count}` : key),
  getRootPluaralTranslator: () => (key, params) => (params ? `${key}_${params.count}` : key),
}))

import TaskDependencyStagePicker from '@components/data-picker/task-dependency-stage-picker.vue'

describe('TaskDependencyStagePicker', () => {
  it('renders without errors', () => {
    expect(mount(TaskDependencyStagePicker).exists()).toBe(true)
  })

  it('generates 15 stage options', () => {
    const w = mount(TaskDependencyStagePicker)
    expect(w.vm.$.setupState.options).toHaveLength(15)
  })

  it('first option has key 1', () => {
    const w = mount(TaskDependencyStagePicker)
    expect(w.vm.$.setupState.options[0].key).toBe(1)
  })

  it('last option has key 15', () => {
    const w = mount(TaskDependencyStagePicker)
    expect(w.vm.$.setupState.options[14].key).toBe(15)
  })
})
