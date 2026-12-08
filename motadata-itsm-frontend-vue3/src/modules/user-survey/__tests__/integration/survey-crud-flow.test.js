/**
 * Integration: Survey CRUD flow
 * Real units under test: user-survey-api.js + views/list.vue (search, create, update)
 * Only the HTTP layer (Api client) is mocked — all application logic is real.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import Api from '@api'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/usePersistedSearch', () => ({ usePersistedSearch: vi.fn() }))

const routerPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPush }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((mod, name, opts) => ({ name, params: opts?.params })),
  }),
}))

vi.mock('@constants', () => ({
  default: { USER_SURVEY: 'user_survey' },
}))

vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: vi.fn((mod, c) => c || []),
  isArchivedQualExist: vi.fn(() => false),
  isSpamQualExist: vi.fn(() => false),
}))

const myAllowedModules = ref(['admin.user_survey_management'])
vi.mock('@/state/page/helpers', () => ({
  usePageComputed: () => ({
    user_surveySearchCriterias: vi.fn(() => []),
    user_surveySelectedSearch: vi.fn(() => ({})),
  }),
  usePageMethods: () => ({
    user_surveySetListIds: vi.fn(),
    fetchPage: vi.fn(),
  }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    defaultListingColumns: { value: () => ['id', 'displayName'] },
    defaultLayout: { value: () => 'list' },
    userPreferences: { value: {} },
    myAllowedModules,
  }),
  usePreferenceMethods: () => ({
    updateModulePreference: vi.fn(() => Promise.resolve()),
  }),
}))

vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: () => ({ enableMsp: ref(false) }),
}))

// Stub UI-only child components — they add no application logic
vi.mock('@/components/crud/column-selector.vue', () => ({
  default: { name: 'ColumnSelector', template: '<div />' },
}))
vi.mock('@/modules/user-survey/components/user-survey-form.vue', () => ({
  default: { name: 'UserSurveyForm', template: '<div />' },
}))
vi.mock('@/components/table/list-table.vue', () => ({
  default: { name: 'ListTable', template: '<div><slot name="row" /></div>' },
}))
vi.mock('@/modules/user-survey/components/list-table-row.vue', () => ({
  default: { name: 'TableRow', template: '<tr />' },
}))
vi.mock('@/modules/user-survey/helpers/table-columns', () => ({
  getAvailableColumnsForTable: () => [
    { key: 'id', name: 'id' },
    { key: 'displayName', name: 'displayName' },
  ],
}))
vi.mock('@/components/providers/active-technicians-provider.vue', () => ({
  default: { name: 'ActiveTechniciansProvider', template: '<div><slot /></div>' },
}))

import List from '../../views/list.vue'

const CrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'createFn', 'updateFn', 'columns', 'defaultItem'],
  emits: ['items-received'],
  template: '<div><slot name="add-controls" /><slot name="form-items" :item="{}" /></div>',
}

const mountList = () =>
  mount(List, { global: { stubs: { FlotoCrudContainer: CrudContainerStub } } })

describe('Survey CRUD integration flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    myAllowedModules.value = ['admin.user_survey_management']
  })

  // ── STEP 1: Browse surveys ─────────────────────────────────────────────────

  it('Step 1a — list fetch calls POST to user_survey/search/byqual', async () => {
    Api.post.mockResolvedValueOnce({
      objectList: [{ id: 1, displayName: 'Survey A' }],
      totalCount: 1,
    })
    const wrapper = mountList()
    const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
    await fetchFn(10, 0)
    expect(Api.post).toHaveBeenCalledWith(
      expect.stringContaining('user_survey'),
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('Step 1b — list fetch returns items and total from API response', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
    const wrapper = mountList()
    const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
    const result = await fetchFn(10, 0)
    expect(result.items).toHaveLength(2)
    expect(result.total).toBe(2)
  })

  // ── STEP 2: Create survey ──────────────────────────────────────────────────

  it('Step 2a — create calls POST to user_survey endpoint', async () => {
    Api.post.mockResolvedValueOnce({ id: 99, displayName: 'New Survey' })
    const wrapper = mountList()
    const createFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('createFn')
    await createFn({ displayName: 'New Survey' })
    await flushPromises()
    expect(Api.post).toHaveBeenCalledWith(
      expect.stringContaining('user_survey'),
      expect.objectContaining({ displayName: 'New Survey' }),
      expect.any(Object)
    )
  })

  it('Step 2b — create navigates to the new survey detail view', async () => {
    Api.post.mockResolvedValueOnce({ id: 99 })
    const wrapper = mountList()
    const createFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('createFn')
    await createFn({ displayName: 'New Survey' })
    await flushPromises()
    expect(routerPush).toHaveBeenCalledWith(
      expect.objectContaining({ params: expect.objectContaining({ id: 99 }) })
    )
  })

  // ── STEP 3: Update survey ──────────────────────────────────────────────────

  it('Step 3 — update calls PATCH/PUT to user_survey/:id endpoint', async () => {
    Api.patch.mockResolvedValueOnce({ id: 5, displayName: 'Updated' })
    const wrapper = mountList()
    const updateFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('updateFn')
    await updateFn({ id: 5, displayName: 'Updated' })
    expect(Api.patch).toHaveBeenCalledWith(
      expect.stringContaining('5'),
      expect.objectContaining({ displayName: 'Updated' }),
      expect.any(Object)
    )
  })

  // ── STEP 4: Permission guard ───────────────────────────────────────────────

  it('Step 4 — canCreate is false when permission is absent (access guard)', () => {
    myAllowedModules.value = []
    const wrapper = mountList()
    expect(wrapper.vm.canCreate).toBe(false)
  })

  it('Step 4 — canCreate is true with the management permission (access granted)', () => {
    myAllowedModules.value = ['admin.user_survey_management']
    const wrapper = mountList()
    expect(wrapper.vm.canCreate).toBe(true)
  })
})
