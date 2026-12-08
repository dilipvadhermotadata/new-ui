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

vi.mock('@/data/asset', () => ({
  transformAssetComponent: vi.fn((d) => d),
}))

vi.mock('@/modules/asset/helpers/asset-custom-fields', () => ({
  customFieldAttributesTypePrefix: vi.fn(() => 'asset'),
  customFieldAttributesModuleName: vi.fn(() => 'asset'),
}))

vi.mock('../../components/history/../../asset-api', () => ({
  getAssetChangeLogComponentDataApi: vi.fn().mockResolvedValue({ componentJson: '{}' }),
}))

vi.mock('@/state/form/formStore', () => ({
  useFormStore: () => ({
    assetForm: { fields: [] },
  }),
}))

vi.mock('../../components/propery-component-list/property-component-list-item.vue', () => ({
  default: { name: 'PropertyComponentItem', template: '<div />' },
}))

vi.mock('../../components/history/../../helpers/asset', () => ({
  propertyComponentFieldMap: vi.fn(() => ({})),
}))

import ViewChangeLog from '../../components/history/view-change-log.vue'

describe('ViewChangeLog', () => {
  const defaultProps = {
    moduleName: 'asset_hardware',
    type: 'hardware',
    componentId: 1,
    componentDetailsId: 100,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(ViewChangeLog, {
      props: { ...defaultProps, ...overrides },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$options.name).toBe('ViewChangeLog')
  })

  it('accepts required props', () => {
    const wrapper = wrap()
    expect(wrapper.props('moduleName')).toBe('asset_hardware')
    expect(wrapper.props('type')).toBe('hardware')
    expect(wrapper.props('componentId')).toBe(1)
    expect(wrapper.props('componentDetailsId')).toBe(100)
  })

  it('defaults actionType to undefined', () => {
    const wrapper = wrap()
    expect(wrapper.props('actionType')).toBeUndefined()
  })

  it('does not render PropertyComponentItem when details is null', () => {
    const wrapper = wrap()
    const item = wrapper.findComponent({ name: 'PropertyComponentItem' })
    expect(item.exists()).toBe(false)
  })
})
