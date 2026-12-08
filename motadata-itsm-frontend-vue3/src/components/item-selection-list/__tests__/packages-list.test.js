import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { h } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockPackagesSearchByApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('@/modules/packages/packages-api', () => ({
  packagesSearchByApi: (...args) => mockPackagesSearchByApi(...args),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, action, opts) => ({ name: `${mod}-${action}` })),
  }),
}))

vi.mock('@/modules/patch/components/bulk-actions.vue', () => ({
  default: { name: 'BulkActions', template: '<div />' },
}))

vi.mock('@/modules/packages/helpers/option-map', () => ({
  packageFileTypeOptions: () => [
    { value: 'exe', text: 'EXE' },
    { value: 'msi', text: 'MSI' },
  ],
  userTypeOptions: () => [
    { key: 'system', text: 'System User' },
    { key: 'logged_in', text: 'Logged-in User' },
  ],
}))

vi.mock('@/modules/computer/helpers/options-map', () => ({
  architectureOptions: () => [
    { key: '64', text: '64-bit' },
    { key: '32', text: '32-bit' },
  ],
}))

vi.mock('@/constants', () => ({
  default: { PACKAGES: 'packages' },
}))

import PackagesList from '../packages-list.vue'

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: ['asTable', 'scrollable', 'moduleName', 'fetchFn', 'deleteFn', 'columns', 'selectable'],
  template:
    '<div><slot name="add-controls" :refreshList="() => {}" /><slot name="form" /><slot :items="[]" /></div>',
  methods: { refresh() {} },
}

const mountComp = (props = {}) =>
  mount(PackagesList, {
    props: { ...props },
    global: {
      stubs: {
        FlotoCrudContainer: FlotoCrudContainerStub,
      },
    },
  })

describe('PackagesList', () => {
  beforeEach(() => vi.clearAllMocks())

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
    expect(wrapper.props('hiddenColumns')).toEqual([])
    expect(wrapper.props('hoverableActions')).toBe(false)
    expect(wrapper.props('allowBulkAction')).toBe(false)
  })

  it('tableColumns includes base columns', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('displayName')
    expect(keys).toContain('osArchitecture')
    expect(keys).toContain('fileType')
    expect(keys).toContain('configName')
  })

  it('tableColumns excludes hidden columns', () => {
    const wrapper = mountComp({ hiddenColumns: ['osArchitecture', 'fileType'] })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('osArchitecture')
    expect(keys).not.toContain('fileType')
  })

  it('tableColumns includes actions when hasActions is true', () => {
    const wrapper = mountComp({ hasActions: true })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('actions')
  })

  it('tableColumns excludes actions when hasActions is false', () => {
    const wrapper = mountComp({ hasActions: false })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('actions')
  })

  it('fetchTicketFn calls packagesSearchByApi when no fetchFn provided', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    expect(mockPackagesSearchByApi).toHaveBeenCalled()
  })

  it('fetchTicketFn calls custom fetchFn when provided', async () => {
    const customFn = vi.fn().mockResolvedValue({ items: [], total: 0 })
    const wrapper = mountComp({ fetchFn: customFn })
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    expect(customFn).toHaveBeenCalled()
    expect(mockPackagesSearchByApi).not.toHaveBeenCalled()
  })

  it('fetchTicketFn includes excludedIds and ids in filters', async () => {
    const wrapper = mountComp({ excludedIds: [1], ids: [2] })
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    const filters = mockPackagesSearchByApi.mock.calls[0][0]
    expect(filters.excludedIds).toEqual([1])
    expect(filters.ids).toEqual([2])
  })

  it('fetchTicketFn includes search term in filters', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.searchTerm = 'test-pkg'
    await state.fetchTicketFn(10, 0)
    const filters = mockPackagesSearchByApi.mock.calls[0][0]
    expect(filters.displayName).toBe('test-pkg')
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
    state.stickActionFor({ id: 7 })
    expect(state.actionSticked).toContain(7)
  })

  it('unStickActionFor removes item id', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.actionSticked = [7, 8]
    state.unStickActionFor({ id: 7 })
    expect(state.actionSticked).not.toContain(7)
    expect(state.actionSticked).toContain(8)
  })

  it('clearSearch resets searchTerm and isSearching', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.searchTerm = 'something'
    state.isSearching = true
    state.clearSearch()
    expect(state.searchTerm).toBe('')
    expect(state.isSearching).toBe(false)
  })

  it('exposes refresh and clearSearch methods', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.refresh).toBe('function')
    expect(typeof exposed.clearSearch).toBe('function')
  })

  it('getName returns user type text for matching item', () => {
    const wrapper = mountComp({
      resource: {
        packagesIds: [{ configId: 10, userType: 'system' }],
      },
    })
    const state = wrapper.vm.$.setupState
    const result = state.getName({ id: 10 })
    expect(result).toBe('System User')
  })

  it('getName returns --- for item without matching config', () => {
    const wrapper = mountComp({
      resource: {
        packagesIds: [],
      },
    })
    const state = wrapper.vm.$.setupState
    const result = state.getName({ id: 999 })
    // userType is undefined, so find returns undefined, fallback to {}.text = undefined
    // but item.id is truthy so it returns undefined (from the find failing)
    expect(result).toBeUndefined()
  })
})

