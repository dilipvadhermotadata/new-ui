import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const apiMocks = vi.hoisted(() => ({
  runNowDiscoveryApi: vi.fn(() => Promise.resolve()),
  getCloudNetworkApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  deleteCloudNetworkApi: vi.fn(() => Promise.resolve()),
  createCloudNetworkApi: vi.fn(() => Promise.resolve({})),
  updateCloudNetworkApi: vi.fn(() => Promise.resolve({})),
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
  useLicenseComputed: vi.fn(() => ({ availableModules: { value: ['asset', 'cmdb'] } })),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'import' })) })),
}))
vi.mock('@/constants', () => ({
  default: {
    ASSET: 'asset',
    CMDB: 'cmdb',
    ASSET_HARDWARE: 'asset_hardware',
    CLOUD_NETWORK: 'cloud_network',
    PRIVATE_CLOUD_NETWORK: 'private_cloud_network',
  },
}))
vi.mock('@/filters/datetime.js', () => ({ default: vi.fn((v) => v) }))
vi.mock('@/modules/asset/components/bulk-update-error-drawer.vue', () => ({
  default: { name: 'BulkUpdateErrorDrawer', template: '<span/>' },
}))
vi.mock(
  '@/modules/asset-management/components/discovery-component/action-menu-items/polling-existing-asset.vue',
  () => ({ default: { name: 'PollingExistingAsset', template: '<span/>' } })
)
vi.mock(
  '@/modules/asset-management/components/discovery-component/action-menu-items/discover-new-asset.vue',
  () => ({ default: { name: 'DiscoverNewAsset', template: '<span/>' } })
)
vi.mock('@/modules/asset-management/components/discovery-component/action-menu.vue', () => ({
  default: { name: 'ActionMenu', template: '<span/>' },
}))
vi.mock(
  '@/modules/asset-management/components/discovery-component/schedule/schedule-drawer.vue',
  () => ({ default: { name: 'ScheduleDrawer', template: '<span/>' } })
)
vi.mock('@/modules/asset-management/components/discovery-component/cloud-network-form.vue', () => ({
  default: { name: 'CloudNetworkForm', template: '<span/>' },
}))
vi.mock('@/modules/asset-management/api/cloud-network-api', () => ({
  runNowDiscoveryApi: apiMocks.runNowDiscoveryApi,
  getCloudNetworkApi: apiMocks.getCloudNetworkApi,
  deleteCloudNetworkApi: apiMocks.deleteCloudNetworkApi,
  createCloudNetworkApi: apiMocks.createCloudNetworkApi,
  updateCloudNetworkApi: apiMocks.updateCloudNetworkApi,
}))
vi.mock('@/modules/asset-management/helpers/asset-ci-label', () => ({
  assetCiTitle: vi.fn(() => 'Asset/CI'),
}))

import CloudNetworkList from '@/modules/asset-management/components/discovery-component/cloud-network-list.vue'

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
          })
        )
      if (slots.name) out.push(slots.name({ item: { name: 'a' }, edit: noop }))
      if (slots.cloudType) out.push(slots.cloudType({ item: { cloudType: 'aws' }, edit: noop }))
      if (slots.privateCloudType)
        out.push(slots.privateCloudType({ item: { privateCloudType: 'nutanix' }, edit: noop }))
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

const factory = (props = { type: 'cloud_network' }) =>
  shallowMount(CloudNetworkList, {
    props,
    global: { plugins: [createPinia()], stubs: localStubs },
  })

