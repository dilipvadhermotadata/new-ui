/**
 * Test type: Component (view)
 * Covers: views/view.vue — detail view shell, props, delete handling
 *
 * Why not Integration: view.vue's only in-module collaborator is
 * components/detail.vue, which transitively pulls in the full detail tree
 * (sub-tabs, sidebar, scan-now, archive, multiple APIs and stores). A true
 * integration mount would be disproportionate to the value. This test stays
 * a Component test by design — see TEST_PLAN.md for the rationale.
 *
 * Prev/next navigation (and its next-page/previous-page shortcut) moved to the
 * shared detail-header-v2.vue with the New Detail UI port, so it is covered
 * there rather than here.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia, defineStore } from 'pinia'

vi.mock('@constants', () => ({
  default: {
    PATCH_COMPUTERS: 'patch_computers',
    AGENT: 'agent',
  },
}))

vi.mock('vue-router', () => ({
  useRoute: vi.fn(() => ({
    params: { configType: 'patch_computers', id: '42' },
  })),
  useRouter: vi.fn(() => ({
    back: vi.fn(),
    push: vi.fn(),
  })),
}))

const { getModuleRoute } = vi.hoisted(() => ({
  getModuleRoute: vi.fn(() => ({ name: 'computer', params: { configType: 'patch_computers' } })),
}))
vi.mock('@/state/modulesStore', () => {
  const useModulesStore = defineStore('modules', {
    actions: { getModuleRoute },
  })
  return { useModulesStore }
})

vi.mock('../../components/detail.vue', () => ({
  default: {
    name: 'DetailView',
    template: '<div class="detail-stub" />',
    props: ['moduleName', 'resourceId', 'configType', 'useTransition'],
    emits: ['delete'],
  },
}))

import ComputerView from '../view.vue'
import { useRouter } from 'vue-router'

describe('ComputerView (view.vue)', () => {
  let mockRouter

  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    mockRouter = { back: vi.fn(), push: vi.fn() }
    useRouter.mockReturnValue(mockRouter)
  })

  function createWrapper() {
    return shallowMount(ComputerView)
  }

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('sets moduleName from route params', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.moduleName).toBe('patch_computers')
  })

  it('passes route params through to the detail component', () => {
    const wrapper = createWrapper()
    const detail = wrapper.findComponent({ name: 'DetailView' })
    expect(detail.props('resourceId')).toBe('42')
    expect(detail.props('configType')).toBe('patch_computers')
    expect(detail.props('moduleName')).toBe('patch_computers')
  })

  it('handleDeleted pushes the list route for this configType', () => {
    const wrapper = createWrapper()
    wrapper.vm.handleDeleted()
    expect(getModuleRoute).toHaveBeenCalledWith('computer', '', {
      params: { configType: 'patch_computers' },
    })
    expect(mockRouter.push).toHaveBeenCalled()
  })

  it('moduleName falls back to PATCH_COMPUTERS when configType missing', async () => {
    const { useRoute } = await import('vue-router')
    useRoute.mockReturnValueOnce({ params: { id: '42' } })
    const wrapper = createWrapper()
    expect(wrapper.vm.moduleName).toBe('patch_computers')
  })
})
