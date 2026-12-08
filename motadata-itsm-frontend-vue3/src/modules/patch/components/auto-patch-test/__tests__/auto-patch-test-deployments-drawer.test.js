import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => '/rd/view') })),
}))
vi.mock('@constants', () => ({ default: { PATCH_REMOTE_DEPLOYMENT: 'prd' } }))
vi.mock('@modules/remote-deployment/helpers/options-map', () => ({
  remoteDeployStageOptions: vi.fn(() => [{ key: 'pending', text: 'Pending' }]),
}))
vi.mock('@modules/patch/helpers/options-map', () => ({
  testStatusOptions: vi.fn(() => [{ key: 'pending', text: 'Pending' }]),
}))
vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div />' },
}))

const mockGetDeployments = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockMarkFailed = vi.fn().mockResolvedValue({})
vi.mock('../../../api/auto-test-patch-api', () => ({
  getAutoPatchDeploymentsApi: (...args) => mockGetDeployments(...args),
  markDeploymentAsFailedApi: (...args) => mockMarkFailed(...args),
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((v) => `dt_${v}`) }))
vi.mock('../analytics-tab.vue', () => ({ default: { name: 'AnalyticsTab', template: '<div />' } }))

import Drawer from '../auto-patch-test-deployments-drawer.vue'

describe('AutoPatchTestDeploymentsDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountComponent = () =>
    shallowMount(Drawer, {
      props: { patchTest: { id: 1, name: 'APT-1', displayName: 'Test' } },
    })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('default isDrawerOpen is false', () => {
    expect(mountComponent().vm.isDrawerOpen).toBe(false)
  })

  it('default filterType is pending', () => {
    expect(mountComponent().vm.filterType).toBe('pending')
  })

  it('default activeTabKey is patch-deployment', () => {
    expect(mountComponent().vm.activeTabKey).toBe('patch-deployment')
  })

  it('tableColumns has 8 columns', () => {
    expect(mountComponent().vm.tableColumns).toHaveLength(8)
  })

  it('filterOptions has 3 options', () => {
    expect(mountComponent().vm.filterOptions).toHaveLength(3)
  })

  it('open() sets isDrawerOpen to true', () => {
    const wrapper = mountComponent()
    wrapper.vm.open()
    expect(wrapper.vm.isDrawerOpen).toBe(true)
  })

  it('handleChange updates filterType', () => {
    const wrapper = mountComponent()
    const refreshFn = vi.fn()
    wrapper.vm.handleChange({ key: 'completed' }, refreshFn)
    expect(wrapper.vm.filterType).toBe('completed')
    expect(refreshFn).toHaveBeenCalled()
  })

  it('getAutoPatchDeployments calls API with pending filter', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.getAutoPatchDeployments(10, 0)
    expect(mockGetDeployments).toHaveBeenCalledWith(
      expect.objectContaining({ pending: ['pending', 'under_observation'] }),
      10,
      0,
      1
    )
  })

  it('markAsFailed calls API and refreshes', async () => {
    const wrapper = mountComponent()
    const refreshFn = vi.fn()
    await wrapper.vm.markAsFailed({ id: 5 }, refreshFn)
    expect(mockMarkFailed).toHaveBeenCalledWith(5)
  })

  it('markAsFailed calls refreshFn after API resolves', async () => {
    mockMarkFailed.mockResolvedValueOnce({})
    const wrapper = mountComponent()
    const refreshFn = vi.fn()
    await wrapper.vm.markAsFailed({ id: 7 }, refreshFn)
    // Wait for the .then() callback
    await vi.dynamicImportSettled?.()
    expect(refreshFn).toHaveBeenCalled()
  })

  it('handleChange sets filterType to all and calls refresh', () => {
    const wrapper = mountComponent()
    const refreshFn = vi.fn()
    wrapper.vm.handleChange({ key: 'all' }, refreshFn)
    expect(wrapper.vm.filterType).toBe('all')
    expect(refreshFn).toHaveBeenCalled()
  })

  it('getAutoPatchDeployments with completed filter passes correct filters', async () => {
    const wrapper = mountComponent()
    wrapper.vm.filterType = 'completed'
    await wrapper.vm.getAutoPatchDeployments(10, 0)
    expect(mockGetDeployments).toHaveBeenCalledWith(
      expect.objectContaining({ completed: ['success', 'failed'] }),
      10,
      0,
      1
    )
  })

  it('getAutoPatchDeployments with all filter passes no status filters', async () => {
    const wrapper = mountComponent()
    wrapper.vm.filterType = 'all'
    await wrapper.vm.getAutoPatchDeployments(10, 0)
    const calledFilters = mockGetDeployments.mock.calls[0][0]
    expect(calledFilters).not.toHaveProperty('pending')
    expect(calledFilters).not.toHaveProperty('completed')
  })

  it('getAutoPatchDeployments includes search term in filters', async () => {
    const wrapper = mountComponent()
    wrapper.vm.searchTerm = 'test-deploy'
    wrapper.vm.filterType = 'all'
    await wrapper.vm.getAutoPatchDeployments(10, 0)
    expect(mockGetDeployments).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'test-deploy' }),
      10,
      0,
      1
    )
  })

  it('getAutoPatchDeployments omits name filter when searchTerm is empty', async () => {
    const wrapper = mountComponent()
    wrapper.vm.searchTerm = ''
    wrapper.vm.filterType = 'all'
    await wrapper.vm.getAutoPatchDeployments(10, 0)
    const calledFilters = mockGetDeployments.mock.calls[0][0]
    expect(calledFilters).not.toHaveProperty('name')
  })

  it('hideDrawer resets isDrawerOpen and filterType after timeout', () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.filterType = 'completed'
    wrapper.vm.hideDrawer()
    expect(wrapper.vm.isDrawerOpen).toBe(true)
    vi.advanceTimersByTime(200)
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    expect(wrapper.vm.filterType).toBe('pending')
    vi.useRealTimers()
  })

  it('switching activeTabKey to analytics is reflected', () => {
    const wrapper = mountComponent()
    wrapper.vm.activeTabKey = 'analytics'
    expect(wrapper.vm.activeTabKey).toBe('analytics')
  })

  it('tableColumns contains actions column', () => {
    const wrapper = mountComponent()
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('actions')
  })

  it('tableColumns contains expected keys in order', () => {
    const wrapper = mountComponent()
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toEqual([
      'name',
      'displayName',
      'status',
      'testStatus',
      'createdTime',
      'observationStartTime',
      'remainingApprovalTime',
      'actions',
    ])
  })

  it('filterOptions contains all, pending, and completed', () => {
    const wrapper = mountComponent()
    const keys = wrapper.vm.filterOptions.map((o) => o.key)
    expect(keys).toEqual(['all', 'pending', 'completed'])
  })

  it('default searchTerm is empty string', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.searchTerm).toBe('')
  })

  it('getAutoPatchDeployments with pending filter and search term', async () => {
    const wrapper = mountComponent()
    wrapper.vm.searchTerm = 'mySearch'
    wrapper.vm.filterType = 'pending'
    await wrapper.vm.getAutoPatchDeployments(20, 10)
    expect(mockGetDeployments).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'mySearch',
        pending: ['pending', 'under_observation'],
      }),
      20,
      10,
      1
    )
  })

  it('getAutoPatchDeployments with completed filter and search term', async () => {
    const wrapper = mountComponent()
    wrapper.vm.searchTerm = 'deploy'
    wrapper.vm.filterType = 'completed'
    await wrapper.vm.getAutoPatchDeployments(5, 0)
    expect(mockGetDeployments).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'deploy',
        completed: ['success', 'failed'],
      }),
      5,
      0,
      1
    )
  })

  it('handleChange to pending and back refreshes each time', () => {
    const wrapper = mountComponent()
    const refreshFn = vi.fn()
    wrapper.vm.handleChange({ key: 'completed' }, refreshFn)
    expect(wrapper.vm.filterType).toBe('completed')
    expect(refreshFn).toHaveBeenCalledTimes(1)
    wrapper.vm.handleChange({ key: 'pending' }, refreshFn)
    expect(wrapper.vm.filterType).toBe('pending')
    expect(refreshFn).toHaveBeenCalledTimes(2)
  })

  it('wires the search MInput to refreshList via @enterKey, not @update', () => {
    const wrapper = shallowMount(Drawer, {
      props: { patchTest: { id: 1, name: 'APT-1', displayName: 'Test' } },
      global: {
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template: '<div><slot name="add-controls" :refresh-list="() => {}" /></div>',
          },
        },
      },
    })
    const input = wrapper.findComponent({ name: 'MInput' })
    expect(input.exists()).toBe(true)
    expect(Object.keys(input.vm.$attrs)).not.toContain('onUpdate')
    expect(input.vm.$attrs).toHaveProperty('onEnterKey')
  })

  it('hideDrawer does not immediately close drawer', () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.filterType = 'all'
    wrapper.vm.hideDrawer()
    expect(wrapper.vm.isDrawerOpen).toBe(true)
    expect(wrapper.vm.filterType).toBe('all')
    vi.advanceTimersByTime(200)
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    expect(wrapper.vm.filterType).toBe('pending')
    vi.useRealTimers()
  })

  it('open then hideDrawer properly cycles drawer state', () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    wrapper.vm.open()
    expect(wrapper.vm.isDrawerOpen).toBe(true)
    wrapper.vm.hideDrawer()
    vi.advanceTimersByTime(200)
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    vi.useRealTimers()
  })

  it('getAutoPatchDeployments uses patchTest.id from props', async () => {
    const wrapper = shallowMount(Drawer, {
      props: { patchTest: { id: 42, name: 'APT-42', displayName: 'Test 42' } },
    })
    await wrapper.vm.getAutoPatchDeployments(10, 0)
    expect(mockGetDeployments).toHaveBeenCalledWith(expect.any(Object), 10, 0, 42)
  })

  it('markAsFailed passes item.id to API', async () => {
    const wrapper = mountComponent()
    const refreshFn = vi.fn()
    await wrapper.vm.markAsFailed({ id: 123 }, refreshFn)
    expect(mockMarkFailed).toHaveBeenCalledWith(123)
    expect(refreshFn).toHaveBeenCalled()
  })

  it('activeTabKey can be switched to analytics and back', () => {
    const wrapper = mountComponent()
    wrapper.vm.activeTabKey = 'analytics'
    expect(wrapper.vm.activeTabKey).toBe('analytics')
    wrapper.vm.activeTabKey = 'patch-deployment'
    expect(wrapper.vm.activeTabKey).toBe('patch-deployment')
  })
})
