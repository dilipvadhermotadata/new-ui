import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/constants', () => ({
  default: { DOWNLOAD: 'download' },
}))

const mockAuthStore = {
  user: { id: 42, name: 'Admin' },
}
vi.mock('@state/auth/authStore', () => ({
  useAuthStore: () => mockAuthStore,
}))

vi.mock('@data/download', () => ({
  downloadListColumns: () => [
    { key: 'name', title: 'Name' },
    { key: 'downloadState', title: 'State' },
    { key: 'triggeredTime', title: 'Triggered' },
    { key: 'createdById', title: 'Created By' },
  ],
}))

const mockGetDownloadHistoryApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockReDownloadApi = vi.fn().mockResolvedValue({})
const mockCancelDownloadApi = vi.fn().mockResolvedValue({})

vi.mock('@modules/downloads/downloads-api', () => ({
  getDownloadHistoryAPi: (...args) => mockGetDownloadHistoryApi(...args),
  reDownloadApi: (...args) => mockReDownloadApi(...args),
  cancelDownloadApi: (...args) => mockCancelDownloadApi(...args),
}))

vi.mock('@/filters/datetime', () => ({
  default: (v) => `dt:${v}`,
}))

vi.mock('./downloads-filter.vue', () => ({
  default: { name: 'DownloadsFilter', template: '<div />' },
}))

vi.mock('../downloads-filter.vue', () => ({
  default: { name: 'DownloadsFilter', template: '<div />' },
}))

import DownloadsDrawer from '../downloads-drawer.vue'

const mountComp = () => mount(DownloadsDrawer)

describe('DownloadsDrawer', () => {
  beforeEach(() => {
    mockGetDownloadHistoryApi.mockClear()
    mockCancelDownloadApi.mockClear()
    mockReDownloadApi.mockClear()
  })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('isOpen initializes as false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.isOpen).toBe(false)
  })

  it('handleOpen sets isOpen to true', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleOpen()
    expect(state.isOpen).toBe(true)
  })

  it('columns filters out createdById column', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.columns.map((c) => c.key)
    expect(keys).not.toContain('createdById')
    expect(keys).toContain('name')
    expect(keys).toContain('downloadState')
  })

  it('filterCriteria initializes with zeros', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.filterCriteria.createdById).toBe(0)
  })

  it('showTimeFilter initializes as false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.showTimeFilter).toBe(false)
  })

  it('searchCriterias initializes with empty quals', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.searchCriterias.quals).toHaveLength(0)
  })

  it('handleFilterChange updates filterCriteria and hides filter', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.crudContainer = { refresh: vi.fn() }
    state.showTimeFilter = true
    state.handleFilterChange({ fromDate: 100, toDate: 200, createdById: 5 })
    expect(state.filterCriteria.fromDate).toBe(100)
    expect(state.filterCriteria.toDate).toBe(200)
    expect(state.filterCriteria.createdById).toBe(5)
    expect(state.showTimeFilter).toBe(false)
  })

  it('applyCriteria updates searchCriterias and calls refreshList', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const refreshList = vi.fn()
    state.applyCriteria({ quals: [{ field: 'name' }] }, refreshList)
    expect(state.searchCriterias.quals).toHaveLength(1)
    expect(refreshList).toHaveBeenCalled()
  })

  it('getDownloads calls API with user id', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.getDownloads(10, 0)
    expect(mockGetDownloadHistoryApi).toHaveBeenCalledWith(
      expect.objectContaining({ createdById: 42 }),
      expect.any(Object),
      10,
      0
    )
  })

  it('getDownloads includes date range when filterCriteria has dates', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.filterCriteria = { fromDate: 1000, toDate: 2000, createdById: 0 }
    await state.getDownloads(10, 0)
    expect(mockGetDownloadHistoryApi).toHaveBeenCalledWith(
      expect.objectContaining({ fromDate: 1000, toDate: 2000 }),
      expect.any(Object),
      10,
      0
    )
  })

  it('getDownloads excludes date range when fromDate is 0', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.filterCriteria = { fromDate: 0, toDate: 0, createdById: 0 }
    await state.getDownloads(10, 0)
    const callArg = mockGetDownloadHistoryApi.mock.calls[0][0]
    expect(callArg.fromDate).toBeUndefined()
    expect(callArg.toDate).toBeUndefined()
  })

  it('handleDownload calls reDownloadApi with the item downloadSource', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleDownload({ id: 7, downloadSource: 'analytics' })
    expect(mockReDownloadApi).toHaveBeenCalledWith(7, 'analytics')
  })

  it('handleCancleDownlod calls cancelDownloadApi with the item downloadSource', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.crudContainer = { refresh: vi.fn() }
    await state.handleCancleDownlod({ id: 3, downloadSource: 'analytics' })
    expect(mockCancelDownloadApi).toHaveBeenCalledWith(3, 'analytics')
  })

  it('getDownloads passes searchCriterias to API', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.searchCriterias = { quals: [{ field: 'name', value: 'test' }] }
    await state.getDownloads(5, 10)
    expect(mockGetDownloadHistoryApi).toHaveBeenCalledWith(
      expect.any(Object),
      { quals: [{ field: 'name', value: 'test' }] },
      5,
      10
    )
  })

  it('getDownloads uses correct offset', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.getDownloads(20, 40)
    const [, , limit, offset] = mockGetDownloadHistoryApi.mock.calls[0]
    expect(limit).toBe(20)
    expect(offset).toBe(40)
  })

  it('handleFilterChange resets showTimeFilter to false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.crudContainer = { refresh: vi.fn() }
    state.showTimeFilter = true
    state.handleFilterChange({ fromDate: 0, toDate: 0, createdById: 0 })
    expect(state.showTimeFilter).toBe(false)
  })

  it('handleOpen makes drawer open', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.isOpen).toBe(false)
    state.handleOpen()
    expect(state.isOpen).toBe(true)
  })

  it('columns retains triggeredTime column', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.columns.map((c) => c.key)
    expect(keys).toContain('triggeredTime')
  })

  it('filterCriteria has toDate property', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect('toDate' in state.filterCriteria).toBe(true)
  })

  it('getDownloads does not include createdById from filterCriteria', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.filterCriteria = { fromDate: 0, toDate: 0, createdById: 99 }
    await state.getDownloads(10, 0)
    // createdById in API call should come from authStore.user.id (42), not filterCriteria
    const callArg = mockGetDownloadHistoryApi.mock.calls[0][0]
    expect(callArg.createdById).toBe(42)
  })

  it('handleDownload returns API promise', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const result = state.handleDownload({ id: 9 })
    expect(result).toBeInstanceOf(Promise)
  })

  it('applyCriteria updates searchCriterias quals length', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const noop = vi.fn()
    state.applyCriteria({ quals: [{ f: 'a' }, { f: 'b' }] }, noop)
    expect(state.searchCriterias.quals).toHaveLength(2)
  })
})
