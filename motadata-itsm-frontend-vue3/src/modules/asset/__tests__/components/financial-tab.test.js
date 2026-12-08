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

vi.mock('@/constants', () => ({
  default: { ASSET_CONSUMABLE: 'asset_consumable' },
}))

vi.mock('../../components/financial/depreciation-details-tab.vue', () => ({
  default: {
    name: 'DepreciationDetailsTab',
    props: ['disabled', 'resourceId', 'resource', 'moduleName', 'costInfo', 'tableOnly'],
    template: '<div />',
  },
}))

vi.mock('../../components/financial/asset-depreciation-drawer.vue', () => ({
  default: { name: 'AssetDepreciationDrawer', template: '<div><slot /></div>' },
}))

vi.mock('../../components/financial/cost-form.vue', () => ({
  default: { name: 'CostForm', props: ['formData', 'resource'], template: '<div />' },
}))

const mockGetCostInfo = vi.fn()
const mockGetDeprInfo = vi.fn()
const mockDeprTable = vi.fn()
const mockSearchCost = vi.fn().mockResolvedValue([])
const mockDeleteCost = vi.fn().mockResolvedValue({})
const mockUpdateCost = vi.fn().mockResolvedValue({})
const mockCreateCost = vi.fn().mockResolvedValue({})

vi.mock('../../asset-api', () => ({
  getAssetDepreciationCostInfoApi: (...a) => mockGetCostInfo(...a),
  getAssetDepreciationInfoApi: (...a) => mockGetDeprInfo(...a),
  assetDepreciationTableApi: (...a) => mockDeprTable(...a),
  searchFinancialCostApi: (...a) => mockSearchCost(...a),
  deleteFinancialCostApi: (...a) => mockDeleteCost(...a),
  updateFinancialCostApi: (...a) => mockUpdateCost(...a),
  createFinancialCostApi: (...a) => mockCreateCost(...a),
}))

import FinancialTab from '../../components/financial/financial-tab.vue'

