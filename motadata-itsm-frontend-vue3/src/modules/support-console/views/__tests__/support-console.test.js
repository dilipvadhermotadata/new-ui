import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal()),
  useRoute: () => ({ query: {}, params: {}, path: '/', name: undefined }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), go: vi.fn(), back: vi.fn() }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    ASSET: 'asset',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    PROJECT: 'project',
  },
}))

const isSaasApplicationRef = { value: false }
const availableModulesRef = { value: ['request', 'asset'] }
const licenseRef = { defaultTenant: true }
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    license: licenseRef,
    isSaasApplication: isSaasApplicationRef,
    availableModules: availableModulesRef,
  }),
}))

vi.mock('../../components/product-license-uploader.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('../../components/data-indexing-list.vue', () => ({ default: { template: '<div />' } }))
vi.mock('../../components/language-preference-list.vue', () => ({
  default: { name: 'LanguagePreference', template: '<div />' },
}))
vi.mock('../../components/database-backup-list.vue', () => ({ default: { template: '<div />' } }))
vi.mock('../../components/data-archiving-list.vue', () => ({ default: { template: '<div />' } }))
vi.mock('../../components/log-download-config.vue', () => ({ default: { template: '<div />' } }))
vi.mock('../../components/log-download-file.vue', () => ({ default: { template: '<div />' } }))
vi.mock('../../components/network-troubleshooting.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('../../components/application-stability-monitoring.vue', () => ({
  default: { template: '<div />' },
}))

import SupportConsole from '../support-console.vue'

const stubs = {
  FlotoFixedView: { template: '<div><slot /></div>' },
  AdminPage: { template: '<div><slot /></div>' },
  MTab: { template: '<div><slot /></div>' },
  MTabPane: { template: '<div><slot /></div>' },
  FlotoScrollView: { template: '<div><slot /></div>' },
}

describe('SupportConsole view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isSaasApplicationRef.value = false
    availableModulesRef.value = ['request', 'asset']
  })

  const mount = () => shallowMount(SupportConsole, { global: { stubs } })

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('currentTab defaults to dataindexing', () => {
    const w = mount()
    expect(w.vm.$.setupState.currentTab).toBe('dataindexing')
  })

  it('watcher bumps dbBackupKey when currentTab=databasebackup', async () => {
    const w = mount()
    const initial = w.vm.$.setupState.dbBackupKey
    w.vm.$.setupState.currentTab = 'databasebackup'
    await flushPromises()
    expect(w.vm.$.setupState.dbBackupKey).toBeGreaterThan(initial)
  })

  it('hasRequestModule is true when request in availableModules', () => {
    const w = mount()
    expect(w.vm.$.setupState.hasRequestModule).toBe(true)
  })

  it('hasAssetModule is true when asset in availableModules', () => {
    const w = mount()
    expect(w.vm.$.setupState.hasAssetModule).toBe(true)
  })

  it('hasDataArchiveSupportedModules is true when request available', () => {
    const w = mount()
    expect(w.vm.$.setupState.hasDataArchiveSupportedModules).toBe(true)
  })

  it('hasDataArchiveSupportedModules is true when project available only', () => {
    availableModulesRef.value = ['project']
    const w = mount()
    expect(w.vm.$.setupState.hasDataArchiveSupportedModules).toBe(true)
  })

  it('hasDataArchiveSupportedModules is false when none available', () => {
    availableModulesRef.value = []
    const w = mount()
    expect(w.vm.$.setupState.hasDataArchiveSupportedModules).toBe(false)
  })

  it('renders for SAAS application', () => {
    isSaasApplicationRef.value = true
    expect(mount().exists()).toBe(true)
  })

  // TFS-46673: pickers anchor their popover to the closest scroll view, so the pane must be full height
  it('language preference pane gives its scroll view full height', async () => {
    const w = mount()
    w.vm.$.setupState.currentTab = 'languagepreference'
    await flushPromises()
    const pane = w.findComponent({ name: 'LanguagePreference' })
    expect(pane.exists()).toBe(true)
    expect(pane.element.parentElement.classList.contains('min-h-full')).toBe(true)
    expect(pane.element.closest('.h-full')).not.toBeNull()
  })
})
