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

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((val) => (val ? `formatted-${val}` : null)),
}))

vi.mock('@/constants', () => ({
  default: { CHANGE: 'change', REQUEST: 'request' },
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn(() => '/ticket/view'),
  }),
}))

vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: {
    name: 'ResourceListTitle',
    props: ['name', 'openInNewTab', 'link'],
    template: '<div />',
  },
}))

vi.mock('@components/baseline-attribute-component/baseline-attribute-field-element.vue', () => ({
  default: {
    name: 'AttributeFieldElement',
    props: ['disabled', 'column', 'item'],
    template: '<div />',
  },
}))

vi.mock('@modules/asset-management/api/manage-baseline-api', () => ({
  getSupportedDataApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@data/baseline', () => ({
  transformRuleValue: vi.fn((val) => val),
}))

const mockGetVarianceHistory = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('../../asset-api', () => ({
  getVarianceHistoryApi: (...args) => mockGetVarianceHistory(...args),
}))

vi.mock('../../helpers/option-map', () => ({
  varianceHistoryStatusOptions: vi.fn(() => [
    { key: 'approved', text: 'Approved' },
    { key: 'unapproved', text: 'Unapproved' },
    { key: 'rejected_pending', text: 'Rejected Pending' },
  ]),
}))

import VarianceHistoryTab from '../../components/baseline/variance-history-tab/variance-history-tab.vue'

const extraStubs = {
  FlotoCrudContainer: {
    name: 'FlotoCrudContainer',
    template: '<div><slot /></div>',
    methods: { refresh: vi.fn() },
  },
  FlotoTechnicianPicker: { name: 'FlotoTechnicianPicker', template: '<div />' },
}

describe('VarianceHistoryTab', () => {
  const defaultProps = {
    resourceId: 10,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(VarianceHistoryTab, {
      props: { ...defaultProps, ...overrides },
      global: { stubs: extraStubs },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(VarianceHistoryTab.name).toBe('VarianceHistoryTab')
  })

  it('renders FlotoCrudContainer', () => {
    const wrapper = wrap()
    expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
  })

  it('computes tableColumns with expected keys', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toEqual([
      'name',
      'createdTime',
      'componentModel',
      'fieldName',
      'fromValue',
      'toValue',
      'status',
      'actionUserId',
      'actionDate',
      'changeName',
      'requestName',
      'rejectChangeName',
    ])
  })

  it('getVarianceHistory calls API with resourceId', async () => {
    const wrapper = wrap({ resourceId: 55 })
    const state = wrapper.vm.$.setupState
    await state.getVarianceHistory(10, 0)
    expect(mockGetVarianceHistory).toHaveBeenCalled()
    expect(mockGetVarianceHistory.mock.calls[0][0]).toBe(55)
  })

  it('getVarianceHistory passes the date window as fromValue/toValue', async () => {
    const wrapper = wrap({ resourceId: 55, startDate: 100, endDate: 200 })
    await wrapper.vm.$.setupState.getVarianceHistory(10, 0)
    expect(mockGetVarianceHistory.mock.calls[0][1]).toEqual({ fromValue: 100, toValue: 200 })
  })

  it('exposes refresh for the History tab toolbar', () => {
    const wrapper = wrap()
    const refresh = vi.fn()
    wrapper.vm.$.setupState.historyListRef = { refresh }
    wrapper.vm.refresh()
    expect(refresh).toHaveBeenCalled()
  })

  it('prepareItem returns item with transformed value', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.availableColumns = [{ key: 'hostname', text: 'Host Name' }]
    const result = state.prepareItem({ fieldName: 'hostname' }, 'newValue')
    expect(result.key).toBe('hostname')
    expect(result.value).toBe('newValue')
  })
})
