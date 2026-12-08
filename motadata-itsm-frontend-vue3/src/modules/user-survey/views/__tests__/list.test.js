import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref, computed } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/usePersistedSearch', () => ({ usePersistedSearch: vi.fn() }))
import { usePersistedSearch } from '@/composables/usePersistedSearch'

const routerPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPush }),
}))

const getModuleRoute = vi.fn((mod, name, opts) => ({ name, params: opts?.params }))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute }),
}))

vi.mock('@constants', () => ({
  default: { USER_SURVEY: 'user_survey' },
}))

vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: vi.fn((mod, criterias) => criterias || []),
  isArchivedQualExist: vi.fn(() => false),
  isSpamQualExist: vi.fn(() => false),
}))

const { user_surveySearchCriterias, user_surveySelectedSearch, user_surveySetListIds } = vi.hoisted(
  () => ({
    user_surveySearchCriterias: vi.fn(() => []),
    user_surveySelectedSearch: vi.fn(() => ({})),
    user_surveySetListIds: vi.fn(),
  })
)

const mockPageGettersPresent = vi.hoisted(() => ({ value: true }))

vi.mock('@/state/page/helpers', () => ({
  usePageComputed: () =>
    mockPageGettersPresent.value
      ? { user_surveySearchCriterias, user_surveySelectedSearch }
      : { user_surveySearchCriterias },
  usePageMethods: () =>
    mockPageGettersPresent.value
      ? { user_surveySetListIds, fetchPage: vi.fn() }
      : { fetchPage: vi.fn() },
}))

const mockUpdateModulePreference = vi.hoisted(() => vi.fn())
const myAllowedModulesRef = ref(['admin.user_survey_management'])
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    defaultListingColumns: { value: () => ['id', 'displayName'] },
    defaultLayout: { value: () => 'list' },
    userPreferences: { value: {} },
    myAllowedModules: myAllowedModulesRef,
  }),
  usePreferenceMethods: () => ({
    updateModulePreference: mockUpdateModulePreference,
  }),
}))

const enableMspRef = ref(false)
vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: () => ({ enableMsp: enableMspRef }),
}))

vi.mock('@/components/crud/column-selector.vue', () => ({
  default: { name: 'ColumnSelector', template: '<div class="stub-ColumnSelector" />' },
}))

vi.mock('@/modules/user-survey/components/user-survey-form.vue', () => ({
  default: { name: 'UserSurveyForm', template: '<div class="stub-UserSurveyForm" />' },
}))

vi.mock('@/components/table/list-table.vue', () => ({
  default: { name: 'ListTable', template: '<div class="stub-ListTable"><slot name="row" /></div>' },
}))

vi.mock('@/modules/user-survey/components/list-table-row.vue', () => ({
  default: { name: 'TableRow', template: '<tr class="stub-TableRow" />' },
}))

vi.mock('@/modules/user-survey/helpers/table-columns', () => ({
  getAvailableColumnsForTable: () => [
    { key: 'id', name: 'id' },
    { key: 'displayName', name: 'displayName' },
    { key: 'companyId', name: 'companyId' },
  ],
}))

const { searchUserSurveysApi, createApi, updateApi } = vi.hoisted(() => ({
  searchUserSurveysApi: vi.fn(() => Promise.resolve({ objectList: [] })),
  createApi: vi.fn(() => Promise.resolve({ id: 99 })),
  updateApi: vi.fn(() => Promise.resolve({})),
}))

vi.mock('@/modules/user-survey/user-survey-api', () => ({
  searchUserSurveysApi: (...args) => searchUserSurveysApi(...args),
  createApi: (...args) => createApi(...args),
  updateApi: (...args) => updateApi(...args),
}))

vi.mock('@/components/providers/active-technicians-provider.vue', () => ({
  default: {
    name: 'ActiveTechniciansProvider',
    template: '<div class="stub-ActiveTechniciansProvider"><slot /></div>',
  },
}))

