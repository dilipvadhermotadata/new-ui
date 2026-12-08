import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const mockPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: { id: '10' }, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: { id: '10' }, query: {}, meta: {}, name: 'contract.view' }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/constants', () => ({ default: { CONTRACT: 'contract' } }))

const mockGetModuleRoute = vi.fn((m, n, opts) => ({ name: n ? `${m}.${n}` : m, ...(opts || {}) }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: mockGetModuleRoute }),
}))

vi.mock('@/utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))

vi.mock('../../components/detail.vue', () => ({
  default: { name: 'DetailView', template: '<div />' },
}))

import ViewPage from '../../views/view.vue'
import Bus from '@/utils/emitter'

describe('views/view.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = () => shallowMount(ViewPage)

  it('renders without error', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  // Prev/next and their next-page/previous-page shortcuts moved into
  // detail-header-v2.vue with the New Detail UI shell; a listener here too
  // would navigate twice per keypress.
  it('does not register page-navigation bus events', () => {
    mountComponent()
    expect(Bus.on).not.toHaveBeenCalledWith('next-page', expect.any(Function))
    expect(Bus.on).not.toHaveBeenCalledWith('previous-page', expect.any(Function))
  })

  it('passes the route id through to the detail component as a page', () => {
    const detail = mountComponent().findComponent({ name: 'DetailView' })
    expect(detail.attributes('resource-id')).toBe('10')
    expect(detail.attributes('module-name')).toBe('contract')
  })

  it('handleDeleted navigates to the contract list rather than router.back', () => {
    mountComponent().vm.handleDeleted()
    expect(mockGetModuleRoute).toHaveBeenCalledWith('contract', undefined)
    expect(mockPush).toHaveBeenCalledWith({ name: 'contract' })
  })
})
