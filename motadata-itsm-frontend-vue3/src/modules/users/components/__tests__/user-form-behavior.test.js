import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const h = vi.hoisted(() => ({
  push: vi.fn(),
  userFields: vi.fn(),
  state: {
    showPassword: false,
    enableMsp: false,
    modules: [],
    projectReq: false,
  },
  getRoles: vi.fn(),
  autoDetect: vi.fn(),
  mfaReset: vi.fn(),
  buildAvatar: vi.fn(),
  getModuleRoute: vi.fn(),
}))

vi.mock('vue-router', () => ({ useRouter: () => ({ push: h.push }) }))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: h.getModuleRoute }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    tenantPrefrences: {
      get value() {
        return { showPassword: h.state.showPassword }
      },
    },
  }),
}))
vi.mock('@/state/user-security-config/helpers', () => ({
  useUserSecurityConfigComputed: () => ({ enabledMfa: { value: false } }),
}))
vi.mock('@/state/auth/helpers', () => ({ useAuthComputed: () => ({ user: { value: {} } }) }))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({ userFields: h.userFields, userLoading: { value: false } }),
}))
vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: () => ({
    enableMsp: {
      get value() {
        return h.state.enableMsp
      },
    },
  }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: {
      get value() {
        return h.state.modules
      },
    },
    hasProjectRequesterLicense: {
      get value() {
        return h.state.projectReq
      },
    },
  }),
}))
vi.mock('@data/user', () => ({ buildAvatar: h.buildAvatar }))
vi.mock('@modules/organization/company-api', () => ({ autoDetectCompanyApi: h.autoDetect }))
vi.mock('../../users-api', () => ({ userMfaReserApi: h.mfaReset }))
vi.mock('@/modules/roles/roles-api', () => ({ getRolesApi: h.getRoles }))
vi.mock('@src/validations', () => ({ emailRegEx: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ }))
vi.mock('@modules/service-catalog/utils/requester-field-data', () => ({
  passwordConfirmPasswordSystemFiled: () => [{ name: 'password' }, { name: 'confirm_password' }],
}))

import UserForm from '../user-form.vue'

const FormConsumer = {
  name: 'FormConsumer',
  props: ['modelValue', 'formFields', 'accessLevelDisabled', 'userType', 'verifiedDisabled'],
  emits: ['change', 'name-blur', 'mfa_enrolled_reset'],
  template: '<div />',
}
const ImageSelector = {
  name: 'ImageSelector',
  props: ['modelValue'],
  emits: ['remove'],
  methods: { getFile: () => h.getFile() },
  template: '<div />',
}
h.getFile = vi.fn()

const SUPER = { id: 1, roleType: 'super_admin', name: 'Super Admin' }
const DASH = { id: 2, roleType: 'custom', name: 'Dashboard Viewer' }
const REPORT = { id: 3, roleType: 'custom', name: 'Report Viewer' }

let wrappers = []
const mountForm = async (props = {}) => {
  const w = shallowMount(UserForm, {
    props: { type: 'technician', defaultValue: { id: 10, name: 'N' }, ...props },
    global: {
      stubs: {
        FlotoContentLoader: { template: '<div><slot /></div>' },
        FlotoForm: {
          template: '<form @submit.prevent="$emit(\'submit\')"><slot /></form>',
          emits: ['submit'],
          methods: {
            submit() {
              this.$emit('submit')
            },
          },
        },
        FlotoConfirmModal: {
          name: 'FlotoConfirmModal',
          props: ['open', 'processing'],
          emits: ['cancel', 'confirm'],
          template: '<div />',
        },
        FormConsumer,
        ImageSelector,
      },
    },
  })
  wrappers.push(w)
  await flushPromises()
  return w
}
const excludeArg = () => h.userFields.mock.calls.at(-1)[0].exclude
const consumer = (w) => w.findComponent({ name: 'FormConsumer' })

beforeEach(() => {
  vi.clearAllMocks()
  Object.assign(h.state, { showPassword: false, enableMsp: false, modules: [], projectReq: false })
  h.userFields.mockReturnValue([{ name: 'a' }, { name: 'b' }, { name: 'c' }, { name: 'd' }])
  h.getRoles.mockResolvedValue({ items: [SUPER, DASH, REPORT] })
  h.getFile.mockResolvedValue(null)
  h.buildAvatar.mockReturnValue('AVATAR')
  h.getModuleRoute.mockReturnValue({ name: 'users' })
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
})

