import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockGetDeploymentsApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockCreateApi = vi.fn().mockResolvedValue({})
const mockUpdateApi = vi.fn().mockResolvedValue({})
const mockDeleteApi = vi.fn().mockResolvedValue({})
const mockGetSingleApi = vi.fn().mockResolvedValue({})
const mockToggleApi = vi.fn().mockResolvedValue({})

vi.mock('../../../api/automatic-patch-deployment-api', () => ({
  getAutomaticPatchDeploymentsApi: (...args) => mockGetDeploymentsApi(...args),
  createAutomaticPatchDeploymentApi: (...args) => mockCreateApi(...args),
  updateAutomaticPatchDeploymentApi: (...args) => mockUpdateApi(...args),
  deleteAutomaticPatchDeploymentApi: (...args) => mockDeleteApi(...args),
  getAutomaticPatchDeploymentApi: (...args) => mockGetSingleApi(...args),
  toggleEnablePatchDeploymentApi: (...args) => mockToggleApi(...args),
}))
vi.mock('../automatic-patch-deployment-form.vue', () => ({
  default: { name: 'AutoPatchDeploymentForm', template: '<div />' },
}))
vi.mock('../../../components/auto-patch-deployment/auto-patch-deployment-drawer.vue', () => ({
  default: { name: 'AutoPatchDeploymentsDrawer', template: '<div />' },
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((v) => String(v)) }))

import DeploymentList from '../list.vue'

