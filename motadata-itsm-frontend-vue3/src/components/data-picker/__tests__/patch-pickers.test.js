import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/patch/helpers/options-map', () => ({
  patchStatusOptions: () => [
    { key: 'installed', text: 'Installed' },
    { key: 'missing', text: 'Missing' },
  ],
  patchSeverityOptions: () => [
    { key: 'critical', text: 'Critical' },
    { key: 'important', text: 'Important' },
  ],
  patchCategoryOptions: () => [
    { key: 'security', text: 'Security' },
    { key: 'feature', text: 'Feature' },
  ],
  patchSourceOptions: () => [
    { key: 'microsoft', text: 'Microsoft' },
    { key: 'linux', text: 'Linux' },
  ],
  commandStateOptions: () => [{ key: 'pending', text: 'Pending' }],
}))

import PatchStatusPicker from '@components/data-picker/patch-status-picker.vue'
import PatchSeverityPicker from '@components/data-picker/patch-severity-picker.vue'
import PatchCategoryPicker from '@components/data-picker/patch-category-picker.vue'
import PatchSourcePicker from '@components/data-picker/patch-source-picker.vue'
import PatchTypePicker from '@components/data-picker/patch-type-picker.vue'

describe('PatchStatusPicker', () => {
  it('renders and has options', () => {
    const w = mount(PatchStatusPicker)
    expect(w.exists()).toBe(true)
    expect(w.vm.$.setupState.options).toHaveLength(2)
    expect(w.vm.$.setupState.unassignedValue).toBeNull()
  })
})

describe('PatchSeverityPicker', () => {
  it('renders and has options', () => {
    const w = mount(PatchSeverityPicker)
    expect(w.exists()).toBe(true)
    expect(w.vm.$.setupState.options).toHaveLength(2)
    expect(w.vm.$.setupState.unassignedValue).toBeNull()
  })
})

describe('PatchCategoryPicker', () => {
  it('renders and has options', () => {
    const w = mount(PatchCategoryPicker)
    expect(w.exists()).toBe(true)
    expect(w.vm.$.setupState.options).toHaveLength(2)
    expect(w.vm.$.setupState.unassignedValue).toBeNull()
  })
})

describe('PatchSourcePicker', () => {
  it('renders and has options', () => {
    const w = mount(PatchSourcePicker)
    expect(w.exists()).toBe(true)
    expect(w.vm.$.setupState.options).toHaveLength(2)
    expect(w.vm.$.setupState.unassignedValue).toBeNull()
  })
})

describe('PatchTypePicker', () => {
  it('renders and has 2 options', () => {
    const w = mount(PatchTypePicker)
    expect(w.exists()).toBe(true)
    const options = w.vm.$.setupState.options
    expect(options).toHaveLength(2)
    expect(options.map((o) => o.key)).toEqual(['os_patch', 'third_party'])
  })
})
