import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { h } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockSearchPatchApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('@/modules/patch/patch-api', () => ({
  searchPatchApi: (...args) => mockSearchPatchApi(...args),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, action, opts) => ({ name: `${mod}-${action}` })),
  }),
}))

vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div />' },
}))

vi.mock('@/components/data-picker/patch-category-picker.vue', () => ({
  default: { name: 'PatchCategoryPicker', template: '<div />' },
}))

vi.mock('@/components/data-picker/patch-severity-picker.vue', () => ({
  default: { name: 'PatchSeverityPicker', template: '<div />' },
}))

vi.mock('@/components/data-picker/patch-approval-status-picker.vue', () => ({
  default: { name: 'PatchApprovalStatusPicker', template: '<div />' },
}))

vi.mock('@/components/data-picker/patch-download-status-picker.vue', () => ({
  default: { name: 'PatchDownloadStatusPicker', template: '<div />' },
}))

vi.mock('@/components/data-picker/patch-test-status-picker.vue', () => ({
  default: { name: 'PatchTestStatusPicker', template: '<div />' },
}))

vi.mock('@/modules/patch/components/bulk-actions.vue', () => ({
  default: { name: 'BulkActions', template: '<div />' },
}))

vi.mock('@/constants', () => ({
  default: { PATCH: 'patch' },
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => v),
}))

vi.mock('@/filters/bytes', () => ({
  default: vi.fn((v) => `${v} bytes`),
}))

import PatchList from '../patch-list.vue'

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: ['asTable', 'scrollable', 'moduleName', 'fetchFn', 'deleteFn', 'columns', 'selectable'],
  template:
    '<div><slot name="add-controls" :refreshList="() => {}" /><slot name="form" /><slot :items="[]" /></div>',
  methods: { refresh() {} },
}

const mountComp = (props = {}) =>
  mount(PatchList, {
    props: { ...props },
    global: {
      stubs: {
        FlotoCrudContainer: FlotoCrudContainerStub,
      },
    },
  })

