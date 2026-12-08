import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const mockPush = vi.fn()
const mockReplace = vi.fn()
const mockBack = vi.fn()
let mockOnBeforeRouteLeave = vi.fn()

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
    name: 'purchase',
    fullPath: '/purchase',
  }),
  onBeforeRouteLeave: (fn) => {
    mockOnBeforeRouteLeave = fn
  },
}))

const mockDestroy = vi.fn()
vi.mock('@state/page', () => ({
  usePageStore: () => ({ destroy: mockDestroy }),
  usePageComputed: () => ({}),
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

const mockInitPurchaseModule = vi.fn().mockImplementation(() => new Promise(() => {}))
vi.mock('../../composables/useInitPurchaseModule', () => ({
  useInitPurchaseModule: () => mockInitPurchaseModule,
}))

vi.mock('@/constants', () => ({
  default: { PURCHASE: 'purchase' },
}))

vi.mock('@state/page/helpers', () => ({
  usePageComputed: () => ({}),
  usePageMethods: () => ({ fetchPage: vi.fn() }),
}))
vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    preferences: { value: {} },
    defaultListingColumns: { value: vi.fn(() => []) },
    attachmentPassword: { value: '' },
  }),
  usePreferenceMethods: () => ({
    fetchPreferences: vi.fn(),
    initPreference: vi.fn(),
    updateModulePreference: vi.fn().mockResolvedValue({}),
  }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n, opts) => ({ name: n ? `${m}.${n}` : m, ...(opts || {}) })),
    getRoute: vi.fn((n) => ({ name: n })),
    setCurrentModule: vi.fn(),
  }),
}))

import MainView from '../main.vue'

describe('Purchase Main View', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (options = {}) => {
    return shallowMount(MainView, {
      global: {
        stubs: {
          RouterView: { template: '<div class="router-view-stub" />', props: ['key'] },
        },
      },
      ...options,
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('calls initPurchaseModule on mount with PURCHASE constant', async () => {
    mountComponent()
    await vi.waitFor(() => {
      expect(mockInitPurchaseModule).toHaveBeenCalledWith('purchase')
    })
  })

  it('calls pageStore.destroy with purchase after route leave', async () => {
    mountComponent()
    vi.useFakeTimers()
    const next = vi.fn()
    mockOnBeforeRouteLeave({}, {}, next)
    expect(next).toHaveBeenCalled()
    vi.advanceTimersByTime(400)
    expect(mockDestroy).toHaveBeenCalledWith('purchase')
    vi.useRealTimers()
  })

  it('calls next() immediately during onBeforeRouteLeave', () => {
    mountComponent()
    const next = vi.fn()
    mockOnBeforeRouteLeave({}, {}, next)
    expect(next).toHaveBeenCalled()
  })
})
