import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

// --- mocks ---

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@constants', () => ({
  default: { USER_SESSION: 'user_session' },
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((ts) => `formatted-${ts}`),
}))

const mockGetUsersApi = vi.fn().mockResolvedValue({ items: [] })
const mockGetActiveTechniciansApi = vi.fn().mockResolvedValue({})
const mockTerminateSessionApi = vi.fn().mockResolvedValue({})
const mockDownloadAuditApi = vi.fn().mockResolvedValue({})

vi.mock('@modules/users/users-api', () => ({
  getUsersApi: (...args) => mockGetUsersApi(...args),
  getActiveTechniciansApi: (...args) => mockGetActiveTechniciansApi(...args),
}))

// paths relative to source file (organization/components/user-sessions.vue imports ../*)
vi.mock('../../user-sessions-api', () => ({
  terminateSessionApi: (...args) => mockTerminateSessionApi(...args),
}))

vi.mock('../../admin-audit-api', () => ({
  downloadAuditApi: (...args) => mockDownloadAuditApi(...args),
}))

vi.mock('@data/user', () => ({
  transformUserForVuex: vi.fn((u) => ({ ...u, _transformed: true })),
}))

vi.mock('@modules/reports/components/export-button.vue', () => ({
  default: { template: '<div />', name: 'ExportButton' },
}))

import UserSessionsComponent from '../user-sessions.vue'

// FlotoCrudContainer stub with refresh so listRef.value?.refresh() works
const refreshMock = vi.fn()
const crudContainerStub = {
  name: 'FlotoCrudContainer',
  template: '<div><slot /><slot name="form" /></div>',
  methods: { refresh: refreshMock },
}

function mountComponent() {
  return shallowMount(UserSessionsComponent, {
    global: {
      stubs: { FlotoCrudContainer: crudContainerStub },
    },
  })
}