describe('field exclusion by user type and gates', () => {
  it('technician: hides vip and company without MSP, keeps access scopes', async () => {
    await mountForm()
    const ex = excludeArg()
    expect(ex).toEqual(
      expect.arrayContaining([
        'profile_pic',
        'vip',
        'restrict_data_access_to_own_company',
        'company',
      ])
    )
    expect(ex).not.toContain('user_license_type')
    expect(ex).not.toContain('roles')
    expect(ex).not.toContain('access_scopes')
  })

  it('technician with MSP shows company fields', async () => {
    h.state.enableMsp = true
    await mountForm({ defaultValue: { id: 1 } })
    const ex = excludeArg()
    ;['restrict_data_access_to_own_company', 'company'].forEach((f) => expect(ex).not.toContain(f))
  })

  it.each([
    ['no project requester licence', false, true],
    ['project requester licence', true, false],
  ])('requester with %s', async (_n, licence, rolesHidden) => {
    h.state.projectReq = licence
    await mountForm({ type: 'requester', defaultValue: { id: 1 } })
    const ex = excludeArg()
    expect(ex.includes('roles')).toBe(rolesHidden)
    expect(ex).toEqual(
      expect.arrayContaining(['signature', 'support_level', 'access_scopes', 'user_license_type'])
    )
    expect(ex).not.toContain('vip')
  })

  it('merges caller exclusions', async () => {
    await mountForm({ excluded: ['phone'] })
    expect(excludeArg()).toContain('phone')
  })

  it('hides the licence type for dashboard/report-viewer-only users', async () => {
    const w = await mountForm({ defaultValue: { id: 1, roles: [2] } })
    expect(excludeArg()).toContain('user_license_type')
    expect(consumer(w).attributes('access_scopes_disabled')).toBe('true')
  })
})

describe('password field and requester role param', () => {
  it('inserts password fields after the third field when tenant shows password', async () => {
    h.state.showPassword = true
    const w = await mountForm()
    expect(
      consumer(w)
        .props('formFields')
        .map((f) => f.name)
    ).toEqual(['a', 'b', 'c', 'password', 'confirm_password', 'd'])
  })

  it('skips them when password is excluded by the caller', async () => {
    h.state.showPassword = true
    const w = await mountForm({ excluded: ['password'] })
    expect(consumer(w).props('formFields')).toHaveLength(4)
  })

  it('renders a hidden password trap only for new users', async () => {
    h.state.showPassword = true
    const fresh = await mountForm({ defaultValue: {} })
    expect(fresh.find('input[type=password]').exists()).toBe(true)
    const existing = await mountForm()
    expect(existing.find('input[type=password]').exists()).toBe(false)
  })

  it('renames the roles param for requesters', async () => {
    h.userFields.mockReturnValue([{ inputType: 'roles', paramName: 'roles' }, { inputType: 'x' }])
    const w = await mountForm({ type: 'requester', defaultValue: { id: 1 } })
    expect(consumer(w).props('formFields')[0].paramName).toBe('requesterRoles')
  })

  it('renders no form consumer when there are no fields', async () => {
    h.userFields.mockReturnValue([])
    const w = await mountForm()
    expect(consumer(w).exists()).toBe(false)
  })
})