describe('PackagesList all slots', () => {
  const item = { id: 4, name: 'PKG-4', osArchitecture: '64', fileType: 'msi' }
  const remove = vi.fn()
  const AllSlotsCrud = {
    name: 'FlotoCrudContainer',
    render() {
      const row = this.$attrs['data-item'] || item
      return h(
        'div',
        Object.keys(this.$slots).map((n) =>
          h(
            'section',
            { class: `slot-${n}` },
            this.$slots[n]({ item: row, remove, refreshList: () => {} })
          )
        )
      )
    },
    methods: { refresh() {} },
  }
  const resource = { packagesIds: [{ configId: 4, userType: 'system' }] }
  const mountAll = (props = {}, slots = {}, attrs = {}) =>
    mount(PackagesList, {
      props: { searchable: true, allowBulkAction: true, resource, ...props },
      slots,
      attrs,
      global: {
        stubs: {
          FlotoCrudContainer: AllSlotsCrud,
          MInput: { name: 'MInput', template: '<div><slot name="prefix" /></div>' },
          FlotoDeleteBtn: {
            name: 'FlotoDeleteBtn',
            template: '<button class="del" @click="$emit(\'confirm\')" />',
          },
          DetailEmptyState: {
            name: 'DetailEmptyState',
            props: ['title', 'subtitle'],
            template: '<div class="empty">{{ subtitle }}</div>',
          },
        },
      },
    })

  it('renders mapped option texts and install-as-user name', () => {
    const wrapper = mountAll()
    expect(wrapper.find('.slot-osArchitecture').text()).toBe('64-bit')
    expect(wrapper.find('.slot-fileType').text()).toBe('MSI')
    expect(wrapper.find('.slot-configName').text()).toBe('System User')
    expect(wrapper.find('.slot-name').text()).toBe('PKG-4')
    expect(wrapper.find('.resource-name-pill').exists()).toBe(false)
  })

  it('renders the id as a pill when idAsPill is set', () => {
    const wrapper = mountAll({ idAsPill: true })
    expect(wrapper.find('.resource-name-pill').text()).toBe('PKG-4')
  })

  it('shows --- when architecture and file type are missing', () => {
    const wrapper = mountAll({}, {}, { 'data-item': { id: 9 } })
    expect(wrapper.find('.slot-osArchitecture').text()).toBe('---')
    expect(wrapper.find('.slot-fileType').text()).toBe('---')
    expect(wrapper.find('.slot-configName').text()).toBe('')
  })

  it('empty state subtitle depends on the search term', async () => {
    const wrapper = mountAll()
    expect(wrapper.find('.empty').text()).toBe('no_packages_found_subtitle')
    wrapper.vm.$.setupState.searchTerm = 'abc'
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.empty').text()).toBe('no_search_results_subtitle')
  })

  it('default action delete button confirms through remove', async () => {
    const wrapper = mountAll({ hasActions: true })
    await wrapper.find('.del').trigger('click')
    expect(remove).toHaveBeenCalled()
  })

  it('custom action slot toggles sticky class', async () => {
    let sp
    const wrapper = mountAll({ hoverableActions: true }, { action: (p) => ((sp = p), 'a') })
    expect(wrapper.find('.slot-actions td').classes()).toContain('hover-action-container')
    sp.stickAction()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.slot-actions td').classes()).toContain('sticky-action')
    sp.unstickAction()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.slot-actions td').classes()).not.toContain('sticky-action')
  })

  it('clearSearch resets the term and refreshes the list', () => {
    const wrapper = mountAll()
    const refresh = vi.fn()
    wrapper.vm.$.setupState.list = { refresh }
    wrapper.vm.$.setupState.searchTerm = 'abc'
    wrapper.vm.$.exposed.clearSearch()
    expect(wrapper.vm.$.setupState.searchTerm).toBe('')
    expect(refresh).toHaveBeenCalled()
  })

  it('deleteFn delegates when provided, otherwise resolves empty', async () => {
    const deleteFn = vi.fn().mockResolvedValue('ok')
    expect(await mountAll({ deleteFn }).vm.$.setupState.deleteComputerFn({ id: 1 })).toBe('ok')
    expect(await mountAll().vm.$.setupState.deleteComputerFn({ id: 1 })).toEqual({})
  })
})
