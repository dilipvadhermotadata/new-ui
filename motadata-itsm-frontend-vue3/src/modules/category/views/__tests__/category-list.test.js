import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/route') }),
}))
vi.mock('vue-router', () => ({
  useRoute: () => ({ query: { type: 'request' } }),
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}))
vi.mock('@constants', () => ({
  default: {
    CATEGORY: 'category',
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
  },
}))
vi.mock('lodash/cloneDeep', () => ({ default: (v) => JSON.parse(JSON.stringify(v)) }))

const mockGetCategoriesApi = vi.fn().mockResolvedValue([])
const mockBuildExportBlob = vi.fn().mockResolvedValue(new Blob(['x']))

vi.mock('@/state/category/api', () => ({
  getCategoriesApi: (...a) => mockGetCategoriesApi(...a),
}))
vi.mock('@/state/category/helpers', () => ({
  useCategoryMethods: () => ({ fetchCategories: vi.fn().mockResolvedValue([]) }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: { value: ['admin.request_management'] } }),
}))
vi.mock('../../category-api', () => ({
  removeCategoryApi: vi.fn().mockResolvedValue({}),
  updateCategoriesApi: vi.fn().mockResolvedValue({}),
  getCategoryKeywordsApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@utils/file-download', () => ({
  buildExportBlob: (...a) => mockBuildExportBlob(...a),
}))
vi.mock('@/components/layouts/hierarchy-config/hierarchy-config-drawer.vue', () => ({
  default: { template: '<div />', name: 'HierarchyConfigDrawer' },
}))
vi.mock('@/components/hierarchy/InfiniteTree.vue', () => ({
  default: { template: '<div />', name: 'InfiniteTree' },
}))
vi.mock('../../components/tree-item.vue', () => ({
  default: { template: '<div />', name: 'TreeItem' },
}))
vi.mock('../../components/category-drawer.vue', () => ({
  default: { template: '<div />', name: 'CategoryDrawer' },
}))
vi.mock('../../components/sort-drawer.vue', () => ({
  default: { template: '<div />', name: 'SortDrawer' },
}))
vi.mock('@/modules/reports/components/export-button.vue', () => ({
  default: { template: '<div />', name: 'ExportButton' },
}))

import CategoryList from '../category-list.vue'

const setup = () => shallowMount(CategoryList).vm.$.setupState

describe('CategoryList export (ECM_001)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetCategoriesApi.mockResolvedValue([])
    mockBuildExportBlob.mockResolvedValue(new Blob(['x']))
  })

  it('offers csv and excel only', () => {
    expect(setup().exportFormatOptions.map((o) => o.value)).toEqual(['csv', 'excel'])
  })

  it('exports prefix and name columns per hierarchy level', async () => {
    mockGetCategoriesApi.mockResolvedValue([
      {
        name: 'Hardware',
        categoryPrefix: 'HW',
        children: [{ name: 'Laptop', categoryPrefix: 'LP', children: [] }],
      },
    ])

    await setup().handleExport({ exportFormat: 'csv' })

    expect(mockBuildExportBlob).toHaveBeenCalledWith(
      [
        ['prefix (L1)', 'category (L1)', 'prefix (L2)', 'category (L2)'],
        ['HW', 'Hardware', '', ''],
        ['HW', 'Hardware', 'LP', 'Laptop'],
      ],
      'csv'
    )
  })

  // each tab is a separate category type - exporting the wrong one is the bug to catch
  it('scopes the export to the category type of the active tab', async () => {
    const state = setup()
    mockGetCategoriesApi.mockClear()

    await state.handleExport({ exportFormat: 'csv' })

    expect(mockGetCategoriesApi).toHaveBeenCalledWith('request')
  })

  it('follows the tab when the user switches category type', async () => {
    const state = setup()
    state.moduleName = 'problem'
    mockGetCategoriesApi.mockClear()

    await state.handleExport({ exportFormat: 'excel' })

    expect(mockGetCategoriesApi).toHaveBeenCalledWith('problem')
  })

  // the spec wants every configured record, not whatever search left on screen
  it('re-fetches the tree on export rather than reusing the rendered list', async () => {
    const state = setup()
    const afterMount = mockGetCategoriesApi.mock.calls.length

    await state.handleExport({ exportFormat: 'csv' })

    expect(mockGetCategoriesApi.mock.calls.length).toBe(afterMount + 1)
  })
})
