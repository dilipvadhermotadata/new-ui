import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const mockGetDepartmentsApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('@/state/department/api', () => ({
  getDepartmentsApi: (...args) => mockGetDepartmentsApi(...args),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((...args) => ({ args })),
}))

import DepartmentList from '../department-list.vue'

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: ['asTable', 'fetchFn', 'columns', 'selectable'],
  template: '<div><slot name="form" /><slot :items="[]" /></div>',
  methods: { refresh() {} },
}

const mountComp = (props = {}) =>
  mount(DepartmentList, {
    props: { ...props },
    global: {
      stubs: {
        FlotoCrudContainer: FlotoCrudContainerStub,
      },
    },
  })

describe('DepartmentList', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mountComp()
    expect(wrapper.props('selectable')).toBe(false)
    expect(wrapper.props('excludeItemsById')).toEqual([])
    expect(wrapper.props('hiddenColumns')).toEqual(['contactNo'])
  })

  it('tableColumns contains name and description', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toEqual(['name', 'description'])
  })

  it('fetchDepartmentFn calls getDepartmentsApi when no custom fetchFn', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.fetchDepartmentFn(10, 0)
    expect(mockGetDepartmentsApi).toHaveBeenCalledWith({ quals: [] })
  })

  it('fetchDepartmentFn calls custom fetchFn when provided', async () => {
    const customFn = vi.fn().mockResolvedValue({ items: [], total: 0 })
    const wrapper = mountComp({ fetchFn: customFn })
    const state = wrapper.vm.$.setupState
    await state.fetchDepartmentFn(10, 0)
    expect(customFn).toHaveBeenCalledWith(10, 0)
    expect(mockGetDepartmentsApi).not.toHaveBeenCalled()
  })

  it('fetchDepartmentFn builds exclusion quals when excludeItemsById set', async () => {
    const wrapper = mountComp({ excludeItemsById: [5, 6] })
    const state = wrapper.vm.$.setupState
    await state.fetchDepartmentFn(10, 0)
    const callArgs = mockGetDepartmentsApi.mock.calls[0]
    expect(callArgs[0].quals.length).toBe(1)
  })

  it('exposes refresh method', () => {
    const wrapper = mountComp()
    expect(typeof wrapper.vm.$.exposed.refresh).toBe('function')
  })
})