describe('PatchList', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders the detail empty state in the crud container no-data slot', () => {
    const wrapper = mount(PatchList, {
      props: { emptySubtitle: 'why empty' },
      global: {
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template: '<div><slot name="no-data" /></div>',
          },
        },
      },
    })
    const empty = wrapper.findComponent({ name: 'DetailEmptyState' })
    expect(empty.exists()).toBe(true)
    expect(empty.props('title')).toBe('no_patches_found')
    expect(empty.props('subtitle')).toBe('why empty')
    expect(empty.props('icon')).toBe('cube')
  })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct props defaults', () => {
    const wrapper = mountComp()
    expect(wrapper.props('hasActions')).toBe(false)
    expect(wrapper.props('searchable')).toBe(false)
    expect(wrapper.props('scrollable')).toBe(false)
    expect(wrapper.props('selectable')).toBe(false)
    expect(wrapper.props('hoverableActions')).toBe(false)
    expect(wrapper.props('hiddenColumns')).toEqual(['testStatus', 'downloadStatus'])
  })

  it('tableColumns includes base columns', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('displayName')
    expect(keys).toContain('category')
    expect(keys).toContain('severity')
    expect(keys).toContain('approvalStatus')
  })

  it('tableColumns excludes hidden columns', () => {
    const wrapper = mountComp({ hiddenColumns: ['testStatus', 'downloadStatus', 'uuid'] })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('testStatus')
    expect(keys).not.toContain('downloadStatus')
    expect(keys).not.toContain('uuid')
  })

  it('tableColumns includes actions when hasActions is true', () => {
    const wrapper = mountComp({ hasActions: true })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('actions')
  })

  it('tableColumns shows downloadStatus when not hidden', () => {
    const wrapper = mountComp({ hiddenColumns: [] })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('downloadStatus')
    expect(keys).toContain('testStatus')
  })

  it('fetchTicketFn calls searchPatchApi when no fetchFn provided', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    expect(mockSearchPatchApi).toHaveBeenCalled()
  })

  it('fetchTicketFn calls custom fetchFn when provided', async () => {
    const customFn = vi.fn().mockResolvedValue({ items: [], total: 0 })
    const wrapper = mountComp({ fetchFn: customFn })
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    expect(customFn).toHaveBeenCalled()
    expect(mockSearchPatchApi).not.toHaveBeenCalled()
  })

  it('fetchTicketFn passes excludedIds and ids in filters', async () => {
    const wrapper = mountComp({ excludedIds: [1, 2], ids: [3, 4] })
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    const filters = mockSearchPatchApi.mock.calls[0][0]
    expect(filters.excludedIds).toEqual([1, 2])
    expect(filters.ids).toEqual([3, 4])
  })

  it('fetchTicketFn passes patchActionType when set', async () => {
    const wrapper = mountComp({ patchActionType: 'install' })
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    const filters = mockSearchPatchApi.mock.calls[0][0]
    expect(filters.patchActionType).toBe('install')
  })

  it('deleteComputerFn calls deleteFn when provided', async () => {
    const deleteFn = vi.fn().mockResolvedValue({})
    const wrapper = mountComp({ deleteFn })
    const state = wrapper.vm.$.setupState
    await state.deleteComputerFn({ id: 1 })
    expect(deleteFn).toHaveBeenCalledWith({ id: 1 })
  })

  it('deleteComputerFn returns empty object when no deleteFn', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const result = await state.deleteComputerFn({ id: 1 })
    expect(result).toEqual({})
  })

  it('stickActionFor adds item id', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.stickActionFor({ id: 5 })
    expect(state.actionSticked).toContain(5)
  })

  it('unStickActionFor removes item id', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.actionSticked = [5, 10]
    state.unStickActionFor({ id: 5 })
    expect(state.actionSticked).not.toContain(5)
    expect(state.actionSticked).toContain(10)
  })

  it('applyCriteria sets searchCriterias and calls refreshList', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const refreshList = vi.fn()
    const criteria = { test: true }
    state.applyCriteria(criteria, refreshList)
    expect(state.searchCriterias).toEqual(criteria)
    expect(refreshList).toHaveBeenCalled()
  })

  it('exposes refresh method', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.refresh).toBe('function')
  })

  describe('text cells', () => {
    // Renders one named column slot for a single row, the way the table does.
    const mountCell = (key, item) =>
      mount(PatchList, {
        global: {
          stubs: {
            FlotoCrudContainer: {
              name: 'FlotoCrudContainer',
              template: `<table><tbody><tr><slot name="${key}" :item="item" /></tr></tbody></table>`,
              setup: () => ({ item }),
            },
          },
        },
      })

    it.each([
      ['displayName', '2025-10 Cumulative Update for Windows 11'],
      ['osApplication', 'Microsoft Windows 11'],
    ])('%s shows the full value as hover text', (key, value) => {
      const span = mountCell(key, { [key]: value }).find('td span')
      expect(span.text()).toBe(value)
      expect(span.attributes('title')).toBe(value)
    })

    it.each(['displayName', 'osApplication'])('%s falls back to --- when empty', (key) => {
      const td = mountCell(key, {}).find('td')
      expect(td.text()).toBe('---')
      expect(td.find('[title]').exists()).toBe(false)
    })

    it('releaseDate shows the formatted date as hover text', () => {
      const span = mountCell('releaseDate', { releaseDate: 1700000000000 }).find('td span')
      // datetime is mocked to identity
      expect(span.attributes('title')).toBe('1700000000000')
    })
  })

  describe('import filter', () => {
    const qualification = { type: 'RelationalQualificationRest', operator: 'in_case_insensitive' }

    it('hides the Import control unless the screen opts in', () => {
      const wrapper = mountComp({ searchable: true })
      expect(wrapper.findComponent({ name: 'ImportFilter' }).exists()).toBe(false)
    })

    it('shows the Import control beside the search bar when opted in', () => {
      const wrapper = mountComp({ searchable: true, importFilterType: 'patch' })
      expect(wrapper.findComponent({ name: 'ImportFilter' }).props('type')).toBe('patch')
    })

    it('refreshes the list when the import changes', () => {
      const wrapper = mountComp()
      const refreshList = vi.fn()
      wrapper.vm.$.setupState.applyImportFilter({ qualifications: [qualification] }, refreshList)
      expect(refreshList).toHaveBeenCalledOnce()
    })

    it('sends the imported condition as a typed qualification with no search applied', () => {
      const wrapper = mountComp()
      const state = wrapper.vm.$.setupState
      state.applyImportFilter({ qualifications: [qualification] }, vi.fn())

      state.fetchTicketFn(25, 0)

      expect(mockSearchPatchApi).toHaveBeenCalledWith(
        {},
        { type: 'FlatQualificationRest', quals: [qualification] },
        25,
        0
      )
    })

    it('ANDs the imported condition with the search bar criteria', () => {
      const wrapper = mountComp()
      const state = wrapper.vm.$.setupState
      const searchQual = { id: 'search' }
      state.applyImportFilter({ qualifications: [qualification] }, vi.fn())
      state.applyCriteria({ type: 'FlatQualificationRest', quals: [searchQual] }, vi.fn())

      state.fetchTicketFn(25, 0)

      expect(mockSearchPatchApi.mock.calls[0][1].quals).toEqual([searchQual, qualification])
    })

    it('stops sending the condition once the import is cancelled', () => {
      const wrapper = mountComp()
      const state = wrapper.vm.$.setupState
      state.applyImportFilter({ qualifications: [qualification] }, vi.fn())
      state.applyImportFilter(null, vi.fn())

      state.fetchTicketFn(25, 0)

      expect(mockSearchPatchApi.mock.calls[0][1]).toEqual({})
    })
  })
})

