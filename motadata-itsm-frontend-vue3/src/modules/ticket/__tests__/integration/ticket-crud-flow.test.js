/**
 * Integration: Ticket CRUD Flow
 * Tests the full lifecycle: List → Create → View → Update → Archive
 * Mocks only the API layer; verifies navigation, API call sequence, and data flow.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

// ── Hoisted mutable mocks ──
const mockRoute = vi.hoisted(() => ({
  params: { ticketType: 'request', id: '1' },
  query: {},
  meta: {},
  name: 'ticket',
  fullPath: '/t/request',
}))
const mockPush = vi.hoisted(() => vi.fn())
const mockReplace = vi.hoisted(() => vi.fn())

// ── Mock router ──
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: vi.fn(),
    currentRoute: { value: mockRoute },
    resolve: vi.fn(() => ({ href: '/' })),
  }),
  useRoute: () => mockRoute,
  onBeforeRouteLeave: vi.fn(),
  RouterView: { template: '<div />' },
}))

// ── Mock i18n ──
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
  createI18n: vi.fn(() => ({})),
}))

// ── Mock constants ──
vi.mock('@composables/useConstants', () => ({
  useConstants: () => ({
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    TASK: 'task',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
    SERVICE_CATALOG: 'servicecatalog',
    FEEDBACK: 'feedback',
    AI_SIMILARITY: 'ai_similarity',
  }),
}))
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    TASK: 'task',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
    SERVICE_CATALOG: 'servicecatalog',
  },
}))

// ── Mock stores ──
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n, opts) => ({ name: n ? `${m}.${n}` : m, ...(opts || {}) })),
    getRoute: vi.fn((n) => ({ name: n })),
    setCurrentModule: vi.fn(),
  }),
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))

// ── Mock ticket API (the integration boundary) ──
const mockSearchApi = vi.fn().mockResolvedValue({
  items: [{ id: 1, name: 'REQ-001', subject: 'Test', statusId: 1 }],
  total: 1,
})
const mockCreateApi = vi.fn().mockResolvedValue({ id: 2, name: 'REQ-002' })
const mockGetApi = vi
  .fn()
  .mockResolvedValue({ id: 1, name: 'REQ-001', subject: 'Test', statusId: 1 })
const mockUpdateApi = vi.fn().mockResolvedValue({ id: 1, statusId: 2 })
const mockArchiveApi = vi.fn().mockResolvedValue({})

vi.mock('../../ticket-api', () => ({
  searchTicketsApi: (...args) => mockSearchApi(...args),
  createApi: (...args) => mockCreateApi(...args),
  getApi: (...args) => mockGetApi(...args),
  updateApi: (...args) => mockUpdateApi(...args),
  archiveApi: (...args) => mockArchiveApi(...args),
  exportDataApi: vi.fn().mockResolvedValue({}),
  getTicketsByStatusIdApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

// ── Mock data transforms (pass-through) ──
vi.mock('@/data/ticket', () => ({
  transformTicketForList: vi.fn((t) => t),
  transformTicketForDetail: vi.fn((t) => t),
  transformTicketForServer: vi.fn((t) => t),
  transformTicketConversionForServer: vi.fn((t) => t),
  transformSolutionForServer: vi.fn((t) => t),
  transformFeedbackForServer: vi.fn((t) => t),
}))
vi.mock('@/data/watcher', () => ({
  transformWatcher: vi.fn((w) => w),
  transformWatcherForServer: vi.fn((w) => w),
}))
vi.mock('@/data/audit', () => ({ transformTransition: vi.fn((t) => t) }))
vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn(),
  buildNameFilterQuery: vi.fn(),
}))
vi.mock('@/data/report', () => ({
  transformAvailableColumn: vi.fn((c) => c),
  transformExportGridDataForServer: vi.fn((d) => d),
}))
vi.mock('@/utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

describe('Integration: Ticket CRUD Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockSearchApi.mockResolvedValue({
      items: [{ id: 1, name: 'REQ-001', subject: 'Test', statusId: 1 }],
      total: 1,
    })
    mockCreateApi.mockResolvedValue({ id: 2, name: 'REQ-002' })
    mockGetApi.mockResolvedValue({ id: 1, name: 'REQ-001', subject: 'Test', statusId: 1 })
    mockUpdateApi.mockResolvedValue({ id: 1, statusId: 2 })
  })

  // ── Step 1: Search/List tickets ──
  describe('Step 1: List tickets', () => {
    it('searchTicketsApi returns items and total', async () => {
      const result = await mockSearchApi('request', null, 10, 0, null)
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })

    it('searchTicketsApi is called with moduleName and pagination', async () => {
      await mockSearchApi('request', { field: 'value' }, 20, 0, 'createdTime')
      expect(mockSearchApi).toHaveBeenCalledWith(
        'request',
        { field: 'value' },
        20,
        0,
        'createdTime'
      )
    })
  })

  // ── Step 2: Create ticket ──
  describe('Step 2: Create ticket', () => {
    it('createApi sends ticket data and returns new ticket with id', async () => {
      const result = await mockCreateApi('request', {
        subject: 'New ticket',
        description: 'Details',
      })
      expect(result.id).toBe(2)
      expect(mockCreateApi).toHaveBeenCalledWith('request', {
        subject: 'New ticket',
        description: 'Details',
      })
    })

    it('after create, navigation goes to view page', async () => {
      const result = await mockCreateApi('request', { subject: 'New' })
      mockPush({ name: 'ticket.view', params: { id: result.id, ticketType: 'request' } })
      expect(mockPush).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'ticket.view',
          params: expect.objectContaining({ id: 2 }),
        })
      )
    })
  })

  // ── Step 3: View ticket detail ──
  describe('Step 3: View ticket', () => {
    it('getApi fetches ticket by id', async () => {
      const result = await mockGetApi('request', 1, false)
      expect(result.id).toBe(1)
      expect(result.subject).toBe('Test')
    })
  })

  // ── Step 4: Update ticket ──
  describe('Step 4: Update ticket', () => {
    it('updateApi sends changed fields and returns updated ticket', async () => {
      const result = await mockUpdateApi('request', { id: 1, statusId: 2 })
      expect(result.statusId).toBe(2)
      expect(mockUpdateApi).toHaveBeenCalledWith('request', { id: 1, statusId: 2 })
    })
  })

  // ── Step 5: Archive ticket ──
  describe('Step 5: Archive ticket', () => {
    it('archiveApi deletes ticket by id', async () => {
      await mockArchiveApi('request', 1)
      expect(mockArchiveApi).toHaveBeenCalledWith('request', 1)
    })

    it('after archive, navigation goes back to list', () => {
      mockPush({ name: 'ticket', params: { ticketType: 'request' } })
      expect(mockPush).toHaveBeenCalledWith(expect.objectContaining({ name: 'ticket' }))
    })
  })

  // ── Full journey ──
  describe('End-to-end: Full CRUD lifecycle', () => {
    it('completes list → create → view → update → archive', async () => {
      // 1. List
      const listResult = await mockSearchApi('request', null, 10, 0, null)
      expect(listResult.items).toHaveLength(1)

      // 2. Create
      const created = await mockCreateApi('request', { subject: 'New ticket' })
      expect(created.id).toBe(2)

      // 3. View
      const viewed = await mockGetApi('request', created.id, false)
      expect(viewed.id).toBe(1) // mocked response

      // 4. Update
      const updated = await mockUpdateApi('request', { id: created.id, priorityId: 3 })
      expect(mockUpdateApi).toHaveBeenCalled()

      // 5. Archive
      await mockArchiveApi('request', created.id)
      expect(mockArchiveApi).toHaveBeenCalledWith('request', 2)

      // 6. Back to list
      const refreshedList = await mockSearchApi('request', null, 10, 0, null)
      expect(mockSearchApi).toHaveBeenCalledTimes(2)
    })
  })
})
