import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { id: '1', userType: 'technician' }, query: {} }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn(() => ({ name: 'admin.users', params: {} })),
  }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    tenantPrefrences: { value: { showPassword: false } },
  }),
}))

vi.mock('@/state/user-security-config/helpers', () => ({
  useUserSecurityConfigComputed: () => ({
    enabledMfa: { value: false },
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: { value: { id: 1, isSuperAdmin: false, userType: 'technician' } },
  }),
}))

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    userFields: (...args) => userFieldsMock(...args),
    userLoading: { value: false },
  }),
}))

vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: () => ({
    enableMsp: { value: false },
  }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: [] },
    hasProjectRequesterLicense: { value: false },
  }),
}))

vi.mock('@data/user', () => ({
  buildAvatar: vi.fn(() => 'avatar-data'),
}))

vi.mock('@modules/organization/company-api', () => ({
  autoDetectCompanyApi: vi.fn(() => Promise.resolve({ companyId: null })),
}))

vi.mock('../../users-api', () => ({
  userMfaReserApi: vi.fn(() => Promise.resolve()),
}))

vi.mock('@src/validations', () => ({
  emailRegEx: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
}))

vi.mock('@modules/service-catalog/utils/requester-field-data', () => ({
  passwordConfirmPasswordSystemFiled: vi.fn(() => []),
}))

vi.mock('@constants', () => ({
  default: { TECHNICIAN: 'technician', REQUESTER: 'requester', ASSET: 'asset', CMDB: 'cmdb' },
}))

