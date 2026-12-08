import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/remote-deployment/helpers/options-map', () => ({
  configurationTypeOptions: () => [
    { key: 'install', text: 'Install' },
    { key: 'uninstall', text: 'Uninstall' },
  ],
}))

import DeployActionPicker from '@components/data-picker/deploy-action-picker.vue'

describe('DeployActionPicker', () => {
  const wrap = () => mount(DeployActionPicker)

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('generates options from configurationTypeOptions', () => {
    expect(wrap().vm.$.setupState.options).toHaveLength(2)
  })

  it('has unassignedValue as null', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBeNull()
  })

  it('options contain install key', () => {
    const keys = wrap().vm.$.setupState.options.map((o) => o.key)
    expect(keys).toContain('install')
  })

  it('options contain uninstall key', () => {
    const keys = wrap().vm.$.setupState.options.map((o) => o.key)
    expect(keys).toContain('uninstall')
  })

  it('options is an array type', () => {
    expect(Array.isArray(wrap().vm.$.setupState.options)).toBe(true)
  })
})
