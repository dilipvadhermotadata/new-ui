import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, action, opts) => ({ name: `${mod}-${action}` })),
  }),
}))

const mockRegistryTemplateSearchByApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockDeleteRegistryTemplateApi = vi.fn().mockResolvedValue({})

vi.mock('@/modules/registry-template/registry-template-api', () => ({
  registryTemplateSearchByApi: (...args) => mockRegistryTemplateSearchByApi(...args),
  deleteRegistryTemplateApi: (...args) => mockDeleteRegistryTemplateApi(...args),
}))

vi.mock('@/modules/patch/components/bulk-actions.vue', () => ({
  default: { name: 'BulkActions', template: '<div />' },
}))

vi.mock('@constants', () => ({
  default: {
    REGISTRY: 'registry',
  },
}))

import RegistryList from '../registry-list.vue'

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: ['asTable', 'scrollable', 'fetchFn', 'deleteFn', 'columns', 'selectable'],
  template: '<div><slot name="add-controls" :create="() => {}" :refreshList="() => {}" /><slot name="bulk-actions" /><slot :items="[]" /></div>',
  methods: { refresh() {} },
}

const mountComp = (props = {}) =>
  mount(RegistryList, {
    props: { ...props },
    global: {
      stubs: {
        FlotoCrudContainer: FlotoCrudContainerStub,
      },
    },
  })

describe('RegistryList', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mountComp()
    expect(wrapper.props('hasActions')).toBe(false)
    expect(wrapper.props('searchable')).toBe(false)
    expect(wrapper.props('scrollable')).toBe(false)
    expect(wrapper.props('selectable')).toBe(false)
    expect(wrapper.props('hoverableActions')).toBe(false)
    expect(wrapper.props('allowBulkAction')).toBe(false)
  })

  it('tableColumns includes name and description by default', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('description')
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

  it('getRegistryTemplate calls registryTemplateSearchByApi', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.getRegistryTemplate(10, 0)
    expect(mockRegistryTemplateSearchByApi).toHaveBeenCalledWith(
      { name: '' },
      10,
      0
    )
  })

  it('getRegistryTemplate passes excludedIds when set', async () => {
    const wrapper = mountComp({ excludedIds: [1, 2] })
    const state = wrapper.vm.$.setupState
    await state.getRegistryTemplate(10, 0)
    expect(mockRegistryTemplateSearchByApi).toHaveBeenCalledWith(
      expect.objectContaining({ excludedIds: [1, 2] }),
      10,
      0
    )
  })

  it('getRegistryTemplate passes ids when set', async () => {
    const wrapper = mountComp({ ids: [3] })
    const state = wrapper.vm.$.setupState
    await state.getRegistryTemplate(10, 0)
    expect(mockRegistryTemplateSearchByApi).toHaveBeenCalledWith(
      expect.objectContaining({ ids: [3] }),
      10,
      0
    )
  })

  it('deleteRegistryTemplate calls custom deleteFn when provided', async () => {
    const deleteFn = vi.fn().mockResolvedValue({})
    const wrapper = mountComp({ deleteFn })
    const state = wrapper.vm.$.setupState
    await state.deleteRegistryTemplate({ id: 5 })
    expect(deleteFn).toHaveBeenCalledWith({ id: 5 })
    expect(mockDeleteRegistryTemplateApi).not.toHaveBeenCalled()
  })

  it('deleteRegistryTemplate calls deleteRegistryTemplateApi when no custom fn', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.deleteRegistryTemplate({ id: 5 })
    expect(mockDeleteRegistryTemplateApi).toHaveBeenCalledWith(5)
  })

  it('stickActionFor adds item id', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.stickActionFor({ id: 10 })
    await wrapper.vm.$nextTick()
    expect(state.actionSticked).toContain(10)
  })

  it('unStickActionFor removes item id', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.actionSticked = [10, 20]
    state.unStickActionFor({ id: 10 })
    await wrapper.vm.$nextTick()
    expect(state.actionSticked).not.toContain(10)
    expect(state.actionSticked).toContain(20)
  })

  it('exposes refresh method', () => {
    const wrapper = mountComp()
    expect(typeof wrapper.vm.$.exposed.refresh).toBe('function')
  })
})
