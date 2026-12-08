import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockGetResponseTemplatesApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('@modules/response-template/response-template-api', () => ({
  getResponseTemplatesApi: (...args) => mockGetResponseTemplatesApi(...args),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => v),
}))

import ResponseTemplateList from '../response-template-list.vue'

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: ['asTable', 'fetchFn', 'columns', 'selectable', 'maxAllowedSelection'],
  template: '<div><slot name="add-controls" :refreshList="() => {}" /><slot name="form" /><slot :items="[]" /></div>',
  methods: { refresh() {} },
}

const mountComp = (props = {}) =>
  mount(ResponseTemplateList, {
    props: { ...props },
    global: {
      stubs: {
        FlotoCrudContainer: FlotoCrudContainerStub,
      },
    },
  })

describe('ResponseTemplateList', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('tableColumns includes name, createdBy, updatedBy', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('createdBy')
    expect(keys).toContain('updatedBy')
  })

  it('tableColumns has exactly 3 columns', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.tableColumns).toHaveLength(3)
  })

  it('getResponseTemplates calls API with search term and enabled flag', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.searchTerm = 'hello'
    await state.getResponseTemplates(10, 0)
    expect(mockGetResponseTemplatesApi).toHaveBeenCalledWith(
      { name: 'hello', enabled: true },
      10,
      0
    )
  })

  it('getResponseTemplates sends empty string by default', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.getResponseTemplates(20, 5)
    expect(mockGetResponseTemplatesApi).toHaveBeenCalledWith(
      { name: '', enabled: true },
      20,
      5
    )
  })

  it('exposes refresh method', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.refresh).toBe('function')
  })

  it('searchTerm defaults to empty string', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.searchTerm).toBe('')
  })
})
