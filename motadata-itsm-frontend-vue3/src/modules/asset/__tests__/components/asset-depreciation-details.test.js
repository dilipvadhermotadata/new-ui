import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({
    formatCurrency: vi.fn((val, currencyId) => `$${val}@${currencyId}`),
  }),
}))

vi.mock('@/utils/date', () => ({
  formatDateTime: vi.fn((val) => (val ? `formatted-${val}` : null)),
}))

import AssetDepreciationDetails from '../../components/financial/asset-depreciation-details.vue'

describe('AssetDepreciationDetails', () => {
  const defaultProps = {
    assetDepreciationInfo: {
      purchaseCost: 1000,
      acquitionTime: 123456,
      depreciationMethod: 'straight_line',
      usefulLife: 5,
      salvageValueType: 'percentage',
      salvagePercentage: 10,
      salvageAmount: 100,
      currencyId: 1,
    },
    costInfo: { purchaseAmount: 500, currencyId: 1 },
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(AssetDepreciationDetails, { props: { ...defaultProps, ...overrides } })

  // Global stubs in setup.js swallow slots; render-through stubs expose field text.
  const wrapWithSlotRender = (overrides = {}) =>
    mount(AssetDepreciationDetails, {
      props: { ...defaultProps, ...overrides },
      global: {
        stubs: {
          MRow: { template: '<div class="row"><slot /></div>' },
          MCol: { template: '<div class="col"><slot /></div>' },
          FlotoFormItemReadOnly: {
            name: 'FlotoFormItemReadOnly',
            template: '<div class="field"><slot /></div>',
          },
        },
      },
    })

  // Purchase Cost is the first read-only field in the box.
  const purchaseCostFieldText = (overrides = {}) =>
    wrapWithSlotRender(overrides).find('.field').text()

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(AssetDepreciationDetails.name).toBe('AssetDepreciationDetails')
  })

  it('renders FlotoFormItemReadOnly components', () => {
    const wrapper = wrapWithSlotRender()
    const items = wrapper.findAllComponents({ name: 'FlotoFormItemReadOnly' })
    expect(items.length).toBeGreaterThanOrEqual(5)
  })

  it('defaults markBgColor to true', () => {
    const wrapper = wrap()
    expect(wrapper.props('markBgColor')).toBe(true)
  })

  it('defaults assetDepreciationInfo to empty object', () => {
    const wrapper = shallowMount(AssetDepreciationDetails)
    expect(wrapper.props('assetDepreciationInfo')).toEqual({})
  })

  it('defaults costInfo to empty object', () => {
    const wrapper = shallowMount(AssetDepreciationDetails)
    expect(wrapper.props('costInfo')).toEqual({})
  })

  it('applies bg-gradient class when markBgColor is true', () => {
    const wrapper = wrap({ markBgColor: true })
    expect(wrapper.find('.bg-gradient').exists()).toBe(true)
  })

  it('does not apply bg-gradient class when markBgColor is false', () => {
    const wrapper = wrap({ markBgColor: false })
    expect(wrapper.find('.bg-gradient').exists()).toBe(false)
  })

  it('renders depreciation method label', () => {
    const wrapper = wrapWithSlotRender()
    expect(wrapper.text()).toContain('straight_line')
  })

  describe('purchase cost display', () => {
    it('prefers live costInfo.purchaseAmount over the stale depreciation snapshot', () => {
      const text = purchaseCostFieldText({
        costInfo: { purchaseAmount: 500, currencyId: 1 },
        assetDepreciationInfo: { purchaseCost: 1000, currencyId: 1 },
      })
      expect(text).toContain('$500')
      expect(text).not.toContain('$1000')
    })

    it('does not render the deleted purchase cost snapshot when current purchase amount is 0', () => {
      const text = purchaseCostFieldText({
        costInfo: { purchaseAmount: 0, currencyId: 1 },
        assetDepreciationInfo: { purchaseCost: 1000, currencyId: 1 },
      })
      expect(text).not.toContain('$1000')
      expect(text).not.toContain('$0')
      expect(text).toContain('---')
    })

    it('falls back to the depreciation snapshot when costInfo is not loaded', () => {
      const text = purchaseCostFieldText({
        costInfo: {},
        assetDepreciationInfo: { purchaseCost: 1000, currencyId: 1 },
      })
      expect(text).toContain('$1000')
    })

    it('does not fall back to the snapshot when the live purchase amount is null', () => {
      const text = purchaseCostFieldText({
        costInfo: { purchaseAmount: null, currencyId: 1 },
        assetDepreciationInfo: { purchaseCost: 1000, currencyId: 1 },
      })
      expect(text).not.toContain('$1000')
      expect(text).toContain('---')
    })

    it('formats the live amount with the live currency, not the snapshot currency', () => {
      const text = purchaseCostFieldText({
        costInfo: { purchaseAmount: 500, currencyId: 2 },
        assetDepreciationInfo: { purchaseCost: 1000, currencyId: 1 },
      })
      expect(text).toContain('$500@2')
    })

    it('renders --- when no purchase cost data is available at all', () => {
      const text = purchaseCostFieldText({
        costInfo: {},
        assetDepreciationInfo: {},
      })
      expect(text).toContain('---')
    })
  })
})