describe('PatchList all slots', () => {
  const item = {
    id: 11,
    name: 'KB1',
    displayName: 'Update',
    category: 1,
    severity: 2,
    approvalStatus: 3,
    downloadStatus: 4,
    testStatus: 5,
    releaseDate: 1700000000000,
    kbId: 'KB123',
    downloadSize: 2048,
    uuid: 'abc-uuid',
    osApplication: 'Win',
  }
  const remove = vi.fn()
  const AllSlotsCrud = {
    name: 'FlotoCrudContainer',
    props: ['fetchFn', 'deleteFn'],
    render() {
      return h(
        'div',
        Object.keys(this.$slots).map((n) =>
          h(
            'section',
            { class: `slot-${n}` },
            this.$slots[n]({ item, remove, refreshList: () => {} })
          )
        )
      )
    },
    methods: { refresh() {} },
  }
  const mountAll = (props = {}, slots = {}) =>
    mount(PatchList, {
      props: { searchable: true, allowBulkAction: true, hasActions: true, ...props },
      slots,
      global: {
        stubs: {
          FlotoCrudContainer: AllSlotsCrud,
          FlotoSearchBar: { name: 'FlotoSearchBar', template: '<div />' },
          FlotoDeleteBtn: {
            name: 'FlotoDeleteBtn',
            template: '<button class="del" @click="$emit(\'confirm\')" />',
          },
          DetailEmptyState: {
            name: 'DetailEmptyState',
            props: ['title', 'icon', 'subtitle'],
            template: '<div class="empty">{{ title }}</div>',
          },
        },
      },
    })

  it('renders all cells with item values', () => {
    const wrapper = mountAll({ hiddenColumns: [] })
    expect(wrapper.find('.slot-kbId').text()).toBe('KB123')
    expect(wrapper.find('.slot-downloadSize').text()).toBe('2048 bytes')
    expect(wrapper.find('.slot-uuid').text()).toBe('abc-uuid')
    expect(wrapper.findComponent({ name: 'PatchCategoryPicker' }).attributes()).toBeDefined()
    expect(wrapper.findComponent({ name: 'PatchTestStatusPicker' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'PatchDownloadStatusPicker' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'BulkActions' }).exists()).toBe(true)
  })

  it('falls back to --- for empty kbId and uuid', () => {
    const wrapper = mount(PatchList, {
      props: {},
      global: {
        stubs: {
          FlotoCrudContainer: {
            template: '<div><slot name="kbId" :item="{}" /><slot name="uuid" :item="{}" /></div>',
          },
        },
      },
    })
    expect(wrapper.text()).toBe('------')
  })

  it('default action slot delete button confirms through remove', async () => {
    const wrapper = mountAll()
    await wrapper.find('.del').trigger('click')
    expect(remove).toHaveBeenCalled()
  })

  it('custom action slot receives stick callbacks and toggles sticky class', async () => {
    let sp
    const wrapper = mountAll({ hoverableActions: true }, { action: (p) => ((sp = p), 'x') })
    expect(wrapper.find('.slot-actions td').classes()).toContain('hover-action-container')
    sp.stickAction()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.slot-actions td').classes()).toContain('sticky-action')
    sp.unstickAction()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.slot-actions td').classes()).not.toContain('sticky-action')
  })

  it('no-data slot uses custom title when given, else translated default', () => {
    expect(mountAll().find('.empty').text()).toBe('no_patches_found')
    expect(mountAll({ emptyTitle: 'Nothing' }).find('.empty').text()).toBe('Nothing')
  })

  it('applyCriteria stores criteria and refreshes; deleteFn delegates', async () => {
    const deleteFn = vi.fn().mockResolvedValue('ok')
    const wrapper = mountAll({ deleteFn })
    const refreshList = vi.fn()
    wrapper.vm.$.setupState.applyCriteria({ quals: [1] }, refreshList)
    expect(refreshList).toHaveBeenCalled()
    expect(await wrapper.vm.$.setupState.deleteComputerFn({ id: 1 })).toBe('ok')
    const noDelete = mountAll()
    expect(await noDelete.vm.$.setupState.deleteComputerFn({ id: 1 })).toEqual({})
  })

  it('fetch passes excluded ids, ids and action type to the api', async () => {
    const wrapper = mountAll({ excludedIds: [1], ids: [2], patchActionType: 'install' })
    await wrapper.vm.$.setupState.fetchTicketFn(10, 0)
    expect(mockSearchPatchApi).toHaveBeenCalledWith(
      { excludedIds: [1], ids: [2], patchActionType: 'install' },
      {},
      10,
      0
    )
  })
})
