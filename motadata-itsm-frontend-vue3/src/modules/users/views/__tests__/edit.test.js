import { vi, describe, it, expect, beforeEach } from 'vitest'

const { mockGetUserByIdApi, mockUpdateUserApi, mockGetModuleRoute } = vi.hoisted(() => ({
  mockGetUserByIdApi: vi.fn(() =>
    Promise.resolve({ id: 1, name: 'Test User', userType: 'technician' })
  ),
  mockUpdateUserApi: vi.fn(() => Promise.resolve({ id: 1 })),
  mockGetModuleRoute: vi.fn(() => ({ name: 'admin.users', params: {} })),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({
    // `filterType` is not a declared route param; the back link must not forward it.
    params: { userType: 'technician', id: '1', filterType: 'blocked' },
    query: {},
  }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: mockGetModuleRoute,
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: { value: { id: 2, isSuperAdmin: false, userType: 'technician' } },
  }),
  useAuthMethods: () => ({
    refreshUser: vi.fn(),
  }),
}))

vi.mock('@/state/preference/helpers', async () => {
  const { ref } = await import('vue')
  return {
    usePreferenceComputed: () => ({
      myAllowedModules: ref(['admin.user.view', 'admin.user.update']),
    }),
    usePreferenceMethods: () => ({
      fetchPreferences: vi.fn(),
    }),
  }
})

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    userLicenseType: { value: 'concurrent' },
  }),
}))

vi.mock('@/state/user-security-config/helpers', () => ({
  useUserSecurityConfigComputed: () => ({
    enabledMfa: { value: false },
  }),
}))

vi.mock('../../users-api', () => ({
  getUserByIdApi: mockGetUserByIdApi,
  updateUserApi: mockUpdateUserApi,
}))

vi.mock('@utils/object-difference', () => ({
  getChangedProperties: vi.fn((orig, updated) => updated),
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import Edit from '../edit.vue'

describe('Edit view', () => {
  let wrapper

  const createWrapper = () => {
    return shallowMount(Edit, {
      global: {
        stubs: {
          FlotoContentLoader: { template: '<div><slot /></div>' },
          FlotoFixedView: { template: '<div><slot /></div>' },
          FlotoScrollView: { template: '<div><slot /></div>' },
          FlotoPageHeader: { template: '<div><slot name="after-title" /></div>' },
          FlotoLink: { template: '<a><slot /></a>' },
          MRow: { template: '<div><slot /></div>' },
          MCol: { template: '<div><slot /></div>' },
          MButton: {
            template: '<button @click="$emit(\'click\')"><slot /></button>',
            emits: ['click'],
          },
          UserForm: {
            template: '<div />',
            methods: { submit: vi.fn() },
          },
        },
      },
    })
  }

  beforeEach(async () => {
    vi.clearAllMocks()
    mockGetUserByIdApi.mockResolvedValue({ id: 1, name: 'Test User', userType: 'technician' })
    mockUpdateUserApi.mockResolvedValue({ id: 1 })
    wrapper = createWrapper()
    await flushPromises()
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('links back to the list by user type only, so the list restores its own saved filter', () => {
    const listLinks = mockGetModuleRoute.mock.calls.filter(
      ([m, name]) => m === 'users' && name === ''
    )
    expect(listLinks.length).toBeGreaterThan(0)
    listLinks.forEach(([, , options]) => {
      expect(options).toEqual({ params: { userType: 'technician' } })
    })
  })

  it('fetches user data on mount via the id-scoped endpoint', () => {
    expect(mockGetUserByIdApi).toHaveBeenCalledWith('technician', '1')
  })

  it('sets defaultUser after fetch', () => {
    expect(wrapper.vm.defaultUser.id).toBe(1)
    expect(wrapper.vm.defaultUser.name).toBe('Test User')
  })

  it('sets loading to false after fetch', () => {
    expect(wrapper.vm.loading).toBe(false)
  })

  it('initializes processing as false', () => {
    expect(wrapper.vm.processing).toBe(false)
  })

  it('excluded contains verified and password fields', () => {
    expect(wrapper.vm.excluded).toContain('verified')
    expect(wrapper.vm.excluded).toContain('password')
    expect(wrapper.vm.excluded).toContain('confrimPassword')
  })

  it('myAllowedModules includes update permission', () => {
    expect(wrapper.vm.myAllowedModules.indexOf('admin.user.update') >= 0).toBe(true)
  })

  it('handleSubmit calls updateUserApi', async () => {
    await wrapper.vm.handleSubmit({ id: 1, name: 'Updated User', userType: 'technician' })
    expect(mockUpdateUserApi).toHaveBeenCalled()
  })

  it('handleSubmit sets processing to true then false', async () => {
    let resolvePromise
    mockUpdateUserApi.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePromise = resolve
        })
    )
    const promise = wrapper.vm.handleSubmit({ id: 1, name: 'Test' })
    expect(wrapper.vm.processing).toBe(true)
    resolvePromise({ id: 1 })
    await promise
    expect(wrapper.vm.processing).toBe(false)
  })
})
