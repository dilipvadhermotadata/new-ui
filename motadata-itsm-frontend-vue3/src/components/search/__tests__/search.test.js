import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref, computed } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@data/search', () => ({
  transformSearchCriteriasForServer: vi.fn((_m, v) => ({ quals: v })),
}))

vi.mock('@data/recursive', () => ({
  findValueObject: vi.fn(() => undefined),
  buildHierarchy: vi.fn((x) => x),
}))

vi.mock('../sources', () => ({
  getSearchSources: vi.fn(() => [
    { paramName: 'status', name: 'Status', exclusive: false },
    { paramName: 'priority', name: 'Priority', exclusive: false },
  ]),
}))

vi.mock('@modules/support-portal/helpers/field-access', () => ({
  getFieldByRequesterAccess: vi.fn(() => []),
}))

vi.mock('@data/form', () => ({
  flattenFields: vi.fn((arr) => arr || []),
  useOnPortalEnabledModules: [],
}))

vi.mock('@modules/asset-management/helpers/asset-ci-label', () => ({
  assetCiTitle: vi.fn(() => 'Asset/CI'),
}))

vi.mock('@modules/asset/helpers/asset-custom-fields', () => ({
  customFieldsForAllAssetType: vi.fn(() => []),
  customFieldForAssetType: vi.fn(() => []),
  customFieldAttributesModuleName: vi.fn(() => 'asset'),
}))

vi.mock('@modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: {},
}))

vi.mock('@state/form/formStore', () => ({
  useFormStore: () => ({
    getFormByModule: vi.fn(() => ({ fields: [] })),
    getPortalFields: vi.fn(() => []),
  }),
}))

const pageStore = vi.hoisted(() => ({
  getPageProperty: vi.fn(() => undefined),
  updateSearchCriterias: vi.fn(),
  setDirty: vi.fn(),
  addSearch: vi.fn(),
  updateSearch: vi.fn(),
}))
vi.mock('@state/page/pageStore', () => ({ usePageStore: () => pageStore }))

vi.mock('@state/auth/authStore', () => ({
  useAuthStore: () => ({
    user: { id: 1, name: 'Admin' },
    isPortalLogin: false,
  }),
}))

vi.mock('@state/msp-config/mspConfigStore', () => ({
  useMspConfigStore: () => ({ enableMsp: false }),
}))

vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: ref(['request', 'asset']) }),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    PROJECT: 'project',
    APPROVAL: 'approval',
    ASSET: 'asset',
    CMDB: 'cmdb',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    TECHNICIAN: 'technician',
    REQUESTER: 'requester',
    USER: 'user',
    PURCHASE: 'purchase',
  },
}))

vi.mock('lodash/isEqual', () => ({
  default: vi.fn((a, b) => JSON.stringify(a) === JSON.stringify(b)),
}))

vi.mock('../param-selector.vue', () => ({
  default: {
    name: 'ParamSelector',
    template: '<div class="mock-param-selector" />',
    methods: { focusOnInput: vi.fn() },
  },
}))

vi.mock('../value-selector.vue', () => ({
  default: { name: 'ValueSelector', template: '<div class="mock-vs" />' },
}))

vi.mock('../advanced-value-selector.vue', () => ({
  default: { name: 'AdvancedValueSelector', template: '<div class="mock-avs" />' },
}))

vi.mock('../save-search.vue', () => ({
  default: { name: 'SaveSearch', template: '<div class="mock-ss" />' },
}))

import Search from '../search.vue'

const baseProps = {
  moduleName: 'request',
}

