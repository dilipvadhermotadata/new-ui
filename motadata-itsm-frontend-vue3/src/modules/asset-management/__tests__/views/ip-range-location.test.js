import { describe, it, expect, vi, beforeEach } from 'vitest'
vi.mock('@/composables/usePersistedSearch', () => ({
  usePersistedSearch: vi.fn(() => ({ type: 'FlatQualificationRest', quals: [] })),
}))
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { usePersistedSearch } from '@/composables/usePersistedSearch'

const apiMocks = vi.hoisted(() => ({
  getApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  deleteApi: vi.fn(() => Promise.resolve()),
  updateApi: vi.fn(() => Promise.resolve({})),
  createApi: vi.fn(() => Promise.resolve({})),
  downloadApi: vi.fn(() => Promise.resolve()),
  exportDataApi: vi.fn(() => Promise.resolve()),
  getEncryptedPassword: vi.fn((p) => p),
  fetchLocation: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@constants', () => ({
  default: {
    IP_RANGE_LOCATION: 'ip_range_location',
    IPRANGELOCATION: 'ipRangeLocation',
  },
}))
vi.mock('@/state/location/helpers', () => ({
  useLocationMethods: vi.fn(() => ({ fetchLocation: apiMocks.fetchLocation })),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({ attachmentPassword: { value: 'pwd' } })),
}))
vi.mock('../../components/ip-range-location-form.vue', () => ({
  default: { template: '<div />', name: 'IpRangeLocationForm' },
}))
vi.mock('@/components/export/export-drawer.vue', () => ({
  default: { template: '<div />', name: 'ExportDrawer' },
}))
vi.mock('@/modules/reports/components/export-button.vue', () => ({
  default: { template: '<div />', name: 'ExportButton' },
}))
vi.mock('../../api/ip-range-location-api', () => ({
  getApi: apiMocks.getApi,
  deleteApi: apiMocks.deleteApi,
  updateApi: apiMocks.updateApi,
  createApi: apiMocks.createApi,
}))
vi.mock('@/modules/reports/reports-api', () => ({ downloadApi: apiMocks.downloadApi }))
vi.mock('@/modules/organization/announcement-api', () => ({
  exportDataApi: apiMocks.exportDataApi,
}))
vi.mock('@/utils/password', () => ({ getEncryptedPassword: apiMocks.getEncryptedPassword }))

import IpRangeLocation from '../../views/ip-range-location.vue'

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  setup(_, { slots }) {
    return () => {
      const out = []
      const noop = () => {}
      if (slots['add-controls'])
        out.push(
          slots['add-controls']({
            create: noop,
            refreshList: noop,
            items: [{ id: 1 }],
          })
        )
      if (slots['form-header']) out.push(slots['form-header']({ item: { id: 1 } }))
      if (slots['form-items']) out.push(slots['form-items']({ item: {} }))
      if (slots['form-actions'])
        out.push(
          slots['form-actions']({
            submit: noop,
            cancel: noop,
            item: { id: 1 },
            processing: false,
          })
        )
      if (slots.fromIp) out.push(slots.fromIp({ item: { fromIp: '1.1.1.1' } }))
      if (slots.toIp) out.push(slots.toIp({ item: { toIp: '2.2.2.2' } }))
      if (slots.locationId) out.push(slots.locationId({ item: { locationId: 5 } }))
      if (slots.actions) out.push(slots.actions({ item: { id: 1 }, remove: noop, edit: noop }))
      return out
    }
  },
}

const localStubs = {
  AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' },
  FlotoCrudContainer: FlotoCrudContainerStub,
}

const factory = () =>
  shallowMount(IpRangeLocation, {
    global: { plugins: [createPinia()], stubs: localStubs },
  })

