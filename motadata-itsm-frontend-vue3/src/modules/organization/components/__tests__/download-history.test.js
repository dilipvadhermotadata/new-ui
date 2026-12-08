import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { h } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@constants', () => ({
  default: { DOWNLOAD: 'download' },
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((ts) => `date-${ts}`) }))
vi.mock('moment', () => {
  const m = () => ({
    subtract: () => ({ unix: () => 1000 }),
    unix: () => 2000,
  })
  return { default: m }
})
vi.mock('@data/download', () => ({
  downloadListColumns: () => [
    { key: 'refModel', name: 'Module' },
    { key: 'downloadState', name: 'State' },
    { key: 'name', name: 'Name' },
    { key: 'triggeredTime', name: 'Triggered Time' },
    { key: 'endTime', name: 'End Time' },
    { key: 'action', name: 'Action' },
  ],
}))

const mockGetDownloadHistoryAPi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockReDownloadApi = vi.fn().mockResolvedValue({})
const mockCancelDownloadApi = vi.fn().mockResolvedValue({})

vi.mock('@modules/downloads/downloads-api', () => ({
  getDownloadHistoryAPi: (...a) => mockGetDownloadHistoryAPi(...a),
  reDownloadApi: (...a) => mockReDownloadApi(...a),
  cancelDownloadApi: (...a) => mockCancelDownloadApi(...a),
}))
vi.mock('@components/downloads/downloads-filter.vue', () => ({
  default: { template: '<div />', name: 'DownloadsFilter' },
}))

import DownloadHistory from '../download-history.vue'

function mount() {
  return shallowMount(DownloadHistory)
}

