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

vi.mock('@/utils/date', () => ({
  formatDateTime: vi.fn((val) => (val ? `formatted-${val}` : null)),
}))

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((arr) => arr),
  buildRelationalQualificationStructure: vi.fn((...args) => args),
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

vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: {
    name: 'ResourceListTitle',
    props: ['name', 'openInNewTab', 'link'],
    template: '<div />',
  },
}))

vi.mock('@data/baseline', () => ({
  transformRuleValue: vi.fn((val) => val),
}))

const mockGetVariances = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('../../asset-api', () => ({
  getSummaryVariancesApi: (...args) => mockGetVariances(...args),
}))

vi.mock('../../components/baseline/summary-tab/variance-approval-drawer.vue', () => ({
  default: { name: 'VarianceApprovalDrawer', template: '<div />' },
}))

vi.mock('../../components/baseline/summary-tab/variance-rejection-drawer.vue', () => ({
  default: { name: 'VarianceRejectionDrawer', template: '<div />' },
}))

vi.mock('../../components/baseline/summary-tab/bulk-actions.vue', () => ({
  default: { name: 'BulkActions', template: '<div />' },
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn(() => '/ticket/view'),
  }),
}))

vi.mock('@/constants', () => ({
  default: { CHANGE: 'change', REQUEST: 'request', PROBLEM: 'problem' },
}))

import VarianceList from '../../components/baseline/summary-tab/variance-list.vue'

const extraStubs = {
  FlotoCrudContainer: {
    name: 'FlotoCrudContainer',
    template: '<div><slot name="bulk-actions" /><slot name="actions" :item="{}" /></div>',
    methods: { refresh: vi.fn() },
  },
}

describe('VarianceList', () => {
  const defaultProps = {
    resourceId: 10,
    resource: { id: 10, name: 'TestAsset' },
    disabled: false,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(VarianceList, {
      props: { ...defaultProps, ...overrides },
      global: { stubs: extraStubs },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(VarianceList.name).toBe('VarianceList')
  })

  it('renders FlotoCrudContainer', () => {
    const wrapper = wrap()
    expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
  })

  it('defines tableColumns with expected keys', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.tableColumns.map((c) => c.key)).toEqual([
      'createdTime',
      'componentModel',
      'fieldName',
      'fromValue',
      'toValue',
      'rejectChangeName',
      'actions',
    ])
  })

  it('initialises variance as empty object', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.variance).toEqual({})
  })

  it('initialises availableColumns as empty array', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.availableColumns).toEqual([])
  })

  it('getSummaryVariances calls API with resourceId', async () => {
    const wrapper = wrap({ resourceId: 55 })
    const state = wrapper.vm.$.setupState
    await state.getSummaryVariances(10, 0)
    expect(mockGetVariances).toHaveBeenCalled()
    expect(mockGetVariances.mock.calls[0][0]).toBe(55)
  })

  it('prepareItem returns merged item with transformed value', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.availableColumns = [{ key: 'hostname', text: 'Host Name', value: 'old' }]
    const result = state.prepareItem({ fieldName: 'hostname' }, 'newValue')
    expect(result.key).toBe('hostname')
    expect(result.value).toBe('newValue')
  })

  it('emits refresh when refresh is called', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.listRef = { refresh: vi.fn() }
    state.refresh()
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('renders the shared detail empty state when the list has no variances', () => {
    const wrapper = shallowMount(VarianceList, {
      props: defaultProps,
      global: {
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template: '<div><slot name="no-data" /></div>',
          },
        },
      },
    })
    const empty = wrapper.findComponent({ name: 'DetailEmptyState' })
    expect(empty.exists()).toBe(true)
    expect(empty.props('icon')).toBe('baseline')
    expect(empty.props('title')).toBe('no_variances_found')
    expect(empty.props('subtitle')).toBe('no_variances_found_subtitle')
  })

  it('navigates to the History tab on variance_history from the history link', async () => {
    const wrapper = wrap()
    await wrapper.find('.variance-history-link').trigger('click')
    expect(wrapper.emitted('navigate-tab')).toEqual([
      ['history', { historyType: 'variance_history' }],
    ])
  })
})
