import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    accessToken: { value: 'test-token' },
  }),
}))

vi.mock('@/utils/date', () => ({
  formatDateTime: vi.fn((v) => v || '---'),
}))

vi.mock('lodash/uniq', () => ({
  default: (v) => [...new Set(v)],
}))

vi.mock('@/modules/asset/asset-api', () => ({
  getRDPRecordingApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteRDPRecordingApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/components/paginated-crud.vue', () => ({
  default: {
    name: 'PaginatedCrud',
    template: '<div><slot /><slot name="add-controls" /><slot name="form" /></div>',
    methods: { refreshCurrentPage: vi.fn() },
  },
}))

import RDPRecordingTab from '../../components/rdp-recording-tab.vue'

describe('RDPRecordingTab', () => {
  const defaultProps = {
    resource: { id: 1, name: 'TestAsset' },
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(RDPRecordingTab, {
      props: { ...defaultProps, ...overrides },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$options.name).toBe('RDPRecordingTab')
  })

  it('renders PaginatedCrud', () => {
    const wrapper = wrap()
    const crud = wrapper.findComponent({ name: 'PaginatedCrud' })
    expect(crud.exists()).toBe(true)
  })

  it('accepts resource prop', () => {
    const wrapper = wrap()
    expect(wrapper.props('resource').name).toBe('TestAsset')
  })

  it('has table columns defined', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.tableColumns.length).toBeGreaterThan(0)
  })

  it('exposes refresh method', () => {
    const wrapper = wrap()
    expect(typeof wrapper.vm.refresh).toBe('function')
  })

  it('exposes stickActionFor method', () => {
    const wrapper = wrap()
    expect(typeof wrapper.vm.stickActionFor).toBe('function')
  })

  it('exposes unStickActionFor method', () => {
    const wrapper = wrap()
    expect(typeof wrapper.vm.unStickActionFor).toBe('function')
  })

  // ── Function coverage tests ──

  it('fetcRecordingFn calls fetchFn prop when provided', async () => {
    const fetchFn = vi.fn().mockResolvedValue({ items: [], total: 0 })
    const wrapper = wrap({ fetchFn })
    const state = wrapper.vm.$.setupState
    await state.fetcRecordingFn()
    expect(fetchFn).toHaveBeenCalled()
  })

  it('fetcRecordingFn calls getRDPRecordingApi when no fetchFn prop', async () => {
    const { getRDPRecordingApi } = await import('@/modules/asset/asset-api')
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    await state.fetcRecordingFn()
    expect(getRDPRecordingApi).toHaveBeenCalledWith('TestAsset')
  })

  it('deleteRecordingFn calls deleteRDPRecordingApi', async () => {
    const { deleteRDPRecordingApi } = await import('@/modules/asset/asset-api')
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const item = { id: 1, fileName: 'test.m4v' }
    await state.deleteRecordingFn(item)
    expect(deleteRDPRecordingApi).toHaveBeenCalledWith(item)
  })

  it('stickActionFor adds item id to actionSticked', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.stickActionFor({ id: 5 })
    expect(state.actionSticked).toContain(5)
  })

  it('unStickActionFor removes item id from actionSticked', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.actionSticked = [3, 5, 7]
    state.unStickActionFor({ id: 5 })
    expect(state.actionSticked).toEqual([3, 7])
  })

  it('refresh calls list.refreshCurrentPage when list ref exists', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const mockRefresh = vi.fn()
    state.list = { refreshCurrentPage: mockRefresh }
    state.refresh()
    expect(mockRefresh).toHaveBeenCalled()
  })
})