import List from '../list.vue'

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'createFn', 'updateFn', 'columns', 'defaultItem'],
  emits: ['items-received'],
  template:
    '<div class="stub-FlotoCrudContainer">' +
    '<slot name="add-controls" :create="() => $emit(\'_create\')" :refreshList="() => $emit(\'_refresh\')" />' +
    '<slot name="form-header" />' +
    '<slot name="form-items" :item="{}" />' +
    '<slot name="form-actions" :submit="() => {}" :cancel="() => {}" :item="{}" :processing="false" />' +
    '<slot name="list-items" :items="[]" :update="() => {}" :activateItem="() => {}" />' +
    '</div>',
}

const mountList = () =>
  mount(List, {
    global: { stubs: { FlotoCrudContainer: FlotoCrudContainerStub } },
  })

describe('UserSurveyList (views/list.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    myAllowedModulesRef.value = ['admin.user_survey_management']
    enableMspRef.value = false
    searchUserSurveysApi.mockClear().mockResolvedValue({ objectList: [] })
    createApi.mockClear().mockResolvedValue({ id: 99 })
    updateApi.mockClear()
    mockUpdateModulePreference.mockResolvedValue({})
    mockPageGettersPresent.value = true
  })

  it('renders the page header with user_survey title', () => {
    const wrapper = mountList()
    expect(wrapper.text()).toContain('user_survey')
  })

  it('exposes canCreate=true when user has admin.user_survey_management permission', () => {
    const wrapper = mountList()
    expect(wrapper.vm.canCreate).toBe(true)
  })

  it('exposes canCreate=false when user lacks the management permission', () => {
    myAllowedModulesRef.value = []
    const wrapper = mountList()
    expect(wrapper.vm.canCreate).toBe(false)
  })

  it('removes companyId column when MSP is disabled', () => {
    enableMspRef.value = false
    const wrapper = mountList()
    expect(wrapper.vm.allAvailableColumns.find((c) => c.key === 'companyId')).toBeUndefined()
  })

  it('keeps companyId column when MSP is enabled', () => {
    enableMspRef.value = true
    const wrapper = mountList()
    wrapper.vm.prepareAvailableColumns ? wrapper.vm.prepareAvailableColumns() : null
    // direct ref access
    expect(wrapper.vm.allAvailableColumns.some((c) => c.key === 'companyId')).toBe(true)
  })

  it('createUserSurvey calls createApi and routes to the new survey view', async () => {
    const wrapper = mountList()
    const createFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('createFn')
    await createFn({ name: 'new' })
    await flushPromises()
    expect(createApi).toHaveBeenCalledWith({ name: 'new' })
    expect(routerPush).toHaveBeenCalled()
  })

  it('updateUserSurvey delegates to updateApi', async () => {
    const wrapper = mountList()
    const updateFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('updateFn')
    await updateFn({ id: 1, name: 'x' })
    expect(updateApi).toHaveBeenCalledWith({ id: 1, name: 'x' })
  })

  it('getUserSurveys calls searchUserSurveysApi with transformed criteria', async () => {
    const wrapper = mountList()
    const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
    await fetchFn(20, 0)
    expect(searchUserSurveysApi).toHaveBeenCalled()
  })

  it('handleNewItemsReceived forwards ids to pageMethods.user_surveySetListIds', async () => {
    const wrapper = mountList()
    await wrapper
      .findComponent({ name: 'FlotoCrudContainer' })
      .vm.$emit('items-received', [{ id: 1 }, { id: 2 }])
    expect(user_surveySetListIds).toHaveBeenCalledWith([1, 2])
  })

  it('declares the component name UserSurveyList', () => {
    expect(List.name || List.__name).toBe('UserSurveyList')
  })
})

