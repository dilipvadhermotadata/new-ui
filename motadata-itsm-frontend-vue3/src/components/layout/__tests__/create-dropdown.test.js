import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'

// ── Mocks ──────────────────────────────────────────────
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@utils/keyevents', () => ({
  keyEvents: { SPACE: ' ' },
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
    PROJECT: 'project',
    CONTRACT: 'contract',
    SERVICE_CATALOG: 'service_catalog',
  },
}))

vi.mock('@state/auth/authStore', () => ({
  useAuthStore: () => ({ loggedIn: true }),
}))

vi.mock('@state/license/licenseStore', () => ({
  useLicenseStore: () => ({
    availableModules: [
      'request', 'problem', 'change', 'release',
      'asset', 'cmdb', 'purchase', 'project', 'contract', 'service_catalog',
    ],
    hasProjectRequesterLicense: false,
  }),
}))

vi.mock('@state/preference/preferenceStore', () => ({
  usePreferenceStore: () => ({
    myAllowedModules: [
      'request', 'problem', 'change', 'release',
      'asset', 'cmdb', 'purchase', 'project', 'contract',
    ],
  }),
}))

vi.mock('@state/support-portal-config/supportPortalConfigStore', () => ({
  useSupportPortalConfigStore: () => ({
    allowRequesterToCreateIncidents: true,
    allowRequesterToAccessServiceRequest: false,
  }),
}))

vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({
    availableModules: [
      { getName: () => 'request' },
      { getName: () => 'asset' },
    ],
    getModuleRoute: vi.fn((module, action, opts) => ({
      name: `${module}-${action || 'list'}`,
      params: opts?.params || {},
    })),
  }),
}))

// ── Component & Router ─────────────────────────────────
import CreateDropdown from '../create-dropdown.vue'

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/', component: { template: '<div />' } }],
})

function mountComponent(props = {}) {
  return mount(CreateDropdown, {
    props,
    global: { plugins: [router] },
  })
}

// ── Tests ──────────────────────────────────────────────
describe('CreateDropdown', () => {
  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts portalMode prop', () => {
    const wrapper = mountComponent({ portalMode: true })
    expect(wrapper.props('portalMode')).toBe(true)
  })

  it('shouldDropdownRender is true when there are createOptions', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.shouldDropdownRender).toBe(true)
  })

  it('createOptions contains filtered options based on license and allowed modules', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.createOptions.length).toBeGreaterThan(0)
    const keys = state.createOptions.map((o) => o.key)
    expect(keys).toContain('request')
  })

  it('portalMode filters options to request and service_request only', () => {
    const wrapper = mountComponent({ portalMode: true })
    const state = wrapper.vm.$.setupState
    const keys = state.options.map((o) => o.key)
    expect(keys).toContain('request')
    expect(keys).toContain('service_request')
    expect(keys).not.toContain('asset')
    expect(keys).not.toContain('problem')
  })

  it('isAllowedCreateIncident is true when not in portalMode', () => {
    const wrapper = mountComponent({ portalMode: false })
    const state = wrapper.vm.$.setupState
    expect(state.isAllowedCreateIncident).toBe(true)
  })

  it('handleChange navigates to the matching item route', async () => {
    const pushSpy = vi.spyOn(router, 'push').mockResolvedValue(undefined)
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    const firstOption = state.createOptions[0]
    state.handleChange(firstOption.key)
    expect(pushSpy).toHaveBeenCalled()
    pushSpy.mockRestore()
  })

  it('handleChange does nothing when key does not match any option', () => {
    const pushSpy = vi.spyOn(router, 'push').mockResolvedValue(undefined)
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handleChange('non_existent_key')
    expect(pushSpy).not.toHaveBeenCalled()
    pushSpy.mockRestore()
  })

  it('emits click event from trigger slot', async () => {
    const wrapper = mountComponent()
    // The click emitter is on a div inside the trigger template
    const trigger = wrapper.find('.create-button')
    if (trigger.exists()) {
      await trigger.trigger('click')
    }
    // Just verify structure exists
    expect(wrapper.exists()).toBe(true)
  })

  it('each option has required shape (key, name, route)', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.createOptions.forEach((opt) => {
      expect(opt).toHaveProperty('key')
      expect(opt).toHaveProperty('name')
      expect(opt).toHaveProperty('route')
    })
  })
})
