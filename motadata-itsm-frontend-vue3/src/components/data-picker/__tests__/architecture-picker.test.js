import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/computer/helpers/options-map', () => ({
  architectureOptions: () => [
    { key: '32bit', text: '32-bit' },
    { key: '64bit', text: '64-bit' },
    { key: 'arm', text: 'ARM' },
  ],
}))

import ArchitecturePicker from '@components/data-picker/architecture-picker.vue'

describe('ArchitecturePicker', () => {
  const wrap = (props = {}) =>
    mount(ArchitecturePicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('generates all options when no hiddenOptions', () => {
    const w = wrap()
    expect(w.vm.$.setupState.options).toHaveLength(3)
  })

  it('filters out hiddenOptions', () => {
    const w = wrap({ hiddenOptions: ['arm'] })
    const options = w.vm.$.setupState.options
    expect(options).toHaveLength(2)
    expect(options.find((o) => o.key === 'arm')).toBeUndefined()
  })

  it('has unassignedValue as null', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBeNull()
  })
})
