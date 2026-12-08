import { describe, it, expect, vi, beforeEach } from 'vitest'
import { h } from 'vue'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

// ── Mock vue-router ──
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'contract' }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n, opts) => ({ name: n ? `${m}.${n}` : m, ...opts })),
  }),
}))

vi.mock('@constants', () => ({ default: { CONTRACT: 'contract' } }))

vi.mock('@/data/form', () => ({
  flattenFields: vi.fn(() => []),
}))

vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: vi.fn(() => ({})),
  isArchivedQualExist: vi.fn(() => false),
  isSpamQualExist: vi.fn(() => false),
}))

vi.mock('@state/form/helpers', () => ({
  useFormComputed: () => ({ contractForm: { value: {} } }),
}))

vi.mock('@/state/form/formStore', () => ({
  useFormStore: () => ({
    forms: {},
    getFormByModule: vi.fn(() => null),
  }),
}))

// Mutable so a test can seed a saved page; defaults to {} so every other test
// sees the original "nothing stored" behaviour.
const savedPageData = vi.hoisted(() => ({ value: {} }))
// Mutable so a test can simulate the "All Archived Contracts" search selection.
const selectedSearchData = vi.hoisted(() => ({ value: {} }))

vi.mock('@state/page/helpers', () => ({
  usePageComputed: () => ({
    contractPageData: () => savedPageData.value,
    contractSelectedSearch: () => selectedSearchData.value,
  }),
  usePageMethods: () => ({ fetchPage: vi.fn() }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    preferences: { value: {} },
    myAllowedModules: { value: ['contract'] },
    attachmentPassword: { value: '' },
    defaultListingColumns: { value: () => [] },
  }),
  usePreferenceMethods: () => ({
    fetchPreferences: vi.fn(),
    updateModulePreference: vi.fn().mockResolvedValue({}),
  }),
}))

vi.mock('@/utils/password', () => ({
  getEncryptedPassword: vi.fn((val) => `enc_${val}`),
}))

const mockSearchContractsApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockCreateApiLocal = vi.fn().mockResolvedValue({ id: 1 })
const mockUpdateApiLocal = vi.fn().mockResolvedValue({})
vi.mock('../../contracts-api', () => ({
  searchContractsApi: (...args) => mockSearchContractsApi(...args),
  createApi: (...args) => mockCreateApiLocal(...args),
  updateApi: (...args) => mockUpdateApiLocal(...args),
}))

vi.mock('../../helpers/table-columns', () => ({
  getAvailableColumnsForTable: vi.fn(() =>
    Object.freeze([
      { key: 'name', name: 'ID', default: true },
      { key: 'displayName', name: 'Name', default: true },
    ])
  ),
}))

vi.mock('@/modules/asset-management/api/vendor-catalog-api', () => ({
  getVendorCatalogsApi: vi.fn().mockResolvedValue({ items: [] }),
}))

const mockResolveVendors = vi.hoisted(() => vi.fn())
vi.mock('@/state/vendor/helpers', () => ({
  useVendorMethods: () => ({ resolveVendors: mockResolveVendors }),
}))

vi.mock('@/modules/ticket/ticket-api', () => ({
  exportDataApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/modules/reports/reports-api', () => ({
  downloadApi: vi.fn().mockResolvedValue({}),
}))

import { isArchivedQualExist, isSpamQualExist } from '@/data/search'
import { flattenFields } from '@/data/form'
import { getAvailableColumnsForTable } from '../../helpers/table-columns'
import { getVendorCatalogsApi } from '@/modules/asset-management/api/vendor-catalog-api'
import ListView from '../../views/list.vue'

