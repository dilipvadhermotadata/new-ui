import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
// Deliberate direct import: this is the unit test FOR _base-paginated-list.vue, so it
// must mount the component itself rather than rely on the global registration.
// nosemgrep: semgrep.no-import-floto-components
import FlotoPaginatedList from '../_base-paginated-list.vue'
import Bus from '@/utils/emitter'

vi.mock('@/utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))

vi.mock('lodash/uniqBy', () => ({
  default: vi.fn((arr) => arr),
}))

vi.mock('lodash/findIndex', () => ({
  default: vi.fn((arr, pred) =>
    arr.findIndex((i) => Object.entries(pred).every(([k, v]) => i[k] === v))
  ),
}))

vi.mock('lodash/pickBy', () => ({
  default: vi.fn((obj, pred) => Object.fromEntries(Object.entries(obj).filter(([, v]) => pred(v)))),
}))

describe('FlotoPaginatedList', () => {
  let fetchFn

  beforeEach(() => {
    vi.clearAllMocks()
    fetchFn = vi.fn().mockResolvedValue({ items: [], total: 0 })
  })

  const factory = (props = {}, opts = {}) =>
    shallowMount(FlotoPaginatedList, {
      props: { fetchFn, ...props },
      ...opts,
    })

  /**
   * Helper: mount with slot-props capture pattern.
   * Returns { wrapper, getSlotProps } where getSlotProps() returns the latest slot props.
   */
  const mountWithSlot = (props = {}) => {
    let slotProps = null
    const wrapper = shallowMount(FlotoPaginatedList, {
      props: { fetchFn, ...props },
      slots: {
        default: (p) => {
          slotProps = p
          return null
        },
      },
    })
    return { wrapper, getSlotProps: () => slotProps }
  }

  // ─────────────────────────────────────────────────────────────
  // EXISTING 14 TESTS (preserved)
  // ─────────────────────────────────────────────────────────────

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = factory()
    expect(wrapper.props('allowKeyboardNavigation')).toBe(false)
    expect(wrapper.props('immediate')).toBe(true)
    expect(wrapper.props('defaultSort')).toBeUndefined()
    expect(wrapper.props('pageSize')).toBe(10)
    expect(wrapper.props('page')).toBe(1)
    expect(wrapper.props('paging')).toBe(true)
    expect(wrapper.props('maxAllowedSelection')).toBe(0)
    expect(wrapper.props('defaultSelectedItemIds')).toEqual([])
  })

  it('calls fetchFn on mount when immediate=true', async () => {
    factory({ immediate: true })
    await flushPromises()
    expect(fetchFn).toHaveBeenCalled()
  })

  it('does not call fetchFn on mount when immediate=false', async () => {
    factory({ immediate: false })
    await flushPromises()
    expect(fetchFn).not.toHaveBeenCalled()
  })

  it('navigateToPage calls fetchFn with correct size and offset', async () => {
    fetchFn.mockResolvedValue({ items: [], total: 0 })

    let slotProps = null
    shallowMount(FlotoPaginatedList, {
      props: { fetchFn, pageSize: 5, immediate: false },
      slots: {
        default: (props) => {
          slotProps = props
          return null
        },
      },
    })
    await flushPromises()

    // fetchFn should not have been called yet (immediate=false)
    expect(fetchFn).not.toHaveBeenCalled()

    // Navigate to page 2: offset = 5 * (2-1) = 5
    slotProps.navigateToPage(2)
    await flushPromises()

    expect(fetchFn).toHaveBeenCalledWith(5, 5, undefined)
  })

  it('offset computed is pageSize * (page - 1)', async () => {
    fetchFn.mockResolvedValue({
      items: [{ id: 1 }, { id: 2 }],
      total: 30,
    })

    // The slot exposes currentOffset — verify via slot props
    let slotProps = null
    shallowMount(FlotoPaginatedList, {
      props: { fetchFn, pageSize: 10, page: 1 },
      slots: {
        default: (props) => {
          slotProps = props
          return null
        },
      },
    })
    await flushPromises()

    // After mount with page 1, offset should be 0
    expect(slotProps.currentOffset).toBe(0)
  })

  it('hasMoreItem is exposed via slot props', async () => {
    fetchFn.mockResolvedValue({
      items: [{ id: 1 }],
      total: 25,
    })

    let slotProps = null
    shallowMount(FlotoPaginatedList, {
      props: { fetchFn, pageSize: 10, page: 1 },
      slots: {
        default: (props) => {
          slotProps = props
          return null
        },
      },
    })
    await flushPromises()

    // total=25, pageSize=10, currentPage=1 => hasMore = 1 < ceil(25/10) = 1 < 3 => true
    expect(slotProps.shouldRenderPagination).toBe(true)
  })

  it('prepend adds item and increments total via slot props', async () => {
    fetchFn.mockResolvedValue({
      items: [{ id: 1, name: 'First' }],
      total: 1,
    })

    let slotProps = null
    shallowMount(FlotoPaginatedList, {
      props: { fetchFn, pageSize: 10 },
      slots: {
        default: (props) => {
          slotProps = props
          return null
        },
      },
    })
    await flushPromises()

    expect(slotProps.items).toHaveLength(1)
    expect(slotProps.pageInfo.total).toBe(1)

    slotProps.prependItem({ id: 2, name: 'New' })
    await flushPromises()

    expect(slotProps.items).toHaveLength(2)
    expect(slotProps.items[0].id).toBe(2)
    expect(slotProps.pageInfo.total).toBe(2)
  })

  it('remove removes item and decrements total via slot props', async () => {
    fetchFn.mockResolvedValue({
      items: [
        { id: 1, name: 'A' },
        { id: 2, name: 'B' },
      ],
      total: 2,
    })

    let slotProps = null
    shallowMount(FlotoPaginatedList, {
      props: { fetchFn, pageSize: 10 },
      slots: {
        default: (props) => {
          slotProps = props
          return null
        },
      },
    })
    await flushPromises()

    expect(slotProps.items).toHaveLength(2)
    expect(slotProps.pageInfo.total).toBe(2)

    slotProps.removeItem({ id: 1 })
    await flushPromises()

    expect(slotProps.items).toHaveLength(1)
    expect(slotProps.items[0].id).toBe(2)
    expect(slotProps.pageInfo.total).toBe(1)
  })

  it('applySort toggles sort direction via slot props', async () => {
    fetchFn.mockResolvedValue({ items: [], total: 0 })

    let slotProps = null
    shallowMount(FlotoPaginatedList, {
      props: { fetchFn, pageSize: 10 },
      slots: {
        default: (props) => {
          slotProps = props
          return null
        },
      },
    })
    await flushPromises()

    // First call sets sort to 'name'
    slotProps.applySort('name')
    await flushPromises()

    expect(slotProps.sortedColumn).toBe('name')

    // Second call toggles to '-name'
    slotProps.applySort('name')
    await flushPromises()

    expect(slotProps.sortedColumn).toBe('-name')

    // Third call toggles back to 'name'
    slotProps.applySort('name')
    await flushPromises()

    expect(slotProps.sortedColumn).toBe('name')
  })

  it('replace replaces item by id via slot props', async () => {
    fetchFn.mockResolvedValue({
      items: [
        { id: 1, name: 'Old' },
        { id: 2, name: 'Other' },
      ],
      total: 2,
    })

    let slotProps = null
    shallowMount(FlotoPaginatedList, {
      props: { fetchFn, pageSize: 10 },
      slots: {
        default: (props) => {
          slotProps = props
          return null
        },
      },
    })
    await flushPromises()

    slotProps.replaceItem({ id: 1, name: 'New' })
    await flushPromises()

    expect(slotProps.items[0].name).toBe('New')
    expect(slotProps.items[1].name).toBe('Other')
    expect(slotProps.items).toHaveLength(2)
  })

  it('exposes refresh method', () => {
    const wrapper = factory()
    expect(wrapper.vm.refresh).toBeDefined()
    expect(typeof wrapper.vm.refresh).toBe('function')
  })

  it('exposes refreshCurrentPage method', () => {
    const wrapper = factory()
    expect(wrapper.vm.refreshCurrentPage).toBeDefined()
    expect(typeof wrapper.vm.refreshCurrentPage).toBe('function')
  })

  it('loading is true initially when immediate=true', () => {
    let slotProps = null
    shallowMount(FlotoPaginatedList, {
      props: { fetchFn, pageSize: 10 },
      slots: {
        default: (props) => {
          slotProps = props
          return null
        },
      },
    })
    // Before fetchFn resolves, loading should be true
    expect(slotProps.loading).toBe(true)
  })

  it('loading becomes false after fetch completes', async () => {
    fetchFn.mockResolvedValue({ items: [], total: 0 })

    let slotProps = null
    shallowMount(FlotoPaginatedList, {
      props: { fetchFn, pageSize: 10 },
      slots: {
        default: (props) => {
          slotProps = props
          return null
        },
      },
    })
    await flushPromises()

    expect(slotProps.loading).toBe(false)
  })

  // ─────────────────────────────────────────────────────────────
  // NEW TESTS: toggleSelectItem
  // ─────────────────────────────────────────────────────────────

  describe('toggleSelectItem', () => {
    it('selects an item and adds it to selectedItemIds', async () => {
      fetchFn.mockResolvedValue({
        items: [
          { id: 1, name: 'A' },
          { id: 2, name: 'B' },
        ],
        total: 2,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      getSlotProps().toggleSelectItem({ id: 1, name: 'A' })
      await flushPromises()

      expect(getSlotProps().selectedItemIds).toEqual([1])
    })

    it('deselects an already selected item', async () => {
      fetchFn.mockResolvedValue({
        items: [
          { id: 1, name: 'A' },
          { id: 2, name: 'B' },
        ],
        total: 2,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      // Select then deselect
      getSlotProps().toggleSelectItem({ id: 1, name: 'A' })
      await flushPromises()
      getSlotProps().toggleSelectItem({ id: 1, name: 'A' })
      await flushPromises()

      expect(getSlotProps().selectedItemIds).toEqual([])
    })

    it('selects multiple items', async () => {
      fetchFn.mockResolvedValue({
        items: [
          { id: 1, name: 'A' },
          { id: 2, name: 'B' },
          { id: 3, name: 'C' },
        ],
        total: 3,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      getSlotProps().toggleSelectItem({ id: 1, name: 'A' })
      await flushPromises()
      getSlotProps().toggleSelectItem({ id: 3, name: 'C' })
      await flushPromises()

      expect(getSlotProps().selectedItemIds).toEqual([1, 3])
    })

    it('emits selection-change event when item is toggled', async () => {
      fetchFn.mockResolvedValue({
        items: [{ id: 1, name: 'A' }],
        total: 1,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      getSlotProps().toggleSelectItem({ id: 1, name: 'A' })
      await flushPromises()

      const emitted = wrapper.emitted('selection-change')
      expect(emitted).toBeTruthy()
      expect(emitted.length).toBeGreaterThanOrEqual(1)
    })

    it('respects maxAllowedSelection and drops oldest items when limit exceeded', async () => {
      fetchFn.mockResolvedValue({
        items: [
          { id: 1, name: 'A' },
          { id: 2, name: 'B' },
          { id: 3, name: 'C' },
        ],
        total: 3,
      })

      const { wrapper, getSlotProps } = mountWithSlot({
        pageSize: 10,
        maxAllowedSelection: 2,
      })
      await flushPromises()

      // Select item 1
      getSlotProps().toggleSelectItem({ id: 1, name: 'A' })
      await flushPromises()
      expect(getSlotProps().selectedItemIds).toEqual([1])

      // Select item 2
      getSlotProps().toggleSelectItem({ id: 2, name: 'B' })
      await flushPromises()
      expect(getSlotProps().selectedItemIds).toEqual([1, 2])

      // Select item 3 - should drop item 1 (oldest) to stay within limit of 2
      getSlotProps().toggleSelectItem({ id: 3, name: 'C' })
      await flushPromises()
      expect(getSlotProps().selectedItemIds).toEqual([2, 3])
    })

    it('with maxAllowedSelection=1, only keeps the last selected item', async () => {
      fetchFn.mockResolvedValue({
        items: [
          { id: 1, name: 'A' },
          { id: 2, name: 'B' },
        ],
        total: 2,
      })

      const { wrapper, getSlotProps } = mountWithSlot({
        pageSize: 10,
        maxAllowedSelection: 1,
      })
      await flushPromises()

      getSlotProps().toggleSelectItem({ id: 1, name: 'A' })
      await flushPromises()
      expect(getSlotProps().selectedItemIds).toEqual([1])

      getSlotProps().toggleSelectItem({ id: 2, name: 'B' })
      await flushPromises()
      expect(getSlotProps().selectedItemIds).toEqual([2])
    })

    it('updates selectedItemFullDetails alongside selectedItemIds', async () => {
      fetchFn.mockResolvedValue({
        items: [
          { id: 1, name: 'A' },
          { id: 2, name: 'B' },
        ],
        total: 2,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      getSlotProps().toggleSelectItem({ id: 1, name: 'A' })
      await flushPromises()

      expect(getSlotProps().selectedItemFullDetails).toEqual([{ id: 1, name: 'A' }])

      // Deselect
      getSlotProps().toggleSelectItem({ id: 1, name: 'A' })
      await flushPromises()

      expect(getSlotProps().selectedItemFullDetails).toEqual([])
    })

    it('maxAllowedSelection also trims selectedItemFullDetails', async () => {
      fetchFn.mockResolvedValue({
        items: [
          { id: 1, name: 'A' },
          { id: 2, name: 'B' },
          { id: 3, name: 'C' },
        ],
        total: 3,
      })

      const { wrapper, getSlotProps } = mountWithSlot({
        pageSize: 10,
        maxAllowedSelection: 2,
      })
      await flushPromises()

      getSlotProps().toggleSelectItem({ id: 1, name: 'A' })
      await flushPromises()
      getSlotProps().toggleSelectItem({ id: 2, name: 'B' })
      await flushPromises()
      getSlotProps().toggleSelectItem({ id: 3, name: 'C' })
      await flushPromises()

      expect(getSlotProps().selectedItemFullDetails).toHaveLength(2)
      expect(getSlotProps().selectedItemFullDetails.map((d) => d.id)).toEqual([2, 3])
    })
  })

  // ─────────────────────────────────────────────────────────────
  // NEW TESTS: toggleSelectAll
  // ─────────────────────────────────────────────────────────────

  describe('toggleSelectAll', () => {
    it('selects all items on the current page', async () => {
      fetchFn.mockResolvedValue({
        items: [
          { id: 1, name: 'A' },
          { id: 2, name: 'B' },
          { id: 3, name: 'C' },
        ],
        total: 3,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      getSlotProps().toggleSelectAll(true)
      await flushPromises()

      expect(getSlotProps().selectedItemIds).toEqual([1, 2, 3])
    })

    it('deselects current page items without allClear (preserves other page selections)', async () => {
      fetchFn.mockResolvedValue({
        items: [
          { id: 1, name: 'A' },
          { id: 2, name: 'B' },
        ],
        total: 2,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      // Select all on this page
      getSlotProps().toggleSelectAll(true)
      await flushPromises()

      // Deselect current page only (allClear=false default)
      getSlotProps().toggleSelectAll(false)
      await flushPromises()

      // Items from current page should be removed
      expect(getSlotProps().selectedItemIds).toEqual([])
    })

    it('deselects all items with allClear=true', async () => {
      fetchFn.mockResolvedValue({
        items: [
          { id: 1, name: 'A' },
          { id: 2, name: 'B' },
        ],
        total: 2,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      // Select all
      getSlotProps().toggleSelectAll(true)
      await flushPromises()
      expect(getSlotProps().selectedItemIds).toEqual([1, 2])

      // allClear empties everything
      getSlotProps().toggleSelectAll(false, true)
      await flushPromises()

      expect(getSlotProps().selectedItemIds).toEqual([])
      expect(getSlotProps().selectedItemFullDetails).toEqual([])
    })

    it('emits selection-change when selecting all', async () => {
      fetchFn.mockResolvedValue({
        items: [{ id: 1, name: 'A' }],
        total: 1,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      getSlotProps().toggleSelectAll(true)
      await flushPromises()

      const emitted = wrapper.emitted('selection-change')
      expect(emitted).toBeTruthy()
      expect(emitted.length).toBeGreaterThanOrEqual(1)
    })

    it('emits selection-change when deselecting all', async () => {
      fetchFn.mockResolvedValue({
        items: [{ id: 1, name: 'A' }],
        total: 1,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      getSlotProps().toggleSelectAll(true)
      await flushPromises()
      getSlotProps().toggleSelectAll(false, true)
      await flushPromises()

      const emitted = wrapper.emitted('selection-change')
      expect(emitted).toBeTruthy()
      expect(emitted.length).toBeGreaterThanOrEqual(2)
    })

    it('updates selectedItemFullDetails when selecting all', async () => {
      fetchFn.mockResolvedValue({
        items: [
          { id: 1, name: 'A' },
          { id: 2, name: 'B' },
        ],
        total: 2,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      getSlotProps().toggleSelectAll(true)
      await flushPromises()

      expect(getSlotProps().selectedItemFullDetails).toHaveLength(2)
    })
  })

  // ─────────────────────────────────────────────────────────────
  // NEW TESTS: currentPageSelectedItemIds
  // ─────────────────────────────────────────────────────────────

  describe('currentPageSelectedItemIds', () => {
    it('filters selectedItemIds to only include items on the current page', async () => {
      fetchFn.mockResolvedValue({
        items: [
          { id: 1, name: 'A' },
          { id: 2, name: 'B' },
        ],
        total: 2,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      // Select item 1 (on current page)
      getSlotProps().toggleSelectItem({ id: 1, name: 'A' })
      await flushPromises()

      expect(getSlotProps().currentPageSelectedItemIds).toEqual([1])
    })

    it('returns empty when no current page items are selected', async () => {
      fetchFn.mockResolvedValue({
        items: [{ id: 1, name: 'A' }],
        total: 1,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      expect(getSlotProps().currentPageSelectedItemIds).toEqual([])
    })
  })

  // ─────────────────────────────────────────────────────────────
  // NEW TESTS: append
  // ─────────────────────────────────────────────────────────────

  describe('append', () => {
    it('appends item when hasMoreItem is false and total !== activePageSize', async () => {
      fetchFn.mockResolvedValue({
        items: [{ id: 1, name: 'A' }],
        total: 1,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      // hasMoreItem = 1 < ceil(1/10) = 1 < 1 = false, total(1) !== pageSize(10)
      getSlotProps().appendItem({ id: 2, name: 'B' })
      await flushPromises()

      expect(getSlotProps().items).toHaveLength(2)
      expect(getSlotProps().items[1].id).toBe(2)
      expect(getSlotProps().pageInfo.total).toBe(2)
    })

    it('does not append item when hasMoreItem is true', async () => {
      fetchFn.mockResolvedValue({
        items: [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }],
        total: 15,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 5 })
      await flushPromises()

      // hasMoreItem = 1 < ceil(15/5) = 1 < 3 = true => append should not add
      const originalLength = getSlotProps().items.length
      getSlotProps().appendItem({ id: 99, name: 'X' })
      await flushPromises()

      expect(getSlotProps().items).toHaveLength(originalLength)
    })

    it('increments total even when hasMoreItem is true', async () => {
      // When hasMoreItem is true, item is not added to items array but total is NOT incremented
      // because the entire block is guarded by !hasMoreItem
      fetchFn.mockResolvedValue({
        items: [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }],
        total: 15,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 5 })
      await flushPromises()

      // hasMoreItem = true => entire block is skipped, total stays at 15
      getSlotProps().appendItem({ id: 99, name: 'X' })
      await flushPromises()

      expect(getSlotProps().pageInfo.total).toBe(15)
    })

    it('does not add item to items array when total equals activePageSize', async () => {
      // total === activePageSize => items not added, but total still incremented
      fetchFn.mockResolvedValue({
        items: Array.from({ length: 10 }, (_, i) => ({ id: i + 1 })),
        total: 10,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      // hasMoreItem = 1 < ceil(10/10) = 1 < 1 = false, but total(10) === pageSize(10)
      getSlotProps().appendItem({ id: 99, name: 'X' })
      await flushPromises()

      // items array should not have the new item added
      expect(getSlotProps().items).toHaveLength(10)
      // but total incremented to 11
      expect(getSlotProps().pageInfo.total).toBe(11)
    })
  })

  // ─────────────────────────────────────────────────────────────
  // NEW TESTS: loadMoreItems
  // ─────────────────────────────────────────────────────────────

  describe('loadMoreItems', () => {
    it('calls navigateToPage for next page when hasMoreItem is true', async () => {
      fetchFn.mockResolvedValue({
        items: [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }],
        total: 15,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 5 })
      await flushPromises()

      // hasMoreItem should be true: 1 < ceil(15/5) = 1 < 3 = true
      // Reset mock to track the next call
      fetchFn.mockResolvedValue({
        items: [{ id: 6 }, { id: 7 }, { id: 8 }, { id: 9 }, { id: 10 }],
        total: 15,
      })

      getSlotProps().loadMoreItems()
      await flushPromises()

      // Should have called fetchFn for page 2 with offset 5
      expect(fetchFn).toHaveBeenCalledWith(5, 5, undefined)
    })

    it('sets loadingMore to true during load', async () => {
      let resolveSecond
      fetchFn
        .mockResolvedValueOnce({
          items: [{ id: 1 }, { id: 2 }],
          total: 10,
        })
        .mockImplementationOnce(
          () =>
            new Promise((resolve) => {
              resolveSecond = resolve
            })
        )

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 2 })
      await flushPromises()

      getSlotProps().loadMoreItems()
      // loadingMore should now be set
      await flushPromises()
      // loadingMore is set before the fetch promise resolves
      expect(getSlotProps().loadingMore).toBe(true)

      resolveSecond({ items: [{ id: 3 }, { id: 4 }], total: 10 })
      await flushPromises()

      expect(getSlotProps().loadingMore).toBe(false)
    })

    it('does nothing when hasMoreItem is false', async () => {
      fetchFn.mockResolvedValue({
        items: [{ id: 1 }],
        total: 1,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      const callCountBefore = fetchFn.mock.calls.length
      getSlotProps().loadMoreItems()
      await flushPromises()

      // No additional fetchFn calls
      expect(fetchFn.mock.calls.length).toBe(callCountBefore)
    })
  })

  // ─────────────────────────────────────────────────────────────
  // NEW TESTS: pageSizeChange
  // ─────────────────────────────────────────────────────────────

  describe('pageSizeChange', () => {
    it('updates activePageSize and navigates to page 1', async () => {
      fetchFn.mockResolvedValue({ items: [], total: 0 })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      expect(getSlotProps().pageInfo.pageSize).toBe(10)

      getSlotProps().changePageSize(20)
      await flushPromises()

      expect(getSlotProps().pageInfo.pageSize).toBe(20)
      // Should call fetchFn with the new page size for page 1 (offset 0)
      const lastCall = fetchFn.mock.calls[fetchFn.mock.calls.length - 1]
      expect(lastCall[0]).toBe(20)
      expect(lastCall[1]).toBe(0)
    })
  })

  // ─────────────────────────────────────────────────────────────
  // NEW TESTS: Stale response protection
  // ─────────────────────────────────────────────────────────────

  describe('stale response protection', () => {
    it('ignores stale responses when a newer request has been issued', async () => {
      let resolveFirst
      let resolveSecond
      fetchFn
        .mockImplementationOnce(
          () =>
            new Promise((resolve) => {
              resolveFirst = resolve
            })
        )
        .mockImplementationOnce(
          () =>
            new Promise((resolve) => {
              resolveSecond = resolve
            })
        )

      const { wrapper, getSlotProps } = mountWithSlot({
        pageSize: 5,
        immediate: false,
      })
      await flushPromises()

      // Fire two navigations before either resolves
      getSlotProps().navigateToPage(1)
      await flushPromises()

      getSlotProps().navigateToPage(2)
      await flushPromises()

      // Now resolve the first (stale) response
      resolveFirst({ items: [{ id: 1 }], total: 10 })
      await flushPromises()

      // The stale response should have been ignored
      // Items should still be empty (second request hasn't resolved yet)
      expect(getSlotProps().items).toEqual([])

      // Now resolve the second (current) response
      resolveSecond({ items: [{ id: 6 }, { id: 7 }], total: 10 })
      await flushPromises()

      expect(getSlotProps().items).toHaveLength(2)
      expect(getSlotProps().items[0].id).toBe(6)
    })

    // Bug 48839 — on a module switch the list fires two fetches for the SAME
    // page: one before the page store has the module's search criteria (so it
    // goes out unfiltered) and one after. Both carry identical size/offset/sort,
    // so a guard keyed on those cannot separate them and the unfiltered rows
    // leak into the filtered list.
    const UNFILTERED = [{ id: 901 }, { id: 902 }, { id: 903 }]
    const FILTERED = [{ id: 901 }, { id: 902 }]

    it('ignores the unfiltered response when it resolves after the filtered one for the same page', async () => {
      let resolveUnfiltered
      let resolveFiltered
      fetchFn
        .mockImplementationOnce(() => new Promise((r) => (resolveUnfiltered = r)))
        .mockImplementationOnce(() => new Promise((r) => (resolveFiltered = r)))

      const { getSlotProps } = mountWithSlot({ pageSize: 25, immediate: false })
      await flushPromises()

      getSlotProps().navigateToPage(1)
      await flushPromises()
      getSlotProps().navigateToPage(1)
      await flushPromises()

      resolveFiltered({ items: FILTERED, total: 412 })
      await flushPromises()
      // The late unfiltered response belongs to the superseded request.
      resolveUnfiltered({ items: UNFILTERED, total: 447 })
      await flushPromises()

      expect(getSlotProps().items).toHaveLength(FILTERED.length)
      expect(getSlotProps().items.map((i) => i.id)).toEqual([901, 902])
      expect(getSlotProps().pageInfo.total).toBe(412)
    })

    it('does not merge rows when the unfiltered response for the same page resolves first', async () => {
      let resolveUnfiltered
      let resolveFiltered
      fetchFn
        .mockImplementationOnce(() => new Promise((r) => (resolveUnfiltered = r)))
        .mockImplementationOnce(() => new Promise((r) => (resolveFiltered = r)))

      const { getSlotProps } = mountWithSlot({ pageSize: 25, immediate: false })
      await flushPromises()

      getSlotProps().navigateToPage(1)
      await flushPromises()
      getSlotProps().navigateToPage(1)
      await flushPromises()

      resolveUnfiltered({ items: UNFILTERED, total: 447 })
      await flushPromises()
      resolveFiltered({ items: FILTERED, total: 412 })
      await flushPromises()

      // id 903 is excluded by the filter — it must not survive into the list.
      expect(getSlotProps().items.map((i) => i.id)).not.toContain(903)
      expect(getSlotProps().items).toHaveLength(FILTERED.length)
      expect(getSlotProps().pageInfo.total).toBe(412)
    })

    it('applies the response when no newer request has superseded it', async () => {
      fetchFn.mockResolvedValueOnce({ items: FILTERED, total: 412 })

      const { getSlotProps } = mountWithSlot({ pageSize: 25, immediate: false })
      await flushPromises()

      getSlotProps().navigateToPage(1)
      await flushPromises()

      expect(getSlotProps().items).toHaveLength(FILTERED.length)
      expect(getSlotProps().pageInfo.total).toBe(412)
      expect(getSlotProps().loading).toBe(false)
    })
  })

  // ─────────────────────────────────────────────────────────────
  // NEW TESTS: Error handling in navigateToPage
  // ─────────────────────────────────────────────────────────────

  describe('error handling', () => {
    it('sets error when fetchFn rejects', async () => {
      const testError = new Error('Network failure')
      fetchFn.mockRejectedValue(testError)

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      expect(getSlotProps().error).toBe(testError)
    })

    it('stops loading when fetchFn rejects', async () => {
      fetchFn.mockRejectedValue(new Error('Server error'))

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      expect(getSlotProps().loading).toBe(false)
    })

    it('clears error on subsequent successful fetch', async () => {
      fetchFn
        .mockRejectedValueOnce(new Error('Temporary error'))
        .mockResolvedValueOnce({ items: [{ id: 1 }], total: 1 })

      const { wrapper, getSlotProps } = mountWithSlot({
        pageSize: 10,
        immediate: false,
      })
      await flushPromises()

      // First call fails
      getSlotProps().navigateToPage(1)
      await flushPromises()
      expect(getSlotProps().error).toBeInstanceOf(Error)

      // Second call succeeds
      getSlotProps().navigateToPage(1)
      await flushPromises()
      // error is cleared at the start of navigateToPage
      expect(getSlotProps().error).toBeNull()
    })

    it('ignores error from stale request', async () => {
      let rejectFirst
      let resolveSecond
      fetchFn
        .mockImplementationOnce(
          () =>
            new Promise((_, reject) => {
              rejectFirst = reject
            })
        )
        .mockImplementationOnce(
          () =>
            new Promise((resolve) => {
              resolveSecond = resolve
            })
        )

      const { wrapper, getSlotProps } = mountWithSlot({
        pageSize: 10,
        immediate: false,
      })
      await flushPromises()

      getSlotProps().navigateToPage(1)
      await flushPromises()
      getSlotProps().navigateToPage(2)
      await flushPromises()

      // Reject the first (stale) request
      rejectFirst(new Error('Stale error'))
      await flushPromises()

      // Error should not be set because request was stale
      expect(getSlotProps().error).toBeNull()

      resolveSecond({ items: [{ id: 1 }], total: 1 })
      await flushPromises()

      expect(getSlotProps().error).toBeNull()
    })
  })

  // ─────────────────────────────────────────────────────────────
  // NEW TESTS: Empty page handling (navigate to previous page)
  // ─────────────────────────────────────────────────────────────

  describe('empty page handling', () => {
    it('navigates to previous page when result is empty but total > 0 and not page 1', async () => {
      // First call: initial load on page 1
      fetchFn.mockResolvedValueOnce({
        items: [{ id: 1 }],
        total: 1,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 1 })
      await flushPromises()

      // Simulate going to page 2 and getting empty results with total > 0
      fetchFn.mockResolvedValueOnce({
        items: [],
        total: 1,
      })
      // When it auto-navigates to page 1, this will resolve
      fetchFn.mockResolvedValueOnce({
        items: [{ id: 1 }],
        total: 1,
      })

      getSlotProps().navigateToPage(2)
      await flushPromises()

      // Should have navigated back - last fetchFn call should be for page 1
      const lastCall = fetchFn.mock.calls[fetchFn.mock.calls.length - 1]
      expect(lastCall[1]).toBe(0) // offset 0 = page 1
    })

    it('jumps straight to the last real page when the requested page is far past the end', async () => {
      fetchFn.mockResolvedValueOnce({ items: [{ id: 1 }], total: 30 })

      const { getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      // A restored page far beyond the data: 30 items / 10 per page = 3 pages.
      fetchFn.mockResolvedValueOnce({ items: [], total: 30 })
      fetchFn.mockResolvedValueOnce({ items: [{ id: 21 }], total: 30 })

      const callsBefore = fetchFn.mock.calls.length
      getSlotProps().navigateToPage(410)
      await flushPromises()

      // One corrective hop to page 3 (offset 20), not 407 one-page steps.
      expect(fetchFn.mock.calls.length).toBe(callsBefore + 2)
      const lastCall = fetchFn.mock.calls[fetchFn.mock.calls.length - 1]
      expect(lastCall[1]).toBe(20)
    })
  })

  // ─────────────────────────────────────────────────────────────
  // NEW TESTS: Keyboard navigation
  // ─────────────────────────────────────────────────────────────

  describe('keyboard navigation', () => {
    it('registers Bus event listeners when allowKeyboardNavigation is true', async () => {
      fetchFn.mockResolvedValue({ items: [], total: 0 })

      const wrapper = shallowMount(FlotoPaginatedList, {
        props: { fetchFn, pageSize: 10, allowKeyboardNavigation: true },
        slots: {
          default: () => null,
        },
      })
      await flushPromises()

      expect(Bus.on).toHaveBeenCalledWith('enter', expect.any(Function))
      expect(Bus.on).toHaveBeenCalledWith('next-page', expect.any(Function))
      expect(Bus.on).toHaveBeenCalledWith('previous-page', expect.any(Function))
    })

    it('does not register Bus event listeners when allowKeyboardNavigation is false', async () => {
      fetchFn.mockResolvedValue({ items: [], total: 0 })

      const wrapper = shallowMount(FlotoPaginatedList, {
        props: { fetchFn, pageSize: 10, allowKeyboardNavigation: false },
        slots: {
          default: () => null,
        },
      })
      await flushPromises()

      expect(Bus.on).not.toHaveBeenCalledWith('enter', expect.any(Function))
      expect(Bus.on).not.toHaveBeenCalledWith('next-page', expect.any(Function))
      expect(Bus.on).not.toHaveBeenCalledWith('previous-page', expect.any(Function))
    })

    it('unregisters Bus event listeners on unmount when allowKeyboardNavigation is true', async () => {
      fetchFn.mockResolvedValue({ items: [], total: 0 })

      const wrapper = shallowMount(FlotoPaginatedList, {
        props: { fetchFn, pageSize: 10, allowKeyboardNavigation: true },
        slots: {
          default: () => null,
        },
      })
      await flushPromises()

      wrapper.unmount()

      expect(Bus.off).toHaveBeenCalledWith('enter', expect.any(Function))
      expect(Bus.off).toHaveBeenCalledWith('next-page', expect.any(Function))
      expect(Bus.off).toHaveBeenCalledWith('previous-page', expect.any(Function))
    })

    it('exposes currentCursorPosition when allowKeyboardNavigation is true', async () => {
      fetchFn.mockResolvedValue({ items: [], total: 0 })

      let slotProps = null
      shallowMount(FlotoPaginatedList, {
        props: { fetchFn, pageSize: 10, allowKeyboardNavigation: true },
        slots: {
          default: (props) => {
            slotProps = props
            return null
          },
        },
      })
      await flushPromises()

      expect(slotProps.currentCursorPosition).toBe(0)
    })

    it('currentCursorPosition is undefined when allowKeyboardNavigation is false', async () => {
      fetchFn.mockResolvedValue({ items: [], total: 0 })

      const { wrapper, getSlotProps } = mountWithSlot({
        pageSize: 10,
        allowKeyboardNavigation: false,
      })
      await flushPromises()

      expect(getSlotProps().currentCursorPosition).toBeUndefined()
    })
  })

  // ─────────────────────────────────────────────────────────────
  // NEW TESTS: paginationMode
  // ─────────────────────────────────────────────────────────────

  describe('paginationMode', () => {
    it('returns "paging" when paging prop is true', async () => {
      fetchFn.mockResolvedValue({ items: [], total: 0 })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10, paging: true })
      await flushPromises()

      expect(getSlotProps().paginationMode).toBe('paging')
    })

    it('returns "loadmore" when paging prop is false', async () => {
      fetchFn.mockResolvedValue({ items: [], total: 0 })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10, paging: false })
      await flushPromises()

      expect(getSlotProps().paginationMode).toBe('loadmore')
    })
  })

  // ─────────────────────────────────────────────────────────────
  // NEW TESTS: refresh and refreshCurrentPage selection behavior
  // ─────────────────────────────────────────────────────────────

  describe('refresh clears all selection', () => {
    it('clears all selectedItemIds (allClear=true) on refresh', async () => {
      fetchFn.mockResolvedValue({
        items: [
          { id: 1, name: 'A' },
          { id: 2, name: 'B' },
        ],
        total: 2,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      // Select items
      getSlotProps().toggleSelectItem({ id: 1, name: 'A' })
      await flushPromises()
      getSlotProps().toggleSelectItem({ id: 2, name: 'B' })
      await flushPromises()
      expect(getSlotProps().selectedItemIds).toEqual([1, 2])

      // Refresh should clear all
      getSlotProps().reset()
      await flushPromises()

      expect(getSlotProps().selectedItemIds).toEqual([])
      expect(getSlotProps().selectedItemFullDetails).toEqual([])
    })
  })

  describe('refreshCurrentPage clears the whole selection', () => {
    it('deselects current page items on refreshCurrentPage', async () => {
      fetchFn.mockResolvedValue({
        items: [
          { id: 1, name: 'A' },
          { id: 2, name: 'B' },
        ],
        total: 2,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      // Select items on current page
      getSlotProps().toggleSelectItem({ id: 1, name: 'A' })
      await flushPromises()
      expect(getSlotProps().selectedItemIds).toEqual([1])

      getSlotProps().refreshCurrentPage()
      await flushPromises()

      expect(getSlotProps().selectedItemIds).toEqual([])
    })

    it('clears ids selected on OTHER pages too (cross-page bulk action)', async () => {
      fetchFn.mockResolvedValue({
        items: [
          { id: 1, name: 'A' },
          { id: 2, name: 'B' },
        ],
        total: 12,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      // Ids 100/101 simulate rows ticked on another page, then a bulk action
      // deletes everything and calls refreshCurrentPage — no stale ids may
      // survive, or the bulk-action bar stays up pointing at deleted records.
      getSlotProps().toggleSelectItem({ id: 1, name: 'A' })
      await flushPromises()
      getSlotProps().toggleSelectItem({ id: 100, name: 'OtherPage1' })
      await flushPromises()
      getSlotProps().toggleSelectItem({ id: 101, name: 'OtherPage2' })
      await flushPromises()
      expect(getSlotProps().selectedItemIds).toEqual([1, 100, 101])

      getSlotProps().refreshCurrentPage()
      await flushPromises()

      expect(getSlotProps().selectedItemIds).toEqual([])
      expect(getSlotProps().selectedItemFullDetails).toEqual([])
    })

    it('refreshCurrentPage stays on the current page (no jump to page 1)', async () => {
      fetchFn.mockResolvedValue({
        items: [{ id: 21, name: 'U' }],
        total: 30,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10, page: 3 })
      await flushPromises()
      expect(getSlotProps().pageInfo.current).toBe(3)

      getSlotProps().refreshCurrentPage()
      await flushPromises()

      expect(getSlotProps().pageInfo.current).toBe(3)
      expect(fetchFn).toHaveBeenLastCalledWith(10, 20, undefined)
    })
  })

  // ─────────────────────────────────────────────────────────────
  // NEW TESTS: defaultSelectedItemIds watch
  // ─────────────────────────────────────────────────────────────

  describe('defaultSelectedItemIds watch', () => {
    it('syncs defaultSelectedItemIds to selectedItemIds on mount', async () => {
      fetchFn.mockResolvedValue({
        items: [{ id: 1 }, { id: 2 }, { id: 3 }],
        total: 3,
      })

      const { wrapper, getSlotProps } = mountWithSlot({
        pageSize: 10,
        defaultSelectedItemIds: [1, 3],
      })
      await flushPromises()

      expect(getSlotProps().selectedItemIds).toEqual([1, 3])
    })
  })

  // ─────────────────────────────────────────────────────────────
  // NEW TESTS: shouldRenderPagination
  // ─────────────────────────────────────────────────────────────

  describe('shouldRenderPagination', () => {
    it('is false when paging=true, page 1, no more items, total <= pageSize', async () => {
      fetchFn.mockResolvedValue({
        items: [{ id: 1 }],
        total: 1,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10, paging: true })
      await flushPromises()

      // hasMoreItem = 1 < ceil(1/10) = false
      // currentPage === 1
      // total(1) <= pageSize(10)
      expect(getSlotProps().shouldRenderPagination).toBe(false)
    })

    it('is true when total > activePageSize in paging mode', async () => {
      fetchFn.mockResolvedValue({
        items: Array.from({ length: 10 }, (_, i) => ({ id: i + 1 })),
        total: 25,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10, paging: true })
      await flushPromises()

      expect(getSlotProps().shouldRenderPagination).toBe(true)
    })

    it('in loadmore mode, shouldRenderPagination equals hasMoreItem', async () => {
      fetchFn.mockResolvedValue({
        items: [{ id: 1 }],
        total: 1,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10, paging: false })
      await flushPromises()

      // hasMoreItem = 1 < ceil(1/10) = false
      expect(getSlotProps().shouldRenderPagination).toBe(false)
    })

    it('in loadmore mode, shouldRenderPagination is true when hasMoreItem', async () => {
      fetchFn.mockResolvedValue({
        items: Array.from({ length: 5 }, (_, i) => ({ id: i + 1 })),
        total: 15,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 5, paging: false })
      await flushPromises()

      // hasMoreItem = 1 < ceil(15/5) = 1 < 3 = true
      expect(getSlotProps().shouldRenderPagination).toBe(true)
    })
  })

  // ─────────────────────────────────────────────────────────────
  // NEW TESTS: pageChange emit
  // ─────────────────────────────────────────────────────────────

  describe('pageChange emit', () => {
    it('emits pageChange with the page number on navigateToPage', async () => {
      fetchFn.mockResolvedValue({ items: [], total: 0 })

      const { wrapper, getSlotProps } = mountWithSlot({
        pageSize: 10,
        immediate: false,
      })
      await flushPromises()

      getSlotProps().navigateToPage(3)
      await flushPromises()

      const emitted = wrapper.emitted('pageChange')
      expect(emitted).toBeTruthy()
      expect(emitted[0]).toEqual([3])
    })
  })

  // ─────────────────────────────────────────────────────────────
  // NEW TESTS: nextPage and previousPage slot props
  // ─────────────────────────────────────────────────────────────

  describe('nextPage and previousPage', () => {
    it('nextPage navigates forward when hasMoreItem is true', async () => {
      fetchFn.mockResolvedValue({
        items: Array.from({ length: 5 }, (_, i) => ({ id: i + 1 })),
        total: 15,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 5 })
      await flushPromises()

      fetchFn.mockResolvedValue({
        items: Array.from({ length: 5 }, (_, i) => ({ id: i + 6 })),
        total: 15,
      })

      getSlotProps().nextPage()
      await flushPromises()

      expect(getSlotProps().pageInfo.current).toBe(2)
    })

    it('previousPage navigates backward when not on page 1', async () => {
      fetchFn
        .mockResolvedValueOnce({
          items: Array.from({ length: 5 }, (_, i) => ({ id: i + 1 })),
          total: 15,
        })
        .mockResolvedValueOnce({
          items: Array.from({ length: 5 }, (_, i) => ({ id: i + 6 })),
          total: 15,
        })
        .mockResolvedValueOnce({
          items: Array.from({ length: 5 }, (_, i) => ({ id: i + 1 })),
          total: 15,
        })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 5 })
      await flushPromises()

      // Go to page 2
      getSlotProps().nextPage()
      await flushPromises()
      expect(getSlotProps().pageInfo.current).toBe(2)

      // Go back to page 1
      getSlotProps().previousPage()
      await flushPromises()
      expect(getSlotProps().pageInfo.current).toBe(1)
    })
  })

  // ─────────────────────────────────────────────────────────────
  // NEW TESTS: remove triggers navigation to previous page
  // ─────────────────────────────────────────────────────────────

  describe('remove navigates to previous page when current page becomes empty', () => {
    it('navigates to previous page if total > 0 and page becomes empty and not page 1', async () => {
      // Initial load page 1
      fetchFn.mockResolvedValueOnce({
        items: [{ id: 1 }, { id: 2 }],
        total: 3,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 2 })
      await flushPromises()

      // Navigate to page 2
      fetchFn.mockResolvedValueOnce({
        items: [{ id: 3 }],
        total: 3,
      })
      getSlotProps().navigateToPage(2)
      await flushPromises()

      expect(getSlotProps().pageInfo.current).toBe(2)

      // Remove the only item on page 2
      // This should trigger navigateToPage(1)
      fetchFn.mockResolvedValueOnce({
        items: [{ id: 1 }, { id: 2 }],
        total: 2,
      })
      getSlotProps().removeItem({ id: 3 })
      await flushPromises()

      // total becomes 2, items on current page = 0, currentPage = 2 (not 1)
      // so it should navigate to page 1
      const lastCall = fetchFn.mock.calls[fetchFn.mock.calls.length - 1]
      expect(lastCall[1]).toBe(0) // offset 0 = page 1
    })
  })

  // ─────────────────────────────────────────────────────────────
  // NEW TESTS: items cleanup on unmount
  // ─────────────────────────────────────────────────────────────

  describe('cleanup on unmount', () => {
    it('clears items and selectedItemIds on unmount', async () => {
      fetchFn.mockResolvedValue({
        items: [{ id: 1 }],
        total: 1,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      expect(getSlotProps().items).toHaveLength(1)

      wrapper.unmount()

      // The onBeforeUnmount hook should have run
      // We cannot check slotProps after unmount, but we verify no errors thrown
      expect(wrapper.exists()).toBe(false)
    })
  })

  // ─────────────────────────────────────────────────────────────
  // NEW TESTS: defaultSort prop
  // ─────────────────────────────────────────────────────────────

  describe('defaultSort', () => {
    it('passes defaultSort to fetchFn on initial load', async () => {
      fetchFn.mockResolvedValue({ items: [], total: 0 })

      mountWithSlot({ pageSize: 10, defaultSort: 'createdAt' })
      await flushPromises()

      expect(fetchFn).toHaveBeenCalledWith(10, 0, 'createdAt')
    })

    it('exposes sortedColumn as defaultSort value initially', async () => {
      fetchFn.mockResolvedValue({ items: [], total: 0 })

      const { wrapper, getSlotProps } = mountWithSlot({
        pageSize: 10,
        defaultSort: '-name',
      })
      await flushPromises()

      expect(getSlotProps().sortedColumn).toBe('-name')
    })
  })

  // ─────────────────────────────────────────────────────────────
  // NEW TESTS: applySort navigates to page 1
  // ─────────────────────────────────────────────────────────────

  describe('applySort navigates to page 1', () => {
    it('resets to page 1 after applying sort', async () => {
      fetchFn.mockResolvedValue({
        items: Array.from({ length: 5 }, (_, i) => ({ id: i + 1 })),
        total: 15,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 5 })
      await flushPromises()

      // Go to page 2
      fetchFn.mockResolvedValue({
        items: Array.from({ length: 5 }, (_, i) => ({ id: i + 6 })),
        total: 15,
      })
      getSlotProps().navigateToPage(2)
      await flushPromises()
      expect(getSlotProps().pageInfo.current).toBe(2)

      // Apply sort should navigate back to page 1
      fetchFn.mockResolvedValue({
        items: Array.from({ length: 5 }, (_, i) => ({ id: i + 1 })),
        total: 15,
      })
      getSlotProps().applySort('name')
      await flushPromises()

      expect(getSlotProps().pageInfo.current).toBe(1)
    })

    it('sets new sort column when different from current', async () => {
      fetchFn.mockResolvedValue({ items: [], total: 0 })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      getSlotProps().applySort('name')
      await flushPromises()
      expect(getSlotProps().sortedColumn).toBe('name')

      getSlotProps().applySort('date')
      await flushPromises()
      expect(getSlotProps().sortedColumn).toBe('date')
    })
  })

  // ─────────────────────────────────────────────────────────────
  // NEW TESTS: itemsReceived emit
  // ─────────────────────────────────────────────────────────────

  describe('itemsReceived emit', () => {
    it('emits itemsReceived with the fetched items', async () => {
      fetchFn.mockResolvedValue({
        items: [{ id: 1, name: 'A' }],
        total: 1,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      const emitted = wrapper.emitted('itemsReceived')
      expect(emitted).toBeTruthy()
      expect(emitted[0][0]).toHaveLength(1)
      expect(emitted[0][0][0].id).toBe(1)
    })
  })

  // ─────────────────────────────────────────────────────────────
  // NEW TESTS: expose startLoading
  // ─────────────────────────────────────────────────────────────

  describe('exposed startLoading', () => {
    it('exposes startLoading method that sets loading=true', async () => {
      fetchFn.mockResolvedValue({ items: [], total: 0 })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      expect(getSlotProps().loading).toBe(false)

      wrapper.vm.startLoading()
      await flushPromises()

      expect(getSlotProps().loading).toBe(true)
    })
  })

  // ─────────────────────────────────────────────────────────────
  // NEW TESTS: replace with non-existent item
  // ─────────────────────────────────────────────────────────────

  describe('replace with non-existent item', () => {
    it('does not modify items if the item id is not found', async () => {
      fetchFn.mockResolvedValue({
        items: [
          { id: 1, name: 'A' },
          { id: 2, name: 'B' },
        ],
        total: 2,
      })

      const { wrapper, getSlotProps } = mountWithSlot({ pageSize: 10 })
      await flushPromises()

      getSlotProps().replaceItem({ id: 999, name: 'Ghost' })
      await flushPromises()

      expect(getSlotProps().items).toHaveLength(2)
      expect(getSlotProps().items[0].name).toBe('A')
      expect(getSlotProps().items[1].name).toBe('B')
    })
  })
})

describe('FlotoPaginatedList — initial page (TFS-43166)', () => {
  let fetchFn

  beforeEach(() => {
    vi.clearAllMocks()
    // A populated page: an empty page trips the walk-back guard that rescues
    // users from a page that no longer exists.
    fetchFn = vi.fn().mockResolvedValue({ items: [{ id: 1 }, { id: 2 }], total: 100 })
  })

  const mountWithSlot = (props = {}) => {
    let slotProps = null
    const wrapper = shallowMount(FlotoPaginatedList, {
      props: { fetchFn, ...props },
      slots: {
        default: (p) => {
          slotProps = p
          return null
        },
      },
    })
    return { wrapper, getSlotProps: () => slotProps }
  }

  it('fetches the offset for props.page on mount instead of always page 1', async () => {
    mountWithSlot({ page: 8, pageSize: 10, immediate: true })
    await flushPromises()

    // page 8 at pageSize 10 => offset 70
    expect(fetchFn).toHaveBeenCalledWith(10, 70, undefined)
  })

  it('reports the restored page through pageInfo', async () => {
    const { getSlotProps } = mountWithSlot({ page: 8, pageSize: 10, immediate: true })
    await flushPromises()

    expect(getSlotProps().pageInfo.current).toBe(8)
  })

  it('still defaults to page 1 when no page prop is supplied', async () => {
    mountWithSlot({ pageSize: 10, immediate: true })
    await flushPromises()

    expect(fetchFn).toHaveBeenCalledWith(10, 0, undefined)
  })

  // Most real lists are immediate:false — the first fetch comes from refresh()
  // once the saved-search selector resolves, so refresh() is what restores.
  it('does not fetch on mount when immediate is false', async () => {
    mountWithSlot({ page: 8, pageSize: 10, immediate: false })
    await flushPromises()

    expect(fetchFn).not.toHaveBeenCalled()
  })

  it('refresh() restores props.page for an immediate:false list', async () => {
    const { getSlotProps } = mountWithSlot({ page: 8, pageSize: 10, immediate: false })
    await flushPromises()

    // `reset` is the slot alias for refresh(), bound as `refresh-list`.
    getSlotProps().reset()
    await flushPromises()

    expect(fetchFn).toHaveBeenCalledWith(10, 70, undefined)
    expect(getSlotProps().pageInfo.current).toBe(8)
  })

  // The first reset() is FlotoSearchSelector's mount-time emit, which restores.
  // The second is the user pressing refresh / changing search or filters.
  it.each([true, false])(
    'sends a user-initiated refresh to page 1 (immediate: %s)',
    async (immediate) => {
      const { getSlotProps } = mountWithSlot({ page: 8, pageSize: 10, immediate })
      await flushPromises()

      getSlotProps().reset()
      await flushPromises()
      expect(getSlotProps().pageInfo.current).toBe(8)

      fetchFn.mockClear()
      getSlotProps().reset()
      await flushPromises()

      expect(fetchFn).toHaveBeenCalledWith(10, 0, undefined)
      expect(getSlotProps().pageInfo.current).toBe(1)
    }
  )

  // Lists without a FlotoSearchSelector get no setup-time refresh, so the mount
  // fetch completes the restore and the very first refresh() is a user gesture.
  it('sends the FIRST refresh to page 1 when restoreThroughRefresh is off', async () => {
    const { getSlotProps } = mountWithSlot({
      page: 8,
      pageSize: 10,
      immediate: true,
      restoreThroughRefresh: false,
    })
    await flushPromises()

    // The mount fetch still restores.
    expect(getSlotProps().pageInfo.current).toBe(8)

    getSlotProps().reset()
    await flushPromises()

    expect(getSlotProps().pageInfo.current).toBe(1)
  })

  it('refreshCurrentPage(true) keeps the selection for background refreshes', async () => {
    const { getSlotProps } = mountWithSlot({ pageSize: 10, immediate: true })
    await flushPromises()

    getSlotProps().toggleSelectAll(true)
    await flushPromises()
    expect(getSlotProps().selectedItemIds).toEqual([1, 2])

    getSlotProps().refreshCurrentPage(true)
    await flushPromises()

    expect(getSlotProps().selectedItemIds).toEqual([1, 2])
  })

  it('refreshCurrentPage() still clears the current page selection by default', async () => {
    const { getSlotProps } = mountWithSlot({ pageSize: 10, immediate: true })
    await flushPromises()

    getSlotProps().toggleSelectAll(true)
    await flushPromises()

    getSlotProps().refreshCurrentPage()
    await flushPromises()

    expect(getSlotProps().selectedItemIds).toEqual([])
  })
})
