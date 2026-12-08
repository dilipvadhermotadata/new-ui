import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/patch/helpers/options-map', () => ({
  patchCategoryOptions: () => [
    { key: 'security', text: 'Security' },
    { key: 'critical', text: 'Critical' },
  ],
}))

import PatchCategoryPicker from '@components/data-picker/patch-category-picker.vue'

describe('PatchCategoryPicker', () => {
  const wrap = (props = {}) => mount(PatchCategoryPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has searchable default true', () => {
    expect(wrap().props('searchable')).toBe(true)
  })

  it('has unassignedValue of null', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBeNull()
  })

  it('generates options from patchCategoryOptions', () => {
    const opts = wrap().vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ key: 'security', text: 'Security' })
  })
})