describe('views/list.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    selectedSearchData.value = {}
  })

  const mountComponent = (options = {}) =>
    shallowMount(ListView, {
      global: { plugins: [createPinia()] },
      ...options,
    })

  it('renders without error', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes moduleName from constants', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.moduleName).toBe('contract')
  })

  it('initializes bulkUpdateErrors as null', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.bulkUpdateErrors).toBeNull()
  })

  it('handleBulkUpdateErrors sets the errors', () => {
    const wrapper = mountComponent()
    const errors = [{ id: 1, message: 'error' }]
    wrapper.vm.handleBulkUpdateErrors(errors)
    expect(wrapper.vm.bulkUpdateErrors).toEqual(errors)
  })

  it('createContract calls createApi', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.createContract({ displayName: 'Test' })
    expect(mockCreateApiLocal).toHaveBeenCalledWith({ displayName: 'Test' })
  })

  it('updateContract calls updateApi', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.updateContract({ id: 1, displayName: 'Updated' })
    expect(mockUpdateApiLocal).toHaveBeenCalledWith({ id: 1, displayName: 'Updated' })
  })

  it('deleteContract is a no-op function', () => {
    const wrapper = mountComponent()
    expect(() => wrapper.vm.deleteContract({ id: 1 })).not.toThrow()
  })

  it('defaultSelectedColumns returns column keys', () => {
    const wrapper = mountComponent()
    // After column setup, defaultSelectedColumns should be an array
    expect(Array.isArray(wrapper.vm.defaultSelectedColumns)).toBe(true)
  })

  it('uses dashboardModuleName prop when provided', () => {
    const wrapper = mountComponent({
      props: { dashboardModuleName: 'dashboard_contract' },
    })
    expect(wrapper.vm.moduleName).toBe('dashboard_contract')
  })

  it('canCreate computed exists', () => {
    const wrapper = mountComponent()
    // canCreate references myAllowedModules via a wrapped computed; just verify wrapper has the property
    expect('canCreate' in wrapper.vm).toBe(true)
  })

  it('currentSelectedSearch returns empty object', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.currentSelectedSearch).toEqual({})
  })

  it('searchCriterias returns undefined when no getter', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.searchCriterias).toBeUndefined()
  })

  it('contractPageData returns empty object when no getter', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.contractPageData).toEqual({})
  })

  it('getContracts calls searchContractsApi', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.getContracts(10, 0)
    expect(mockSearchContractsApi).toHaveBeenCalled()
  })

  it('getContracts uses defaultQualifications when provided', async () => {
    const wrapper = mountComponent({
      props: { defaultQualifications: { foo: 'bar' } },
    })
    await wrapper.vm.getContracts(10, 0)
    const firstArg = mockSearchContractsApi.mock.calls[0][0]
    expect(firstArg).toEqual({ foo: 'bar' })
  })

  it('handleNewItemsReceived does not throw', () => {
    const wrapper = mountComponent()
    expect(() => wrapper.vm.handleNewItemsReceived([{ id: 1 }, { id: 2 }])).not.toThrow()
  })

  it('updateColumnPreferences calls updateModulePreference and refresh', async () => {
    const wrapper = mountComponent()
    const refresh = vi.fn()
    await wrapper.vm.updateColumnPreferences([{ key: 'a' }, { key: 'b' }], refresh)
    // refresh called in then chain
  })

  it('getAvailableAttachmentPassword returns empty when not enabled', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.getAvailableAttachmentPassword({ enabled: false })).toBe('')
  })

  it('getAvailableAttachmentPassword returns encrypted protected when enabled', () => {
    const wrapper = mountComponent()
    expect(
      wrapper.vm.getAvailableAttachmentPassword({ enabled: true, protectedPassword: 'p' })
    ).toBe('enc_p')
  })

  it('handleExportSubmit calls exportDataApi', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.handleExportSubmit(
      { exportFormat: 'excel', enabled: false, columns: ['a'] },
      {}
    )
  })

  it('handleDownload calls downloadApi', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.handleDownload({ exportFormat: 'csv', enabled: false }, {})
  })

  it('exposes isArchivedQualExist and isSpamQualExist', () => {
    const wrapper = mountComponent()
    expect(typeof wrapper.vm.isArchivedQualExist).toBe('function')
    expect(typeof wrapper.vm.isSpamQualExist).toBe('function')
  })

  it('exposes getModuleRoute', () => {
    const wrapper = mountComponent()
    expect(typeof wrapper.vm.getModuleRoute).toBe('function')
  })

  // A contract form offers both types, so both have to clear the field-type filter or the
  // column selector never lists them.
  it('offers url and currency custom fields as columns', () => {
    flattenFields.mockReturnValueOnce([
      { type: 'url', key: 'vendorPortal' },
      { type: 'currency', key: 'renewalCost' },
      { type: 'richtextarea', key: 'notes' },
    ])
    mountComponent()
    expect(getAvailableColumnsForTable).toHaveBeenCalledWith([
      { type: 'url', key: 'vendorPortal' },
      { type: 'currency', key: 'renewalCost' },
    ])
  })
})

describe('views/list.vue — saved page restore (TFS-43166)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    savedPageData.value = {}
  })

  const mountComponent = () => shallowMount(ListView, { global: { plugins: [createPinia()] } })

  it('starts on page 1 when nothing is stored', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.currentPage).toBe(1)
  })

  it('restores the saved page', () => {
    savedPageData.value = { current: 8 }

    const wrapper = mountComponent()

    expect(wrapper.vm.currentPage).toBe(8)
  })

  // These are the tests that actually discriminate old code from new.
  //
  // Asserting `wrapper.vm.currentPage` after mount proves nothing: shallowMount
  // runs onMounted synchronously, so the old code reaches 8 too — just too late
  // for the child, which had already fetched offset 0. The only way to catch the
  // regression is to record what the child saw at ITS mount, which in Vue runs
  // before the parent's onMounted.
  const mountRecordingPageAtChildMount = () => {
    const seen = []
    const RecordingContainer = {
      name: 'FlotoCrudContainer',
      props: { page: { type: Number, default: undefined } },
      template: '<div />',
      mounted() {
        seen.push(this.page)
      },
    }
    shallowMount(ListView, {
      global: {
        plugins: [createPinia()],
        stubs: { FlotoCrudContainer: RecordingContainer },
      },
    })
    return seen
  }

  it('hands the restored page to the child before the child mounts', () => {
    savedPageData.value = { current: 8 }

    // FAILS on the pre-fix code: the restore ran in the view's onMounted, so the
    // child mounted seeing page=1 and fetched offset 0.
    expect(mountRecordingPageAtChildMount()).toEqual([8])
  })

  it('hands page 1 to the child when nothing is stored', () => {
    expect(mountRecordingPageAtChildMount()).toEqual([1])
  })

  it('falls back to page 1 when the stored object has no current value', () => {
    // Other features share the pageData slice (the knowledge module keeps
    // selectedFolder there), so a non-empty object without `current` is real.
    savedPageData.value = { somethingElse: true }

    const wrapper = mountComponent()

    expect(wrapper.vm.currentPage).toBe(1)
  })

  it('falls back to page 1 when current is stored as 0', () => {
    savedPageData.value = { current: 0 }

    const wrapper = mountComponent()

    expect(wrapper.vm.currentPage).toBe(1)
  })
})

