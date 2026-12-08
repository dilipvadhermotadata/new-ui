import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// Hoisted mutable mocks
const mockRoute = vi.hoisted(() => ({
  params: { ticketType: 'request', id: '101' },
  query: {},
  meta: {},
  name: 'ticket-view',
  fullPath: '/t/request/101',
}))

// Mock vue-router
const mockPush = vi.fn()
const mockReplace = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: vi.fn(),
    currentRoute: { value: mockRoute },
  }),
  useRoute: () => mockRoute,
  onBeforeRouteLeave: vi.fn(),
  RouterView: { template: '<div />' },
}))

// Mock modulesStore
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((module, action, opts) => ({
      name: action ? `${module}-${action}` : module,
      params: opts?.params || {},
    })),
  }),
}))

// Mock imported components
vi.mock('../../components/detail.vue', () => ({
  default: {
    name: 'DetailView',
    template: '<div class="detail-stub" />',
    props: [
      'moduleName',
      'resourceId',
      'useTransition',
      'isPage',
      'sidebarWidth',
      'detailWidth',
      'backLink',
    ],
    emits: ['delete'],
  },
}))

vi.mock('@/components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: {
    name: 'FormRulesProvider',
    template: '<div><slot /></div>',
    props: ['moduleName'],
  },
}))

import ViewPage from '../../views/view.vue'
import DetailViewStub from '../../components/detail.vue'

describe('view.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.params = { ticketType: 'request', id: '101' }
  })

  const mountComponent = () => {
    return shallowMount(ViewPage, {
      global: {
        stubs: {
          FormRulesProvider: { template: '<div><slot /></div>' },
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('navigates to the ticket list, scoped to the current ticketType, when the detail view emits delete', () => {
    const wrapper = mountComponent()
    wrapper.findComponent(DetailViewStub).vm.$emit('delete')
    expect(mockPush).toHaveBeenCalledWith({
      name: 'ticket',
      params: { ticketType: 'request' },
    })
  })
})
