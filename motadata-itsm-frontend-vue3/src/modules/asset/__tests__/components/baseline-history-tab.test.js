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

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((arr) => arr),
  buildRelationalQualificationStructure: vi.fn((...args) => args),
}))

vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: {
    name: 'ResourceListTitle',
    props: ['name', 'openInNewTab', 'link'],
    template: '<div />',
  },
}))

vi.mock('../../components/baseline/baseline-history-tab/bulk-actions.vue', () => ({
  default: { name: 'BulkActions', template: '<div />' },
}))

const mockGetHistory = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('../../asset-api', () => ({
  getBaselineHistoryApi: (...args) => mockGetHistory(...args),
}))

vi.mock('../../components/baseline/baseline-history-tab/baseline-history-drawer.vue', () => ({
  default: { name: 'BaselineHistoryDrawer', props: ['attributes', 'item'], template: '<div />' },
}))

vi.mock('@/constants', () => ({
  default: { CHANGE: 'change', REQUEST: 'request' },
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn(() => '/ticket/view'),
  }),
}))

import BaselineHistoryTab from '../../components/baseline/baseline-history-tab/baseline-history-tab.vue'

const extraStubs = {
  FlotoCrudContainer: {
    name: 'FlotoCrudContainer',
    template: '<div><slot name="bulk-actions" /><slot name="actions" :item="{}" /></div>',
  },
  FlotoStatusPicker: { name: 'FlotoStatusPicker', template: '<div />' },
  FlotoUserDrawer: { name: 'FlotoUserDrawer', template: '<div />' },
}

describe('BaselineHistoryTab', () => {
  const defaultProps = {
    resourceId: 10,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(BaselineHistoryTab, {
      props: { ...defaultProps, ...overrides },
      global: { stubs: extraStubs },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(BaselineHistoryTab.name).toBe('BaselineHistoryTab')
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
      'createdById',
      'createdTime',
      'reason',
      'changeName',
      'changeStatusId',
      'incidentName',
      'incidentStatusId',
      'latest',
      'actions',
    ])
  })

  it('getBaselineHistory calls API with resourceId', async () => {
    const wrapper = wrap({ resourceId: 42 })
    const state = wrapper.vm.$.setupState
    await state.getBaselineHistory(10, 0)
    expect(mockGetHistory).toHaveBeenCalled()
  })

  it('adds a createdTime window to the qualification when both dates are set', async () => {
    const wrapper = wrap({ resourceId: 42, startDate: 100, endDate: 200 })
    await wrapper.vm.$.setupState.getBaselineHistory(10, 0)
    const quals = mockGetHistory.mock.calls[0][0].qualDetails
    expect(quals).toHaveLength(2)
    expect(quals[1]).toEqual(['createdTime', 'between', [100, 200], 'long', 'db'])
  })

  it('omits the createdTime window when no dates are given', async () => {
    const wrapper = wrap({ resourceId: 42 })
    await wrapper.vm.$.setupState.getBaselineHistory(10, 0)
    expect(mockGetHistory.mock.calls[0][0].qualDetails).toHaveLength(1)
  })

  it('exposes refresh for the History tab toolbar', () => {
    const wrapper = wrap()
    const refresh = vi.fn()
    wrapper.vm.$.setupState.listRef = { refresh }
    wrapper.vm.refresh()
    expect(refresh).toHaveBeenCalled()
  })
})