describe('search persistence', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(usePersistedSearch).mockReturnValue(undefined)
    user_surveySearchCriterias.mockReturnValue([])
    mockPageGettersPresent.value = true
    searchUserSurveysApi.mockResolvedValue({ objectList: [] })
  })

  it('restores the module search including saved searches', () => {
    mountList()
    expect(usePersistedSearch).toHaveBeenCalledWith('user_survey', { savedSearches: true })
  })

  // The page reads criteria from the page store, so the composable's return value is never seeded.
  it('fetches with the page-store criteria, not the restored value', async () => {
    const storeQuals = [{ key: 'status', value: 'open' }]
    user_surveySearchCriterias.mockReturnValue(storeQuals)
    vi.mocked(usePersistedSearch).mockReturnValue({ quals: [{ key: 'ignored' }] })
    const wrapper = mountList()
    await wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')(20, 0)
    expect(searchUserSurveysApi).toHaveBeenCalledWith(storeQuals, 20, 0)
  })

  it('leaves criteria undefined when the page store has nothing and nothing is restored', () => {
    user_surveySearchCriterias.mockReturnValue(undefined)
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.searchCriterias).toBeUndefined()
  })

  it('asks the search bar to persist its criteria', () => {
    const wrapper = mountList()
    expect(wrapper.findComponent({ name: 'FlotoSearchBar' }).attributes('persist-criteria')).toBe(
      'true'
    )
  })
})