describe('IpRangeLocation view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(factory().exists()).toBe(true)
  })

  it('tableColumns includes expected keys', () => {
    const keys = factory().vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('fromIp')
    expect(keys).toContain('toIp')
    expect(keys).toContain('locationId')
    expect(keys).toContain('actions')
  })

  it('defaultSelectedColumns returns table column keys', () => {
    expect(factory().vm.defaultSelectedColumns).toEqual(['fromIp', 'toIp', 'locationId', 'actions'])
  })

  it('searchCriterias starts with empty quals', () => {
    expect(factory().vm.searchCriterias.quals).toEqual([])
  })

  it('mount triggers fetchLocation', () => {
    factory()
    expect(apiMocks.fetchLocation).toHaveBeenCalled()
  })

  it('getFn calls getApi with criterias', async () => {
    const wrapper = factory()
    await wrapper.vm.getFn(25, 0)
    expect(apiMocks.getApi).toHaveBeenCalledWith(wrapper.vm.searchCriterias, 25, 0)
  })

  it('deleteFn calls deleteApi with id', async () => {
    const wrapper = factory()
    await wrapper.vm.deleteFn({ id: 7 })
    expect(apiMocks.deleteApi).toHaveBeenCalledWith(7)
  })

  it('updateFn calls updateApi', async () => {
    const wrapper = factory()
    await wrapper.vm.updateFn({ id: 1 })
    expect(apiMocks.updateApi).toHaveBeenCalledWith({ id: 1 })
  })

  it('createFn calls createApi', async () => {
    const wrapper = factory()
    await wrapper.vm.createFn({ name: 'n' })
    expect(apiMocks.createApi).toHaveBeenCalledWith({ name: 'n' })
  })

  it('applyCriteria updates searchCriterias and refreshes', () => {
    const wrapper = factory()
    const refresh = vi.fn()
    wrapper.vm.applyCriteria({ quals: [{ a: 1 }], type: 'FlatQualificationRest' }, refresh)
    expect(wrapper.vm.searchCriterias.quals).toEqual([{ a: 1 }])
    expect(refresh).toHaveBeenCalled()
  })

  it('getAvailableAttachmentPassword uses protectedPassword when present and enabled', () => {
    const wrapper = factory()
    const result = wrapper.vm.getAvailableAttachmentPassword({
      protectedPassword: 'p',
      enabled: true,
    })
    expect(apiMocks.getEncryptedPassword).toHaveBeenCalledWith('p')
    expect(result).toBe('p')
  })

  it('getAvailableAttachmentPassword falls back to attachmentPassword', () => {
    const wrapper = factory()
    const result = wrapper.vm.getAvailableAttachmentPassword({
      protectedPassword: null,
      enabled: true,
    })
    expect(apiMocks.getEncryptedPassword).toHaveBeenCalledWith('pwd')
    expect(result).toBe('pwd')
  })

  it('getAvailableAttachmentPassword returns "" when disabled', () => {
    const wrapper = factory()
    const result = wrapper.vm.getAvailableAttachmentPassword({
      protectedPassword: 'p',
      enabled: false,
    })
    expect(result).toBe('')
  })

  it('handleExportSubmit calls exportDataApi with mapped columns', async () => {
    const wrapper = factory()
    await wrapper.vm.handleExportSubmit({
      exportFormat: 'csv',
      enabled: true,
      columns: ['fromIp', 'toIp'],
    })
    const arg = apiMocks.exportDataApi.mock.calls.at(-1)[0]
    expect(arg.model).toBe('ipRangeLocation')
    expect(arg.exportFormat).toBe('csv')
    expect(arg.columns).toEqual([
      { propKey: 'fromIp', orderNumber: 1 },
      { propKey: 'toIp', orderNumber: 2 },
    ])
  })

  it('handleDownload calls downloadApi with default selected columns', async () => {
    const wrapper = factory()
    await wrapper.vm.handleDownload({ exportFormat: 'excel', enabled: true })
    const arg = apiMocks.downloadApi.mock.calls.at(-1)
    expect(arg[0]).toBe('ipRangeLocation')
    expect(arg[1].columns.length).toBe(4)
  })

  it('moduleName equals "ipRangeLocation"', () => {
    expect(factory().vm.moduleName).toBe('ipRangeLocation')
  })

  it('exportOptions has excel and csv', () => {
    const keys = factory().vm.exportOptions.map((o) => o.value)
    expect(keys).toEqual(['excel', 'csv'])
  })
})

describe('search persistence', () => {
  const restored = { quals: [{ key: 'fromIp', value: '1.1.1.1' }], type: 'FlatQualificationRest' }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    vi.mocked(usePersistedSearch).mockReturnValue({ type: 'FlatQualificationRest', quals: [] })
  })

  it('calls usePersistedSearch with the ip range location module', () => {
    factory()
    expect(usePersistedSearch).toHaveBeenCalledWith('ip_range_location')
  })

  it('first fetch uses the restored search', async () => {
    vi.mocked(usePersistedSearch).mockReturnValue(restored)
    await factory().vm.getFn(25, 0)
    expect(apiMocks.getApi).toHaveBeenCalledWith(
      expect.objectContaining({ quals: restored.quals }),
      25,
      0
    )
  })

  it('enables persistence on the search bar', () => {
    const bar = factory().findComponent({ name: 'FlotoSearchBar' })
    expect(bar.attributes('persist-criteria')).toBe('true')
  })
})
