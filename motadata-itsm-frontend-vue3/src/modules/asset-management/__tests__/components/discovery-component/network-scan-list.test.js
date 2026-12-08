import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import { useLicenseComputed } from '@/state/license/helpers'
import { createPinia, setActivePinia } from 'pinia'

const apiMocks = vi.hoisted(() => ({
  getNetworkScanApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  deleteNetworkScanApi: vi.fn(() => Promise.resolve()),
  createNetworkScanApi: vi.fn(() => Promise.resolve({})),
  updateNetworkScanApi: vi.fn(() => Promise.resolve({})),
  runNowDiscoveryApi: vi.fn(() => Promise.resolve()),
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
    availableModules: { value: ['asset'] },
    isSaasApplication: { value: false },
  })),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'r' })) })),
}))
vi.mock('@/constants', () => ({
  default: {
    ASSET: 'asset',
    CMDB: 'cmdb',
    ASSET_HARDWARE: 'asset_hardware',
    IP_NETWORK: 'ip_network',
    CREDENTIAL_BASED: 'credential_based',
  },
}))
vi.mock('@/filters/datetime.js', () => ({ default: vi.fn((v) => v) }))
vi.mock(
  '@/modules/asset-management/components/discovery-component/bulk-update-error-drawer.vue',
  () => ({ default: { name: 'BulkUpdateErrorDrawer', template: '<span/>' } })
)
vi.mock(
  '@/modules/asset-management/components/discovery-component/action-menu-items/polling-existing-asset.vue',
  () => ({
    default: {
      name: 'PollingExistingAsset',
      props: ['handleScanExistingAsset', 'confirmMessage', 'scanType'],
      template: '<span/>',
    },
  })
)
vi.mock(
  '@/modules/asset-management/components/discovery-component/action-menu-items/discover-new-asset.vue',
  () => ({
    default: {
      name: 'DiscoverNewAsset',
      props: ['handleScanNewAsset', 'confirmMessage'],
      template: '<span/>',
    },
  })
)
vi.mock('@/modules/asset-management/components/discovery-component/action-menu.vue', () => ({
  default: {
    name: 'ActionMenu',
    props: ['item', 'updateFn', 'deleteFn'],
    emits: ['refresh', 'bulk-update-error'],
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
vi.mock('@/modules/asset-management/components/discovery-component/network-scan-form.vue', () => ({
  default: { name: 'NetworkScanForm', template: '<span/>' },
}))
vi.mock('@/modules/asset-management/api/network-scan-api', () => ({
  getNetworkScanApi: apiMocks.getNetworkScanApi,
  deleteNetworkScanApi: apiMocks.deleteNetworkScanApi,
  createNetworkScanApi: apiMocks.createNetworkScanApi,
  updateNetworkScanApi: apiMocks.updateNetworkScanApi,
  runNowDiscoveryApi: apiMocks.runNowDiscoveryApi,
}))
vi.mock('@/modules/asset-management/helpers/asset-ci-label', () => ({
  assetCiTitle: vi.fn(() => 'Asset/CI'),
}))

import NetworkScanList from '@/modules/asset-management/components/discovery-component/network-scan-list.vue'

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
            item: { discoveryType: 'ssh' },
            processing: false,
            validate: () => Promise.resolve(true),
          })
        )
      if (slots.name) out.push(slots.name({ item: { name: 'a' }, edit: noop }))
      if (slots.ipRangeType)
        out.push(slots.ipRangeType({ item: { ipRangeType: 'entire_network' }, edit: noop }))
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
              lastRunDate: '2024-01',
              nextRunDate: '2024-02',
              authPreference: 'credential_based',
              credentialIds: [1],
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
              pollingLastRunDate: '2024-01',
              pollingNextRunDate: '2024-02',
              authPreference: 'credential_based',
              credentialIds: [],
            },
            update: noop,
          })
        )
      }
      if (slots.pingScan) {
        out.push(slots.pingScan({ item: { pingSchedule: { frequency: null } }, update: noop }))
        out.push(
          slots.pingScan({
            item: {
              pingSchedule: { frequency: 'monthly' },
              pingLastRunDate: '2024-01',
              pingNextRunDate: '2024-02',
            },
            update: noop,
          })
        )
      }
      if (slots.createdBy) out.push(slots.createdBy({ item: { createdBy: 1, createdAt: 'now' } }))
      if (slots.actions)
        out.push(slots.actions({ item: { id: 1 }, remove: noop, edit: noop, refreshList: noop }))
      return out
    }
  },
}

const localStubs = { FlotoCrudContainer: FlotoCrudContainerStub }

const factory = () =>
  shallowMount(NetworkScanList, {
    global: { plugins: [createPinia()], stubs: localStubs },
  })

