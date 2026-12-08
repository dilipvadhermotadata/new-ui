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

vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: vi.fn((mod, quals) => ({ quals: quals || [] })),
  transformSearchCriteriaForServer: vi.fn((mod, criteria) => criteria),
}))

vi.mock('@/composables/useItemSelectionList', () => ({
  useItemSelectionList: () => ({ initModule: vi.fn() }),
}))

const mockSearchProjectsApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('@/modules/project/project-api', () => ({
  searchProjectsApi: (...args) => mockSearchProjectsApi(...args),
}))

vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div />' },
}))

vi.mock('@/components/data-picker/project-status-picker.vue', () => ({
  default: { name: 'ProjectStatusPicker', template: '<div />' },
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((val) => val),
}))

import ProjectList from '../project-list.vue'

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
    'usePadding',
  ],
  template:
    '<div><slot name="add-controls" :refreshList="() => {}" /><slot name="form" /><slot :items="[]" /></div>',
  methods: { refresh() {} },
}

const mountComp = (props = {}) =>
  mount(ProjectList, {
    props: { ...props },
    global: {
      stubs: {
        FlotoCrudContainer: FlotoCrudContainerStub,
        ResourceListTitle: { template: '<div />' },
        ProjectStatusPicker: { template: '<div />' },
        FlotoPriorityPicker: { template: '<div />' },
        FlotoProjectTypePicker: { template: '<div />' },
      },
    },
  })

describe('ProjectList', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mountComp()
    expect(wrapper.props('moduleName')).toBe('project')
    expect(wrapper.props('hasActions')).toBe(false)
    expect(wrapper.props('searchable')).toBe(false)
    expect(wrapper.props('scrollable')).toBe(false)
    expect(wrapper.props('selectable')).toBe(false)
    expect(wrapper.props('hiddenColumns')).toEqual([])
    expect(wrapper.props('excludeItemsById')).toEqual([])
    expect(wrapper.props('hoverableActions')).toBe(false)
  })

  it('tableColumns includes core columns', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('subject')
    expect(keys).toContain('projectStatus')
    expect(keys).toContain('startDate')
    expect(keys).toContain('endDate')
    expect(keys).toContain('priorityId')
    expect(keys).toContain('projectTypeId')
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

  it('additionalOptions computed returns none option', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.additionalOptions).toHaveLength(1)
    expect(state.additionalOptions[0].id).toBe(0)
    expect(state.additionalOptions[0].text).toBe('none')
  })

  it('fetchTicketFn calls searchProjectsApi when no custom fetchFn', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    expect(mockSearchProjectsApi).toHaveBeenCalled()
  })

  it('fetchTicketFn calls custom fetchFn when provided', async () => {
    const customFn = vi.fn().mockResolvedValue({ items: [], total: 0 })
    const wrapper = mountComp({ fetchFn: customFn })
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    expect(customFn).toHaveBeenCalled()
    expect(mockSearchProjectsApi).not.toHaveBeenCalled()
  })

  it('stickActionFor adds item id to actionSticked', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.stickActionFor({ id: 2 })
    await wrapper.vm.$nextTick()
    expect(state.actionSticked).toContain(2)
  })

  it('unStickActionFor removes item id from actionSticked', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.actionSticked = [2, 3]
    state.unStickActionFor({ id: 2 })
    await wrapper.vm.$nextTick()
    expect(state.actionSticked).not.toContain(2)
    expect(state.actionSticked).toContain(3)
  })

  describe('search bar criteria (Bug 48885)', () => {
    const nameQual = { paramName: 'name', operator: { value: 'contains' }, value: 'aaa' }

    // Mirrors _base-search-bar.vue, which emits `change` before `update:modelValue`.
    const FlotoSearchBarStub = {
      name: 'FlotoSearchBar',
      props: ['modelValue', 'value'],
      emits: ['change', 'update:modelValue'],
      template: '<div class="search-bar-stub" />',
      methods: {
        apply(criteria) {
          this.$emit('change', criteria)
          this.$emit('update:modelValue', criteria)
        },
      },
    }

    const mountSearchable = (props = {}) =>
      mount(ProjectList, {
        props: { searchable: true, ...props },
        global: {
          stubs: {
            FlotoCrudContainer: FlotoCrudContainerStub,
            FlotoSearchBar: FlotoSearchBarStub,
            FlotoSearchSelector: { template: '<div />' },
            ResourceListTitle: { template: '<div />' },
            ProjectStatusPicker: { template: '<div />' },
            FlotoPriorityPicker: { template: '<div />' },
            FlotoProjectTypePicker: { template: '<div />' },
          },
        },
      })

    it('sends the applied Name contains filter to searchProjectsApi', async () => {
      const wrapper = mountSearchable()
      wrapper.findComponent({ name: 'FlotoSearchBar' }).vm.apply({ quals: [nameQual] })
      await wrapper.vm.$nextTick()

      await wrapper.vm.$.setupState.fetchTicketFn(10, 0)
      expect(mockSearchProjectsApi).toHaveBeenCalledWith({ quals: [nameQual] }, 10, 0)
    })

    it('passes the applied criteria back to the search bar via value', async () => {
      const wrapper = mountSearchable()
      const bar = wrapper.findComponent({ name: 'FlotoSearchBar' })
      bar.vm.apply({ quals: [nameQual] })
      await wrapper.vm.$nextTick()
      expect(bar.props('value')).toEqual({ quals: [nameQual] })
    })

    it('keeps the search filter alongside the excluded-ids qualification', async () => {
      const wrapper = mountSearchable({ excludeItemsById: [5] })
      wrapper.findComponent({ name: 'FlotoSearchBar' }).vm.apply({ quals: [nameQual] })
      await wrapper.vm.$nextTick()

      await wrapper.vm.$.setupState.fetchTicketFn(10, 0)
      const [criterias] = mockSearchProjectsApi.mock.calls[0]
      expect(criterias.quals[0]).toEqual(nameQual)
      expect(criterias.quals[1]).toMatchObject({ paramName: 'id', value: [5] })
      expect(wrapper.vm.$.setupState.searchCriteria.quals).toHaveLength(1)
    })
  })

  it('has listRef template ref', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state).toHaveProperty('listRef')
  })
})
