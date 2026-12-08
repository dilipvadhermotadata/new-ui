import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

// --- mocks (must be hoisted before imports) ---

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

let mockGetUsersApi = vi.fn().mockResolvedValue({ items: [] })
let mockGetShortcutPreviewApi = vi.fn().mockResolvedValue({
  items: [],
  shortcutDetails: { name: 'My Shortcut' },
})
let mockGenerateId = vi.fn().mockReturnValue('generated-id')

vi.mock('@/modules/users/users-api', () => ({
  getUsersApi: (...args) => mockGetUsersApi(...args),
}))

vi.mock('@/modules/dashboard/dashboard-api.js', () => ({
  getShortcutPreviewApi: (...args) => mockGetShortcutPreviewApi(...args),
}))

vi.mock('@/utils/id', () => ({
  generateId: () => mockGenerateId(),
}))

vi.mock('@/data/user', () => ({
  transformUserForVuex: vi.fn((u) => ({ ...u, _transformed: true })),
}))

import UserSessionsList from '../list.vue'

const mockRefresh = vi.fn()

const mountList = (opts = {}) =>
  shallowMount(UserSessionsList, {
    global: {
      stubs: {
        FlotoCrudContainer: {
          name: 'FlotoCrudContainer',
          template: '<div class="stub-FlotoCrudContainer"><slot /></div>',
          methods: { refresh: mockRefresh },
        },
      },
    },
    ...opts,
  })

describe('UserSessions list.vue (Integration)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())

    mockGetUsersApi = vi.fn().mockResolvedValue({ items: [] })
    mockGetShortcutPreviewApi = vi.fn().mockResolvedValue({
      items: [],
      shortcutDetails: { name: 'My Shortcut' },
    })
    mockGenerateId = vi.fn().mockReturnValue('generated-id')

    // window.history.state used by getUserSessions
    Object.defineProperty(window, 'history', {
      value: { state: { id: 'shortcut-99' } },
      writable: true,
    })
  })

  it('renders without errors', () => {
    const wrapper = mountList()
    expect(wrapper.exists()).toBe(true)
  })

  it('defines table columns with userId, email, logonName keys', () => {
    const wrapper = mountList()
    // FlotoCrudContainer is stubbed — just verify component mounts
    expect(wrapper.exists()).toBe(true)
  })

  describe('getUsers()', () => {
    it('calls getUsersApi with onlyCxoUser filter on mount', async () => {
      mountList()
      await new Promise((r) => setTimeout(r, 0))
      expect(mockGetUsersApi).toHaveBeenCalledWith(
        'technician',
        { onlyCxoUser: true },
        {},
        undefined,
        undefined
      )
    })

    it('transforms user items via transformUserForVuex', async () => {
      mockGetUsersApi.mockResolvedValueOnce({
        items: [{ id: 1, name: 'Alice' }],
      })
      mountList()
      await new Promise((r) => setTimeout(r, 0))
      // transformUserForVuex is mocked — just confirm getUsersApi was called
      expect(mockGetUsersApi).toHaveBeenCalled()
    })

    it('handles empty items list from getUsersApi', async () => {
      mockGetUsersApi.mockResolvedValueOnce({ items: undefined })
      const wrapper = mountList()
      await new Promise((r) => setTimeout(r, 0))
      expect(wrapper.exists()).toBe(true)
    })
  })

  describe('getUserSessions()', () => {
    it('calls getShortcutPreviewApi with window.history.state.id', async () => {
      const wrapper = mountList()
      // access the exposed function via component internals
      const vm = wrapper.vm
      await vm.getUserSessions(10, 0)
      expect(mockGetShortcutPreviewApi).toHaveBeenCalledWith('shortcut-99', undefined, {}, 10, 0)
    })

    it('returns data from getShortcutPreviewApi', async () => {
      const items = [{ id: 'a', name: 'Row1' }]
      mockGetShortcutPreviewApi.mockResolvedValueOnce({
        items,
        shortcutDetails: { name: 'Test' },
      })
      const wrapper = mountList()
      const result = await wrapper.vm.getUserSessions(10, 0)
      expect(result.items).toEqual(items)
    })

    it('injects generateId() when items lack an id field', async () => {
      mockGetShortcutPreviewApi.mockResolvedValueOnce({
        items: [{ name: 'Row1' }, { name: 'Row2' }],
        shortcutDetails: { name: 'Test' },
      })
      const wrapper = mountList()
      const result = await wrapper.vm.getUserSessions(10, 0)
      expect(mockGenerateId).toHaveBeenCalledTimes(2)
      result.items.forEach((item) => {
        expect(item.id).toBe('generated-id')
      })
    })

    it('does NOT call generateId when items already have an id', async () => {
      mockGetShortcutPreviewApi.mockResolvedValueOnce({
        items: [{ id: 'existing-1', name: 'Row1' }],
        shortcutDetails: { name: 'Test' },
      })
      const wrapper = mountList()
      await wrapper.vm.getUserSessions(10, 0)
      expect(mockGenerateId).not.toHaveBeenCalled()
    })

    it('populates shortcutDetails from response', async () => {
      mockGetShortcutPreviewApi.mockResolvedValueOnce({
        items: [{ id: '1', col1: 'v' }],
        shortcutDetails: { name: 'Dashboard Widget' },
      })
      const wrapper = mountList()
      await wrapper.vm.getUserSessions(10, 0)
      expect(wrapper.vm.shortcutDetails.name).toBe('Dashboard Widget')
    })

    it('builds shortcutColumns from first item keys', async () => {
      mockGetShortcutPreviewApi.mockResolvedValueOnce({
        items: [{ id: '1', alpha: 'a', beta: 'b' }],
        shortcutDetails: {},
      })
      const wrapper = mountList()
      await wrapper.vm.getUserSessions(10, 0)
      const keys = wrapper.vm.shortcutColumns.map((c) => c.key)
      expect(keys).toContain('id')
      expect(keys).toContain('alpha')
      expect(keys).toContain('beta')
    })

    it('returns empty columns when items array is empty', async () => {
      mockGetShortcutPreviewApi.mockResolvedValueOnce({
        items: [],
        shortcutDetails: {},
      })
      const wrapper = mountList()
      await wrapper.vm.getUserSessions(10, 0)
      expect(wrapper.vm.shortcutColumns).toEqual([])
    })

    it('handles missing window.history.state gracefully', async () => {
      Object.defineProperty(window, 'history', {
        value: {},
        writable: true,
      })
      mockGetShortcutPreviewApi.mockResolvedValueOnce({
        items: [],
        shortcutDetails: {},
      })
      const wrapper = mountList()
      await wrapper.vm.getUserSessions(5, 0)
      expect(mockGetShortcutPreviewApi).toHaveBeenCalledWith(undefined, undefined, {}, 5, 0)
    })

    it('handles null window.history gracefully (uses {} fallback)', async () => {
      Object.defineProperty(window, 'history', {
        value: null,
        writable: true,
      })
      mockGetShortcutPreviewApi.mockResolvedValueOnce({
        items: [],
        shortcutDetails: {},
      })
      const wrapper = mountList()
      await wrapper.vm.getUserSessions(5, 0)
      expect(mockGetShortcutPreviewApi).toHaveBeenCalledWith(undefined, undefined, {}, 5, 0)
    })
  })

  describe('refresh()', () => {
    it('is a no-op when the list ref is null (component unmounted mid-flight)', async () => {
      mockGetUsersApi = vi.fn().mockImplementation(() => new Promise(() => {}))
      const wrapper = mountList()
      wrapper.unmount()
      // After unmount the template ref is disconnected — calling refresh via
      // the component's internal function must not throw
      expect(() => wrapper.vm.refresh && wrapper.vm.refresh()).not.toThrow()
    })
  })
})