describe('NetworkScanList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(factory().exists()).toBe(true)
  })

  it('searchTerm defaults to empty', () => {
    expect(factory().vm.searchTerm).toBe('')
  })

  it('bulkUpdateErrors defaults to null', () => {
    expect(factory().vm.bulkUpdateErrors).toBeNull()
  })

  it('tableColumns has name column', () => {
    expect(factory().vm.tableColumns.map((c) => c.key)).toContain('name')
  })

  it('handleBulkUpdateErrors sets errors', () => {
    const wrapper = factory()
    wrapper.vm.handleBulkUpdateErrors([{ id: 1 }])
    expect(wrapper.vm.bulkUpdateErrors).toEqual([{ id: 1 }])
  })

  it('defaultItem has authPreference', () => {
    expect(factory().vm.defaultItem.authPreference).toBe('credential_based')
  })

  it('getNetworkScan with searchTerm passes name filter', async () => {
    const wrapper = factory()
    wrapper.vm.searchTerm = 'q'
    await wrapper.vm.getNetworkScan(25, 0)
    expect(apiMocks.getNetworkScanApi).toHaveBeenCalledWith({ name: 'q' }, 25, 0)
  })

  it('getNetworkScan without searchTerm passes empty filters', async () => {
    const wrapper = factory()
    await wrapper.vm.getNetworkScan(25, 0)
    expect(apiMocks.getNetworkScanApi).toHaveBeenCalledWith({}, 25, 0)
  })

  it('createNetworkScan adds enabled:true', async () => {
    const wrapper = factory()
    await wrapper.vm.createNetworkScan({ x: 1 })
    expect(apiMocks.createNetworkScanApi).toHaveBeenCalledWith({ x: 1, enabled: true })
  })

  it('updateNetworkScan calls update API', async () => {
    const wrapper = factory()
    await wrapper.vm.updateNetworkScan({ id: 1 })
    expect(apiMocks.updateNetworkScanApi).toHaveBeenCalledWith({ id: 1 })
  })

  it('deleteNetworkScan calls delete API', async () => {
    const wrapper = factory()
    await wrapper.vm.deleteNetworkScan({ id: 9 })
    expect(apiMocks.deleteNetworkScanApi).toHaveBeenCalledWith(9)
  })

  it('handleScanNewAsset uses scan_new_asset', async () => {
    const wrapper = factory()
    await wrapper.vm.handleScanNewAsset({ id: 5, pollerId: 2 }, 'purpose')
    expect(apiMocks.runNowDiscoveryApi).toHaveBeenCalledWith(5, 'scan_new_asset', 2, 'purpose')
  })

  it('handleScanExistingAsset uses provided scanType', async () => {
    const wrapper = factory()
    await wrapper.vm.handleScanExistingAsset({ id: 7, pollerId: 3 }, null, 'update_existing_asset')
    expect(apiMocks.runNowDiscoveryApi).toHaveBeenCalledWith(7, 'update_existing_asset', 3)
  })

  it('testConnection toggles testProcessing', () => {
    const wrapper = factory()
    wrapper.vm.testConnection({})
    expect(wrapper.vm.testProcessing).toBe(false)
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

describe('NetworkScanList slot interactions', () => {
  const spies = {
    refreshList: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    edit: vi.fn(),
    remove: vi.fn(),
    validate: vi.fn(() => Promise.resolve(true)),
  }
  const scheduled = (extra = {}) => ({
    id: 4,
    pollerId: 8,
    discoverySchedule: { frequency: 'daily' },
    pollingSchedule: { frequency: 'daily' },
    pingSchedule: { frequency: 'daily' },
    ...extra,
  })
  const makeCrud = (item, formItem = { discoveryType: 'ssh' }) => ({
    name: 'FlotoCrudContainer',
    emits: ['pageChange', 'form-hide'],
    setup(_, { slots }) {
      return () => {
        const out = []
        const scope = { ...spies, item, processing: false, cancel: vi.fn(), submit: vi.fn() }
        if (slots['add-controls']) out.push(slots['add-controls'](scope))
        if (slots['before-list']) out.push(slots['before-list'](scope))
        if (slots['form-actions']) out.push(slots['form-actions']({ ...scope, item: formItem }))
        if (slots.discoveryScan) out.push(slots.discoveryScan(scope))
        if (slots.pollingScan) out.push(slots.pollingScan(scope))
        if (slots.pingScan) out.push(slots.pingScan(scope))
        if (slots.actions) out.push(slots.actions(scope))
        return out
      }
    },
  })
  const mountWith = (item, formItem) =>
    shallowMount(NetworkScanList, {
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoCrudContainer: makeCrud(item, formItem),
          MAlert: { name: 'MAlert', template: '<div><slot /><slot name="close-btn" /></div>' },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    Object.values(spies).forEach((f) => f.mockClear())
    setActivePinia(createPinia())
    useLicenseComputed.mockReturnValue({
      availableModules: ref(['asset']),
      isSaasApplication: ref(false),
    })
  })

  it('clears bulk errors on page change and resets test processing on form hide', () => {
    const w = mountWith(scheduled())
    w.vm.handleBulkUpdateErrors([{ id: 1 }])
    w.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('pageChange')
    expect(w.vm.bulkUpdateErrors).toBeNull()
    w.vm.testProcessing = true
    w.findComponent({ name: 'FlotoCrudContainer' }).vm.$emit('form-hide')
    expect(w.vm.testProcessing).toBe(false)
  })

  it('search box v-model feeds the fetch filter and Enter refreshes the list', async () => {
    const w = mountWith(scheduled())
    const input = w.findComponent({ name: 'MInput' })
    input.vm.$emit('update:modelValue', 'abc')
    expect(w.vm.searchTerm).toBe('abc')
    input.vm.$emit('enterKey')
    expect(spies.refreshList).toHaveBeenCalled()
    await w.vm.getNetworkScan(10, 0)
    expect(apiMocks.getNetworkScanApi).toHaveBeenCalledWith({ name: 'abc' }, 10, 0)
  })

  it('renders the bulk update error banner and lets the user dismiss it', async () => {
    const w = mountWith(scheduled())
    w.vm.handleBulkUpdateErrors([{ id: 1 }, { id: 2 }])
    await flushPromises()
    expect(w.text()).toContain('bulk_update_error')
    const closeIcon = w
      .findAllComponents({ name: 'MIcon' })
      .find((c) => c.attributes('name') === 'times')
    await closeIcon.trigger('click')
    expect(w.vm.bulkUpdateErrors).toBeNull()
  })

  it('shows the test connection button only for ssh/wmi and runs validate first', async () => {
    const w = mountWith(scheduled(), { discoveryType: 'ssh' })
    const btn = w
      .findAllComponents({ name: 'MButton' })
      .find((c) => c.attributes('id') === 'test-connection-btn')
    expect(btn).toBeTruthy()
    await btn.trigger('click')
    await flushPromises()
    expect(spies.validate).toHaveBeenCalled()
    expect(w.vm.testProcessing).toBe(false)
    const snmp = mountWith(scheduled(), { discoveryType: 'snmp' })
    expect(
      snmp
        .findAllComponents({ name: 'MButton' })
        .some((c) => c.attributes('id') === 'test-connection-btn')
    ).toBe(false)
  })

  it('toggles discovery, polling and ping enabled flags through update', () => {
    const item = scheduled({ discoveryDisabled: false, pollingDisabled: true, pingDisabled: false })
    const w = mountWith(item)
    const switches = w.findAllComponents({ name: 'MSwitch' })
    expect(switches).toHaveLength(3)
    switches[0].vm.$emit('change', false)
    switches[1].vm.$emit('change', true)
    switches[2].vm.$emit('change', false)
    expect(spies.update).toHaveBeenNthCalledWith(1, { ...item, discoveryDisabled: true })
    expect(spies.update).toHaveBeenNthCalledWith(2, { ...item, pollingDisabled: false })
    expect(spies.update).toHaveBeenNthCalledWith(3, { ...item, pingDisabled: true })
  })

  it('disables the switch for credential based scans without credentials', () => {
    const w = mountWith(scheduled({ authPreference: 'credential_based', credentialIds: [] }))
    const sw = w.findAllComponents({ name: 'MSwitch' })
    expect(sw[0].attributes('disabled')).toBeDefined()
    expect(sw[1].attributes('disabled')).toBeDefined()
  })

  it('wires the row actions to the scan APIs and refresh', async () => {
    const item = scheduled()
    const w = mountWith(item)
    w.findComponent({ name: 'ScheduleDrawer' }).vm.$emit('refresh')
    expect(spies.refreshList).toHaveBeenCalledTimes(1)
    expect(w.findComponent({ name: 'ScheduleDrawer' }).props('updateFn')).toBe(
      w.vm.updateNetworkScan
    )
    await w.findComponent({ name: 'DiscoverNewAsset' }).props('handleScanNewAsset')('purpose')
    expect(apiMocks.runNowDiscoveryApi).toHaveBeenCalledWith(4, 'scan_new_asset', 8, 'purpose')
    const polling = w.findAllComponents({ name: 'PollingExistingAsset' })
    await polling[0].props('handleScanExistingAsset')({})
    await polling[1].props('handleScanExistingAsset')({})
    expect(apiMocks.runNowDiscoveryApi).toHaveBeenCalledWith(4, 'update_existing_asset', 8)
    expect(apiMocks.runNowDiscoveryApi).toHaveBeenCalledWith(4, 'ping_available_asset', 8)
    const menu = w.findComponent({ name: 'ActionMenu' })
    expect(menu.props('updateFn')).toBe(spies.edit)
    expect(menu.props('deleteFn')).toBe(spies.remove)
    menu.vm.$emit('refresh')
    menu.vm.$emit('bulk-update-error', [{ id: 9 }])
    expect(spies.refreshList).toHaveBeenCalledTimes(2)
    expect(w.vm.bulkUpdateErrors).toEqual([{ id: 9 }])
  })
})
