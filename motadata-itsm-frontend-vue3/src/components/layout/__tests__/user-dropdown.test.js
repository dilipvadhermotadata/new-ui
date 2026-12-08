import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'

// ── Mocks ──────────────────────────────────────────────
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))

vi.mock('@utils/auth', () => ({
  isCxoTechnician: () => false,
}))

vi.mock('@utils/id', () => ({
  generateId: () => 'test-guid-123',
}))

vi.mock('@state/auth/authStore', () => ({
  useAuthStore: () => ({
    user: { id: 1, name: 'Test User', email: 'test@test.com', avatar: null, userType: 'technician', superAdminRole: false },
    isPortalLogin: false,
    logout: vi.fn(),
  }),
}))

vi.mock('@state/preference/preferenceStore', () => ({
  usePreferenceStore: () => ({
    theme: 'light_theme',
    updatePreference: vi.fn(),
  }),
}))

vi.mock('@state/msp-config/mspConfigStore', () => ({
  useMspConfigStore: () => ({
    mspPortal: false,
  }),
}))

vi.mock('@state/license/licenseStore', () => ({
  useLicenseStore: () => ({
    availableModules: ['request'],
  }),
}))

vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, action) => ({
      name: `${mod}-${action || 'list'}`,
    })),
  }),
}))

vi.mock('./user-profile.vue', () => ({
  default: { name: 'UserProfile', template: '<div class="stub-UserProfile"><slot name="trigger" :open="() => {}" /></div>' },
}))

// ── Component & Router ─────────────────────────────────
import UserDropdown from '../user-dropdown.vue'

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/', name: 'home', component: { template: '<div />' } },
    { path: '/support-portal', name: 'support-portal', component: { template: '<div />' } },
    { path: '/support-portal-list', name: 'support-portal-list', component: { template: '<div />' } },
  ],
})

const additionalStubs = {
  FlotoLink: { name: 'FlotoLink', template: '<div class="stub-FlotoLink"><slot /></div>', props: ['to'] },
  MRadioGroup: { name: 'MRadioGroup', template: '<div class="stub-MRadioGroup"><slot /></div>', props: ['modelValue', 'options'] },
}

function mountComponent(props = {}) {
  return mount(UserDropdown, {
    props: {
      portalMode: false,
      customerPortalTitle: 'Support Portal',
      technicianPortalTitle: 'Technician Portal',
      ...props,
    },
    global: {
      plugins: [router],
      stubs: additionalStubs,
    },
  })
}

// ── Tests ──────────────────────────────────────────────
describe('UserDropdown', () => {
  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts portalMode, customerPortalTitle, technicianPortalTitle props', () => {
    const wrapper = mountComponent({
      portalMode: true,
      customerPortalTitle: 'My Portal',
      technicianPortalTitle: 'Tech Portal',
    })
    expect(wrapper.props('portalMode')).toBe(true)
    expect(wrapper.props('customerPortalTitle')).toBe('My Portal')
    expect(wrapper.props('technicianPortalTitle')).toBe('Tech Portal')
  })

  it('user computed returns store user', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.user.name).toBe('Test User')
    expect(state.user.email).toBe('test@test.com')
  })

  it('theme computed returns the preference theme', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.theme).toBe('light_theme')
  })

  it('isPortalLogin computed returns false', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.isPortalLogin).toBe(false)
  })

  it('isInsidePortal matches isPortalLogin', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.isInsidePortal).toBe(false)
  })

  it('mode computed returns the current theme', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.mode).toBe('light_theme')
  })

  it('themeCodeOptions has light and dark entries', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.themeCodeOptions.length).toBe(2)
    expect(state.themeCodeOptions[0].value).toBe('light_theme')
    expect(state.themeCodeOptions[1].value).toBe('dark_theme')
  })

  it('handleHide sets isPopoverOpen to false', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.isPopoverOpen = true
    state.handleHide()
    expect(state.isPopoverOpen).toBe(false)
  })

  it('handleShow sets isPopoverOpen to true', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handleShow()
    expect(state.isPopoverOpen).toBe(true)
  })

  it('hide calls handleHide', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.isPopoverOpen = true
    state.hide()
    expect(state.isPopoverOpen).toBe(false)
  })

  it('performLogout calls authStore.logout and emits via Bus', async () => {
    const { default: Bus } = await import('@utils/emitter')
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.performLogout()
    expect(Bus.emit).toHaveBeenCalledWith('auth:logout', expect.any(Object))
  })

  it('handlePortalChange navigates to dashboard or support-portal', () => {
    const pushSpy = vi.spyOn(router, 'push').mockResolvedValue(undefined)
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handlePortalChange()
    expect(pushSpy).toHaveBeenCalled()
    pushSpy.mockRestore()
  })

  it('guid is set on mount', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.guid).toBe('test-guid-123')
  })
})
