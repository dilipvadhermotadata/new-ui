import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
  createI18n: vi.fn(() => ({})),
}))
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
    FEEDBACK: 'feedback',
    SERVICE_CATALOG: 'servicecatalog',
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
  },
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })),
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
vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({ user: { id: 1, name: 'Admin' } }),
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({
    requestFindStatus: { value: vi.fn(() => ({ id: 100 })) },
    problemFindStatus: { value: vi.fn(() => ({ id: 200 })) },
  }),
}))
vi.mock('../../ticket-api', () => ({
  bulkUpdateApi: vi.fn().mockResolvedValue({ failed: [] }),
  bulkDeleteApi: vi.fn().mockResolvedValue({ failed: [] }),
  bulkUnMarkAsSpamApi: vi.fn().mockResolvedValue({}),
  bulkUnarchiveApi: vi.fn().mockResolvedValue({ failed: [] }),
  bulkPermanentDeleteApi: vi.fn().mockResolvedValue({ failed: [] }),
}))

import BulkActions from '../../components/bulk-actions.vue'

describe('bulk-actions.vue', () => {
  const defaultProps = {
    moduleName: 'request',
    selectedItemIds: [1, 2],
    selectedItemFullDetails: [
      { id: 1, subject: 'A', name: 'REQ-1' },
      { id: 2, subject: 'B', name: 'REQ-2' },
    ],
    items: [{ id: 1 }, { id: 2 }],
    toggleSelectAll: vi.fn(),
    refreshList: vi.fn(),
  }

  const mount = (props = {}) => shallowMount(BulkActions, { props: { ...defaultProps, ...props } })

  beforeEach(() => vi.clearAllMocks())

  it('renders the component', () => {
    const wrapper = mount()
    expect(wrapper.exists()).toBe(true)
  })

  it('computes correct actions for request module', () => {
    const wrapper = mount()
    const actions = wrapper.vm.actions
    expect(actions).toContain('update')
    expect(actions).toContain('merge')
    expect(actions).toContain('mark_as_spam')
  })

  it('excludes merge and mark_as_spam for non-request modules', () => {
    const wrapper = mount({ moduleName: 'problem' })
    const actions = wrapper.vm.actions
    expect(actions).not.toContain('merge')
    expect(actions).not.toContain('mark_as_spam')
  })

  it('shows restore and delete actions for archive mode', () => {
    const wrapper = mount({ mode: 'archive' })
    const actions = wrapper.vm.actions
    expect(actions).toContain('restore')
    expect(actions).toContain('delete')
    expect(actions).not.toContain('update')
  })

  it('shows unmark_as_spam and archive for spam mode', () => {
    const wrapper = mount({ mode: 'spam' })
    const actions = wrapper.vm.actions
    expect(actions).toContain('unmark_as_spam')
    expect(actions).toContain('archive')
  })

  it('excludes close and resolve for change module', () => {
    const wrapper = mount({ moduleName: 'change' })
    const actions = wrapper.vm.actions
    expect(actions).not.toContain('close')
    expect(actions).not.toContain('resolve')
  })

  it('includes add_diagnosis action for request module', () => {
    expect(mount().vm.actions).toContain('add_diagnosis')
  })

  it('excludes add_diagnosis for non-request modules', () => {
    expect(mount({ moduleName: 'problem' }).vm.actions).not.toContain('add_diagnosis')
    expect(mount({ moduleName: 'change' }).vm.actions).not.toContain('add_diagnosis')
    expect(mount({ moduleName: 'release' }).vm.actions).not.toContain('add_diagnosis')
  })

  it('excludes add_diagnosis in spam and archive modes', () => {
    expect(mount({ mode: 'spam' }).vm.actions).not.toContain('add_diagnosis')
    expect(mount({ mode: 'archive' }).vm.actions).not.toContain('add_diagnosis')
  })

  it('restoreItems emits bulk-update-error and calls refreshList when bulkUnarchiveApi returns failed items', async () => {
    const { bulkUnarchiveApi } = await import('../../ticket-api')
    const refreshList = vi.fn()
    bulkUnarchiveApi.mockResolvedValueOnce({ failed: [{ id: 1, message: 'err' }] })
    const wrapper = mount({
      selectedItemFullDetails: [{ id: 1, subject: 'S1', name: 'REQ-1' }],
      refreshList,
    })
    await wrapper.vm.$.setupState.restoreItems()
    const emitted = wrapper.emitted('bulk-update-error')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toHaveLength(1)
    expect(refreshList).toHaveBeenCalled()
  })

  it('deleteItems emits bulk-update-error and calls refreshList when bulkPermanentDeleteApi returns failed items', async () => {
    const { bulkPermanentDeleteApi } = await import('../../ticket-api')
    const refreshList = vi.fn()
    bulkPermanentDeleteApi.mockResolvedValueOnce({ failed: [{ id: 1, message: 'err' }] })
    const wrapper = mount({
      selectedItemFullDetails: [{ id: 1, subject: 'S1', name: 'REQ-1' }],
      refreshList,
    })
    await wrapper.vm.$.setupState.deleteItems()
    const emitted = wrapper.emitted('bulk-update-error')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toHaveLength(1)
    expect(refreshList).toHaveBeenCalled()
  })
})