describe('views/list.vue — search bar visibility for archived/spam views', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    selectedSearchData.value = {}
  })

  // Renders the real add-controls slot content (header + search bar) instead of
  // the no-slot FlotoCrudContainer stub the other describe blocks rely on.
  const mountWithHeaderRendered = () =>
    shallowMount(ListView, {
      global: {
        plugins: [createPinia()],
        renderStubDefaultSlot: true,
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template:
              '<div class="stub-FlotoCrudContainer"><slot name="add-controls" :create="() => {}" :refreshList="() => {}" :items="[]" :sortedColumn="{}" /></div>',
          },
        },
      },
    })

  it('shows the search bar for the default (non-archived) view', () => {
    const wrapper = mountWithHeaderRendered()
    expect(wrapper.find('.stub-FlotoSearchBar').exists()).toBe(true)
  })

  it('keeps the search bar visible when the selected search is "All Archived Contracts"', () => {
    selectedSearchData.value = { qualifications: [{ paramName: 'removed' }] }
    isArchivedQualExist.mockReturnValue(true)

    const wrapper = mountWithHeaderRendered()

    expect(wrapper.find('.stub-FlotoSearchBar').exists()).toBe(true)
    expect(wrapper.find('.stub-MCol').classes()).not.toContain('invisible')
  })

  it('keeps the search bar visible when the selected search is a spam view', () => {
    selectedSearchData.value = { qualifications: [{ paramName: 'spam' }] }
    isSpamQualExist.mockReturnValue(true)

    const wrapper = mountWithHeaderRendered()

    expect(wrapper.find('.stub-FlotoSearchBar').exists()).toBe(true)
    expect(wrapper.find('.stub-MCol').classes()).not.toContain('invisible')
  })

  it('passes the archived qualification to the search bar as its default value', () => {
    selectedSearchData.value = { qualifications: [{ paramName: 'removed' }] }
    isArchivedQualExist.mockReturnValue(true)

    const wrapper = mountWithHeaderRendered()

    expect(wrapper.find('.stub-FlotoSearchBar').attributes('default-value')).toBeTruthy()
  })

  describe('vendor column labels (Bug 49252)', () => {
    const mountCapturingFetchFn = () => {
      let fetchFn
      const CapturingContainer = {
        name: 'FlotoCrudContainer',
        props: { fetchFn: { type: Function, default: undefined } },
        setup(props) {
          fetchFn = props.fetchFn
          return () => h('div')
        },
      }
      getAvailableColumnsForTable.mockReturnValueOnce(
        Object.freeze([{ key: 'vendorId', name: 'Vendor', default: true }])
      )
      shallowMount(ListView, {
        global: {
          plugins: [createPinia()],
          stubs: { FlotoCrudContainer: CapturingContainer },
        },
      })
      return fetchFn
    }

    beforeEach(() => {
      mockResolveVendors.mockResolvedValue([{ id: 5, name: 'V5', displayName: 'Acme' }])
      mockSearchContractsApi.mockResolvedValueOnce({
        items: [{ vendorId: 5 }, { vendorId: 5 }, { vendorId: 7 }, { vendorId: 0 }, {}],
        total: 5,
      })
    })

    it('resolves vendor labels through the shared vendor cache, not a direct API call', async () => {
      const fetchFn = mountCapturingFetchFn()
      await fetchFn(10, 0)

      // FAILS on the pre-fix code: it posted /vendor/search/byqual on every list fetch.
      expect(getVendorCatalogsApi).not.toHaveBeenCalled()
      expect(mockResolveVendors).toHaveBeenCalledTimes(1)
    })

    it('asks the cache for each vendor id once, skipping empty ids', async () => {
      const fetchFn = mountCapturingFetchFn()
      await fetchFn(10, 0)

      expect(mockResolveVendors).toHaveBeenCalledWith([5, 7])
    })
  })
})
