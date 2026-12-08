import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockGetRemoteOfficesApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('@modules/patch-management/api/remote-office-api', () => ({
  getRemoteOfficesApi: (...args) => mockGetRemoteOfficesApi(...args),
}))

vi.mock('@constants', () => ({
  default: {
    PATCH: 'patch',
  },
}))

import RemoteOfficeList from '../remote-office-list.vue'

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: ['asTable', 'scrollable', 'fetchFn', 'deleteFn', 'columns', 'selectable'],
  template: '<div><slot :items="[]" /></div>',
  methods: { refresh() {} },
}

const mountComp = (props = {}) =>
  mount(RemoteOfficeList, {
    props: { ...props },
    global: {
      stubs: {
        FlotoCrudContainer: FlotoCrudContainerStub,
      },
    },
  })

describe('RemoteOfficeList', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mountComp()
    expect(wrapper.props('hasActions')).toBe(false)
    expect(wrapper.props('scrollable')).toBe(false)
    expect(wrapper.props('selectable')).toBe(false)
    expect(wrapper.props('hiddenColumns')).toEqual(['testStatus', 'downloadStatus'])
    expect(wrapper.props('hoverableActions')).toBe(false)
  })

  it('tableColumns includes core columns', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('communicationType')
    expect(keys).toContain('host')
    expect(keys).toContain('port')
    expect(keys).toContain('computerIds')
  })

  // Bug 43057: this table is the twin of patch-management's remote-office list
  // and renders the same computerIds column — both must say Endpoint.
  it('labels the computerIds column with managed_endpoint', () => {
    const wrapper = mountComp()
    const column = wrapper.vm.$.setupState.tableColumns.find((c) => c.key === 'computerIds')
    expect(column.name).toBe('managed_endpoint')
    expect(column.name).not.toBe('managed_computer')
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

  it('fetchTicketFn calls getRemoteOfficesApi when no custom fetchFn', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    expect(mockGetRemoteOfficesApi).toHaveBeenCalledWith({}, 10, 0)
  })

  it('fetchTicketFn passes excludedIds when set', async () => {
    const wrapper = mountComp({ excludedIds: [1, 2] })
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    expect(mockGetRemoteOfficesApi).toHaveBeenCalledWith(
      expect.objectContaining({ excludedIds: [1, 2] }),
      10,
      0
    )
  })

  it('fetchTicketFn passes ids when set', async () => {
    const wrapper = mountComp({ ids: [3, 4] })
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    expect(mockGetRemoteOfficesApi).toHaveBeenCalledWith(
      expect.objectContaining({ ids: [3, 4] }),
      10,
      0
    )
  })

  it('fetchTicketFn calls custom fetchFn when provided', async () => {
    const customFn = vi.fn().mockResolvedValue({ items: [], total: 0 })
    const wrapper = mountComp({ fetchFn: customFn })
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn(10, 0)
    expect(customFn).toHaveBeenCalledWith({}, 10, 0)
    expect(mockGetRemoteOfficesApi).not.toHaveBeenCalled()
  })

  it('deleteComputerFn calls custom deleteFn when provided', async () => {
    const deleteFn = vi.fn().mockResolvedValue({})
    const wrapper = mountComp({ deleteFn })
    const state = wrapper.vm.$.setupState
    await state.deleteComputerFn({ id: 1 })
    expect(deleteFn).toHaveBeenCalledWith({ id: 1 })
  })

  it('deleteComputerFn resolves empty when no deleteFn', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const result = await state.deleteComputerFn({ id: 1 })
    expect(result).toEqual({})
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
