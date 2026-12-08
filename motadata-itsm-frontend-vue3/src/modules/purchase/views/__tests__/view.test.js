import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const mockPush = vi.fn()
const mockReplace = vi.fn()
const mockBack = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: mockBack,
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({
    params: { id: '5' },
    query: {},
    meta: {},
    name: 'purchase.view',
    fullPath: '/purchase/5',
  }),
  onBeforeRouteLeave: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/composables/useConstants', () => ({
  useConstants: () => ({
    PURCHASE: 'purchase',
    REQUEST: 'request',
    CHANGE: 'change',
    ASSET: 'asset',
    CMDB: 'cmdb',
    SERVICE_CATALOG: 'service_catalog',
  }),
}))

const mockGetModuleRoute = vi.fn((m, n, opts) => ({ name: n ? `${m}.${n}` : m, ...(opts || {}) }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: mockGetModuleRoute,
    getRoute: vi.fn((n) => ({ name: n })),
    setCurrentModule: vi.fn(),
  }),
}))

vi.mock('@state/page', () => ({
  usePageStore: () => ({ destroy: vi.fn() }),
  usePageComputed: () => ({}),
}))
vi.mock('@/state/page', () => ({
  usePageStore: () => ({ destroy: vi.fn() }),
  usePageComputed: () => ({}),
}))

vi.mock('@/utils/emitter', () => ({
  default: {
    on: vi.fn(),
    off: vi.fn(),
    emit: vi.fn(),
  },
}))

vi.mock('../../components/detail.vue', () => ({
  default: { name: 'DetailView', template: '<div><slot name="action-before" /></div>' },
}))

vi.mock('@/constants', () => ({
  default: { PURCHASE: 'purchase' },
}))

import ViewPage from '../../views/view.vue'
import Bus from '@/utils/emitter'

describe('Purchase View Page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (options = {}) => {
    return shallowMount(ViewPage, {
      ...options,
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  // Prev/next and their next-page/previous-page shortcuts moved into
  // detail-header-v2.vue with the New Detail UI shell; a listener here too
  // would navigate twice per keypress.
  it('does not register page-navigation bus events', () => {
    mountComponent()
    expect(Bus.on).not.toHaveBeenCalledWith('next-page', expect.any(Function))
    expect(Bus.on).not.toHaveBeenCalledWith('previous-page', expect.any(Function))
  })

  it('handleDeleted navigates to purchase list', () => {
    const wrapper = mountComponent()
    wrapper.vm.handleDeleted()
    expect(mockPush).toHaveBeenCalled()
    expect(mockGetModuleRoute).toHaveBeenCalledWith('purchase', undefined)
  })

  it('passes the route id through to the detail component', () => {
    const wrapper = mountComponent()
    expect(wrapper.findComponent({ name: 'DetailView' }).attributes('resource-id')).toBe('5')
  })
})
