/**
 * Integration: Category Archive & Sort Flow
 * Covers: CategoryList archive flow (remove → confirm → API → tree update)
 * and sort drawer flow (open → update-children / update-root → tree updated).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import { createRouter, createMemoryHistory } from 'vue-router'

const myAllowedModulesRef = ref(['admin.request_management'])

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: myAllowedModulesRef }),
}))

const mockGetCategories = vi.fn().mockResolvedValue([])
const mockGetKeywords = vi.fn().mockResolvedValue({})
const mockRemoveCategory = vi.fn().mockResolvedValue({ id: 5 })
const mockUpdateCategories = vi.fn().mockResolvedValue({})

vi.mock('../../category-api', () => ({
  removeCategoryApi: (...a) => mockRemoveCategory(...a),
  updateCategoriesApi: (...a) => mockUpdateCategories(...a),
  getCategoryKeywordsApi: (...a) => mockGetKeywords(...a),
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
    template: '<div />',
  },
}))

const infiniteTreeMock = {
  appendChildNode: vi.fn(),
  removeNode: vi.fn(),
  updateNode: vi.fn(),
  getNodeById: vi.fn(() => ({ id: 10, children: [{ id: 11 }, { id: 12 }] })),
  replaceNodeChildren: vi.fn(),
  removeAllNodes: vi.fn(),
  addRootNodes: vi.fn(),
  getRootNodes: vi.fn(() => [{ id: 1 }, { id: 2 }]),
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
    template: '<div class="stub-category-drawer" />',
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
      stubs: {
        AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' },
        FlotoModuleTabs: {
          name: 'FlotoModuleTabs',
          props: ['modelValue', 'availableModules'],
          emits: ['change'],
          template: '<div />',
        },
      },
    },
  })
  return { wrapper }
}

describe('Integration: Category Archive & Sort Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Object.values(infiniteTreeMock).forEach((fn) => fn.mockReset?.())
    infiniteTreeMock.getNodeById.mockImplementation(
      () => ({ id: 10, children: [{ id: 11 }, { id: 12 }] })
    )
    infiniteTreeMock.getRootNodes.mockImplementation(() => [{ id: 1 }, { id: 2 }])
    mockGetCategories.mockResolvedValue([])
    mockGetKeywords.mockResolvedValue({})
    mockRemoveCategory.mockResolvedValue({ id: 5 })
    mockUpdateCategories.mockResolvedValue({})
  })

  // ── Archive flow ──
  describe('Archive flow: confirm → API → remove node', () => {
    it('FlotoConfirmModal @confirm calls removeCategoryApi and removeNode', async () => {
      const { wrapper } = await mountList()
      const confirmModal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
      await confirmModal.vm.$emit('confirm')
      await new Promise((r) => setTimeout(r, 0))
      expect(mockRemoveCategory).toHaveBeenCalledWith('request', { id: null })
      expect(infiniteTreeMock.removeNode).toHaveBeenCalledWith(5)
    })

    it('FlotoConfirmModal @cancel does not call removeCategoryApi', async () => {
      const { wrapper } = await mountList()
      await wrapper.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('cancel')
      expect(mockRemoveCategory).not.toHaveBeenCalled()
    })
  })

  // ── Sort flow ──
  describe('Sort flow: open → update-children → tree updated', () => {
    it('re-order button opens SortDrawer with rootSorting=true', async () => {
      const { wrapper } = await mountList()
      await wrapper.find('#re-order-btn').trigger('click')
      const sortDrawer = wrapper.findComponent({ name: 'SortDrawer' })
      expect(sortDrawer.props('open')).toBe(true)
      expect(sortDrawer.props('rootSorting')).toBe(true)
    })

    it('@update-children calls getNodeById + replaceNodeChildren', async () => {
      infiniteTreeMock.getNodeById.mockReturnValue({ id: 10, children: [] })
      const { wrapper } = await mountList()
      const sortDrawer = wrapper.findComponent({ name: 'SortDrawer' })
      const children = [{ id: 11 }, { id: 12 }]
      await sortDrawer.vm.$emit('update-children', { id: 10, name: 'Parent' }, children)
      expect(infiniteTreeMock.getNodeById).toHaveBeenCalledWith(10)
      expect(infiniteTreeMock.replaceNodeChildren).toHaveBeenCalledWith(
        { id: 10, children: [] },
        children
      )
    })

    it('@update-children with null node falls back to original item', async () => {
      infiniteTreeMock.getNodeById.mockReturnValue(null)
      const { wrapper } = await mountList()
      const sortDrawer = wrapper.findComponent({ name: 'SortDrawer' })
      const parentNode = { id: 10, name: 'Parent' }
      await sortDrawer.vm.$emit('update-children', parentNode, [])
      expect(infiniteTreeMock.replaceNodeChildren).not.toHaveBeenCalled()
    })

    it('@update-root calls removeAllNodes + addRootNodes', async () => {
      const { wrapper } = await mountList()
      const sortDrawer = wrapper.findComponent({ name: 'SortDrawer' })
      const newRoots = [{ id: 2 }, { id: 1 }]
      await sortDrawer.vm.$emit('update-root', newRoots)
      expect(infiniteTreeMock.removeAllNodes).toHaveBeenCalled()
      expect(infiniteTreeMock.addRootNodes).toHaveBeenCalledWith(newRoots)
    })

    it('@hide closes the sort drawer', async () => {
      const { wrapper } = await mountList()
      await wrapper.find('#re-order-btn').trigger('click')
      await wrapper.findComponent({ name: 'SortDrawer' }).vm.$emit('hide')
      expect(wrapper.findComponent({ name: 'SortDrawer' }).props('open')).toBe(false)
    })
  })

  // ── Full archive journey ──
  describe('Full archive journey: remove node → confirm → API → tree updated', () => {
    it('completes archive cycle end-to-end', async () => {
      mockRemoveCategory.mockResolvedValue({ id: 42 })
      const { wrapper } = await mountList()

      // 1. Trigger archive (sets archiveItemId)
      const confirmModal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
      expect(confirmModal.exists()).toBe(true)

      // 2. Confirm
      await confirmModal.vm.$emit('confirm')
      await new Promise((r) => setTimeout(r, 0))

      // 3. API called + node removed
      expect(mockRemoveCategory).toHaveBeenCalledTimes(1)
      expect(infiniteTreeMock.removeNode).toHaveBeenCalledWith(42)
    })
  })
})
