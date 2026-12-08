import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: false }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, action, opts) => ({ name: `${mod}-${action}` })),
  }),
}))

vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: vi.fn((mod, quals) => ({ quals: quals || [] })),
  transformSearchCriteriaForServer: vi.fn((mod, criteria) => criteria),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((...args) => ({ args })),
}))

vi.mock('@/utils/status', () => ({
  KnowledgeStatusOptions: () => [
    { value: 'draft', label: 'Draft' },
    { value: 'published', label: 'Published' },
  ],
}))

const mockSearchKnowledgeApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('@/modules/knowledge/knowledge-api', () => ({
  searchKnowledgeApi: (...args) => mockSearchKnowledgeApi(...args),
}))

vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div />' },
}))

vi.mock('@/modules/knowledge/components/feedback-count.vue', () => ({
  default: { name: 'FeedbackCount', template: '<div />' },
}))

vi.mock('@/constants', () => ({
  default: { KNOWLEDGE: 'knowledge' },
}))

import KnowledgeList from '../knowledge-list.vue'

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: [
    'asTable',
    'scrollable',
    'moduleName',
    'immediate',
    'fetchFn',
    'columns',
    'selectable',
    'maxAllowedSelection',
    'usePadding',
    'noHeight',
  ],
  template:
    '<div><slot name="add-controls" :refreshList="() => {}" /><slot name="form" /><slot :items="[]" /></div>',
  methods: { refresh() {} },
}

const mountComp = (props = {}) =>
  mount(KnowledgeList, {
    props: { ...props },
    global: {
      stubs: {
        FlotoCrudContainer: FlotoCrudContainerStub,
        ResourceListTitle: { template: '<div />' },
        FeedbackCount: { template: '<div />' },
        FlotoTechnicianPicker: { template: '<div />' },
        FlotoDropdownPicker: { template: '<div />' },
      },
    },
  })

describe('KnowledgeList', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mountComp()
    expect(wrapper.props('hasActions')).toBe(false)
    expect(wrapper.props('searchable')).toBe(false)
    expect(wrapper.props('selectable')).toBe(false)
    expect(wrapper.props('hiddenColumns')).toEqual(['thumbs'])
    expect(wrapper.props('excludeItemsById')).toEqual([])
    expect(wrapper.props('allowKeywords')).toBe(true)
    expect(wrapper.props('hoverableActions')).toBe(false)
  })

  it('tableColumns includes name, created_by, status by default', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('created_by')
    expect(keys).toContain('status')
  })

  it('tableColumns hides thumbs by default', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('thumbs')
  })

  it('tableColumns shows thumbs when not hidden', () => {
    const wrapper = mountComp({ hiddenColumns: [] })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('thumbs')
  })

  it('tableColumns includes actions when hasActions is true', () => {
    const wrapper = mountComp({ hasActions: true })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('actions')
  })

  it('kbFetchFn calls searchKnowledgeApi when no custom fetchFn', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.kbFetchFn(10, 0)
    expect(mockSearchKnowledgeApi).toHaveBeenCalled()
  })

  it('kbFetchFn calls custom fetchFn when provided', async () => {
    const customFn = vi.fn().mockResolvedValue({ items: [], total: 0 })
    const wrapper = mountComp({ fetchFn: customFn })
    const state = wrapper.vm.$.setupState
    await state.kbFetchFn(10, 0)
    expect(customFn).toHaveBeenCalled()
    expect(mockSearchKnowledgeApi).not.toHaveBeenCalled()
  })

  it('stickActionFor adds item id to actionSticked', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.stickActionFor({ id: 9 })
    await wrapper.vm.$nextTick()
    expect(state.actionSticked).toContain(9)
  })

  it('unStickActionFor removes item id from actionSticked', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.actionSticked = [9, 11]
    state.unStickActionFor({ id: 9 })
    await wrapper.vm.$nextTick()
    expect(state.actionSticked).not.toContain(9)
    expect(state.actionSticked).toContain(11)
  })
})

describe('KnowledgeList slots', () => {
  const item = { id: 5, name: 'KB', subject: 's', owner: 2, status: 'draft' }
  const SlotCrud = {
    name: 'FlotoCrudContainer',
    template: `<div>
      <slot name="add-controls" :refreshList="() => {}" />
      <slot name="form" />
      <slot name="name" :item="item" />
      <slot name="created_by" :item="item" />
      <slot name="status" :item="item" />
      <slot name="thumbs" :item="item" />
      <div class="actions"><slot name="actions" :item="item" /></div>
      <slot :items="[item]" />
    </div>`,
    data: () => ({ item }),
    methods: { refresh() {} },
  }
  const mountSlots = (props = {}, slots = {}) =>
    mount(KnowledgeList, {
      props,
      slots,
      global: {
        stubs: {
          FlotoCrudContainer: SlotCrud,
          FlotoSearchBar: { name: 'FlotoSearchBar', template: '<div />' },
          FlotoTechnicianPicker: {
            name: 'FlotoTechnicianPicker',
            props: ['modelValue'],
            template: '<div />',
          },
          FlotoDropdownPicker: {
            name: 'FlotoDropdownPicker',
            props: ['modelValue'],
            template: '<div />',
          },
          ResourceListTitle: { name: 'ResourceListTitle', template: '<div />' },
          FeedbackCount: { name: 'FeedbackCount', template: '<div />' },
        },
      },
    })

  it('renders cell components with item values', () => {
    const wrapper = mountSlots(
      { searchable: true, hiddenColumns: [] },
      { 'after-title': '<b class="at">x</b>' }
    )
    expect(wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).props('modelValue')).toBe(2)
    expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).props('modelValue')).toBe('draft')
    expect(wrapper.findComponent({ name: 'FeedbackCount' }).exists()).toBe(true)
    expect(wrapper.find('.at').exists()).toBe(true)
  })

  it('action slot receives stick callbacks and toggles sticky class', async () => {
    let sp
    const wrapper = mountSlots({ hoverableActions: true }, { action: (p) => ((sp = p), 'a') })
    expect(wrapper.find('.actions td').classes()).toContain('hover-action-container')
    sp.stickAction()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.actions td').classes()).toContain('sticky-action')
    sp.unstickAction()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.actions td').classes()).not.toContain('sticky-action')
  })

  it('search change stores criteria and refreshes the list', async () => {
    const wrapper = mountSlots({ searchable: true })
    const refresh = vi.fn()
    wrapper.vm.$.setupState.list = { refresh }
    wrapper.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change', { quals: [1] })
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.searchCriteria).toEqual({ quals: [1] })
    expect(refresh).toHaveBeenCalled()
    wrapper.vm.$.exposed.refresh()
    expect(refresh).toHaveBeenCalledTimes(2)
  })

  it('kbFetchFn adds not_in exclusion and published qualification', async () => {
    const fetchFn = vi.fn().mockResolvedValue({ items: [] })
    const wrapper = mountSlots({ fetchFn, excludeItemsById: [3] })
    await wrapper.vm.$.setupState.kbFetchFn(10, 0)
    const criteria = fetchFn.mock.calls[0][1]
    expect(criteria.quals).toHaveLength(2)
    expect(criteria.quals[0].value).toEqual([3])
  })
})
