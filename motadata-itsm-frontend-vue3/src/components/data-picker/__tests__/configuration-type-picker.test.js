import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/remote-deployment/helpers/options-map', () => ({
  configurationTypeOptions: () => [
    { key: 'install', text: 'Install' },
    { key: 'uninstall', text: 'Uninstall' },
  ],
}))

import ConfigurationTypePicker from '@components/data-picker/configuration-type-picker.vue'

describe('ConfigurationTypePicker', () => {
  it('renders and has options', () => {
    const w = mount(ConfigurationTypePicker)
    expect(w.exists()).toBe(true)
    expect(w.vm.$.setupState.options).toHaveLength(2)
    expect(w.vm.$.setupState.unassignedValue).toBeNull()
  })

  it('options contain install key', () => {
    const w = mount(ConfigurationTypePicker)
    const keys = w.vm.$.setupState.options.map((o) => o.key)
    expect(keys).toContain('install')
  })

  it('options contain uninstall key', () => {
    const w = mount(ConfigurationTypePicker)
    const keys = w.vm.$.setupState.options.map((o) => o.key)
    expect(keys).toContain('uninstall')
  })

  it('options is an array', () => {
    const w = mount(ConfigurationTypePicker)
    expect(Array.isArray(w.vm.$.setupState.options)).toBe(true)
  })

  it('first option text is Install', () => {
    const w = mount(ConfigurationTypePicker)
    expect(w.vm.$.setupState.options[0].text).toBe('Install')
  })
})
