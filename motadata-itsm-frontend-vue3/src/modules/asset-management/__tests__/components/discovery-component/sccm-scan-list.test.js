import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const apiMocks = vi.hoisted(() => ({
  getSccmScanApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  createSccmScanApi: vi.fn(() => Promise.resolve({})),
  updateSccmScanApi: vi.fn(() => Promise.resolve({})),
  deleteSccmScanApi: vi.fn(() => Promise.resolve()),
  testSccmScanApi: vi.fn(() => Promise.resolve({ discovered: true })),
  runNowDiscoveryApi: vi.fn(() => Promise.resolve()),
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
    availableModules: { value: ['asset'] },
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
vi.mock(
  '@/modules/asset-management/components/discovery-component/bulk-update-error-drawer.vue',
  () => ({ default: { name: 'BulkUpdateErrorDrawer', template: '<span/>' } })
)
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
vi.mock('@/modules/asset-management/components/discovery-component/sccm-scan-form.vue', () => ({
  default: { name: 'SCCMScanForm', template: '<span/>' },
}))
vi.mock('@/modules/asset-management/api/sccm-scan-api', () => ({
  getSccmScanApi: apiMocks.getSccmScanApi,
  createSccmScanApi: apiMocks.createSccmScanApi,
  updateSccmScanApi: apiMocks.updateSccmScanApi,
  deleteSccmScanApi: apiMocks.deleteSccmScanApi,
  testSccmScanApi: apiMocks.testSccmScanApi,
  runNowDiscoveryApi: apiMocks.runNowDiscoveryApi,
}))
vi.mock('@/modules/asset-management/helpers/asset-ci-label', () => ({
  assetCiTitle: vi.fn(() => 'Asset/CI'),
}))

import SccmScanList from '@/modules/asset-management/components/discovery-component/sccm-scan-list.vue'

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
      if (slots.authenticationType) {
        out.push(slots.authenticationType({ item: { authenticationType: 'basic' } }))
        out.push(slots.authenticationType({ item: { authenticationType: null } }))
      }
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

const factory = () =>
  shallowMount(SccmScanList, {
    global: { plugins: [createPinia()], stubs: localStubs },
  })

describe('SccmScanList', () => {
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

  it('tableColumns has name column', () => {
    expect(factory().vm.tableColumns.map((c) => c.key)).toContain('name')
  })

  it('handleBulkUpdateErrors sets errors', () => {
    const wrapper = factory()
    wrapper.vm.handleBulkUpdateErrors([{ id: 1 }])
    expect(wrapper.vm.bulkUpdateErrors).toEqual([{ id: 1 }])
  })

  it('defaultItem has addAssetToCmdb', () => {
    expect(factory().vm.defaultItem.addAssetToCmdb).toBe(true)
  })

  it('getSccmScan passes empty filter when no search', async () => {
    const wrapper = factory()
    await wrapper.vm.getSccmScan(25, 0)
    expect(apiMocks.getSccmScanApi).toHaveBeenCalledWith({}, 25, 0)
  })

  it('getSccmScan with searchTerm passes name filter', async () => {
    const wrapper = factory()
    wrapper.vm.searchTerm = 'q'
    await wrapper.vm.getSccmScan(25, 0)
    expect(apiMocks.getSccmScanApi).toHaveBeenCalledWith({ name: 'q' }, 25, 0)
  })

  it('createSccmScan adds enabled:true', async () => {
    const wrapper = factory()
    await wrapper.vm.createSccmScan({ x: 1 })
    expect(apiMocks.createSccmScanApi).toHaveBeenCalledWith({ x: 1, enabled: true })
  })

  it('updateSccmScan calls update API', async () => {
    const wrapper = factory()
    await wrapper.vm.updateSccmScan({ id: 1 })
    expect(apiMocks.updateSccmScanApi).toHaveBeenCalledWith({ id: 1 })
  })

  it('deleteSccmScan calls delete API', async () => {
    const wrapper = factory()
    await wrapper.vm.deleteSccmScan({ id: 9 })
    expect(apiMocks.deleteSccmScanApi).toHaveBeenCalledWith(9)
  })

  it('handleScanNewAsset uses scan_new_asset', async () => {
    const wrapper = factory()
    await wrapper.vm.handleScanNewAsset({ id: 5 }, 'purpose')
    expect(apiMocks.runNowDiscoveryApi).toHaveBeenCalledWith(5, 'scan_new_asset', 'purpose')
  })

  it('handleScanExistingAsset uses update_existing_asset', async () => {
    const wrapper = factory()
    await wrapper.vm.handleScanExistingAsset({ id: 7 })
    expect(apiMocks.runNowDiscoveryApi).toHaveBeenCalledWith(7, 'update_existing_asset')
  })

  it('testConnection calls test API and notifies success', async () => {
    apiMocks.testSccmScanApi.mockResolvedValueOnce({ discovered: true })
    const wrapper = factory()
    wrapper.vm.testConnection({ host: 'x' })
    expect(wrapper.vm.testProcessing).toBe(true)
    await flushPromises()
    expect(apiMocks.successNotification).toHaveBeenCalled()
    expect(wrapper.vm.testProcessing).toBe(false)
  })

  it('testFn fires errorNotification when not discovered', async () => {
    apiMocks.testSccmScanApi.mockResolvedValueOnce({ discovered: false, errorMsg: 'fail' })
    const wrapper = factory()
    await wrapper.vm.testFn({})
    expect(apiMocks.errorNotification).toHaveBeenCalledWith(
      expect.objectContaining({ description: 'fail' })
    )
  })

  it('testFn uses "---" fallback', async () => {
    apiMocks.testSccmScanApi.mockResolvedValueOnce({ discovered: false })
    const wrapper = factory()
    await wrapper.vm.testFn({})
    expect(apiMocks.errorNotification).toHaveBeenCalledWith(
      expect.objectContaining({ description: '---' })
    )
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

describe('SccmScanList slot handlers', () => {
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
    mount(SccmScanList, {
      props: {},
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
    expect(apiMocks.runNowDiscoveryApi).toHaveBeenLastCalledWith(11, 'scan_new_asset', 'purpose')
    const existing = wrapper.findComponent({ name: 'PollingExistingAsset' }).vm.$attrs[
      'handle-scan-existing-asset'
    ]
    await existing()
    expect(apiMocks.runNowDiscoveryApi).toHaveBeenLastCalledWith(11, 'update_existing_asset')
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
