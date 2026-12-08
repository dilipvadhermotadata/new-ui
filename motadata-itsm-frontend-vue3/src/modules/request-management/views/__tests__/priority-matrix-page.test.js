import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const { mockApiGet, mockApiPatch } = vi.hoisted(() => ({
  mockApiGet: vi.fn(),
  mockApiPatch: vi.fn(),
}))

vi.mock('@api', () => ({
  default: {
    get: mockApiGet,
    patch: mockApiPatch,
  },
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@/state/urgency/api', () => ({
  getUrgenciesApi: vi.fn().mockResolvedValue([{ id: 1, name: 'High' }]),
}))

vi.mock('@/state/impact/api', () => ({
  getImpactsApi: vi.fn().mockResolvedValue([{ id: 1, name: 'High' }]),
}))

vi.mock('@/state/priority/helpers', () => ({
  usePriorityMethods: vi.fn(() => ({ fetchPriorities: vi.fn().mockResolvedValue([]) })),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceMethods: vi.fn(() => ({ fetchTenantPreferences: vi.fn() })),
}))

vi.mock('@data/it-infrastructure', () => ({
  transformPreferences: vi.fn((res, keys) => {
    const result = {}
    keys.forEach((k) => (result[k] = { propertyKey: k, value: false }))
    return result
  }),
  transformPreferencesForServer: vi.fn((p) => ({ ...p, _server: true })),
}))

vi.mock('../../request-management-api', () => ({
  getPriorityMatrixsApi: vi.fn().mockResolvedValue([]),
  updatePriorityMatrixApi: vi.fn().mockResolvedValue({ id: 1, priorityId: 3 }),
}))

import PriorityMatrixPage from '../priority-matrix-page.vue'
import { getPriorityMatrixsApi, updatePriorityMatrixApi } from '../../request-management-api'
import { getUrgenciesApi } from '@/state/urgency/api'
import { getImpactsApi } from '@/state/impact/api'

describe('views/priority-matrix-page.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockApiGet.mockResolvedValue({})
    mockApiPatch.mockResolvedValue({})
    getPriorityMatrixsApi.mockResolvedValue([])
    getUrgenciesApi.mockResolvedValue([{ id: 1, name: 'High' }])
    getImpactsApi.mockResolvedValue([{ id: 1, name: 'High' }])
  })

  const mountComponent = () =>
    shallowMount(PriorityMatrixPage, {
      global: {
        stubs: { AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' } },
      },
    })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('fetches urgencies on mount', async () => {
    mountComponent()
    await flushPromises()
    expect(getUrgenciesApi).toHaveBeenCalled()
  })

  it('fetches impacts on mount', async () => {
    mountComponent()
    await flushPromises()
    expect(getImpactsApi).toHaveBeenCalled()
  })

  it('fetches priority matrix on mount', async () => {
    mountComponent()
    await flushPromises()
    expect(getPriorityMatrixsApi).toHaveBeenCalled()
  })

  it('fetches tenant preferences on mount via GET /tenantpreference', async () => {
    mountComponent()
    await flushPromises()
    expect(mockApiGet).toHaveBeenCalledWith('/tenantpreference')
  })

  it('currentMatrixItem returns matching item by impactId and urgencyId', async () => {
    getPriorityMatrixsApi.mockResolvedValueOnce([
      { id: 10, impactId: 2, urgencyId: 3, priorityId: 1 },
    ])
    const wrapper = mountComponent()
    await flushPromises()
    const item = wrapper.vm.$.setupState.currentMatrixItem(2, 3)
    expect(item.id).toBe(10)
  })

  it('currentMatrixItem returns empty object when no match found', async () => {
    getPriorityMatrixsApi.mockResolvedValueOnce([])
    const wrapper = mountComponent()
    await flushPromises()
    const item = wrapper.vm.$.setupState.currentMatrixItem(99, 99)
    expect(item).toEqual({})
  })

  it('handleChange calls updatePriorityMatrixApi with change and id', async () => {
    updatePriorityMatrixApi.mockResolvedValueOnce({ id: 5, priorityId: 2 })
    const wrapper = mountComponent()
    await flushPromises()
    wrapper.vm.$.setupState.handleChange({ priorityId: 2 }, 5)
    expect(updatePriorityMatrixApi).toHaveBeenCalledWith({ priorityId: 2 }, 5)
  })

  it('updatePreference PATCHes /tenantpreference', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    wrapper.vm.$.setupState.updatePreference(
      { propertyKey: 'EnablePriorityMatrix', value: false },
      true
    )
    expect(mockApiPatch).toHaveBeenCalledWith(
      '/tenantpreference',
      expect.any(Object),
      expect.any(Object)
    )
  })
})
