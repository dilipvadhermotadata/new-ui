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

vi.mock('@/components/item-selection-list/software-license-list.vue', () => ({
  default: { name: 'SoftwareLicenseSelectionList', template: '<div />' },
}))

import SoftwareLicenseTab from '../../components/software-license-tab.vue'

describe('SoftwareLicenseTab', () => {
  const defaultProps = {
    resourceId: 1,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(SoftwareLicenseTab, {
      props: { ...defaultProps, ...overrides },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders SoftwareLicenseSelectionList', () => {
    const wrapper = wrap()
    const list = wrapper.findComponent({ name: 'SoftwareLicenseSelectionList' })
    expect(list.exists()).toBe(true)
  })

  it('accepts resourceId prop', () => {
    const wrapper = wrap()
    expect(wrapper.props('resourceId')).toBe(1)
  })

  it('defaults disabled to false', () => {
    const wrapper = wrap()
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('passes software-asset-id to SoftwareLicenseSelectionList', () => {
    const wrapper = wrap()
    const list = wrapper.findComponent({ name: 'SoftwareLicenseSelectionList' })
    expect(list.attributes('software-asset-id')).toBe('1')
  })

  it('passes disabled as true to SoftwareLicenseSelectionList', () => {
    const wrapper = wrap()
    const list = wrapper.findComponent({ name: 'SoftwareLicenseSelectionList' })
    expect(list.attributes('disabled')).toBeDefined()
  })
})
