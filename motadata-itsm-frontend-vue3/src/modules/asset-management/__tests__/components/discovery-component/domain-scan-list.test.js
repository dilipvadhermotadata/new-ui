import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import { useLicenseComputed } from '@/state/license/helpers'
import { createPinia, setActivePinia } from 'pinia'

const apiMocks = vi.hoisted(() => ({
  runNowDiscoveryApi: vi.fn(() => Promise.resolve()),
  getDomainScanApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  createDomainScanApi: vi.fn(() => Promise.resolve({})),
  deleteDomainScanApi: vi.fn(() => Promise.resolve()),
  updateDomainScanApi: vi.fn(() => Promise.resolve({})),
  testDomainScanApi: vi.fn(() => Promise.resolve({ discovered: true })),
  errorNotification: vi.fn(),
  successNotification: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({
    availableModules: { value: ['asset', 'cmdb'] },
    isSaasApplication: { value: false },
  })),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: vi.fn(() => ({
    errorNotification: apiMocks.errorNotification,
    successNotification: apiMocks.successNotification,
  })),
}))
vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb', ASSET_HARDWARE: 'asset_hardware' },
}))
vi.mock('@/filters/datetime.js', () => ({ default: vi.fn((v) => v) }))
vi.mock('@/modules/asset-management/api/domain-scan-api', () => ({
  runNowDiscoveryApi: apiMocks.runNowDiscoveryApi,
  getDomainScanApi: apiMocks.getDomainScanApi,
  createDomainScanApi: apiMocks.createDomainScanApi,
  deleteDomainScanApi: apiMocks.deleteDomainScanApi,
  updateDomainScanApi: apiMocks.updateDomainScanApi,
  testDomainScanApi: apiMocks.testDomainScanApi,
}))
vi.mock('@/modules/asset/components/bulk-update-error-drawer.vue', () => ({
  default: { name: 'BulkUpdateErrorDrawer', template: '<span/>' },
}))
vi.mock(
  '@/modules/asset-management/components/discovery-component/action-menu-items/polling-existing-asset.vue',
  () => ({
    default: {
      name: 'PollingExistingAsset',
      props: ['handleScanExistingAsset'],
      template: '<span/>',
    },
  })
)
vi.mock(
  '@/modules/asset-management/components/discovery-component/action-menu-items/discover-new-asset.vue',
  () => ({
    default: { name: 'DiscoverNewAsset', props: ['handleScanNewAsset'], template: '<span/>' },
  })
)
vi.mock('@/modules/asset-management/components/discovery-component/action-menu.vue', () => ({
  default: {
    name: 'ActionMenu',
    props: ['item', 'updateFn', 'deleteFn'],
    emits: ['bulk-update-error'],
    template: '<span/>',
  },
}))
vi.mock(
  '@/modules/asset-management/components/discovery-component/schedule/schedule-drawer.vue',
  () => ({
    default: {
      name: 'ScheduleDrawer',
      props: ['item', 'updateFn'],
      emits: ['refresh'],
      template: '<span/>',
    },
  })
)
vi.mock('@/modules/asset-management/components/discovery-component/domain-scan-form.vue', () => ({
  default: { name: 'DomainScanForm', template: '<span/>' },
}))
vi.mock('@/modules/asset-management/helpers/asset-ci-label', () => ({
  assetCiTitle: vi.fn(() => 'Asset/CI'),
}))

import DomainScanList from '@/modules/asset-management/components/discovery-component/domain-scan-list.vue'

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  setup(_, { slots }) {
    return () => {
      const out = []
      const noop = () => {}
      if (slots['add-controls'])
        out.push(slots['add-controls']({ refreshList: noop, create: noop }))
      if (slots['before-list']) out.push(slots['before-list']())
      if (slots['form-header']) out.push(slots['form-header']({ item: {} }))
      if (slots['form-items']) out.push(slots['form-items']({ item: {}, resetForm: noop }))
      if (slots['form-actions'])
        out.push(
          slots['form-actions']({
            submit: noop,
            cancel: noop,
            item: {},
            processing: false,
            validate: () => Promise.resolve(true),
          })
        )
      if (slots.name) out.push(slots.name({ item: { name: 'a' }, edit: noop }))
      if (slots.domainName) out.push(slots.domainName({ item: { domainName: 'd' }, edit: noop }))
      if (slots.domainControllerName)
        out.push(slots.domainControllerName({ item: { domainControllerName: 'c' }, edit: noop }))
      if (slots.discoveryScan) {
        out.push(
          slots.discoveryScan({
            item: { discoverySchedule: { frequency: null } },
            update: noop,
          })
        )
        out.push(
          slots.discoveryScan({
            item: {
              discoverySchedule: { frequency: 'daily' },
              lastRunDate: '2024-01-01',
              nextRunDate: '2024-02-01',
              discoveryDisabled: false,
            },
            update: noop,
          })
        )
      }
      if (slots.pollingScan) {
        out.push(
          slots.pollingScan({ item: { pollingSchedule: { frequency: null } }, update: noop })
        )
        out.push(
          slots.pollingScan({
            item: {
              pollingSchedule: { frequency: 'weekly' },
              pollingLastRunDate: '2024-01-01',
              pollingNextRunDate: '2024-02-01',
              pollingDisabled: false,
            },
            update: noop,
          })
        )
      }
      if (slots.createdBy) out.push(slots.createdBy({ item: { createdBy: 1, createdAt: 'now' } }))
      if (slots.actions)
        out.push(
          slots.actions({
            item: { id: 1 },
            remove: noop,
            edit: noop,
            refreshList: noop,
          })
        )
      return out
    }
  },
}