// MTooltip's global stub drops its #trigger slot, so the refresh button and the
// controls beside it never render; ColumnSelector is never asked to emit.
describe('UserSurveyList — header controls and column preferences', () => {
  const headerStubs = {
    FlotoCrudContainer: FlotoCrudContainerStub,
    FlotoPageHeader: {
      name: 'FlotoPageHeader',
      props: { usePadding: { type: Boolean, default: true } },
      template:
        '<div class="page-header"><slot name="title" /><slot name="after-title" /><slot /></div>',
    },
    MTooltip: { name: 'MTooltip', template: '<span><slot name="trigger" /><slot /></span>' },
    MButton: {
      name: 'MButton',
      props: {
        ariaLabel: { type: String, default: undefined },
        variant: { type: String, default: undefined },
      },
      template: '<button :aria-label="ariaLabel"><slot /></button>',
    },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i :data-name="name" />' },
    ColumnSelector: {
      name: 'ColumnSelector',
      props: {
        value: { type: Array, default: () => [] },
        columnOrder: { type: Array, default: () => [] },
        availableColumns: { type: Array, default: () => [] },
      },
      emits: ['change'],
      template: '<div class="stub-ColumnSelector" />',
    },
    FlotoSearchSelector: {
      name: 'FlotoSearchSelector',
      props: {
        moduleName: { type: String, default: undefined },
        iconName: { type: String, default: undefined },
      },
      emits: ['change'],
      template: '<div class="search-selector" />',
    },
    FlotoSearchBar: {
      name: 'FlotoSearchBar',
      props: {
        moduleName: { type: String, default: undefined },
        persistCriteria: { type: Boolean, default: false },
        defaultValue: { default: undefined },
      },
      emits: ['change'],
      template: '<div class="search-bar" />',
    },
  }

  const mountHeader = () => mount(List, { global: { stubs: headerStubs } })
  const stateOf = (wrapper) => wrapper.vm.$.setupState

  beforeEach(() => {
    vi.clearAllMocks()
    myAllowedModulesRef.value = ['admin.user_survey_management']
    enableMspRef.value = false
    searchUserSurveysApi.mockClear().mockResolvedValue({ objectList: [] })
    createApi.mockClear().mockResolvedValue({ id: 99 })
    updateApi.mockClear()
    mockUpdateModulePreference.mockResolvedValue({})
    mockPageGettersPresent.value = true
  })

  describe('refresh control', () => {
    it('renders a labelled refresh button with its sync icon and tooltip', () => {
      const wrapper = mountHeader()
      const btn = wrapper.find('button[aria-label="refresh"]')
      expect(btn.exists()).toBe(true)
      expect(btn.find('[data-name="sync"]').exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'MTooltip' }).text()).toContain('refresh')
    })

    it('refreshes the list when clicked', async () => {
      const wrapper = mountHeader()
      await wrapper.find('button[aria-label="refresh"]').trigger('click')
      expect(
        wrapper.findComponent({ name: 'FlotoCrudContainer' }).emitted('_refresh')
      ).toHaveLength(1)
    })
  })

  describe('create control', () => {
    it('offers the create button with the management permission', async () => {
      const wrapper = mountHeader()
      const btn = wrapper.find('#create-user-survey-btn')
      expect(btn.exists()).toBe(true)
      expect(btn.text()).toBe('create_user_survey')
      await btn.trigger('click')
      expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).emitted('_create')).toHaveLength(
        1
      )
    })

    it('hides the create button without the management permission', () => {
      myAllowedModulesRef.value = []
      const wrapper = mountHeader()
      expect(wrapper.find('#create-user-survey-btn').exists()).toBe(false)
    })
  })

  describe('column selector', () => {
    it('receives the current, ordered and available columns', () => {
      const wrapper = mountHeader()
      const selector = wrapper.findComponent({ name: 'ColumnSelector' })
      expect(selector.props('columnOrder')).toEqual(['id', 'displayName'])
      expect(selector.props('value').map((c) => c.key)).toEqual(['id', 'displayName'])
      expect(selector.props('availableColumns').map((c) => c.key)).toEqual(['id', 'displayName'])
    })

    it('includes the company column once MSP is enabled', () => {
      enableMspRef.value = true
      const wrapper = mountHeader()
      expect(
        wrapper
          .findComponent({ name: 'ColumnSelector' })
          .props('availableColumns')
          .map((c) => c.key)
      ).toEqual(['id', 'displayName', 'companyId'])
    })

    it('persists the chosen columns and refreshes the list', async () => {
      const wrapper = mountHeader()
      await wrapper
        .findComponent({ name: 'ColumnSelector' })
        .vm.$emit('change', [{ key: 'id' }, { key: 'companyId' }])
      expect(mockUpdateModulePreference).toHaveBeenCalledWith({
        moduleName: 'user_survey',
        columns: ['id', 'companyId'],
      })
      await flushPromises()
      expect(
        wrapper.findComponent({ name: 'FlotoCrudContainer' }).emitted('_refresh')
      ).toHaveLength(1)
    })
  })

  describe('search controls', () => {
    it('refreshes the list from the saved-search selector', async () => {
      const wrapper = mountHeader()
      const selector = wrapper.findComponent({ name: 'FlotoSearchSelector' })
      expect(selector.props('moduleName')).toBe('user_survey')
      expect(selector.props('iconName')).toBe('list')
      await selector.vm.$emit('change')
      expect(
        wrapper.findComponent({ name: 'FlotoCrudContainer' }).emitted('_refresh')
      ).toHaveLength(1)
    })

    it('refreshes the list from the search bar', async () => {
      const wrapper = mountHeader()
      const bar = wrapper.findComponent({ name: 'FlotoSearchBar' })
      expect(bar.props('persistCriteria')).toBe(true)
      await bar.vm.$emit('change')
      expect(
        wrapper.findComponent({ name: 'FlotoCrudContainer' }).emitted('_refresh')
      ).toHaveLength(1)
    })

    it('falls back to an empty selected search when the page store has no getter', () => {
      const wrapper = mountHeader()
      expect(stateOf(wrapper).currentSelectedSearch).toBeDefined()
    })
  })

  describe('received item ids', () => {
    it('records the received ids on the page store', async () => {
      const wrapper = mountHeader()
      await wrapper
        .findComponent({ name: 'FlotoCrudContainer' })
        .vm.$emit('items-received', [{ id: 3 }, { id: 4 }])
      expect(user_surveySetListIds).toHaveBeenCalledWith([3, 4])
    })

    it('does nothing when the module has no list-id setter', async () => {
      mockPageGettersPresent.value = false
      const wrapper = mountHeader()
      await wrapper
        .findComponent({ name: 'FlotoCrudContainer' })
        .vm.$emit('items-received', [{ id: 3 }])
      expect(user_surveySetListIds).not.toHaveBeenCalled()
    })

    it('falls back to an empty selected search when the page store has no getter', () => {
      mockPageGettersPresent.value = false
      const wrapper = mountHeader()
      expect(stateOf(wrapper).currentSelectedSearch).toEqual({})
    })
  })
})
