import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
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
    SERVICE_CATALOG: 'servicecatalog',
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
vi.mock('@/api', () => ({
  default: { get: vi.fn().mockResolvedValue({}), post: vi.fn().mockResolvedValue({}) },
}))
vi.mock('@/utils/emitter', () => ({ default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() } }))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ user: { value: { id: 1 } }, isPortalLogin: { value: false } }),
}))
vi.mock('@/state/license', () => ({
  useLicenseComputed: () => ({ availableModules: { value: ['request', 'servicecatalog'] } }),
}))
vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: { value: ['request.create.approval'] } }),
}))
vi.mock('../../ticket-api', () => ({
  getWatcherApi: vi.fn().mockResolvedValue({ technicians: [] }),
  updateWatcherApi: vi.fn().mockResolvedValue({ technicians: [] }),
}))

import ActionMenu from '../../components/action-menu.vue'

describe('action-menu.vue', () => {
  const defaultProps = {
    moduleName: 'request',
    ticket: { id: 1, name: 'REQ-1', subject: 'Test', spam: false },
    disabled: false,
    isTicketClosed: false,
    isTicketResolve: false,
    updateWatcher: vi.fn(),
  }

  const mount = (props = {}) => shallowMount(ActionMenu, { props: { ...defaultProps, ...props } })

  beforeEach(() => vi.clearAllMocks())

  it('renders the component', () => {
    const wrapper = mount()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders action menu wrapper', () => {
    const wrapper = mount()
    expect(wrapper.find('.stub-FlotoActionMenuWrapper').exists()).toBe(true)
  })

  it('emits archive event when handleArchive is called', () => {
    const wrapper = mount()
    wrapper.vm.handleArchive()
    expect(wrapper.emitted('archive')).toHaveLength(1)
  })

  it('emits update event with spam when handleSpamRequest is called', async () => {
    const wrapper = mount()
    await wrapper.vm.handleSpamRequest()
    expect(wrapper.emitted('update')[0]).toEqual([{ spam: true }])
  })

  it('emits approval-changed when handleApprovalDone is called', () => {
    const wrapper = mount()
    wrapper.vm.handleApprovalDone()
    expect(wrapper.emitted('approval-changed')).toHaveLength(1)
  })
})