const localStubs = { FlotoCrudContainer: FlotoCrudContainerStub }

const factory = () =>
  shallowMount(DomainScanList, {
    global: { plugins: [createPinia()], stubs: localStubs },
  })

describe('DomainScanList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(factory().exists()).toBe(true)
  })

  it('tableColumns has name and domainName', () => {
    const keys = factory().vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('domainName')
  })

  it('defaultItem has addAssetToCmdb true', () => {
    expect(factory().vm.defaultItem.addAssetToCmdb).toBe(true)
  })

  it('handleBulkUpdateErrors sets errors', () => {
    const wrapper = factory()
    wrapper.vm.handleBulkUpdateErrors([{ id: 1 }])
    expect(wrapper.vm.bulkUpdateErrors).toEqual([{ id: 1 }])
  })

  it('searchTerm defaults to empty string', () => {
    expect(factory().vm.searchTerm).toBe('')
  })

  it('getDomainScan calls API with empty filters by default', async () => {
    const wrapper = factory()
    await wrapper.vm.getDomainScan(25, 0)
    expect(apiMocks.getDomainScanApi).toHaveBeenCalledWith({}, 25, 0)
  })

  it('getDomainScan passes name filter when searchTerm set', async () => {
    const wrapper = factory()
    wrapper.vm.searchTerm = 'find-me'
    await wrapper.vm.getDomainScan(25, 0)
    expect(apiMocks.getDomainScanApi).toHaveBeenCalledWith({ name: 'find-me' }, 25, 0)
  })

  it('createDomainScan adds enabled:true', async () => {
    const wrapper = factory()
    await wrapper.vm.createDomainScan({ x: 1 })
    expect(apiMocks.createDomainScanApi).toHaveBeenCalledWith({ x: 1, enabled: true })
  })

  it('updateDomainScan calls update API', async () => {
    const wrapper = factory()
    await wrapper.vm.updateDomainScan({ id: 1 })
    expect(apiMocks.updateDomainScanApi).toHaveBeenCalledWith({ id: 1 })
  })

  it('deleteDomainScan calls delete API', async () => {
    const wrapper = factory()
    await wrapper.vm.deleteDomainScan({ id: 9 })
    expect(apiMocks.deleteDomainScanApi).toHaveBeenCalledWith(9)
  })

  it('handleScanNewAsset calls runNowDiscoveryApi with scan_new_asset', async () => {
    const wrapper = factory()
    await wrapper.vm.handleScanNewAsset({ id: 5 }, 'purpose')
    expect(apiMocks.runNowDiscoveryApi).toHaveBeenCalledWith(5, 'scan_new_asset', 'purpose')
  })

  it('handleScanExistingAsset calls runNowDiscoveryApi with update_existing_asset', async () => {
    const wrapper = factory()
    await wrapper.vm.handleScanExistingAsset({ id: 7 })
    expect(apiMocks.runNowDiscoveryApi).toHaveBeenCalledWith(7, 'update_existing_asset')
  })

  it('testConnection wraps data and notifies on success', async () => {
    apiMocks.testDomainScanApi.mockResolvedValueOnce({ discovered: true })
    const wrapper = factory()
    wrapper.vm.testConnection({ host: 'h' })
    expect(wrapper.vm.testProcessing).toBe(true)
    await flushPromises()
    expect(apiMocks.successNotification).toHaveBeenCalled()
    expect(wrapper.vm.testProcessing).toBe(false)
  })

  it('testFn fires errorNotification when not discovered', async () => {
    apiMocks.testDomainScanApi.mockResolvedValueOnce({ discovered: false, errorMsg: 'oops' })
    const wrapper = factory()
    await wrapper.vm.testFn({})
    expect(apiMocks.errorNotification).toHaveBeenCalledWith(
      expect.objectContaining({ description: 'oops' })
    )
  })

  it('testFn uses "---" fallback when no errorMsg', async () => {
    apiMocks.testDomainScanApi.mockResolvedValueOnce({ discovered: false })
    const wrapper = factory()
    await wrapper.vm.testFn({})
    expect(apiMocks.errorNotification).toHaveBeenCalledWith(
      expect.objectContaining({ description: '---' })
    )
  })

  it('assetCiTitle computed resolves from helper', () => {
    expect(factory().vm.assetCiTitle).toBe('Asset/CI')
  })

  it('refresh delegates to list.refresh()', () => {
    const wrapper = factory()
    const refresh = vi.fn()
    wrapper.vm.list = { refresh }
    wrapper.vm.refresh()
    expect(refresh).toHaveBeenCalled()
  })
})