describe('UserSessions component (organization/components/user-sessions.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    refreshMock.mockReset()
  })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  // ── getUsers ──
  describe('getUsers()', () => {
    it('calls getUsersApi with onlyCxoUser: true on setup', async () => {
      mountComponent()
      await new Promise((r) => setTimeout(r, 0))
      expect(mockGetUsersApi).toHaveBeenCalledWith(
        'technician',
        { onlyCxoUser: true },
        {},
        undefined,
        undefined
      )
    })

    it('handles null/undefined items gracefully', async () => {
      mockGetUsersApi.mockResolvedValueOnce({ items: undefined })
      const wrapper = mountComponent()
      await new Promise((r) => setTimeout(r, 0))
      expect(wrapper.exists()).toBe(true)
    })
  })

  // ── getUserSessions ──
  describe('getUserSessions()', () => {
    it('calls getActiveTechniciansApi', async () => {
      mockGetActiveTechniciansApi.mockResolvedValueOnce({})
      const wrapper = mountComponent()
      await wrapper.vm.getUserSessions(10, 0)
      expect(mockGetActiveTechniciansApi).toHaveBeenCalled()
    })

    it('returns { items: [] } when no technicians are active', async () => {
      mockGetActiveTechniciansApi.mockResolvedValueOnce({})
      const wrapper = mountComponent()
      const result = await wrapper.vm.getUserSessions(10, 0)
      expect(result.items).toEqual([])
    })

    it('sets hasActiveSessions to false when response is empty', async () => {
      mockGetActiveTechniciansApi.mockResolvedValueOnce({})
      const wrapper = mountComponent()
      await wrapper.vm.getUserSessions(10, 0)
      expect(wrapper.vm.hasActiveSessions).toBe(false)
    })

    it('maps a single technician session to a flat item', async () => {
      mockGetActiveTechniciansApi.mockResolvedValueOnce({
        101: [
          {
            sessionId: 'tok-A',
            date: 1000,
            ipAddress: '10.0.0.1',
            name: 'Alice',
            email: 'alice@example.com',
            logonName: 'alice',
            browserName: 'Chrome',
          },
        ],
      })
      const wrapper = mountComponent()
      const result = await wrapper.vm.getUserSessions(10, 0)
      expect(result.items).toHaveLength(1)
      const item = result.items[0]
      expect(item.userId).toBe('101')
      expect(item.name).toBe('Alice')
      expect(item.email).toBe('alice@example.com')
      expect(item.ipAddress).toBe('10.0.0.1')
      expect(item.browserName).toBe('Chrome')
      expect(item.id).toBe('tok-A')
    })

    it('sets hasActiveSessions to true when sessions exist', async () => {
      mockGetActiveTechniciansApi.mockResolvedValueOnce({
        101: [
          {
            sessionId: 'tok-A',
            date: 1000,
            ipAddress: '10.0.0.1',
            name: 'Alice',
            email: 'a@a.com',
            logonName: 'alice',
            browserName: 'Chrome',
          },
        ],
      })
      const wrapper = mountComponent()
      await wrapper.vm.getUserSessions(10, 0)
      expect(wrapper.vm.hasActiveSessions).toBe(true)
    })

    it('deduplicates entries with the same sessionId per outer iteration (uses SortBy earliest date)', async () => {
      // Two entries, same sessionId → GroupBy collapses to 1 per iteration, but outer loop
      // runs N times (once per session entry), producing N deduplicated items.
      mockGetActiveTechniciansApi.mockResolvedValueOnce({
        101: [
          {
            sessionId: 'tok-A',
            date: 2000,
            ipAddress: '10.0.0.1',
            name: 'Alice',
            email: 'a@a.com',
            logonName: 'alice',
            browserName: 'Chrome',
          },
          {
            sessionId: 'tok-A',
            date: 1000,
            ipAddress: '10.0.0.2',
            name: 'Alice',
            email: 'a@a.com',
            logonName: 'alice',
            browserName: 'Chrome',
          },
        ],
      })
      const wrapper = mountComponent()
      const result = await wrapper.vm.getUserSessions(10, 0)
      // SortBy picks earliest date (1000) for each outer iteration
      result.items.forEach((item) => {
        expect(item.date).toBe(1000)
      })
    })

    it('includes all distinct sessionIds (one user, multiple distinct sessions)', async () => {
      mockGetActiveTechniciansApi.mockResolvedValueOnce({
        101: [
          {
            sessionId: 'tok-A',
            date: 1000,
            ipAddress: '10.0.0.1',
            name: 'Alice',
            email: 'a@a.com',
            logonName: 'alice',
            browserName: 'Chrome',
          },
        ],
        202: [
          {
            sessionId: 'tok-B',
            date: 1001,
            ipAddress: '10.0.0.2',
            name: 'Bob',
            email: 'b@b.com',
            logonName: 'bob',
            browserName: 'Firefox',
          },
        ],
      })
      const wrapper = mountComponent()
      const result = await wrapper.vm.getUserSessions(10, 0)
      const ids = result.items.map((i) => i.id)
      expect(ids).toContain('tok-A')
      expect(ids).toContain('tok-B')
    })

    it('uses sessionId string as the item id', async () => {
      mockGetActiveTechniciansApi.mockResolvedValueOnce({
        101: [
          {
            sessionId: 'sess-001',
            date: 1000,
            ipAddress: '10.0.0.1',
            name: 'Alice',
            email: 'a@a.com',
            logonName: 'alice',
            browserName: 'Chrome',
          },
        ],
      })
      const wrapper = mountComponent()
      const result = await wrapper.vm.getUserSessions(10, 0)
      expect(result.items[0].id).toBe('sess-001')
    })
  })

  // ── terminateSession ──
  describe('terminateSession()', () => {
    it('calls terminateSessionApi with correct args', async () => {
      mockTerminateSessionApi.mockResolvedValueOnce({})
      const wrapper = mountComponent()
      await new Promise((r) => setTimeout(r, 0)) // let getUsers() settle
      await wrapper.vm.terminateSession({
        userId: 42,
        ipAddress: '192.168.1.1',
        sessionId: 'sess-001',
      })
      expect(mockTerminateSessionApi).toHaveBeenCalledWith(42, '192.168.1.1', 'sess-001')
    })

    it('calls refresh after successful termination', async () => {
      mockTerminateSessionApi.mockResolvedValueOnce({})
      const wrapper = mountComponent()
      await new Promise((r) => setTimeout(r, 0))
      await wrapper.vm.terminateSession({
        userId: 1,
        ipAddress: '127.0.0.1',
        sessionId: 's1',
      })
      expect(refreshMock).toHaveBeenCalled()
    })
  })

  // ── handleDownload ──
  describe('handleDownload()', () => {
    it('calls downloadAuditApi with USER_SESSION model and exportFormat pdf', async () => {
      mockDownloadAuditApi.mockResolvedValueOnce({})
      const wrapper = mountComponent()
      await wrapper.vm.handleDownload({ exportFormat: 'pdf' })
      expect(mockDownloadAuditApi).toHaveBeenCalledWith({
        model: 'user_session',
        exportFormat: 'pdf',
      })
    })

    it('forwards exportFormat excel correctly', async () => {
      mockDownloadAuditApi.mockResolvedValueOnce({})
      const wrapper = mountComponent()
      await wrapper.vm.handleDownload({ exportFormat: 'excel' })
      expect(mockDownloadAuditApi).toHaveBeenCalledWith(
        expect.objectContaining({ exportFormat: 'excel' })
      )
    })
  })

  describe('rendered rows', () => {
    let scope
    const CrudStub = {
      name: 'FlotoCrudContainer',
      props: ['fetchFn', 'deleteFn'],
      setup(_, { slots, expose }) {
        expose({ refresh: refreshMock })
        return () =>
          h(
            'div',
            Object.keys(slots).map((n) => h('div', { 'data-slot': n }, slots[n](scope)))
          )
      },
    }
    const stubs = {
      FlotoCrudContainer: CrudStub,
      FlotoPageHeader: {
        name: 'FlotoPageHeader',
        template: '<div><slot name="after-title" /></div>',
      },
      MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
      ExportButton: { name: 'ExportButton', template: '<div><slot name="trigger" /></div>' },
      FlotoDeleteBtn: {
        name: 'FlotoDeleteBtn',
        props: ['disabled'],
        template: '<div class="del"><slot name="trigger" /></div>',
      },
    }
    const mountRows = (item) => {
      scope = { item, remove: vi.fn() }
      return shallowMount(UserSessionsComponent, { global: { stubs } })
    }
    const slot = (w, n) => w.find(`[data-slot="${n}"]`)

    it('shows values and falls back to --- for empty cells', () => {
      const full = mountRows({
        name: 'Ann',
        email: 'a@b.co',
        logonName: 'ann',
        date: 99,
        ipAddress: '1.1.1.1',
        browserName: 'Chrome',
      })
      expect(slot(full, 'name').text()).toBe('Ann')
      expect(slot(full, 'email').text()).toBe('a@b.co')
      expect(slot(full, 'logonName').text()).toBe('ann')
      expect(slot(full, 'date').text()).toBe('formatted-99')
      expect(slot(full, 'ipAddress').text()).toBe('1.1.1.1')
      expect(slot(full, 'browserName').text()).toBe('Chrome')
      const empty = mountRows({})
      ;['name', 'email', 'logonName', 'date', 'ipAddress', 'browserName'].forEach((n) =>
        expect(slot(empty, n).text(), n).toBe('---')
      )
    })

    it('terminating a web session passes the row to remove; mobile sessions are protected', async () => {
      const item = { browserName: 'Chrome', userId: 1 }
      const web = mountRows(item)
      const del = slot(web, 'actions').findComponent({ name: 'FlotoDeleteBtn' })
      expect(del.props('disabled')).toBe(false)
      del.vm.$emit('confirm')
      expect(scope.remove).toHaveBeenCalledWith(item)
      ;['Mobile App - Android', 'Mobile App - IOS'].forEach((b) => {
        const mobile = mountRows({ browserName: b })
        expect(
          slot(mobile, 'actions').findComponent({ name: 'FlotoDeleteBtn' }).props('disabled')
        ).toBe(true)
      })
    })

    it('download button is offered only after sessions were loaded', async () => {
      const wrapper = mountRows({})
      expect(wrapper.findComponent({ name: 'ExportButton' }).exists()).toBe(false)
      mockGetActiveTechniciansApi.mockResolvedValueOnce({
        7: [{ sessionId: 's1', ipAddress: 'ip', date: 1, name: 'n' }],
      })
      const result = await wrapper.vm.getUserSessions()
      expect(result.items).toHaveLength(1)
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'ExportButton' }).exists()).toBe(true)
      expect(wrapper.text()).toContain('download')
    })

    it('download handler sends the user-session model with the chosen format', async () => {
      const wrapper = mountRows({})
      await wrapper.vm.handleDownload({ exportFormat: 'excel' })
      expect(mockDownloadAuditApi).toHaveBeenCalledWith({
        model: 'user_session',
        exportFormat: 'excel',
      })
    })

    it('formatDate delegates to the datetime filter', () => {
      expect(mountRows({}).vm.formatDate(5)).toBe('formatted-5')
    })
  })
})
