import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

import EnumDropdownPicker from '../../components/propery-component-list/enum-dropdown-picker.vue'

describe('EnumDropdownPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(EnumDropdownPicker, {
      props: { ...overrides },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$options.name).toBe('EnumDropdownPicker')
  })

  it('renders FlotoDropdownPicker', () => {
    const wrapper = wrap()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.exists()).toBe(true)
  })

  it('defaults unassignedValue to null', () => {
    const wrapper = wrap()
    expect(wrapper.props('unassignedValue')).toBeNull()
  })

  it('accepts unassignedValue prop', () => {
    const wrapper = wrap({ unassignedValue: 'none' })
    expect(wrapper.props('unassignedValue')).toBe('none')
  })

  it('passes unassignedValue to FlotoDropdownPicker', () => {
    const wrapper = wrap({ unassignedValue: 'test' })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.attributes('unassigned-value')).toBe('test')
  })
})