describe('DomainScanList slot interactions', () => {
  const spies = {
    refreshList: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    edit: vi.fn(),
    remove: vi.fn(),
    validate: vi.fn(() => Promise.resolve(true)),
  }
  const item = {
    id: 4,
    discoverySchedule: { frequency: 'daily' },
    pollingSchedule: { frequency: 'daily' },
    discoveryDisabled: false,
    pollingDisabled: true,
  }
  const Crud = {
    name: 'FlotoCrudContainer',
    emits: ['form-hide'],
    setup(_, { slots }) {
      return () => {
        const scope = { ...spies, item, processing: false, cancel: vi.fn(), submit: vi.fn() }
        return ['add-controls', 'form-actions', 'discoveryScan', 'pollingScan', 'actions']
          .filter((n) => slots[n])
          .map((n) => slots[n](scope))
      }
    },
  }
  const mountIt = () =>
    shallowMount(DomainScanList, {
      global: { plugins: [createPinia()], stubs: { FlotoCrudContainer: Crud } },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    Object.values(spies).forEach((f) => f.mockClear())
    setActivePinia(createPinia())
    useLicenseComputed.mockReturnValue({
      availableModules: ref(['asset', 'cmdb']),
      isSaasApplication: ref(false),
    })
  })

  it('resets testProcessing when the form is hidden', () => {
    const w = mountIt()
    w.vm.testProcessing = true
    w.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('form-hide')
    expect(w.vm.testProcessing).toBe(false)
  })

  it('search input updates the term and Enter refreshes', async () => {
    const w = mountIt()
    const input = w.findComponent({ name: 'MInput' })
    input.vm.$emit('update:modelValue', 'zz')
    input.vm.$emit('enterKey')
    expect(spies.refreshList).toHaveBeenCalled()
    await w.vm.getDomainScan(5, 0)
    expect(apiMocks.getDomainScanApi).toHaveBeenCalledWith({ name: 'zz' }, 5, 0)
  })

  it('toggles discovery and polling enablement via update', () => {
    const w = mountIt()
    const sw = w.findAllComponents({ name: 'MSwitch' })
    sw[0].vm.$emit('change', false)
    sw[1].vm.$emit('change', true)
    expect(spies.update).toHaveBeenNthCalledWith(1, { ...item, discoveryDisabled: true })
    expect(spies.update).toHaveBeenNthCalledWith(2, { ...item, pollingDisabled: false })
  })

  it('test connection runs validate then reports success', async () => {
    const w = mountIt()
    const btn = w
      .findAllComponents({ name: 'MButton' })
      .find((c) => c.attributes('id') === 'test-connection-btn')
    await btn.trigger('click')
    await flushPromises()
    expect(spies.validate).toHaveBeenCalled()
    expect(apiMocks.testDomainScanApi).toHaveBeenCalledWith({ domainNetworkRest: item })
    expect(apiMocks.successNotification).toHaveBeenCalled()
    expect(w.vm.testProcessing).toBe(false)
  })

  it('hides the test connection button for SaaS', () => {
    useLicenseComputed.mockReturnValue({
      availableModules: ref([]),
      isSaasApplication: ref(true),
    })
    const w = mountIt()
    expect(
      w
        .findAllComponents({ name: 'MButton' })
        .some((c) => c.attributes('id') === 'test-connection-btn')
    ).toBe(false)
  })

  it('does not run the test when validation fails', async () => {
    spies.validate.mockResolvedValueOnce(false)
    const w = mountIt()
    const btn = w
      .findAllComponents({ name: 'MButton' })
      .find((c) => c.attributes('id') === 'test-connection-btn')
    await btn.trigger('click')
    await flushPromises()
    expect(apiMocks.testDomainScanApi).not.toHaveBeenCalled()
  })

  it('wires row actions', async () => {
    const w = mountIt()
    w.findComponent({ name: 'ScheduleDrawer' }).vm.$emit('refresh')
    expect(spies.refreshList).toHaveBeenCalled()
    await w.findComponent({ name: 'DiscoverNewAsset' }).props('handleScanNewAsset')('why')
    expect(apiMocks.runNowDiscoveryApi).toHaveBeenCalledWith(4, 'scan_new_asset', 'why')
    await w.findComponent({ name: 'PollingExistingAsset' }).props('handleScanExistingAsset')()
    expect(apiMocks.runNowDiscoveryApi).toHaveBeenCalledWith(4, 'update_existing_asset')
    const menu = w.findComponent({ name: 'ActionMenu' })
    menu.vm.$emit('bulk-update-error', [{ id: 1 }])
    expect(w.vm.bulkUpdateErrors).toEqual([{ id: 1 }])
  })
})