describe('DownloadHistory component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('starts with showTimeFilter = false', () => {
    expect(mount().vm.showTimeFilter).toBe(false)
  })

  it('getDownloads calls getDownloadHistoryAPi with filterCriteria', async () => {
    const wrapper = mount()
    await wrapper.vm.getDownloads(10, 0)
    expect(mockGetDownloadHistoryAPi).toHaveBeenCalled()
  })

  it('handleDownload calls reDownloadApi with item id and downloadSource', async () => {
    const wrapper = mount()
    await wrapper.vm.handleDownload({ id: 42, downloadSource: 'analytics' })
    expect(mockReDownloadApi).toHaveBeenCalledWith(42, 'analytics')
  })

  it('applyCriteria updates searchCriterias and calls refreshList', () => {
    const wrapper = mount()
    const refreshList = vi.fn()
    wrapper.vm.applyCriteria({ quals: [1] }, refreshList)
    expect(wrapper.vm.searchCriterias).toEqual({ quals: [1] })
    expect(refreshList).toHaveBeenCalled()
  })

  it('handleFilterChange updates filterCriteria and hides time filter', () => {
    const wrapper = mount()
    wrapper.vm.crudContainerRef = { refresh: vi.fn() }
    wrapper.vm.showTimeFilter = true
    wrapper.vm.handleFilterChange({ fromDate: 1000, toDate: 2000, createdById: 5 })
    expect(wrapper.vm.filterCriteria.fromDate).toBe(1000)
    expect(wrapper.vm.filterCriteria.toDate).toBe(2000)
    expect(wrapper.vm.filterCriteria.createdById).toBe(5)
    expect(wrapper.vm.showTimeFilter).toBe(false)
  })

  it('columns has 6 items', () => {
    expect(mount().vm.columns).toHaveLength(6)
  })

  it('filterCriteria has fromDate and toDate from moment', () => {
    const wrapper = mount()
    expect(wrapper.vm.filterCriteria.fromDate).toBeGreaterThan(0)
    expect(wrapper.vm.filterCriteria.toDate).toBeGreaterThan(0)
  })

  it('formatDate calls datetime filter', async () => {
    const datetime = (await import('@/filters/datetime')).default
    const wrapper = mount()
    wrapper.vm.formatDate(1234)
    expect(datetime).toHaveBeenCalledWith(1234)
  })

  it('handleCancleDownlod calls cancelDownloadApi with item id', async () => {
    const wrapper = mount()
    wrapper.vm.crudContainerRef = { refresh: vi.fn() }
    await wrapper.vm.handleCancleDownlod({ id: 99, downloadSource: 'analytics' })
    expect(mockCancelDownloadApi).toHaveBeenCalledWith(99, 'analytics')
  })

  it('handleCancleDownlod refreshes after API success', async () => {
    const wrapper = mount()
    const refreshFn = vi.fn()
    wrapper.vm.crudContainerRef = { refresh: refreshFn }
    await wrapper.vm.handleCancleDownlod({ id: 5 })
    expect(refreshFn).toHaveBeenCalled()
  })

  it('refresh calls crudContainerRef.refresh', () => {
    const wrapper = mount()
    const refreshFn = vi.fn()
    wrapper.vm.crudContainerRef = { refresh: refreshFn }
    wrapper.vm.refresh()
    expect(refreshFn).toHaveBeenCalled()
  })

  it('refresh does not throw when crudContainerRef is null', () => {
    const wrapper = mount()
    wrapper.vm.crudContainerRef = null
    expect(() => wrapper.vm.refresh()).not.toThrow()
  })

  it('getDownloads passes fromDate and toDate when set', async () => {
    const wrapper = mount()
    wrapper.vm.filterCriteria.fromDate = 1000
    wrapper.vm.filterCriteria.toDate = 2000
    await wrapper.vm.getDownloads(10, 0)
    expect(mockGetDownloadHistoryAPi).toHaveBeenCalledWith(
      expect.objectContaining({ fromDate: 1000, toDate: 2000 }),
      expect.any(Object),
      10,
      0
    )
  })

  it('getDownloads omits fromDate when null', async () => {
    const wrapper = mount()
    wrapper.vm.filterCriteria.fromDate = null
    wrapper.vm.filterCriteria.toDate = null
    await wrapper.vm.getDownloads(20, 5)
    const firstArg = mockGetDownloadHistoryAPi.mock.calls.slice(-1)[0][0]
    expect(firstArg.fromDate).toBeUndefined()
  })

  it('searchCriterias starts with empty quals array', () => {
    const wrapper = mount()
    expect(wrapper.vm.searchCriterias).toEqual({ quals: [] })
  })

  describe('crud slots', () => {
    const scope = { refreshList: vi.fn(), item: {} }
    const CrudStub = {
      name: 'FlotoCrudContainer',
      props: ['fetchFn', 'columns'],
      setup(_, { slots, expose }) {
        expose({ refresh: scope.refresh })
        return () =>
          h(
            'div',
            Object.keys(slots).map((n) => h('div', { 'data-slot': n }, slots[n](scope)))
          )
      },
    }
    const stubs = {
      FlotoCrudContainer: CrudStub,
      FlotoExpand: { name: 'FlotoExpand', template: '<div><slot /></div>' },
      MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
      FlotoDeleteBtn: {
        name: 'FlotoDeleteBtn',
        template: '<div class="del"><slot name="trigger" /></div>',
      },
    }
    const slot = (w, n) => w.find(`[data-slot="${n}"]`)
    const mountSlots = (item = {}) => {
      scope.item = item
      scope.refresh = vi.fn()
      scope.refreshList.mockClear()
      return shallowMount(DownloadHistory, { global: { stubs } })
    }

    it('search bar change stores criteria and refreshes the list', () => {
      const wrapper = mountSlots()
      wrapper.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change', { quals: [9] })
      expect(wrapper.vm.searchCriterias).toEqual({ quals: [9] })
      expect(scope.refreshList).toHaveBeenCalled()
    })

    it('shows the date range once both dates are set and hides it otherwise', async () => {
      const wrapper = mountSlots()
      expect(slot(wrapper, 'add-controls').find('small').text()).toBe('date-1000000 - date-2000000')
      wrapper.vm.filterCriteria.toDate = null
      await wrapper.vm.$nextTick()
      expect(slot(wrapper, 'add-controls').find('small').exists()).toBe(false)
    })

    it('filter button toggles the filter panel and filter changes close it', async () => {
      const wrapper = mountSlots()
      expect(wrapper.findComponent({ name: 'DownloadsFilter' }).exists()).toBe(false)
      const [filterBtn, refreshBtn] = slot(wrapper, 'add-controls').findAll('.stub-MButton')
      await filterBtn.trigger('click')
      const filter = wrapper.findComponent({ name: 'DownloadsFilter' })
      expect(filter.exists()).toBe(true)
      filter.vm.$emit('change', { fromDate: 1, toDate: 2, createdById: 3 })
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'DownloadsFilter' }).exists()).toBe(false)
      expect(wrapper.vm.filterCriteria).toMatchObject({ fromDate: 1, toDate: 2, createdById: 3 })
      expect(scope.refresh).toHaveBeenCalledTimes(1)
      await refreshBtn.trigger('click')
      expect(scope.refresh).toHaveBeenCalledTimes(2)
    })

    it('module cell prefixes the parent module when present', () => {
      const withParent = mountSlots({
        refModel: 'ticket',
        downloadContext: { parentModule: 'report' },
      })
      expect(slot(withParent, 'refModel').text()).toBe('report -  ticket')
      const plain = mountSlots({})
      expect(slot(plain, 'refModel').text()).toBe('---')
    })

    it('user cell shows the user drawer or a placeholder', () => {
      expect(
        slot(mountSlots({ createdById: 4 }), 'createdById')
          .findComponent({ name: 'FlotoUserDrawer' })
          .exists()
      ).toBe(true)
      expect(slot(mountSlots({}), 'createdById').text()).toBe('---')
    })

    it('state, tracking, name and time cells render their values with fallbacks', () => {
      const full = mountSlots({
        downloadState: 'completed',
        trackingId: 'T-1',
        triggeredTime: 5,
        endTime: 6,
        name: 'file.csv',
      })
      expect(slot(full, 'downloadState').text()).toBe('completed')
      expect(slot(full, 'trackingId').text()).toBe('T-1')
      expect(slot(full, 'triggeredTime').text()).toBe('date-5')
      expect(slot(full, 'endTime').text()).toBe('date-6')
      expect(slot(full, 'name').text()).toBe('file.csv')
      const empty = mountSlots({})
      expect(slot(empty, 'trackingId').text()).toBe('---')
    })

    it.each([
      ['in_progress', true, false],
      ['in_queue', true, false],
      ['completed', false, true],
      ['failed', false, false],
    ])('action cell for %s shows cancel=%s download=%s', (state, cancel, download) => {
      const wrapper = mountSlots({ id: 1, downloadState: state })
      const cell = slot(wrapper, 'action')
      expect(cell.findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(cancel)
      expect(cell.findAll('.stub-MButton').length).toBe(1 * (cancel || download ? 1 : 0))
    })

    it('confirming cancel calls the api and refreshes; clicking download re-downloads', async () => {
      const item = { id: 8, downloadState: 'in_progress', downloadSource: 'analytics' }
      const wrapper = mountSlots(item)
      slot(wrapper, 'action').findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
      await new Promise((r) => setTimeout(r, 0))
      expect(mockCancelDownloadApi).toHaveBeenCalledWith(8, 'analytics')
      expect(scope.refresh).toHaveBeenCalled()
      const done = mountSlots({ id: 9, downloadState: 'completed', downloadSource: 'x' })
      await slot(done, 'action').find('.stub-MButton').trigger('click')
      expect(mockReDownloadApi).toHaveBeenCalledWith(9, 'x')
    })
  })
})