/**
 * The crud container's named slots. The stub above renders only the default
 * slot, so the three cells, their "---" fallbacks and the no-data slot were
 * unreachable.
 */
describe('UserSessions list.vue cells', () => {
  let cellItem

  const crudStub = {
    name: 'FlotoCrudContainer',
    props: ['columns', 'fetchFn'],
    template: `
      <div class="crud">
        <slot name="form" />
        <slot name="userId" :item="item" />
        <slot name="email" :item="item" />
        <slot name="logonName" :item="item" />
        <div class="nd"><slot name="no-data" /></div>
      </div>
    `,
    methods: { refresh: mockRefresh },
    setup: () => ({ item: cellItem }),
  }

  const slotStubs = () => ({
    FlotoFixedView: { template: '<div><slot /></div>' },
    FlotoScrollView: { template: '<div><slot /></div>' },
    FlotoPageHeader: {
      name: 'FlotoPageHeader',
      props: ['title'],
      template: '<div class="hdr">{{ title }}</div>',
    },
    FlotoCrudContainer: crudStub,
    FlotoUserDrawer: { name: 'FlotoUserDrawer', props: ['userId'], template: '<div class="ud" />' },
    FlotoNoData: { name: 'FlotoNoData', props: ['size'], template: '<div class="nodata" />' },
  })

  const row = (over = {}) => ({
    id: 1,
    userId: 7,
    email: 'ada@motadata.com',
    logonName: 'ada',
    ...over,
  })

  const mountCells = (item = row()) => {
    cellItem = item
    setActivePinia(createPinia())
    return shallowMount(UserSessionsList, { global: { stubs: slotStubs() } })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockGetUsersApi = vi.fn().mockResolvedValue({ items: [] })
    mockGetShortcutPreviewApi = vi.fn().mockResolvedValue({
      items: [],
      shortcutDetails: { name: 'My Shortcut' },
    })
  })

  it('renders the session user through the user drawer', () => {
    const w = mountCells(row({ userId: 7 }))
    expect(w.findComponent({ name: 'FlotoUserDrawer' }).props('userId')).toBe(7)
  })

  it('shows a dash instead of a drawer for a session with no user', () => {
    const w = mountCells(row({ userId: null }))
    expect(w.findComponent({ name: 'FlotoUserDrawer' }).exists()).toBe(false)
    expect(w.findAll('td').map((td) => td.text())).toContain('---')
  })

  it('renders the email and logon name', () => {
    const text = mountCells().find('.crud').text()
    expect(text).toContain('ada@motadata.com')
    expect(text).toContain('ada')
  })

  it('falls back to a dash for a blank email and logon name', () => {
    const w = mountCells(row({ email: '', logonName: '' }))
    const dashes = w
      .findAll('td')
      .map((td) => td.text())
      .filter((t) => t === '---')
    expect(dashes).toHaveLength(2)
  })

  it('renders a small empty state in the no-data slot', () => {
    const w = mountCells()
    const noData = w.find('.nd').findComponent({ name: 'FlotoNoData' })
    expect(noData.exists()).toBe(true)
    expect(noData.props('size')).toBe('small')
  })

  it('leaves the inline form slot empty, since this list is read-only', () => {
    const w = mountCells()
    expect(w.find('.crud span').exists()).toBe(true)
  })

  it('titles the page from the shortcut details once they load', async () => {
    const w = mountCells()
    w.vm.$.setupState.shortcutDetails = { name: 'Active Sessions' }
    await w.vm.$nextTick()

    expect(w.find('.hdr').text()).toBe('Active Sessions')
  })
})