describe('role-driven access scopes', () => {
  it.each([
    ['super admin', [1], true],
    ['dashboard viewer alone', [2], true],
    ['dashboard + report viewer', [2, 3], true],
    ['dashboard viewer plus another role', [2, 99], false],
    ['one report viewer and a custom role', [3, 99], false],
    ['three roles', [2, 3, 99], false],
  ])('%s', async (_n, roles, locked) => {
    const w = await mountForm({ defaultValue: { id: 5, roles, accessScopes: [7] } })
    await flushPromises()
    await w.setProps({ defaultValue: { id: 5, roles: [...roles], accessScopes: [7] } })
    const state = w.vm.$.setupState
    expect(state.holdsGlobalScopes).toBe(locked)
    expect(state.formData.accessScopes).toEqual(locked ? [] : [7])
  })

  it('clears licenseType for viewer-only roles and restores the default otherwise', async () => {
    const w = await mountForm({ defaultValue: { id: 5, roles: [2], licenseType: 'full' } })
    await w.setProps({ defaultValue: { id: 5, roles: [2], licenseType: 'full' } })
    expect(w.vm.$.setupState.formData.licenseType).toBeNull()
    await w.setProps({ defaultValue: { id: 5, roles: [99], licenseType: 'full' } })
    expect(w.vm.$.setupState.formData.licenseType).toBe('full')
  })

  it('locks the scope when a viewer role is picked through the form', async () => {
    const w = await mountForm({ defaultValue: { id: 5, roles: [99], accessScopes: [7] } })
    consumer(w).vm.$emit('change', { roles: [2] })
    await flushPromises()
    expect(w.vm.$.setupState.holdsGlobalScopes).toBe(true)
    expect(consumer(w).props('modelValue').accessScopes).toEqual([])
  })

  it('survives a roles API failure and logs it', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    h.getRoles.mockRejectedValue(new Error('x'))
    const w = await mountForm()
    expect(spy).toHaveBeenCalled()
    expect(w.vm.$.setupState.superAdminRoleId).toBeUndefined()
    spy.mockRestore()
  })

  it('tolerates a roles response without items', async () => {
    h.getRoles.mockResolvedValue({})
    const w = await mountForm()
    expect(w.vm.$.setupState.superAdminRoleId).toBeUndefined()
  })
})

describe('dependent field resets', () => {
  const change = async (w, patch) => {
    consumer(w).vm.$emit('change', patch)
    await flushPromises()
    return w.vm.$.setupState.formData
  }

  it('turns off restricted company access when the company is cleared', async () => {
    const w = await mountForm({
      defaultValue: { id: 1, companyId: [4], restrictedCompanyAccess: true },
    })
    expect((await change(w, { companyId: [] })).restrictedCompanyAccess).toBe(true)
    const w2 = await mountForm({
      defaultValue: { id: 1, companyId: 4, restrictedCompanyAccess: true },
    })
    expect((await change(w2, { companyId: null })).restrictedCompanyAccess).toBe(false)
  })

  it.each([
    ['allowDelegateApproval', 'allowWorkDelegationForSelf'],
    ['allowDelegateApprovalTeam', 'allowWorkDelegationForTeam'],
  ])('turning off %s resets %s', async (flag, dependent) => {
    const w = await mountForm({ defaultValue: { id: 1, [flag]: true, [dependent]: true } })
    expect((await change(w, { [flag]: false }))[dependent]).toBe(false)
  })

  it('does not reset the dependent flag while the parent stays on', async () => {
    const w = await mountForm({
      defaultValue: { id: 1, allowDelegateApproval: false, allowWorkDelegationForSelf: true },
    })
    expect((await change(w, { name: 'x' })).allowWorkDelegationForSelf).toBe(true)
  })

  it('passes disabled flags derived from form data to the consumer', async () => {
    const w = await mountForm({ defaultValue: { id: 1 } })
    expect(consumer(w).attributes('verified_disabled')).toBe('1')
    expect(consumer(w).attributes('restrict_data_access_to_own_company_disabled')).toBe('true')
  })
})

describe('email blur company auto-detect', () => {
  const blur = (w, value) => w.vm.$.setupState.handleOnBlur({ target: { value } })

  it.each([
    ['requester', 'requester', 7, 7],
    ['technician merges and de-duplicates', 'technician', 7, [7, 8]],
  ])('%s', async (_n, userType, detected, expected) => {
    h.autoDetect.mockResolvedValue({ companyId: detected })
    const w = await mountForm({
      defaultValue: { id: 1, userType, companyId: userType === 'technician' ? [8, 7] : undefined },
    })
    const before = w.vm.$.setupState.renderCount
    blur(w, 'a@b.co')
    await flushPromises()
    expect(h.autoDetect).toHaveBeenCalledWith('a@b.co')
    expect(w.vm.$.setupState.formData.companyId).toEqual(
      expected.length ? expect.arrayContaining(expected) : expected
    )
    expect(w.vm.$.setupState.renderCount).toBe(before + 1)
  })

  it('keeps the company when none is detected', async () => {
    h.autoDetect.mockResolvedValue({ companyId: null })
    const w = await mountForm({ defaultValue: { id: 1, companyId: [3] } })
    blur(w, 'a@b.co')
    await flushPromises()
    expect(w.vm.$.setupState.formData.companyId).toEqual([3])
  })

  it.each([[''], ['not-an-email']])('ignores %j', async (v) => {
    const w = await mountForm()
    blur(w, v)
    expect(h.autoDetect).not.toHaveBeenCalled()
  })
})