describe('CloudNetworkList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(factory().exists()).toBe(true)
  })

  it('defaultItem has cloudType aws', () => {
    expect(factory().vm.defaultItem.cloudType).toBe('aws')
  })

  it('tableColumns contains name and cloudType', () => {
    const keys = factory().vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('cloudType')
  })

  it('handles private_cloud_network type', () => {
    const w = factory({ type: 'private_cloud_network' })
    expect(w.vm.tableColumns.map((c) => c.key)).toContain('privateCloudType')
  })

  it('handleBulkUpdateErrors sets errors', () => {
    const wrapper = factory()
    wrapper.vm.handleBulkUpdateErrors([{ id: 1 }])
    expect(wrapper.vm.bulkUpdateErrors).toEqual([{ id: 1 }])
  })

  it('searchTerm defaults to empty', () => {
    expect(factory().vm.searchTerm).toBe('')
  })

  it('getCloudNetwork sends type filter and searchTerm', async () => {
    const wrapper = factory()
    wrapper.vm.searchTerm = 's'
    await wrapper.vm.getCloudNetwork(25, 0)
    expect(apiMocks.getCloudNetworkApi).toHaveBeenCalledWith(
      { type: 'cloud_network', name: 's' },
      25,
      0
    )
  })

  it('deleteCloudNetwork passes type and id', async () => {
    const wrapper = factory()
    await wrapper.vm.deleteCloudNetwork({ id: 9 })
    expect(apiMocks.deleteCloudNetworkApi).toHaveBeenCalledWith('cloud_network', 9)
  })

  it('createCloudNetwork sets CloudNetworkRest type for cloud_network', async () => {
    const wrapper = factory()
    await wrapper.vm.createCloudNetwork({ name: 'cn' })
    const arg = apiMocks.createCloudNetworkApi.mock.calls.at(-1)[1]
    expect(arg.type).toBe('CloudNetworkRest')
    expect(arg.networkType).toBe('cloud_network')
    expect(arg.enabled).toBe(true)
  })

  it('createCloudNetwork sets PrivateCloudNetworkRest for private type', async () => {
    const wrapper = factory({ type: 'private_cloud_network' })
    await wrapper.vm.createCloudNetwork({ name: 'cn' })
    const arg = apiMocks.createCloudNetworkApi.mock.calls.at(-1)[1]
    expect(arg.type).toBe('PrivateCloudNetworkRest')
    expect(arg.networkType).toBe('private_cloud_network')
  })

  it('updateCloudNetwork passes type and rest body', async () => {
    const wrapper = factory()
    await wrapper.vm.updateCloudNetwork({ id: 1 })
    const arg = apiMocks.updateCloudNetworkApi.mock.calls.at(-1)
    expect(arg[0]).toBe('cloud_network')
    expect(arg[1].type).toBe('CloudNetworkRest')
  })

  it('handleScanNewAsset calls runNowDiscoveryApi with type+scan_new_asset', async () => {
    const wrapper = factory()
    await wrapper.vm.handleScanNewAsset({ id: 5 }, 'purpose')
    expect(apiMocks.runNowDiscoveryApi).toHaveBeenCalledWith(
      'cloud_network',
      5,
      'scan_new_asset',
      'purpose'
    )
  })

  it('handleScanExistingAsset calls runNowDiscoveryApi with update_existing_asset', async () => {
    const wrapper = factory()
    await wrapper.vm.handleScanExistingAsset({ id: 7 })
    expect(apiMocks.runNowDiscoveryApi).toHaveBeenCalledWith(
      'cloud_network',
      7,
      'update_existing_asset'
    )
  })

  it('getImportRoute computed returns object for cloud_network', () => {
    const route = factory().vm.getImportRoute
    expect(route).toBeDefined()
  })

  it('getImportRoute computed returns object for private_cloud_network', () => {
    const route = factory({ type: 'private_cloud_network' }).vm.getImportRoute
    expect(route).toBeDefined()
  })

  it('assetCiTitle resolves from helper', () => {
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

describe('CloudNetworkList slot handlers', () => {
  const fns = {
    update: vi.fn(),
    refreshList: vi.fn(),
    create: vi.fn(),
    edit: vi.fn(),
    remove: vi.fn(),
  }
  const item = {
    id: 11,
    discoverySchedule: { frequency: 'daily' },
    pollingSchedule: { frequency: 'weekly' },
    lastRunDate: 1,
    nextRunDate: 2,
    pollingLastRunDate: 3,
    pollingNextRunDate: 4,
    discoveryDisabled: false,
    pollingDisabled: false,
  }
  const CrudStub = {
    name: 'FlotoCrudContainer',
    template:
      '<div><slot name="add-controls" :refreshList="fns.refreshList" :create="fns.create" /><slot name="before-list" /><slot name="discoveryScan" :item="item" :update="fns.update" /><slot name="pollingScan" :item="item" :update="fns.update" /><slot name="actions" :item="item" :remove="fns.remove" :edit="fns.edit" :refreshList="fns.refreshList" /></div>',
    data: () => ({ fns, item }),
  }
  const build = () =>
    mount(CloudNetworkList, {
      props: { type: 'cloud_network' },
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoCrudContainer: CrudStub,
          MAlert: { template: '<div><slot /><slot name="close-btn" /></div>' },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    Object.values(fns).forEach((f) => f.mockClear())
  })

  it('search input binds term and enter refreshes the list', async () => {
    const wrapper = build()
    const input = wrapper.findComponent({ name: 'MInput' })
    input.vm.$emit('update:modelValue', 'abc')
    input.vm.$emit('enterKey')
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.searchTerm).toBe('abc')
    expect(fns.refreshList).toHaveBeenCalled()
  })

  it('discovery and polling switches update the inverted disabled flags', () => {
    const wrapper = build()
    const [discoverySwitch, pollingSwitch] = wrapper.findAllComponents({ name: 'MSwitch' })
    discoverySwitch.vm.$emit('change', false)
    expect(fns.update).toHaveBeenLastCalledWith({ ...item, discoveryDisabled: true })
    pollingSwitch.vm.$emit('change', false)
    expect(fns.update).toHaveBeenLastCalledWith({ ...item, pollingDisabled: true })
  })

  it('run-now actions call runNowDiscoveryApi for the row', async () => {
    const wrapper = build()
    const newAsset = wrapper.findComponent({ name: 'DiscoverNewAsset' }).vm.$attrs[
      'handle-scan-new-asset'
    ]
    await newAsset('purpose')
    expect(apiMocks.runNowDiscoveryApi).toHaveBeenLastCalledWith(
      'cloud_network',
      11,
      'scan_new_asset',
      'purpose'
    )
    const existing = wrapper.findComponent({ name: 'PollingExistingAsset' }).vm.$attrs[
      'handle-scan-existing-asset'
    ]
    await existing()
    expect(apiMocks.runNowDiscoveryApi).toHaveBeenLastCalledWith(
      'cloud_network',
      11,
      'update_existing_asset'
    )
  })

  it('schedule drawer refresh and bulk update errors flow through', async () => {
    const wrapper = build()
    wrapper.findComponent({ name: 'ScheduleDrawer' }).vm.$emit('refresh')
    expect(fns.refreshList).toHaveBeenCalled()
    wrapper.findComponent({ name: 'ActionMenu' }).vm.$emit('bulk-update-error', [{ id: 1 }])
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.bulkUpdateErrors).toEqual([{ id: 1 }])
    expect(wrapper.text()).toContain('bulk_update_error')
    const close = wrapper
      .findAllComponents({ name: 'MIcon' })
      .find((i) => i.attributes('name') === 'times')
    await close.trigger('click')
    expect(wrapper.vm.$.setupState.bulkUpdateErrors).toBeNull()
  })
})