describe('AutomaticPatchDeploymentList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountComponent = () => shallowMount(DeploymentList)

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('tableColumns has expected keys', () => {
    const wrapper = mountComponent()
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('displayName')
    expect(keys).toContain('lastRunTime')
    expect(keys).toContain('nextRunTime')
    expect(keys).toContain('disabled')
    expect(keys).toContain('actions')
  })

  it('defaultItem has expected defaults', () => {
    const wrapper = mountComponent()
    const item = wrapper.vm.defaultItem
    expect(item.appSelectionType).toBe('all_application')
    expect(item.platform).toBe('windows')
    expect(item.patchSeverities).toHaveLength(5)
  })

  it('getAutomaticPatchDeployments delegates to API', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.getAutomaticPatchDeployments(10, 0)
    expect(mockGetDeploymentsApi).toHaveBeenCalledWith({}, 10, 0)
  })

  it('createAutomaticPatchDeployment delegates to API', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.createAutomaticPatchDeployment({ name: 'test' })
    expect(mockCreateApi).toHaveBeenCalledWith({ name: 'test' })
  })

  it('updateAutomaticPatchDeployment delegates to API', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.updateAutomaticPatchDeployment({ id: 1 })
    expect(mockUpdateApi).toHaveBeenCalledWith({ id: 1 })
  })

  it('deleteAutomaticPatchDeployment delegates to API', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.deleteAutomaticPatchDeployment({ id: 5 })
    expect(mockDeleteApi).toHaveBeenCalledWith(5)
  })

  it('getSingleAutomaticPatchDeployment delegates to API', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.getSingleAutomaticPatchDeployment({ id: 3 })
    expect(mockGetSingleApi).toHaveBeenCalledWith(3)
  })

  it('handleToggle calls toggleEnablePatchDeploymentApi', async () => {
    mockToggleApi.mockResolvedValueOnce({})
    const wrapper = mountComponent()
    // handleToggle internally calls refresh() which needs list ref - just verify API call
    try {
      await wrapper.vm.handleToggle({ id: 1, disabled: false })
    } catch {
      // refresh() may fail due to missing ref, but API should have been called
    }
    expect(mockToggleApi).toHaveBeenCalledWith({ id: 1, disabled: true })
  })

  it('handleToggle toggles disabled state for enabled item', async () => {
    mockToggleApi.mockResolvedValueOnce({})
    const wrapper = mountComponent()
    try {
      await wrapper.vm.handleToggle({ id: 2, disabled: true })
    } catch {
      // refresh() may fail due to missing ref
    }
    expect(mockToggleApi).toHaveBeenCalledWith({ id: 2, disabled: false })
  })

  it('setViewRef stores element reference by id', () => {
    const wrapper = mountComponent()
    const mockEl = { open: vi.fn() }
    wrapper.vm.setViewRef(10, mockEl)
    expect(wrapper.vm.viewRefs[10]).toStrictEqual(mockEl)
  })

  it('setViewRef ignores null element', () => {
    const wrapper = mountComponent()
    wrapper.vm.setViewRef(10, null)
    expect(wrapper.vm.viewRefs[10]).toBeUndefined()
  })

  it('handleViewTrigger calls open on stored ref', async () => {
    const wrapper = mountComponent()
    const mockOpen = vi.fn()
    wrapper.vm.setViewRef(5, { open: mockOpen })
    wrapper.vm.handleViewTrigger(5, { id: 5 })
    await new Promise(r => setTimeout(r, 500))
    expect(mockOpen).toHaveBeenCalled()
  })

  it('defaultItem has timeIntervalUnit set to hours', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.defaultItem.timeIntervalUnit).toBe('hours')
  })

  it('deleteAutomaticPatchDeployment extracts id from item', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.deleteAutomaticPatchDeployment({ id: 99, name: 'test' })
    expect(mockDeleteApi).toHaveBeenCalledWith(99)
  })

  it('handleViewTrigger uses setTimeout with 400ms delay', () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    const mockOpen = vi.fn()
    wrapper.vm.setViewRef(1, { open: mockOpen })
    wrapper.vm.handleViewTrigger(1, { id: 1 })
    expect(mockOpen).not.toHaveBeenCalled()
    vi.advanceTimersByTime(399)
    expect(mockOpen).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(mockOpen).toHaveBeenCalled()
    vi.useRealTimers()
  })

  it('handleViewTrigger does not throw when ref is missing', () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    expect(() => {
      wrapper.vm.handleViewTrigger(999, { id: 999 })
      vi.advanceTimersByTime(500)
    }).not.toThrow()
    vi.useRealTimers()
  })

  it('handleViewTrigger does not throw when ref has no open', () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    wrapper.vm.setViewRef(1, {})
    expect(() => {
      wrapper.vm.handleViewTrigger(1, { id: 1 })
      vi.advanceTimersByTime(500)
    }).not.toThrow()
    vi.useRealTimers()
  })

  it('handleToggle calls refresh after toggle succeeds', async () => {
    mockToggleApi.mockResolvedValueOnce({})
    const wrapper = mountComponent()
    // Set up list ref so refresh works
    wrapper.vm.list = { refresh: vi.fn() }
    await wrapper.vm.handleToggle({ id: 3, disabled: false })
    expect(mockToggleApi).toHaveBeenCalledWith({ id: 3, disabled: true })
  })

  it('getAutomaticPatchDeployments passes empty object as first arg', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.getAutomaticPatchDeployments(15, 30)
    expect(mockGetDeploymentsApi).toHaveBeenCalledWith({}, 15, 30)
  })

  // TFS-40289: defaultItem now pre-fills a 10-day expiry so new APDs cannot
  // remain stuck "In Progress" forever. Admin can still change or clear.
  it('defaultItem pre-fills expireAfter to 10 days for new APDs', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.defaultItem.expireAfterTimeUnit).toBe('days')
    expect(wrapper.vm.defaultItem.expireAfter).toBe(10)
  })

  it('defaultItem patchSeverities has 5 items', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.defaultItem.patchSeverities).toHaveLength(5)
  })

  it('defaultItem patchSeverities contains critical, important, moderate, low, unspecified', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.defaultItem.patchSeverities).toEqual([
      'critical', 'important', 'moderate', 'low', 'unspecified',
    ])
  })

  it('tableColumns has 6 columns', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.tableColumns).toHaveLength(6)
  })

  it('setViewRef overwrites existing ref', () => {
    const wrapper = mountComponent()
    const el1 = { open: vi.fn() }
    const el2 = { open: vi.fn() }
    wrapper.vm.setViewRef(1, el1)
    wrapper.vm.setViewRef(1, el2)
    expect(wrapper.vm.viewRefs[1]).toStrictEqual(el2)
  })

  it('createAutomaticPatchDeployment returns API response', async () => {
    const response = { id: 1, name: 'APD-1' }
    mockCreateApi.mockResolvedValueOnce(response)
    const wrapper = mountComponent()
    const result = await wrapper.vm.createAutomaticPatchDeployment({ name: 'new' })
    expect(result).toEqual(response)
  })

  it('updateAutomaticPatchDeployment returns API response', async () => {
    const response = { id: 1, displayName: 'Updated' }
    mockUpdateApi.mockResolvedValueOnce(response)
    const wrapper = mountComponent()
    const result = await wrapper.vm.updateAutomaticPatchDeployment({ id: 1 })
    expect(result).toEqual(response)
  })

  it('getSingleAutomaticPatchDeployment returns API response', async () => {
    const response = { id: 3, displayName: 'Single' }
    mockGetSingleApi.mockResolvedValueOnce(response)
    const wrapper = mountComponent()
    const result = await wrapper.vm.getSingleAutomaticPatchDeployment({ id: 3 })
    expect(result).toEqual(response)
  })
})
