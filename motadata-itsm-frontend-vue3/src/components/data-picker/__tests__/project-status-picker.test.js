import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@modules/project/helpers/status', () => ({
  default: () => [
    { key: 'active', text: 'Active' },
    { key: 'on_hold', text: 'On Hold' },
    { key: 'completed', text: 'Completed' },
  ],
}))

import ProjectStatusPicker from '@components/data-picker/project-status-picker.vue'

describe('ProjectStatusPicker', () => {
  const wrap = () => mount(ProjectStatusPicker)

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('loads options from project status helper', () => {
    expect(wrap().vm.$.setupState.options).toHaveLength(3)
  })

  it('has unassignedValue as null', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBeNull()
  })

  it('options contain active key', () => {
    const keys = wrap().vm.$.setupState.options.map((o) => o.key)
    expect(keys).toContain('active')
  })

  it('options contain on_hold key', () => {
    const keys = wrap().vm.$.setupState.options.map((o) => o.key)
    expect(keys).toContain('on_hold')
  })

  it('options contain completed key', () => {
    const keys = wrap().vm.$.setupState.options.map((o) => o.key)
    expect(keys).toContain('completed')
  })

  it('options texts match expected values', () => {
    const texts = wrap().vm.$.setupState.options.map((o) => o.text)
    expect(texts).toContain('Active')
    expect(texts).toContain('On Hold')
    expect(texts).toContain('Completed')
  })
})
