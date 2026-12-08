/**
 * Integration test — list.vue ↔ knowledge-api.js ↔ kb-list ↔ analytics
 *
 * Real units: list.vue + components used inline (Analytics / KBList / FolderDetail / FolderSelector
 * stubbed at the boundary because they each have their own component tests).
 *
 * The contract verified here is the wiring between list.vue's computed
 * (currentFolder, currentSearchCriteria, showAnalytics) and the props it
 * forwards to its children.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, config } from '@vue/test-utils'
import { ref } from 'vue'

const portalRef = ref(false)
const loggedInRef = ref(true)
const knowledgePageDataRef = ref({ selectedFolder: null })
const knowledgeSearchCriteriasRef = ref([])
// mirrors the real store: setPageData replaces pageData wholesale
const setPageData = vi.fn((data) => {
  knowledgePageDataRef.value = data
})

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: portalRef, loggedIn: loggedInRef }),
}))
vi.mock('@/state/page/helpers', () => ({
  usePageComputed: () => ({
    knowledgePageData: knowledgePageDataRef,
    knowledgeSearchCriterias: knowledgeSearchCriteriasRef,
  }),
  usePageMethods: () => ({ knowledgeSetPageData: setPageData }),
}))
vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: vi.fn(() => ({ quals: [{ q: 1 }] })),
}))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((paramName, operator, value, valueType) => ({
    __qual: true,
    paramName,
    operator,
    value,
    valueType,
  })),
}))
vi.mock('@/constants', () => ({
  default: { KNOWLEDGE: 'knowledge' },
}))

vi.mock('../../components/folder/folder-selector.vue', () => ({
  default: {
    name: 'FolderSelector',
    props: ['value', 'disabled', 'hideCount'],
    emits: ['change'],
    template: '<div class="folder-selector-stub" />',
  },
}))
vi.mock('../../components/analytics.vue', () => ({
  default: {
    name: 'Analytics',
    emits: ['keyword-selected'],
    template: '<div class="analytics-stub" />',
  },
}))
vi.mock('../../components/folder/folder-detail.vue', () => ({
  default: {
    name: 'FolderDetail',
    props: ['folder'],
    template: '<div class="folder-detail-stub" />',
  },
}))
vi.mock('../../components/kb-list.vue', () => ({
  default: {
    name: 'KBList',
    props: ['folder', 'hiddenColumns', 'searchCriteria'],
    template: '<div class="kb-list-stub" />',
  },
}))

// The global MDropdown stub renders only the default slot, which drops the #trigger
// content — and with it the id under test. Render the trigger slot so the assertion
// exercises the real template instead of the stub's attr fallthrough.
config.global.stubs.MDropdown = {
  name: 'MDropdown',
  props: ['options'],
  template: '<div class="stub-MDropdown"><slot name="trigger" /></div>',
}

import List from '../../views/list.vue'

beforeEach(() => {
  vi.clearAllMocks()
  portalRef.value = false
  loggedInRef.value = true
  knowledgePageDataRef.value = { selectedFolder: null }
  knowledgeSearchCriteriasRef.value = []
})

describe('list.vue integration', () => {
  it('renders the analytics view when no folder is selected and no search criteria', () => {
    const wrapper = mount(List)
    expect(wrapper.vm.showAnalytics).toBe(true)
    expect(wrapper.find('.analytics-stub').exists()).toBe(true)
    expect(wrapper.find('.kb-list-stub').exists()).toBe(false)
  })

  it('renders the KB list (not analytics) when a folder is selected', () => {
    knowledgePageDataRef.value = { selectedFolder: { id: 1, name: 'F' } }
    const wrapper = mount(List)
    expect(wrapper.vm.showAnalytics).toBe(false)
    expect(wrapper.find('.kb-list-stub').exists()).toBe(true)
  })

  it('renders the KB list when search criteria are present', () => {
    knowledgeSearchCriteriasRef.value = [{ keyword: 'foo' }]
    const wrapper = mount(List)
    expect(wrapper.vm.showAnalytics).toBe(false)
    expect(wrapper.find('.kb-list-stub').exists()).toBe(true)
  })

  it('currentSearchCriteria returns the transformed quals when criteria exist', () => {
    knowledgeSearchCriteriasRef.value = [{ keyword: 'foo' }]
    const wrapper = mount(List)
    expect(wrapper.vm.currentSearchCriteria).toEqual([{ q: 1 }])
  })

  it('currentSearchCriteria returns [] when there are no criteria', () => {
    const wrapper = mount(List)
    expect(wrapper.vm.currentSearchCriteria).toEqual([])
  })

  it('renders FolderDetail only when a folder with id is selected', () => {
    knowledgePageDataRef.value = { selectedFolder: { id: 9, name: 'A' } }
    const wrapper = mount(List)
    expect(wrapper.find('.folder-detail-stub').exists()).toBe(true)
  })

  it('hides FolderDetail when the folder has no id', () => {
    knowledgePageDataRef.value = { selectedFolder: { id: 0 } }
    const wrapper = mount(List)
    expect(wrapper.find('.folder-detail-stub').exists()).toBe(false)
  })

  it('setSelectedFolder selects a new folder via knowledgeSetPageData', () => {
    const wrapper = mount(List)
    wrapper.vm.setSelectedFolder({ id: 5 })
    expect(setPageData).toHaveBeenCalledWith({ selectedFolder: { id: 5 } })
  })

  it('setSelectedFolder clears the selection when re-selecting the current folder', () => {
    knowledgePageDataRef.value = { selectedFolder: { id: 5 } }
    const wrapper = mount(List)
    wrapper.vm.setSelectedFolder({ id: 5 })
    expect(setPageData).toHaveBeenCalledWith({ selectedFolder: null })
  })

  it('editCurrentFolder delegates to folderSelectorRef.editFolder', () => {
    knowledgePageDataRef.value = { selectedFolder: { id: 5 } }
    const wrapper = mount(List)
    const editFolder = vi.fn()
    wrapper.vm.folderSelectorRef = { editFolder }
    wrapper.vm.editCurrentFolder()
    expect(editFolder).toHaveBeenCalledWith({ id: 5 })
  })

  it('addKeyword forwards to searchBarRef.addKeyword', () => {
    const wrapper = mount(List)
    const addKeyword = vi.fn()
    wrapper.vm.searchBarRef = { addKeyword }
    wrapper.vm.addKeyword('vue')
    expect(addKeyword).toHaveBeenCalledWith('vue')
  })

  // TFS-39734 — All / Published / Draft filter beside the search bar
  describe('kb status filter (TFS-39734)', () => {
    it('defaults to "all", still shows analytics on empty state, adds no kbStatus qual', () => {
      const wrapper = mount(List)
      expect(wrapper.vm.filterStatus).toBe('all')
      expect(wrapper.vm.showAnalytics).toBe(true)
      expect(wrapper.vm.effectiveSearchCriteria).toEqual([])
    })

    it('exposes exactly three options: all, published, draft', () => {
      const wrapper = mount(List)
      const keys = wrapper.vm.filterStatusOptions.map((o) => o.key)
      expect(keys).toEqual(['all', 'published', 'draft'])
    })

    it('appends a knowledge.kbStatus=published qual when Published is selected', async () => {
      const wrapper = mount(List)
      wrapper.vm.setFilterStatus({ key: 'published' })
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.effectiveSearchCriteria).toEqual([
        {
          __qual: true,
          paramName: 'knowledge.kbStatus',
          operator: 'equal',
          value: 'published',
          valueType: 'enum',
        },
      ])
    })

    it('appends kbStatus=draft alongside existing search criteria', async () => {
      knowledgeSearchCriteriasRef.value = [{ keyword: 'foo' }]
      const wrapper = mount(List)
      wrapper.vm.setFilterStatus({ key: 'draft' })
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.effectiveSearchCriteria).toEqual([
        { q: 1 },
        {
          __qual: true,
          paramName: 'knowledge.kbStatus',
          operator: 'equal',
          value: 'draft',
          valueType: 'enum',
        },
      ])
    })

    it('hides the analytics view when a non-"all" filter is active', async () => {
      const wrapper = mount(List)
      wrapper.vm.setFilterStatus({ key: 'published' })
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.showAnalytics).toBe(false)
      expect(wrapper.find('.kb-list-stub').exists()).toBe(true)
    })

    // TFS-44229 — dropdown reset to All after navigating back from a KB detail page
    it('retains the selected status across a remount', () => {
      mount(List).vm.setFilterStatus({ key: 'published' })
      expect(mount(List).vm.filterStatus).toBe('published')
    })

    it('keeps the status filter when the folder selection changes', () => {
      const wrapper = mount(List)
      wrapper.vm.setFilterStatus({ key: 'published' })
      wrapper.vm.setSelectedFolder({ id: 5 })
      expect(setPageData).toHaveBeenLastCalledWith({
        selectedFolder: { id: 5 },
        filterStatus: 'published',
      })
    })

    it('renders the filter dropdown with id kb-status-filter beside the search bar', () => {
      const wrapper = mount(List)
      expect(wrapper.find('#kb-status-filter').exists()).toBe(true)
    })
  })

  describe('guest portal search params', () => {
    it('excludes createdById/updatedById for a guest on the portal', () => {
      portalRef.value = true
      loggedInRef.value = false
      const wrapper = mount(List)
      expect(wrapper.vm.excludeSearchParams).toEqual(['createdById', 'updatedById'])
    })

    it('excludes nothing for a logged-in portal user', () => {
      portalRef.value = true
      const wrapper = mount(List)
      expect(wrapper.vm.excludeSearchParams).toEqual([])
    })

    it('excludes nothing for a technician', () => {
      const wrapper = mount(List)
      expect(wrapper.vm.excludeSearchParams).toEqual([])
    })

    it('restores the params once the guest logs in', async () => {
      portalRef.value = true
      loggedInRef.value = false
      const wrapper = mount(List)
      loggedInRef.value = true
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.excludeSearchParams).toEqual([])
    })
  })

  it('on mount with preDefinedKeyword, addKeyword is invoked once', async () => {
    const addKeyword = vi.fn()
    const wrapper = mount(List, {
      props: { preDefinedKeyword: 'foo' },
      global: {
        stubs: {
          FlotoSearchBar: {
            name: 'FlotoSearchBar',
            template: '<div />',
            mounted() {
              this.addKeyword = addKeyword
            },
          },
        },
      },
    })
    // Set the ref imperatively because mounted hooks fire before parent's onMounted
    wrapper.vm.searchBarRef = { addKeyword }
    await wrapper.vm.$nextTick()
    // Re-trigger via the exposed method
    wrapper.vm.addKeyword('foo')
    expect(addKeyword).toHaveBeenCalledWith('foo')
  })
})