describe('avatar', () => {
  it('rebuilds the avatar from name and email when removed, flagging requesters', async () => {
    const w = await mountForm({
      type: 'requester',
      defaultValue: { id: 1, name: 'N', email: 'e@x.co' },
    })
    w.findComponent({ name: 'ImageSelector' }).vm.$emit('remove')
    await flushPromises()
    expect(h.buildAvatar).toHaveBeenCalledWith({ name: 'N', email: 'e@x.co' }, true)
    expect(w.vm.$.setupState.formData).toMatchObject({ avatar: 'AVATAR', profilePic: {} })
  })

  it.each([
    ['without an uploaded picture', {}, 1],
    ['with an uploaded picture', { refFileName: 'f.png' }, 0],
  ])('name blur %s', async (_n, profilePic, calls) => {
    const w = await mountForm({ defaultValue: { id: 1, profilePic } })
    consumer(w).vm.$emit('name-blur')
    expect(h.buildAvatar).toHaveBeenCalledTimes(calls)
  })
})

describe('submit', () => {
  it('emits the form data with the uploaded picture, rebuilt avatar and cxo flag', async () => {
    h.getFile.mockResolvedValue({ refFileName: 'p.png' })
    const w = await mountForm({ defaultValue: { id: 1, name: 'N', roles: [2] } })
    w.vm.submit()
    await flushPromises()
    expect(h.buildAvatar).toHaveBeenCalledWith({ profilePic: { refFileName: 'p.png' } })
    expect(w.emitted('submit')[0][0]).toMatchObject({
      id: 1,
      name: 'N',
      profilePic: { refFileName: 'p.png' },
      avatar: 'AVATAR',
      cxoUser: true,
    })
    expect(w.emitted('submit')[0][0]).not.toHaveProperty('accessScopes')
  })

  it('leaves profilePic untouched when no new file was chosen and cxoUser false', async () => {
    const w = await mountForm({
      defaultValue: { id: 1, profilePic: { refFileName: 'old' }, roles: [99], accessScopes: [7] },
    })
    w.vm.submit()
    await flushPromises()
    const payload = w.emitted('submit')[0][0]
    expect(payload.profilePic).toEqual({ refFileName: 'old' })
    expect(payload.cxoUser).toBe(false)
    expect(payload.accessScopes).toEqual([7])
  })
})

describe('two-factor reset', () => {
  const open = async (w) => {
    consumer(w).vm.$emit('mfa_enrolled_reset')
    await flushPromises()
  }
  const modal = (w) => w.findComponent({ name: 'FlotoConfirmModal' })

  it('opens the confirm modal and closes it on cancel', async () => {
    const w = await mountForm()
    await open(w)
    expect(modal(w).props('open')).toBe(true)
    modal(w).vm.$emit('cancel')
    await flushPromises()
    expect(modal(w).props('open')).toBe(false)
  })

  it('resets MFA for the user and returns to the users list', async () => {
    h.mfaReset.mockResolvedValue()
    const w = await mountForm({ type: 'requester', defaultValue: { id: 42 } })
    await open(w)
    modal(w).vm.$emit('confirm')
    await flushPromises()
    expect(h.mfaReset).toHaveBeenCalledWith(42)
    expect(h.getModuleRoute).toHaveBeenCalledWith('users', '', {
      params: { userType: 'requester' },
    })
    expect(h.push).toHaveBeenCalledWith({ name: 'users' })
    expect(modal(w).props('open')).toBe(false)
    expect(modal(w).props('processing')).toBe(false)
  })

  it('does not navigate when the reset fails, but still releases the modal', async () => {
    h.mfaReset.mockRejectedValue(new Error('x'))
    const w = await mountForm({ defaultValue: { id: 42 } })
    await open(w)
    // The component has no catch; swallow the rejection it re-throws.
    const swallow = (e) => e.preventDefault?.()
    process.on('unhandledRejection', swallow)
    modal(w).vm.$emit('confirm')
    await flushPromises()
    process.off('unhandledRejection', swallow)
    expect(h.push).not.toHaveBeenCalled()
    expect(modal(w).props('open')).toBe(false)
    expect(modal(w).props('processing')).toBe(false)
  })
})
