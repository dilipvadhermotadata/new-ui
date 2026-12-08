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

vi.mock('../../asset-api', () => ({
  getSnmpPropertyValueApi: vi.fn().mockResolvedValue({ items: [] }),
}))

import ScalarPropertyValueTab from '../../components/snmp-custom-property/scalar-property-value-tab.vue'

describe('ScalarPropertyValueTab', () => {
  const defaultProps = {
    resourceId: 1,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(ScalarPropertyValueTab, {
      props: { ...defaultProps, ...overrides },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$options.name).toBe('ScalarPropertyValueTab')
  })

  it('accepts resourceId prop', () => {
    const wrapper = wrap()
    expect(wrapper.props('resourceId')).toBe(1)
  })

  it('initializes items as empty array', () => {
    const wrapper = wrap()
    expect(wrapper.vm.items).toEqual([])
  })

  it('has getValueDetails method', () => {
    const wrapper = wrap()
    expect(typeof wrapper.vm.getValueDetails).toBe('function')
  })
})