const { getRolesApiMock, userFieldsMock } = vi.hoisted(() => ({
  getRolesApiMock: vi.fn(),
  userFieldsMock: vi.fn(),
}))
vi.mock('@/modules/roles/roles-api', () => ({
  getRolesApi: getRolesApiMock,
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import UserForm from '../user-form.vue'

describe('UserForm', () => {
  let wrapper

  const createWrapper = (props = {}) => {
    return shallowMount(UserForm, {
      props: {
        defaultValue: { id: 1, name: 'Test User', userType: 'technician' },
        type: 'technician',
        ...props,
      },
      global: {
        stubs: {
          FlotoContentLoader: { template: '<div><slot /></div>' },
          FlotoForm: {
            template: '<div><slot /><slot name="submit" /></div>',
            methods: { submit: vi.fn(), validate: () => Promise.resolve() },
          },
          FlotoConfirmModal: { template: '<div><slot name="icon" /><slot name="message" /></div>' },
          MRow: { template: '<div><slot /></div>' },
          MCol: { template: '<div><slot /></div>' },
          MDivider: { template: '<hr />' },
          MIcon: { template: '<span />' },
          ImageSelector: {
            template: '<div />',
            methods: { getFile: () => Promise.resolve(null) },
          },
          FormConsumer: { name: 'FormConsumer', template: '<div />' },
        },
      },
    })
  }

  beforeEach(() => {
    getRolesApiMock.mockReset()
    getRolesApiMock.mockResolvedValue({ items: [] })
    userFieldsMock.mockReset()
    userFieldsMock.mockReturnValue([])
    wrapper = createWrapper()
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes formData from defaultValue', () => {
    expect(wrapper.vm.formData.id).toBe(1)
    expect(wrapper.vm.formData.name).toBe('Test User')
  })

  it('updates formData when defaultValue prop changes', async () => {
    await wrapper.setProps({ defaultValue: { id: 2, name: 'New User', userType: 'technician' } })
    expect(wrapper.vm.formData.id).toBe(2)
    expect(wrapper.vm.formData.name).toBe('New User')
  })

  it('handleChange merges changes into formData', () => {
    wrapper.vm.handleChange({ email: 'test@test.com' })
    expect(wrapper.vm.formData.email).toBe('test@test.com')
  })

  describe('customFields computed', () => {
    it('returns an array', () => {
      expect(Array.isArray(wrapper.vm.customFields)).toBe(true)
    })

    it('handles requester type excludes', () => {
      wrapper = createWrapper({ type: 'requester', defaultValue: { id: 1, userType: 'requester' } })
      expect(Array.isArray(wrapper.vm.customFields)).toBe(true)
    })

    // Typing replaces formData; rebuilding the fields each keystroke made the form lag.
    it('is not rebuilt when an unrelated field changes', () => {
      const before = wrapper.vm.customFields
      wrapper.vm.handleChange({ name: 'typed' })
      expect(wrapper.vm.customFields).toBe(before)
    })
  })

  describe('dashboardReportViewerRole computed', () => {
    it('returns false when no roles', () => {
      wrapper = createWrapper({
        defaultValue: { id: 1, roles: [], userType: 'technician' },
      })
      expect(wrapper.vm.dashboardReportViewerRole).toBe(false)
    })
  })

  describe('onMounted role loading', () => {
    const mountWithRoles = async (items) => {
      getRolesApiMock.mockResolvedValue({ items })
      const w = createWrapper()
      // flush the async onMounted (getRolesApi resolution + assignment)
      await flushPromises()
      return w
    }

    it('derives dashboardViewerRoleId from the Dashboard Viewer role', async () => {
      const w = await mountWithRoles([
        { id: 55, roleType: 'custom', name: 'Dashboard Viewer' },
        { id: 1, roleType: 'custom', name: 'Other' },
      ])
      expect(w.vm.$.setupState.dashboardViewerRoleId).toBe(55)
    })

    it('derives reportViewerRoleId from the Report Viewer role', async () => {
      const w = await mountWithRoles([
        { id: 66, roleType: 'custom', name: 'Report Viewer' },
        { id: 1, roleType: 'custom', name: 'Other' },
      ])
      expect(w.vm.$.setupState.reportViewerRoleId).toBe(66)
    })

    it('calls getRolesApi on mount', async () => {
      await mountWithRoles([])
      expect(getRolesApiMock).toHaveBeenCalled()
    })
  })

  // Super admins and CXOs see everything through their role: the scope field is disabled and
  // none of it reaches the server.
  describe('access scopes for a role that sees everything', () => {
    const roles = [
      { id: 9, roleType: 'super_admin', name: 'Super Admin' },
      { id: 55, roleType: 'custom', name: 'Dashboard Viewer' },
      { id: 66, roleType: 'custom', name: 'Report Viewer' },
      { id: 3, roleType: 'custom', name: 'Technician' },
    ]
    const mountWith = async (userRoles) => {
      getRolesApiMock.mockResolvedValue({ items: roles })
      userFieldsMock.mockReturnValue([{ id: 7, inputType: 'access_scopes' }])
      const w = createWrapper({
        defaultValue: { id: 1, userType: 'technician', roles: userRoles, accessScopes: [4] },
      })
      await flushPromises()
      return w
    }
    const scopeFieldDisabled = (w) =>
      w.findComponent({ name: 'FormConsumer' }).vm.$attrs.access_scopes_disabled
    const submitted = async (w) => {
      w.vm.handleSubmit()
      await flushPromises()
      return w.emitted('submit').at(-1)[0]
    }

    // The field then shows only what the groups give (the picker adds those itself).
    it('disables the field, clears its direct scopes and sends none for a super admin', async () => {
      const w = await mountWith([9, 3])
      expect(scopeFieldDisabled(w)).toBe(true)
      expect(w.vm.formData.accessScopes).toEqual([])
      expect(await submitted(w)).not.toHaveProperty('accessScopes')
    })

    it('does the same for a CXO (Dashboard Viewer + Report Viewer)', async () => {
      const w = await mountWith([55, 66])
      expect(scopeFieldDisabled(w)).toBe(true)
      expect(w.vm.formData.accessScopes).toEqual([])
      expect(await submitted(w)).not.toHaveProperty('accessScopes')
    })

    // e.g. the default scope the picker selects on create, or a change from the field
    it('clears a direct scope that arrives later too', async () => {
      const w = await mountWith([9])
      w.vm.handleChange({ accessScopes: [7] })
      await flushPromises()
      expect(w.vm.formData.accessScopes).toEqual([])
    })

    it('clears and disables the field once the role changes to super admin', async () => {
      const w = await mountWith([3])
      expect(scopeFieldDisabled(w)).toBe(false)

      w.vm.handleChange({ roles: [9] })
      await flushPromises()
      expect(scopeFieldDisabled(w)).toBe(true)
      expect(w.vm.formData.accessScopes).toEqual([])
      expect(await submitted(w)).not.toHaveProperty('accessScopes')
    })

    it('enables the field and sends scopes again once the role is taken off', async () => {
      const w = await mountWith([9])
      w.vm.handleChange({ roles: [3], accessScopes: [8] })
      await flushPromises()

      expect(scopeFieldDisabled(w)).toBe(false)
      expect((await submitted(w)).accessScopes).toEqual([8])
    })

    it('clears the scopes of a reloaded super admin', async () => {
      const w = await mountWith([9])
      await w.setProps({
        defaultValue: { id: 1, userType: 'technician', roles: [9], accessScopes: [4, 5] },
      })
      await flushPromises()
      expect(w.vm.formData.accessScopes).toEqual([])
    })

    it('keeps the field and its scopes for any other role', async () => {
      const w = await mountWith([3])
      expect(scopeFieldDisabled(w)).toBe(false)
      expect(w.vm.formData.accessScopes).toEqual([4])
      expect((await submitted(w)).accessScopes).toEqual([4])
    })
  })

  it('resetTwoFactor shows modal', () => {
    wrapper.vm.resetTwoFactor()
    expect(wrapper.vm.showModal).toBe(true)
  })

  it('loading computed reflects userLoading', () => {
    expect(wrapper.vm.loading).toBe(false)
  })

  it('exposes generateProfilePic and submit methods', () => {
    expect(typeof wrapper.vm.generateProfilePic).toBe('function')
    expect(typeof wrapper.vm.submit).toBe('function')
  })
})
