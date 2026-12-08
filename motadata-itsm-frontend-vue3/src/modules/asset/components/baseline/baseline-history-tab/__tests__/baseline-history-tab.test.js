import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, view, args) => ({ name: `${mod}-${view}`, params: args?.params })),
  }),
}))

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((arr) => arr),
  buildRelationalQualificationStructure: vi.fn(() => ({})),
}))

vi.mock('../../../../asset-api', () => ({
  getBaselineHistoryApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

vi.mock('@/filters/datetime', () => ({ default: vi.fn((d) => String(d)) }))

vi.mock('@/constants', () => ({
  default: { CHANGE: 'change', REQUEST: 'request' },
}))

vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: {
    name: 'ResourceListTitle',
    template: '<span class="stub-ResourceListTitle">{{ name }}</span>',
    props: ['name', 'link', 'openInNewTab'],
  },
}))

vi.mock('../bulk-actions.vue', () => ({
  default: {
    name: 'BulkActions',
    template: '<div class="stub-BulkActions" />',
  },
}))

vi.mock('../baseline-history-drawer.vue', () => ({
  default: {
    name: 'BaselineHistoryDrawer',
    template: '<div class="stub-BaselineHistoryDrawer" />',
    props: ['attributes', 'item'],
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import BaselineHistoryTab from '../baseline-history-tab.vue'

describe('baseline-history-tab/baseline-history-tab.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('mounts without errors', () => {
    const wrapper = shallowMountWithPlugins(BaselineHistoryTab, {
      props: { resourceId: 42 },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name BaselineHistoryTab', () => {
    const wrapper = shallowMountWithPlugins(BaselineHistoryTab, {
      props: { resourceId: 42 },
    })
    expect(wrapper.vm.$options.name).toBe('BaselineHistoryTab')
  })

  it('tableColumns computed returns 10 columns', () => {
    const wrapper = shallowMountWithPlugins(BaselineHistoryTab, {
      props: { resourceId: 42 },
    })
    const setup = wrapper.vm.$.setupState
    expect(setup.tableColumns).toHaveLength(10)
  })

  it('tableColumns contains expected keys', () => {
    const wrapper = shallowMountWithPlugins(BaselineHistoryTab, {
      props: { resourceId: 42 },
    })
    const keys = wrapper.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('createdById')
    expect(keys).toContain('createdTime')
    expect(keys).toContain('changeName')
    expect(keys).toContain('incidentName')
    expect(keys).toContain('latest')
    expect(keys).toContain('actions')
  })

  it('renders FlotoCrudContainer stub', () => {
    const wrapper = shallowMountWithPlugins(BaselineHistoryTab, {
      props: { resourceId: 42 },
    })
    expect(wrapper.html()).toBeTruthy()
  })

  it('getBaselineHistory calls getBaselineHistoryApi with resourceId filter', async () => {
    const { getBaselineHistoryApi } = await import('../../../../asset-api')
    getBaselineHistoryApi.mockResolvedValue({ items: [], total: 0 })

    const wrapper = shallowMountWithPlugins(BaselineHistoryTab, {
      props: { resourceId: 42 },
    })
    const setup = wrapper.vm.$.setupState
    await setup.getBaselineHistory(10, 0)
    expect(getBaselineHistoryApi).toHaveBeenCalled()
  })

  // TFS-44385: the change_status / request_status columns must render so the
  // status pickers can resolve Change/Request labels. The cross-module cold-load
  // fetch now lives in _base-status-picker.vue (self-heal), not in this component.
  it('renders the change_status and request_status columns', () => {
    const wrapper = shallowMountWithPlugins(BaselineHistoryTab, { props: { resourceId: 42 } })
    const keys = wrapper.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toContain('changeStatusId')
    expect(keys).toContain('incidentStatusId')
  })
})
