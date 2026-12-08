import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/computer/helpers/options-map', () => ({
  osPlatformOptions: () => [
    { key: 'windows', text: 'Windows' },
    { key: 'linux', text: 'Linux' },
    { key: 'macos', text: 'macOS' },
  ],
}))

import OsPlatformPicker from '@components/data-picker/osplatform-picker.vue'

describe('OsPlatformPicker', () => {
  const wrap = () => mount(OsPlatformPicker)

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('generates options from osPlatformOptions', () => {
    expect(wrap().vm.$.setupState.options).toHaveLength(3)
  })

  it('has unassignedValue as null', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBeNull()
  })

  it('options contain windows key', () => {
    const keys = wrap().vm.$.setupState.options.map((o) => o.key)
    expect(keys).toContain('windows')
  })

  it('options contain linux key', () => {
    const keys = wrap().vm.$.setupState.options.map((o) => o.key)
    expect(keys).toContain('linux')
  })

  it('options contain macos key', () => {
    const keys = wrap().vm.$.setupState.options.map((o) => o.key)
    expect(keys).toContain('macos')
  })

  it('options texts match platform names', () => {
    const texts = wrap().vm.$.setupState.options.map((o) => o.text)
    expect(texts).toContain('Windows')
    expect(texts).toContain('Linux')
  })
})
