import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('../project-source-options.js', () => ({
  ProjectSourceOptions: () => [
    { key: 'internal', text: 'Internal' },
    { key: 'external', text: 'External' },
  ],
}))

import ProjectSourcePicker from '@components/data-picker/project-source-picker.vue'

describe('ProjectSourcePicker', () => {
  it('renders and has options', () => {
    const w = mount(ProjectSourcePicker)
    expect(w.exists()).toBe(true)
    expect(w.vm.$.setupState.options).toHaveLength(2)
    expect(w.vm.$.setupState.unassignedValue).toBeNull()
  })

  it('options contain internal key', () => {
    const w = mount(ProjectSourcePicker)
    const keys = w.vm.$.setupState.options.map((o) => o.key)
    expect(keys).toContain('internal')
  })

  it('options contain external key', () => {
    const w = mount(ProjectSourcePicker)
    const keys = w.vm.$.setupState.options.map((o) => o.key)
    expect(keys).toContain('external')
  })

  it('first option text is Internal', () => {
    const w = mount(ProjectSourcePicker)
    expect(w.vm.$.setupState.options[0].text).toBe('Internal')
  })

  it('unassignedValue is null by default', () => {
    const w = mount(ProjectSourcePicker)
    expect(w.vm.$.setupState.unassignedValue).toBeNull()
  })
})