describe('FinancialTab', () => {
  const defaultProps = {
    resourceId: 10,
    resource: { id: 10, name: 'TestAsset', archived: false },
    moduleName: 'asset_hardware',
    disabled: false,
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockGetCostInfo.mockResolvedValue({
      totalAmount: 300,
      purchaseAmount: 200,
      operationalAmount: 50,
      repairAmount: 50,
      bookValue: 150,
    })
    mockGetDeprInfo.mockResolvedValue({ depreciationMethod: 'straight_line', usefulLife: 48 })
    mockDeprTable.mockResolvedValue([
      { depreciationDate: 'Jan 2026', bookValue: 200 },
      { depreciationDate: 'Feb 2026', bookValue: 180 },
    ])
    mockSearchCost.mockResolvedValue([])
  })

  const wrap = (overrides = {}) =>
    shallowMount(FinancialTab, { props: { ...defaultProps, ...overrides } })

  const state = (wrapper) => wrapper.vm.$.setupState

  it('has correct component name', () => {
    expect(FinancialTab.name).toBe('FinancialTab')
  })

  it('fetches cost info, depreciation info and the schedule on mount', () => {
    wrap()
    expect(mockGetCostInfo).toHaveBeenCalledWith('asset_hardware', 10, { archived: false })
    expect(mockGetDeprInfo).toHaveBeenCalledWith('asset_hardware', 10, { archived: false })
    expect(mockDeprTable).toHaveBeenCalledWith('asset_hardware', 10, {
      scheduleType: 'month',
      archived: false,
    })
  })

  it('skips depreciation calls for consumables', () => {
    wrap({ moduleName: 'asset_consumable' })
    expect(mockGetCostInfo).toHaveBeenCalled()
    expect(mockGetDeprInfo).not.toHaveBeenCalled()
    expect(mockDeprTable).not.toHaveBeenCalled()
  })

  it('drops book value and depreciation KPIs for consumables', async () => {
    const wrapper = wrap({ moduleName: 'asset_consumable' })
    await vi.waitFor(() => expect(state(wrapper).loading).toBe(false))
    expect(state(wrapper).heroMetrics).toHaveLength(2)
  })

  it('derives the depreciation percentage from book value against purchase cost', async () => {
    const wrapper = wrap()
    await vi.waitFor(() => expect(state(wrapper).loading).toBe(false))
    // 1 - 150/200 = 25%
    expect(state(wrapper).heroMetrics[3].value).toBe('25%')
  })

  it('shows --- for depreciation when there is no purchase cost', async () => {
    mockGetCostInfo.mockResolvedValue({ totalAmount: 0, purchaseAmount: 0, bookValue: 0 })
    const wrapper = wrap()
    await vi.waitFor(() => expect(state(wrapper).loading).toBe(false))
    expect(state(wrapper).heroMetrics[3].value).toBe('---')
  })

  it('scales breakdown bars against the largest factor', async () => {
    const wrapper = wrap()
    await vi.waitFor(() => expect(state(wrapper).loading).toBe(false))
    const percents = state(wrapper).costBreakdown.map((f) => f.percent)
    expect(percents[0]).toBe(100) // purchase 200 is the max
    expect(percents[1]).toBe(25) // operation 50
    expect(percents[5]).toBe(0) // others absent
  })

  it('builds chart points from the depreciation schedule', async () => {
    const wrapper = wrap()
    await vi.waitFor(() => expect(state(wrapper).chartPoints.length).toBe(2))
    expect(state(wrapper).chartPoints[0]).toEqual({ label: 'Jan 26', value: 200 })
  })

  it('ignores schedule rows without a book value', async () => {
    mockDeprTable.mockResolvedValue([{ depreciationDate: 'Jan 2026' }, { bookValue: 0 }])
    const wrapper = wrap()
    await vi.waitFor(() => expect(state(wrapper).loading).toBe(false))
    expect(state(wrapper).chartPoints).toHaveLength(1)
  })

  it('falls back to an empty schedule when the API fails', async () => {
    mockDeprTable.mockRejectedValue(new Error('boom'))
    const wrapper = wrap()
    await vi.waitFor(() => expect(state(wrapper).scheduleFailed).toBe(true))
    expect(state(wrapper).chartPoints).toEqual([])
    expect(state(wrapper).chartEmptyMessage).toMatch(/Could not load/)
  })

  it('names the missing precondition when there is no curve to draw', async () => {
    mockDeprTable.mockResolvedValue([])
    mockGetDeprInfo.mockResolvedValue({ depreciationMethod: null })
    const wrapper = wrap()
    await vi.waitFor(() => expect(state(wrapper).loading).toBe(false))
    expect(state(wrapper).chartEmptyMessage).toMatch(/Configure depreciation/)
  })

  it('blames the empty schedule, not the config, once depreciation is set up', async () => {
    mockDeprTable.mockResolvedValue([])
    const wrapper = wrap()
    await vi.waitFor(() => expect(state(wrapper).loading).toBe(false))
    expect(state(wrapper).chartEmptyMessage).toMatch(/No depreciation schedule/)
  })

  it('prefers the depreciation record acquisition date over the asset one', async () => {
    mockGetDeprInfo.mockResolvedValue({ acquitionTime: 111, depreciationMethod: 'straight_line' })
    const wrapper = wrap({ resource: { id: 10, archived: false, acquitionTime: 999 } })
    await vi.waitFor(() => expect(state(wrapper).depreciationInfo.acquitionTime).toBe(111))
  })

  it('falls back to the asset acquisition date when the record has none', async () => {
    const wrapper = wrap({ resource: { id: 10, archived: false, acquitionTime: 999 } })
    await vi.waitFor(() => expect(state(wrapper).depreciationInfo.acquitionTime).toBe(999))
  })

  it('shortens schedule period labels for the axis', () => {
    expect(state(wrap()).formatPeriod('2025-06-01')).toBe('Jun 25')
    expect(state(wrap()).formatPeriod('')).toBe('')
  })

  it('falls back to product_level derivation when depreciation info fails', async () => {
    mockGetDeprInfo.mockRejectedValue(new Error('boom'))
    const wrapper = wrap()
    await vi.waitFor(() =>
      expect(state(wrapper).depreciationInfo.depreciationDerivation).toBe('product_level')
    )
  })

  it('maps each cost factor to its own colour and unknown factors to neutral', () => {
    const { factorColor } = state(wrap())
    expect(factorColor('purchase')).not.toBe(factorColor('repair'))
    expect(factorColor('nonsense')).toBe('var(--neutral-regular)')
  })

  it('refetches every financial figure after a cost record changes', async () => {
    const wrapper = wrap()
    await vi.waitFor(() => expect(state(wrapper).loading).toBe(false))
    vi.clearAllMocks()
    await state(wrapper).addFinancialCost({ amount: 5 })
    expect(mockCreateCost).toHaveBeenCalled()
    expect(mockGetCostInfo).toHaveBeenCalled()
    expect(mockDeprTable).toHaveBeenCalled()
  })

  it('deletes a cost record by id', async () => {
    const wrapper = wrap()
    await state(wrapper).deleteFinancialCost({ id: 7 })
    expect(mockDeleteCost).toHaveBeenCalledWith('asset_hardware', 10, 7)
  })

  it('keeps the depreciation log drawer closed until requested', () => {
    expect(state(wrap()).deprLogOpen).toBe(false)
  })

  it('opens the create-cost form on the crud container ref when the header add-cost button is used', () => {
    const wrapper = wrap()
    const showCreateForm = vi.fn()
    state(wrapper).costListRef = { showCreateForm }
    state(wrapper).openAddCost()
    expect(showCreateForm).toHaveBeenCalled()
  })

  it('does nothing when the add-cost button is clicked before the crud container mounts', () => {
    const wrapper = wrap()
    state(wrapper).costListRef = null
    expect(() => state(wrapper).openAddCost()).not.toThrow()
  })

  it('renders the header add-cost button when not disabled and wires it to openAddCost', () => {
    const wrapper = wrap()
    const button = wrapper.find('#add-cost-btn')
    expect(button.exists()).toBe(true)
  })

  it('hides the header add-cost button when disabled', () => {
    const wrapper = wrap({ disabled: true })
    expect(wrapper.find('#add-cost-btn').exists()).toBe(false)
  })

  it('clicking the header add-cost button reaches the crud container via costListRef', async () => {
    const wrapper = wrap()
    const showCreateForm = vi.fn()
    state(wrapper).costListRef = { showCreateForm }
    await wrapper.find('#add-cost-btn').trigger('click')
    expect(showCreateForm).toHaveBeenCalled()
  })

  it('renders the depreciation log and configure button labels from i18n keys, not hardcoded text', () => {
    const wrapper = wrap()
    const html = wrapper.html()
    expect(html).toContain('log')
    expect(html).toContain('configure')
    expect(html).not.toContain('>Log<')
    expect(html).not.toContain('configure_depreciation')
  })
})
