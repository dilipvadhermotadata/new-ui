import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

// ── Mocks ──────────────────────────────────────────────
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
  },
}))

vi.mock('lodash/cloneDeep', () => ({
  default: (v) => JSON.parse(JSON.stringify(v)),
}))

const mocks = vi.hoisted(() => ({
  user: {
    id: 1,
    name: 'Test User',
    email: 'test@test.com',
    avatar: null,
    userType: 'technician',
    ldapUser: false,
    loginSource: 'local',
    vip: false,
    allowDelegateApproval: false,
    superAdminRole: false,
    doNotDisturb: false,
    userLanguage: 'en',
  },
  tenantPrefrences: { value: {} },
  updatePreference: vi.fn(() => Promise.resolve()),
  applyFontFamily: vi.fn(),
  refreshUser: vi.fn(() => Promise.resolve({ doNotDisturb: true })),
}))

vi.mock('@utils/font-family-map', () => ({
  applyFontFamily: (...args) => mocks.applyFontFamily(...args),
}))

vi.mock('@state/auth/authStore', () => ({
  useAuthStore: () => ({
    user: mocks.user,
    isPortalLogin: false,
    refreshUser: (...a) => mocks.refreshUser(...a),
  }),
}))

vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: ['request'] },
  }),
}))

vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({
    myAllowedModules: ['request'],
  }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    tenantPrefrences: mocks.tenantPrefrences,
    pageSize: { value: () => 20 },
    defaultLayout: { value: () => 'list' },
    theme: { value: 'light_theme' },
    attachmentPassword: { value: '' },
  }),
  usePreferenceMethods: () => ({ updatePreference: mocks.updatePreference }),
}))

vi.mock('@modules/users/users-api', () => ({
  updateUserProfileApi: vi.fn(() => Promise.resolve({ userLanguage: 'en' })),
}))

vi.mock('@state/auth/api', () => ({
  changePasswordApi: vi.fn(() => Promise.resolve()),
}))

vi.mock('../profile/api', () => ({
  updateDelegateApprovalApi: vi.fn(() => Promise.resolve({})),
}))

vi.mock('../profile/profile-form.vue', () => ({
  default: { name: 'ProfileForm', template: '<div class="stub-ProfileForm" />' },
}))

vi.mock('../profile/preference-form.vue', () => ({
  default: { name: 'PreferenceForm', template: '<div class="stub-PreferenceForm" />' },
}))

vi.mock('../profile/change-passwrod-form.vue', () => ({
  default: { name: 'ChangePasswordForm', template: '<div class="stub-ChangePasswordForm" />' },
}))

vi.mock('../profile/delegate-approval-form.vue', () => ({
  default: { name: 'DelegateApprovalForm', template: '<div class="stub-DelegateApprovalForm" />' },
}))

vi.mock('../profile/do-not-disturb-form.vue', () => ({
  default: { name: 'DoNotDisturbForm', template: '<div class="stub-DoNotDisturbForm" />' },
}))

// ── Component ──────────────────────────────────────────
import UserProfile from '../user-profile.vue'
import { updateUserProfileApi } from '@modules/users/users-api'
import { changePasswordApi } from '@state/auth/api'
import { updateDelegateApprovalApi } from '../profile/api'

const additionalStubs = {
  FlotoDrawerForm: {
    name: 'FlotoDrawerForm',
    template:
      '<div class="stub-FlotoDrawerForm"><slot /><slot name="trigger" :open="() => {}" /><slot name="header" /><slot name="actions" :hide="() => {}" :submit="() => {}" /></div>',
    props: ['open'],
  },
  MTab: { name: 'MTab', template: '<div class="stub-MTab"><slot /></div>', props: ['activeKey'] },
  MTabPane: { name: 'MTabPane', template: '<div class="stub-MTabPane" />', props: ['tab'] },
  FlotoLink: { name: 'FlotoLink', template: '<div class="stub-FlotoLink"><slot /></div>' },
}

function mountComponent() {
  return mount(UserProfile, {
    global: {
      stubs: additionalStubs,
    },
  })
}

