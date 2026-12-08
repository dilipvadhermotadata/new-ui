import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

// ── Hoisted mock state ──────────────────────────────────────────────────────

const mockRouter = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  resolve: vi.fn(() => ({ href: '/' })),
}))

const mockRoute = vi.hoisted(() => ({
  query: {},
  params: {},
  meta: {},
  name: 'my-team',
  path: '/my-team',
  fullPath: '/my-team',
}))

const mockOnBeforeRouteLeave = vi.hoisted(() => vi.fn())

const mockRefreshUser = vi.hoisted(() => vi.fn())

const mockGetTeamUsersApi = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [], total: 0 }))

const mockFormStoreFetch = vi.hoisted(() => vi.fn().mockResolvedValue({}))

const mockUser = vi.hoisted(() => ({
  value: {
    id: 100,
    superAdminRole: false,
    allowDelegateApprovalTeam: false,
  },
}))

const mockMyAllowedModules = vi.hoisted(() => ({
  value: ['admin.users'],
}))

// ── Module mocks ────────────────────────────────────────────────────────────

vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  useRoute: () => mockRoute,
  RouterLink: { template: '<a><slot /></a>' },
  RouterView: { name: 'RouterView', template: '<div class="router-view" />' },
  onBeforeRouteLeave: mockOnBeforeRouteLeave,
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: mockUser,
    isPortalLogin: { value: false },
  }),
  useAuthMethods: () => ({
    refreshUser: mockRefreshUser,
  }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: mockMyAllowedModules,
  }),
}))

vi.mock('@state/form/formStore', () => ({
  useFormStore: () => ({
    fetch: mockFormStoreFetch,
  }),
}))

vi.mock('@/constants', () => ({
  default: {
    MY_TEAM: 'my_team',
    USER: 'user',
  },
}))

vi.mock('../../my-team-api.js', () => ({
  getTeamUsersApi: (...args) => mockGetTeamUsersApi(...args),
}))

vi.mock('../../components/delegate-approval-drawer.vue', () => ({
  default: {
    name: 'DelegateApprovalDrawer',
    props: ['item'],
    template: '<div class="delegate-approval-drawer"><slot name="trigger" /></div>',
  },
}))

vi.mock('@components/search/sources', () => ({
  myTeamExcludeSearchParams: ['excludedParam1'],
}))

vi.mock('@modules/calendar/components/mark-leave-drawer.vue', () => ({
  default: {
    name: 'MarkLeaveDrawer',
    props: ['technicianIsDisabled', 'markLeaveDrawerInfo'],
    emits: ['cancel', 'refresh'],
    template: '<div class="mark-leave-drawer" />',
  },
}))

vi.mock('lodash/cloneDeep', () => ({
  default: (v) => JSON.parse(JSON.stringify(v)),
}))

// ── Imports (after mocks) ───────────────────────────────────────────────────

import MainView from '../main.vue'

// ── Tests for main.vue ──────────────────────────────────────────────────────

describe('MyTeamModule (main.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountMain = (opts = {}) =>
    shallowMount(MainView, {
      global: {
        stubs: {
          RouterView: { name: 'RouterView', template: '<div class="router-view" />' },
        },
      },
      ...opts,
    })

  it('renders FlotoModule wrapper', () => {
    const wrapper = mountMain()
    expect(wrapper.findComponent({ name: 'FlotoModule' }).exists()).toBe(true)
  })

  it('renders RouterView inside FlotoModule', () => {
    const wrapper = mountMain()
    expect(wrapper.find('.router-view').exists()).toBe(true)
  })

  it('registers onBeforeRouteLeave that calls refreshUser', () => {
    mountMain()
    expect(mockOnBeforeRouteLeave).toHaveBeenCalledTimes(1)

    // Execute the guard callback
    const guardFn = mockOnBeforeRouteLeave.mock.calls[0][0]
    const next = vi.fn()
    guardFn({}, {}, next)
    expect(mockRefreshUser).toHaveBeenCalledTimes(1)
    expect(next).toHaveBeenCalledTimes(1)
  })
})