const mountComp = (props = {}, contextOverrides = {}) =>
  mount(Search, {
    props: { ...baseProps, ...props },
    global: {
      provide: {
        searchBarContext: {
          pickerdata: () => [],
          getSupportData: vi.fn(),
          supportData: {},
          assetTypes: [],
          ciTypes: [],
          ...contextOverrides,
        },
        popupContext: {
          popupManagerData: [],
          additionalMethods: [],
        },
      },
      stubs: {
        MRow: { template: '<div><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
        MIcon: { template: '<i />' },
        FlotoDeleteBtn: { template: '<div><slot /></div>' },
      },
    },
  })

describe('Search.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mountComp().exists()).toBe(true)
  })

  it('builds allSources from getSearchSources by default', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    expect(state.allSources.length).toBeGreaterThanOrEqual(2)
  })

  it('allowSaveSearch defaults to true', () => {
    const w = mountComp()
    expect(w.props('allowSaveSearch')).toBe(true)
  })

  it('allowKeywords defaults to true', () => {
    const w = mountComp()
    expect(w.props('allowKeywords')).toBe(true)
  })

  it('persistCriteria defaults to false', () => {
    const w = mountComp()
    expect(w.props('persistCriteria')).toBe(false)
  })

  it('value getter returns defaultValue when no persistCriteria', () => {
    const w = mountComp({ defaultValue: [{ paramName: 'status' }] })
    const state = w.vm.$.setupState
    expect(state.value).toHaveLength(1)
  })

  it('usedParams returns paramNames of value', () => {
    const w = mountComp({ defaultValue: [{ paramName: 'status' }] })
    const state = w.vm.$.setupState
    expect(state.usedParams).toEqual(['status'])
  })

  it('availableSources filters used exclusive params', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    expect(state.availableSources.length).toBeGreaterThan(0)
  })

  it('addKeyword adds a keyword qualification and emits change', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.addKeyword('hello')
    expect(state.value).toHaveLength(1)
    expect(state.value[0].valueType).toBe('keyword')
    expect(w.emitted('change')).toBeTruthy()
  })

  it('handleNewQualificationSelected appends qualification', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.handleNewQualificationSelected({ paramName: 'status', value: 'open' })
    expect(state.value).toHaveLength(1)
  })

  it('handleNewQualificationSelected sets boolean value to false when undefined', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.handleNewQualificationSelected({ paramName: 'flag', valueType: 'boolean' })
    expect(state.value[0].value).toBe(false)
  })

  it('removeQualification deletes by index', () => {
    const w = mountComp({
      defaultValue: [{ paramName: 'a' }, { paramName: 'b' }],
    })
    const state = w.vm.$.setupState
    state.removeQualification(0)
    expect(state.value).toHaveLength(1)
    expect(state.value[0].paramName).toBe('b')
  })

  it('updateQualification replaces at index', () => {
    const w = mountComp({
      defaultValue: [{ paramName: 'a' }, { paramName: 'b' }],
    })
    const state = w.vm.$.setupState
    state.updateQualification({ paramName: 'updated', value: 1 }, 0)
    expect(state.value[0].paramName).toBe('updated')
  })

  it('sourceSelected sets currentSelectedSourceParam from source.paramName', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.sourceSelected({ paramName: 'status' })
    expect(state.currentSelectedSourceParam).toBe('status')
  })

  it('sourceSelected with keyword adds keyword qualification', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.sourceSelected({ keyword: 'hello' })
    expect(state.value[0].valueType).toBe('keyword')
  })

  it('sourceSelected does nothing when source is undefined', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.sourceSelected(undefined)
    expect(state.value).toHaveLength(0)
  })

  it('advancedSourceSelected sets currentSelectedAdvancedSourceParam', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.advancedSourceSelected({ paramName: 'foo' })
    expect(state.currentSelectedAdvancedSourceParam).toBe('foo')
  })

  it('sourceCancelled clears currentSelectedSourceParam', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.currentSelectedSourceParam = 'status'
    state.sourceCancelled()
    expect(state.currentSelectedSourceParam).toBeUndefined()
  })

  it('advancedSourceCancelled clears both params', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.currentSelectedSourceParam = 'a'
    state.currentSelectedAdvancedSourceParam = 'b'
    state.advancedSourceCancelled()
    expect(state.currentSelectedSourceParam).toBeUndefined()
    expect(state.currentSelectedAdvancedSourceParam).toBeUndefined()
  })

  it('resetSearch restores defaultValue and notifies', () => {
    const w = mountComp({ defaultValue: [] })
    const state = w.vm.$.setupState
    state.resetSearch()
    expect(state.value).toEqual([])
    expect(w.emitted('change')).toBeTruthy()
  })

  it('getSourceFromParam returns keyword type when no paramName', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    expect(state.getSourceFromParam(null)).toEqual({ valueType: 'keyword' })
  })

  it('getSourceFromParam finds source by paramName', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    const src = state.getSourceFromParam('status')
    expect(src.name).toBe('Status')
  })

  it('computedSearchBarPlaceholder uses passed prop', () => {
    const w = mountComp({ searchBarPlaceholder: 'my-search' })
    const state = w.vm.$.setupState
    expect(state.computedSearchBarPlaceholder).toBe('my-search')
  })

  it('computedSearchBarPlaceholder uses only_keywords when onlyKeywords', () => {
    const w = mountComp({ onlyKeywords: true })
    const state = w.vm.$.setupState
    expect(state.computedSearchBarPlaceholder).toBe('search_bar_placeholder_only_keywords')
  })

  it('computedSearchBarPlaceholder uses only_field when allowKeywords is false', () => {
    const w = mountComp({ allowKeywords: false })
    const state = w.vm.$.setupState
    expect(state.computedSearchBarPlaceholder).toBe('search_bar_placeholder_only_field')
  })

  it('handleNewAdvancedQualificationSelected resets currentSelectedAdvancedSourceParam', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.currentSelectedAdvancedSourceParam = 'x'
    state.handleNewAdvancedQualificationSelected({ paramName: 'x', value: 1 })
    expect(state.currentSelectedAdvancedSourceParam).toBeUndefined()
  })

  it('exposes addKeyword and resetSearch', () => {
    const w = mountComp()
    expect(typeof w.vm.addKeyword).toBe('function')
    expect(typeof w.vm.resetSearch).toBe('function')
  })

  it('fixedSearchParams overrides available sources', () => {
    const w = mountComp({
      fixedSearchParams: [{ paramName: 'fixed', name: 'Fixed' }],
    })
    const state = w.vm.$.setupState
    expect(state.allSources[0].paramName).toBe('fixed')
  })

  it('filteredExcludeSearchParams adds companyId when MSP disabled', () => {
    const w = mountComp({ excludeSearchParams: ['x'] })
    const state = w.vm.$.setupState
    expect(state.filteredExcludeSearchParams).toContain('companyId')
  })

  it('rebuilds sources when excludeSearchParams changes', async () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    expect(state.allSources.some((s) => s.paramName === 'status')).toBe(true)
    await w.setProps({ excludeSearchParams: ['status'] })
    expect(state.allSources.some((s) => s.paramName === 'status')).toBe(false)
  })

  it('transforms vuex-backed sources through searchBarContext', () => {
    const w = mountComp(
      { additionSearchParams: [] },
      {
        statusOptions: [{ key: 'open', text: 'Open' }],
      }
    )
    const state = w.vm.$.setupState
    // sources transform without errors
    expect(state.allSources.length).toBeGreaterThan(0)
  })

  it('recomputes allSources when searchBarContext.supportData changes reactively', async () => {
    const { ref, reactive, nextTick } = await import('vue')
    const { getSearchSources } = await import('../sources')

    const supportDataRef = ref([])
    // Use a reactive object with a getter so Vue tracks supportDataRef as a dependency
    const reactiveCtx = reactive({
      getSupportData: vi.fn(),
      get supportData() {
        return supportDataRef.value
      },
      assetTypes: [],
      ciTypes: [],
      pickerdata: () => [],
    })

    const wrapper = mount(Search, {
      props: { moduleName: 'request' },
      global: {
        provide: {
          searchBarContext: reactiveCtx,
          popupContext: { popupManagerData: [], additionalMethods: [] },
        },
        stubs: {
          MRow: { template: '<div><slot /></div>' },
          MCol: { template: '<div><slot /></div>' },
          MIcon: { template: '<i />' },
          FlotoDeleteBtn: { template: '<div><slot /></div>' },
        },
      },
    })

    const callsBefore = getSearchSources.mock.calls.length

    // Simulate the async supportData arriving
    supportDataRef.value = [{ operators: [{ key: 'equal' }] }]
    await nextTick()
    await nextTick()

    expect(getSearchSources.mock.calls.length).toBeGreaterThan(callsBefore)
  })
})

