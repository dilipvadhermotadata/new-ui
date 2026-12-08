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
  default: {
    ASSET_HARDWARE: 'asset_hardware',
    SOFTWARE_UNINSTALLTION_TASK: 'software_uninstallation_task',
  },
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn(() => ({ name: 'test-route' })),
  }),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => v || '---'),
}))

vi.mock('@/modules/asset/asset-api', () => ({
  fetchSoftwareUninstallTaskApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  updateUninstallTaskApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: { asset_hardware: 'Hardware' },
}))

vi.mock('../../components/../helpers/option-map', () => ({
  softwareUninstallationTaskStatusOptions: vi.fn(() => [
    { key: 'detected', text: 'Detected' },
    { key: 'cancelled', text: 'Cancelled' },
  ]),
}))

vi.mock('@/components/custom-icon/asset-type-icon.vue', () => ({
  default: { name: 'AssetTypeIcon', template: '<div />' },
}))

vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div />' },
}))

import UninstallationTab from '../../components/uninstallation-tab.vue'

describe('UninstallationTab', () => {
  const defaultProps = {
    resourceId: 1,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(UninstallationTab, {
      props: { ...defaultProps, ...overrides },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders the component with FlotoCrudContainer stub', () => {
    const wrapper = wrap()
    expect(wrapper.html()).toContain('stub-FlotoCrudContainer')
  })

  it('accepts resourceId prop', () => {
    const wrapper = wrap()
    expect(wrapper.props('resourceId')).toBe(1)
  })

  it('has table columns defined', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.tableColumns.length).toBeGreaterThan(0)
  })

  // ── Function coverage tests ──

  it('applyCriteria merges search criteria and calls refreshList', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const refreshList = vi.fn()
    state.applyCriteria({ quals: [{ key: 'test' }] }, refreshList)
    expect(refreshList).toHaveBeenCalled()
  })

  it('fetchUninstall calls fetchSoftwareUninstallTaskApi with correct args', async () => {
    const { fetchSoftwareUninstallTaskApi } = await import('@/modules/asset/asset-api')
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    await state.fetchUninstall(10, 0)
    expect(fetchSoftwareUninstallTaskApi).toHaveBeenCalledWith(1, expect.any(Object), 10, 0)
  })

  it('updateUninstall calls updateUninstallTaskApi with cancelled status', async () => {
    const { updateUninstallTaskApi } = await import('@/modules/asset/asset-api')
    updateUninstallTaskApi.mockResolvedValue({})
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.list = { refresh: vi.fn() }
    await state.updateUninstall({ id: 42 })
    expect(updateUninstallTaskApi).toHaveBeenCalledWith({
      id: 42,
      status: 'cancelled',
    })
  })

  it('refresh calls list.refresh', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const mockRefresh = vi.fn()
    state.list = { refresh: mockRefresh }
    state.refresh()
    expect(mockRefresh).toHaveBeenCalled()
  })

  // ── Blast radius regression: shared ResultLogModal ──

  it('Blast radius regression: UninstallationTab read more opens ResultLogModal after extraction', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const longResult = 'x'.repeat(40)

    state.openResultLog({ result: longResult, name: 'TASK-1' })
    await wrapper.vm.$nextTick()

    const modal = wrapper.findComponent({ name: 'ResultLogModal' })
    expect(modal.props('open')).toBe(true)
    expect(modal.props('text')).toBe(longResult)
    expect(modal.props('resourceName')).toBe('TASK-1')
    expect(modal.props('title')).toBe('uninstallation_result')
  })

  it('Blast radius regression: UninstallationTab close event resets ResultLogModal open state', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState

    state.openResultLog({ result: 'x'.repeat(40), name: 'TASK-1' })
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'ResultLogModal' }).props('open')).toBe(true)

    state.closeResultLog()
    await wrapper.vm.$nextTick()

    expect(wrapper.findComponent({ name: 'ResultLogModal' }).props('open')).toBe(false)
  })
})