// ── Tests ──────────────────────────────────────────────
describe('UserProfile', () => {
  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes with isDrawerOpen false', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.isDrawerOpen).toBe(false)
  })

  it('initializes with currentTab as profile', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.currentTab).toBe('profile')
  })

  it('user computed returns the auth store user', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.user.name).toBe('Test User')
    expect(state.user.email).toBe('test@test.com')
  })

  it('isPortalLogin is false', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.isPortalLogin).toBe(false)
  })

  it('buttonText returns update', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.buttonText).toBe('update')
  })

  it('hasRequestModule is true when request in available modules', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.hasRequestModule).toBe(true)
  })

  it('processing starts as false', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.processing).toBe(false)
  })

  // Bug 44542: selfServiceSetting comes from the preference store, where every
  // entry is shaped { propertyKey, value } — NOT the flat boolean that the admin
  // getTenantPrefrencesApi() returns. Reading `.value` off the flat shape yielded
  // undefined, so the security section never rendered.
  describe('selfServiceEnabled', () => {
    afterEach(() => {
      mocks.tenantPrefrences.value = {}
      mocks.user.ldapUser = false
    })

    it('is true when the tenant preference value is true', () => {
      mocks.tenantPrefrences.value = { selfServiceSetting: { value: true } }
      expect(mountComponent().vm.$.setupState.selfServiceEnabled).toBe(true)
    })

    it('is false when the tenant preference value is false', () => {
      mocks.tenantPrefrences.value = { selfServiceSetting: { value: false } }
      expect(mountComponent().vm.$.setupState.selfServiceEnabled).toBe(false)
    })

    it('is false when the preference is absent', () => {
      mocks.tenantPrefrences.value = {}
      expect(mountComponent().vm.$.setupState.selfServiceEnabled).toBe(false)
    })

    it('is false when the store has not loaded yet', () => {
      mocks.tenantPrefrences.value = undefined
      expect(mountComponent().vm.$.setupState.selfServiceEnabled).toBe(false)
    })

    it('is false for the flat boolean shape, which has no .value', () => {
      mocks.tenantPrefrences.value = { selfServiceSetting: true }
      expect(mountComponent().vm.$.setupState.selfServiceEnabled).toBe(false)
    })
  })

  describe('show-security passed to ProfileForm', () => {
    afterEach(() => {
      mocks.tenantPrefrences.value = {}
      mocks.user.ldapUser = false
    })

    const showSecurityAttr = () =>
      mountComponent().findComponent({ name: 'ProfileForm' }).attributes('show-security')

    it('is set for an LDAP user when self service is enabled', () => {
      mocks.user.ldapUser = true
      mocks.tenantPrefrences.value = { selfServiceSetting: { value: true } }
      expect(showSecurityAttr()).toBe('true')
    })

    it('is false for an LDAP user when self service is disabled', () => {
      mocks.user.ldapUser = true
      mocks.tenantPrefrences.value = { selfServiceSetting: { value: false } }
      expect(showSecurityAttr()).toBe('false')
    })

    it('is false for a non-LDAP user even when self service is enabled', () => {
      mocks.user.ldapUser = false
      mocks.tenantPrefrences.value = { selfServiceSetting: { value: true } }
      expect(showSecurityAttr()).toBe('false')
    })

    it('is false for the flat boolean shape returned by the admin API', () => {
      mocks.user.ldapUser = true
      mocks.tenantPrefrences.value = { selfServiceSetting: true }
      expect(showSecurityAttr()).toBe('false')
    })
  })

  it('showModal starts as false', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.showModal).toBe(false)
  })

  it('fillFormData populates userFormData from user', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.fillFormData()
    expect(state.userFormData.name).toBe('Test User')
    expect(state.userFormData.email).toBe('test@test.com')
  })

  it('fillFormData populates preferenceFormData', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.fillFormData()
    expect(state.preferenceFormData.theme).toBe('light_theme')
  })

  it('handleOpenProfile emits trigger and opens drawer', async () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handleOpenProfile()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.advanceTimersByTime(300)
    expect(state.isDrawerOpen).toBe(true)
    vi.useRealTimers()
  })

  it('handlePasswordChange sets isPasswordChanged to true', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.isPasswordChanged).toBe(false)
    state.handlePasswordChange('newpass')
    expect(state.isPasswordChanged).toBe(true)
  })

  it('handleConfirmCancel sets showModal to false', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.showModal = true
    state.handleConfirmCancel()
    expect(state.showModal).toBe(false)
  })

  // TFS-46673: null means "inherit the org default" — never seed a value the save would persist.
  describe('font family', () => {
    afterEach(() => {
      delete mocks.user.userFontFamily
      mocks.applyFontFamily.mockClear()
    })

    it('fillFormData does not seed a default font when the user has none', () => {
      const state = mountComponent().vm.$.setupState
      state.fillFormData()
      expect(state.userFormData.userFontFamily).toBeUndefined()
    })

    it('fillFormData copies the personal font', () => {
      mocks.user.userFontFamily = 'oswald'
      const state = mountComponent().vm.$.setupState
      state.fillFormData()
      expect(state.userFormData.userFontFamily).toBe('oswald')
    })

    it('submit applies a newly chosen font immediately', async () => {
      vi.mocked(updateUserProfileApi).mockResolvedValueOnce({
        userLanguage: 'en',
        userFontFamily: 'roboto',
      })
      const state = mountComponent().vm.$.setupState
      state.fillFormData()
      state.handleFormSubmit()
      await flushPromises()
      expect(mocks.applyFontFamily).toHaveBeenCalledWith('roboto')
    })

    it('submit does not apply on clear — the App watcher resolves the org default', async () => {
      mocks.user.userFontFamily = 'oswald'
      vi.mocked(updateUserProfileApi).mockResolvedValueOnce({
        userLanguage: 'en',
        userFontFamily: null,
      })
      const state = mountComponent().vm.$.setupState
      state.fillFormData()
      state.handleFormSubmit()
      await flushPromises()
      expect(mocks.applyFontFamily).not.toHaveBeenCalled()
    })
  })

  describe('form submission per tab', () => {
    beforeEach(() => {
      mocks.refreshUser.mockClear()
      mocks.updatePreference.mockClear()
      mocks.updatePreference.mockResolvedValue()
      vi.mocked(updateUserProfileApi).mockResolvedValue({ userLanguage: 'en' })
    })

    it('reloads the page and closes the drawer when the language changed', async () => {
      vi.mocked(updateUserProfileApi).mockResolvedValueOnce({ userLanguage: 'fr' })
      const state = mountComponent().vm.$.setupState
      state.fillFormData()
      state.isDrawerOpen = true
      state.handleFormSubmit()
      expect(state.processing).toBe(true)
      await flushPromises()
      expect(state.isDrawerOpen).toBe(false)
      expect(mocks.refreshUser).toHaveBeenCalledWith({ pageReload: true })
      expect(state.processing).toBe(false)
    })

    it('submits the do_not_disturb tab through the profile api', async () => {
      const state = mountComponent().vm.$.setupState
      state.fillFormData()
      state.currentTab = 'do_not_disturb'
      state.handleFormSubmit()
      await flushPromises()
      expect(updateUserProfileApi).toHaveBeenCalledWith(
        'technician',
        expect.objectContaining({ name: 'Test User' }),
        expect.any(String)
      )
    })

    it('saves preferences directly when the attachment password was not touched', async () => {
      const state = mountComponent().vm.$.setupState
      state.fillFormData()
      state.currentTab = 'preference'
      state.isDrawerOpen = true
      state.handleFormSubmit()
      await flushPromises()
      expect(mocks.updatePreference).toHaveBeenCalledWith({
        pageSize: 20,
        theme: 'light_theme',
        modulePreferences: { request: { defaultLayout: 'list' } },
        attachmentPassword: '',
      })
      expect(state.isDrawerOpen).toBe(false)
      expect(state.showModal).toBe(false)
    })

    it('asks for confirmation when the attachment password was cleared', async () => {
      const state = mountComponent().vm.$.setupState
      state.fillFormData()
      state.currentTab = 'preference'
      state.handlePasswordChange('')
      state.handleFormSubmit()
      await flushPromises()
      expect(state.showModal).toBe(true)
      expect(state.isPasswordChanged).toBe(false)
      expect(mocks.updatePreference).not.toHaveBeenCalled()
    })

    it('changes the password on the security tab', async () => {
      const state = mountComponent().vm.$.setupState
      state.currentTab = 'security'
      state.securityFormData = { password: 'x' }
      state.handleFormSubmit()
      expect(state.processing).toBe(true)
      await flushPromises()
      expect(changePasswordApi).toHaveBeenCalledWith({ password: 'x' })
      expect(state.processing).toBe(false)
    })

    it('stores the saved delegation on the delegate tab', async () => {
      vi.mocked(updateDelegateApprovalApi).mockResolvedValueOnce({ enabled: true })
      const state = mountComponent().vm.$.setupState
      state.currentTab = 'delegate_approval'
      state.delegateApprovalFormData = { enabled: true, userId: 3 }
      state.handleFormSubmit()
      await flushPromises()
      expect(updateDelegateApprovalApi).toHaveBeenCalledWith(1, { enabled: true, userId: 3 })
      expect(state.delegateApprovalFormData).toEqual({ enabled: true })
      expect(state.processing).toBe(false)
    })

    it('syncs doNotDisturb from the refreshed user when opened on that tab', async () => {
      vi.useFakeTimers()
      const state = mountComponent().vm.$.setupState
      state.currentTab = 'do_not_disturb'
      state.handleOpenProfile()
      vi.advanceTimersByTime(300)
      vi.useRealTimers()
      await flushPromises()
      expect(mocks.refreshUser).toHaveBeenCalled()
      expect(state.userFormData.doNotDisturb).toBe(true)
      expect(state.isDrawerOpen).toBe(true)
    })
  })

  describe('tab content', () => {
    const confirmStub = {
      FlotoConfirmModal: {
        name: 'FlotoConfirmModal',
        template:
          '<div><slot name="icon" /><slot name="message" /><slot name="actions" :cancel="() => $emit(\'cancel\')" /></div>',
      },
    }
    const mountTabs = () =>
      mount(UserProfile, { global: { stubs: { ...additionalStubs, ...confirmStub } } })

    it.each([
      ['profile', 'ProfileForm'],
      ['preference', 'PreferenceForm'],
      ['security', 'ChangePasswordForm'],
      ['do_not_disturb', 'DoNotDisturbForm'],
      ['delegate_approval', 'DelegateApprovalForm'],
    ])('renders only the %s form when that tab is active', async (tab, name) => {
      const wrapper = mountTabs()
      wrapper.vm.$.setupState.currentTab = tab
      await flushPromises()
      const all = [
        'ProfileForm',
        'PreferenceForm',
        'ChangePasswordForm',
        'DoNotDisturbForm',
        'DelegateApprovalForm',
      ]
      for (const n of all) {
        expect(wrapper.findComponent({ name: n }).exists()).toBe(n === name)
      }
    })

    it('records a password change coming from the preference form', async () => {
      const wrapper = mountTabs()
      const state = wrapper.vm.$.setupState
      state.currentTab = 'preference'
      await flushPromises()
      wrapper.findComponent({ name: 'PreferenceForm' }).vm.$emit('passwordChange', 'p')
      expect(state.isPasswordChanged).toBe(true)
    })

    it('saves preferences when the confirm modal is cancelled', async () => {
      const wrapper = mountTabs()
      const state = wrapper.vm.$.setupState
      state.fillFormData()
      wrapper.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('cancel')
      await flushPromises()
      expect(mocks.updatePreference).toHaveBeenCalled()
    })

    it('hides the change-password tab for LDAP users', () => {
      mocks.user.ldapUser = true
      const panes = mountTabs().findAllComponents({ name: 'MTabPane' })
      mocks.user.ldapUser = false
      expect(panes).toHaveLength(4)
    })

    it('renders the default trigger button that opens the profile', async () => {
      const wrapper = mountTabs()
      await wrapper.find('#edit-profile').trigger('click')
      expect(wrapper.emitted('trigger')).toBeTruthy()
    })

    it('lets a consumer override the trigger slot', () => {
      const wrapper = mount(UserProfile, {
        global: { stubs: { ...additionalStubs, ...confirmStub } },
        slots: { trigger: '<span id="custom-trigger">go</span>' },
      })
      expect(wrapper.find('#custom-trigger').exists()).toBe(true)
      expect(wrapper.find('#edit-profile').exists()).toBe(false)
    })
  })
})
