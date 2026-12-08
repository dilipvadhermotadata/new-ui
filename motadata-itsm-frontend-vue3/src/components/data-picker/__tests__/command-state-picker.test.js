import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/patch/helpers/options-map', () => ({
  commandStateOptions: () => [
    { key: 'pending', text: 'Pending' },
    { key: 'completed', text: 'Completed' },
    { key: 'failed', text: 'Failed' },
  ],
}))

import CommandStatePicker from '@components/data-picker/command-state-picker.vue'

describe('CommandStatePicker', () => {
  const wrap = () => mount(CommandStatePicker)

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('generates options from commandStateOptions', () => {
    expect(wrap().vm.$.setupState.options).toHaveLength(3)
  })

  it('has unassignedValue as null', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBeNull()
  })

  it('options contain pending key', () => {
    const keys = wrap().vm.$.setupState.options.map((o) => o.key)
    expect(keys).toContain('pending')
  })

  it('options contain completed key', () => {
    const keys = wrap().vm.$.setupState.options.map((o) => o.key)
    expect(keys).toContain('completed')
  })

  it('options contain failed key', () => {
    const keys = wrap().vm.$.setupState.options.map((o) => o.key)
    expect(keys).toContain('failed')
  })

  it('options texts are correct', () => {
    const texts = wrap().vm.$.setupState.options.map((o) => o.text)
    expect(texts).toEqual(['Pending', 'Completed', 'Failed'])
  })
})
