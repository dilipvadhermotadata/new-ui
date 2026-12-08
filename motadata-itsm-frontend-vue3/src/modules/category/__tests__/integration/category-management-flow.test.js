/**
 * Integration: Category Management Flow
 * Covers: CategoryList → open drawer → add/edit category → tree updates.
 * Tests the end-to-end sequence: drawer opens, API is called, tree is updated.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import { createRouter, createMemoryHistory } from 'vue-router'

// ── 1. Mock state ──
const myAllowedModulesRef = ref(['admin.request_management'])

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: myAllowedModulesRef }),
}))

// ── 2. Mock API layer ──
const mockGetCategories = vi.fn().mockResolvedValue([])
const mockGetKeywords = vi.fn().mockResolvedValue({})
const mockRemoveCategory = vi.fn().mockResolvedValue({ id: 5 })
const mockUpdateCategories = vi.fn().mockResolvedValue({})
const mockCreateCategory = vi.fn().mockResolvedValue({ id: 99, name: 'New Cat' })
const mockUpdateCategory = vi.fn().mockResolvedValue({ id: 7, name: 'Updated Cat' })

vi.mock('../../category-api', () => ({
  removeCategoryApi: (...a) => mockRemoveCategory(...a),
  updateCategoriesApi: (...a) => mockUpdateCategories(...a),
  getCategoryKeywordsApi: (...a) => mockGetKeywords(...a),
  createCategoryApi: (...a) => mockCreateCategory(...a),
  updateCategoryApi: (...a) => mockUpdateCategory(...a),
}))

vi.mock('@/state/category/api', () => ({
  getCategoriesApi: (...a) => mockGetCategories(...a),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: (m, n, args = {}) => ({ name: n ? `${m}.${n}` : m, ...args }),
  }),
}))

vi.mock('@/components/layouts/hierarchy-config/hierarchy-config-drawer.vue', () => ({
  default: {
    name: 'HierarchyConfigDrawer',
    props: ['moduleName', 'availableKeywords'],
    template: '<div class="stub-hierarchy" />',
  },
}))

// ── 3. InfiniteTree mock ──
const infiniteTreeMock = {
  appendChildNode: vi.fn(),
  removeNode: vi.fn(),
  updateNode: vi.fn(),
  getNodeById: vi.fn(() => null),
  replaceNodeChildren: vi.fn(),
  removeAllNodes: vi.fn(),
  addRootNodes: vi.fn(),
  getRootNodes: vi.fn(() => []),
}

vi.mock('@/components/hierarchy/InfiniteTree.vue', () => ({
  default: {
    name: 'InfiniteTree',
    props: ['data', 'nodeFields', 'searchTerm'],
    emits: ['change'],
    setup(_, { expose }) { expose(infiniteTreeMock) },
    template: '<div class="stub-tree" />',
  },
}))

vi.mock('../../components/tree-item.vue', () => ({
  default: { name: 'TreeItem', props: ['category', 'canAdd'], emits: ['remove'], template: '<div />' },
}))

vi.mock('../../components/category-drawer.vue', () => ({
  default: {
    name: 'CategoryDrawer',
    props: ['open', 'defaultValue', 'parent', 'moduleName', 'availableKeywords'],
    emits: ['hide', 'add', 'update'],
    template: '<div class="stub-category-drawer" :data-open="open" />',
  },
}))

vi.mock('../../components/sort-drawer.vue', () => ({
  default: {
    name: 'SortDrawer',
    props: ['open', 'parentNode', 'sortableItems', 'rootSorting', 'moduleName'],
    emits: ['hide', 'update-children', 'update-root'],
    template: '<div class="stub-sort-drawer" :data-open="open" />',
  },
}))

import CategoryList from '../../views/category-list.vue'

const adminPageStub = { name: 'AdminPage', template: '<div><slot /></div>' }
const moduleTabsStub = {
  name: 'FlotoModuleTabs',
  props: ['modelValue', 'availableModules'],
  emits: ['change'],
  template: '<div class="stub-tabs" />',
}

const mountList = async ({ query = { type: 'request' }, allowedModules = ['admin.request_management'] } = {}) => {
  myAllowedModulesRef.value = allowedModules
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/category', name: 'admin.category', component: { template: '<div />' } },
      { path: '/404', name: '404', component: { template: '<div />' } },
    ],
  })
  router.push({ path: '/category', query })
  await router.isReady()
  vi.spyOn(router, 'replace').mockResolvedValue()
  const wrapper = mount(CategoryList, {
    global: {
      plugins: [router],
      stubs: { AdminPage: adminPageStub, FlotoModuleTabs: moduleTabsStub },
    },
  })
  return { wrapper, router }
}

describe('Integration: Category Management Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Object.values(infiniteTreeMock).forEach((fn) => fn.mockReset?.())
    infiniteTreeMock.getNodeById.mockImplementation(() => null)
    infiniteTreeMock.getRootNodes.mockImplementation(() => [])
    mockGetCategories.mockResolvedValue([])
    mockGetKeywords.mockResolvedValue({})
    mockCreateCategory.mockResolvedValue({ id: 99, name: 'New Cat' })
    mockUpdateCategory.mockResolvedValue({ id: 7, name: 'Updated Cat' })
    mockRemoveCategory.mockResolvedValue({ id: 5 })
  })

  // ── Step 1: Initial load ──
  describe('Step 1 — initial data load', () => {
    it('fetches categories on mount for the active module', async () => {
      await mountList()
      expect(mockGetCategories).toHaveBeenCalledWith('request')
    })

    it('fetches keywords on mount for form-bearing modules', async () => {
      await mountList({ query: { type: 'request' } })
      expect(mockGetKeywords).toHaveBeenCalled()
    })
  })

  // ── Step 2: Open drawer ──
  describe('Step 2 — open category drawer', () => {
    it('opens CategoryDrawer when "Add Category" is clicked', async () => {
      const { wrapper } = await mountList()
      await wrapper.find('#add-category-btn').trigger('click')
      expect(wrapper.findComponent({ name: 'CategoryDrawer' }).props('open')).toBe(true)
    })

    it('closes CategoryDrawer on hide event', async () => {
      const { wrapper } = await mountList()
      await wrapper.find('#add-category-btn').trigger('click')
      await wrapper.findComponent({ name: 'CategoryDrawer' }).vm.$emit('hide')
      expect(wrapper.findComponent({ name: 'CategoryDrawer' }).props('open')).toBe(false)
    })
  })

  // ── Step 3: Add category (no parent) ──
  describe('Step 3 — add root category', () => {
    it('drawer @add with no parent → appendChildNode called with new category', async () => {
      const { wrapper } = await mountList()
      await wrapper.findComponent({ name: 'CategoryDrawer' }).vm.$emit(
        'add',
        { id: 99, name: 'New Cat' },
        null
      )
      expect(infiniteTreeMock.appendChildNode).toHaveBeenCalledWith({ id: 99, name: 'New Cat' })
    })
  })

  // ── Step 4: Add sub-category ──
  describe('Step 4 — add sub-category', () => {
    it('drawer @add with parent → appendChildNode called with parent', async () => {
      const { wrapper } = await mountList()
      const parent = { id: 5, name: 'Hardware' }
      await wrapper.findComponent({ name: 'CategoryDrawer' }).vm.$emit(
        'add',
        { id: 100, name: 'Sub' },
        parent
      )
      expect(infiniteTreeMock.appendChildNode).toHaveBeenCalledWith(
        { id: 100, name: 'Sub' },
        parent
      )
    })
  })

  // ── Step 5: Edit category ──
  describe('Step 5 — update category', () => {
    it('drawer @update → updateNode called with id and node data', async () => {
      const { wrapper } = await mountList()
      await wrapper.findComponent({ name: 'CategoryDrawer' }).vm.$emit('update', {
        id: 7,
        name: 'Updated Cat',
      })
      expect(infiniteTreeMock.updateNode).toHaveBeenCalledWith(7, { id: 7, name: 'Updated Cat' })
    })
  })

  // ── Step 6: Module switch ──
  describe('Step 6 — module switch refetch', () => {
    it('switching module tab triggers getCategoriesApi with new module', async () => {
      const { wrapper } = await mountList({
        query: { type: 'request' },
        allowedModules: ['admin.request_management', 'admin.asset_management'],
      })
      mockGetCategories.mockClear()
      await wrapper.findComponent({ name: 'FlotoModuleTabs' }).vm.$emit('change', 'asset')
      await wrapper.vm.$nextTick()
      expect(mockGetCategories).toHaveBeenCalledWith('asset')
    })
  })

  // ── Full management journey ──
  describe('Full journey: load → open drawer → add → update → switch module', () => {
    it('completes the full category management cycle', async () => {
      const { wrapper } = await mountList({
        allowedModules: ['admin.request_management', 'admin.problem_management'],
      })

      // 1. Initial fetch
      expect(mockGetCategories).toHaveBeenCalledWith('request')

      // 2. Open drawer
      await wrapper.find('#add-category-btn').trigger('click')
      expect(wrapper.findComponent({ name: 'CategoryDrawer' }).props('open')).toBe(true)

      // 3. Add root category
      await wrapper.findComponent({ name: 'CategoryDrawer' }).vm.$emit(
        'add',
        { id: 99, name: 'New Cat' },
        null
      )
      expect(infiniteTreeMock.appendChildNode).toHaveBeenCalledWith({ id: 99, name: 'New Cat' })

      // 4. Update category
      await wrapper.findComponent({ name: 'CategoryDrawer' }).vm.$emit('update', { id: 99, name: 'Renamed Cat' })
      expect(infiniteTreeMock.updateNode).toHaveBeenCalledWith(99, { id: 99, name: 'Renamed Cat' })

      // 5. Switch module
      mockGetCategories.mockClear()
      await wrapper.findComponent({ name: 'FlotoModuleTabs' }).vm.$emit('change', 'problem')
      await wrapper.vm.$nextTick()
      expect(mockGetCategories).toHaveBeenCalledWith('problem')
    })
  })
})