describe('Search.vue persisted criteria (persist-criteria / persist-key)', () => {
  // Fake store entries the mocked pageStore reads from.
  let pages
  beforeEach(() => {
    vi.clearAllMocks()
    pages = {}
    pageStore.getPageProperty.mockImplementation((key, prop) => pages[key]?.[prop])
  })

  it('reads the chips from the persist-key entry instead of the module entry', () => {
    pages.request = { searchCriterias: [{ paramName: 'status' }] }
    pages.my_requests = { searchCriterias: [{ paramName: 'priority' }] }
    const w = mountComp({ persistCriteria: true, persistKey: 'my_requests' })
    expect(w.vm.$.setupState.value).toEqual([{ paramName: 'priority' }])
  })

  it('writes new chips to the persist-key entry', () => {
    const w = mountComp({ persistCriteria: true, persistKey: 'my_requests' })
    w.vm.$.setupState.addKeyword('vpn')
    expect(pageStore.updateSearchCriterias).toHaveBeenCalledWith('my_requests', [
      expect.objectContaining({ valueType: 'keyword' }),
    ])
  })

  it('takes the clear (dirty) state from the persist-key entry', () => {
    pages.my_requests = { searchCriterias: [{ paramName: 'status' }], searchDirty: true }
    const w = mountComp({ persistCriteria: true, persistKey: 'my_requests' })
    expect(w.vm.$.setupState.isDirty).toBe(true)
  })

  it('resetting clears the dirty flag on the persist-key entry', async () => {
    const { nextTick } = await import('vue')
    const w = mountComp({ persistCriteria: true, persistKey: 'my_requests' })
    w.vm.$.setupState.resetSearch(false)
    await nextTick()
    expect(pageStore.setDirty).toHaveBeenCalledWith('my_requests', false)
  })

  it('falls back to the module entry when no persist-key is given', () => {
    pages.request = { searchCriterias: [{ paramName: 'status' }] }
    const w = mountComp({ persistCriteria: true })
    expect(w.vm.$.setupState.value).toEqual([{ paramName: 'status' }])

    w.vm.$.setupState.addKeyword('vpn')
    expect(pageStore.updateSearchCriterias).toHaveBeenCalledWith('request', expect.any(Array))
  })

  it('keeps saved searches on the module, not the persist-key', () => {
    const w = mountComp({ persistCriteria: true, persistKey: 'my_requests' })
    w.vm.$.setupState.handleSaveSearch({ name: 'Mine' })
    expect(pageStore.addSearch).toHaveBeenCalledWith('request', expect.anything())
    expect(pageStore.getPageProperty).toHaveBeenCalledWith('request', 'selectedSearch')
  })

  it('never touches the store without persist-criteria, even with a persist-key', () => {
    const w = mountComp({ persistKey: 'my_requests' })
    w.vm.$.setupState.addKeyword('vpn')
    expect(pageStore.updateSearchCriterias).not.toHaveBeenCalled()
    expect(w.vm.$.setupState.value).toHaveLength(1)
  })
})
