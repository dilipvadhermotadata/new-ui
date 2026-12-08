import { vi, describe, it, expect, beforeEach } from 'vitest'

const { mockCreateUserApi, mockGetModuleRoute } = vi.hoisted(() => ({
  mockCreateUserApi: vi.fn(() => Promise.resolve({ id: 1 })),
  mockGetModuleRoute: vi.fn((mod, name, opts) => ({
    name: `admin.${mod}.${name}`,
    params: opts?.params,
  })),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({
    // `filterType` is not a declared route param; the back link must not forward it.
    params: { userType: 'technician', filterType: 'blocked' },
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

vi.mock('@/state/organization/helpers', () => ({
  useOrganizationComputed: () => ({
    organization: {
      value: { dateTimeFormat: 'MM/DD/YYYY', dateFormat: 'MM/DD', timeFormat: 'HH:mm' },
    },
    defaultTimeZone: { value: 'UTC' },
  }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: { value: ['admin.user.create'] },
  }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    userLicenseType: { value: 'concurrent' },
  }),
}))

vi.mock('../../users-api', () => ({
  createUserApi: mockCreateUserApi,
}))

import { shallowMount } from '@vue/test-utils'
import Create from '../create.vue'

describe('Create view', () => {
  let wrapper

  const createWrapper = () => {
    return shallowMount(Create, {
      global: {
        stubs: {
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

  beforeEach(() => {
    vi.clearAllMocks()
    mockCreateUserApi.mockResolvedValue({ id: 1 })
    wrapper = createWrapper()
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

  it('initializes processing as false', () => {
    expect(wrapper.vm.processing).toBe(false)
  })

  it('defaultUser includes correct defaults', () => {
    const d = wrapper.vm.defaultUser
    expect(d.allowToLogin).toBe(true)
    expect(d.scope).toBeUndefined()
    expect(d.userType).toBe('technician')
    expect(d.vip).toBe(false)
    expect(d.verified).toBe(false)
  })

  it('defaultUser uses UTC timezone', () => {
    expect(wrapper.vm.defaultUser.timezone).toBe('UTC')
  })

  it('defaultUser sets concurrent_user licenseType', () => {
    expect(wrapper.vm.defaultUser.licenseType).toBe('concurrent_user')
  })

  it('handleSubmit calls createUserApi', async () => {
    await wrapper.vm.handleSubmit({ name: 'New User', email: 'user@test.com' })
    expect(mockCreateUserApi).toHaveBeenCalledWith('technician', {
      name: 'New User',
      email: 'user@test.com',
    })
  })

  it('handleSubmit sets processing to true then false', async () => {
    let resolvePromise
    mockCreateUserApi.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePromise = resolve
        })
    )
    const promise = wrapper.vm.handleSubmit({ name: 'Test' })
    expect(wrapper.vm.processing).toBe(true)
    resolvePromise({ id: 1 })
    await promise
    expect(wrapper.vm.processing).toBe(false)
  })
})
