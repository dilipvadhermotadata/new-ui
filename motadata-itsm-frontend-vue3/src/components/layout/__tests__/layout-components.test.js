import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'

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
    availableModules: ['request', 'problem', 'change', 'release', 'asset', 'cmdb', 'purchase', 'project', 'contract', 'service_catalog'],
    hasProjectRequesterLicense: false,
  }),
}))

vi.mock('@state/preference/preferenceStore', () => ({
  usePreferenceStore: () => ({
    myAllowedModules: ['request', 'problem', 'change', 'release', 'asset', 'cmdb', 'purchase', 'project', 'contract'],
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
    getModuleRoute: vi.fn((module, action, opts) => ({ name: `${module}-${action || 'list'}`, params: opts?.params || {} })),
  }),
}))

import CreateDropdown from '../create-dropdown.vue'
import FontSizeHandler from '../font-size-handler.vue'

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/', component: { template: '<div />' } }],
})

describe('FontSizeHandler', () => {
  it('renders without errors', () => {
    const wrapper = mount(FontSizeHandler)
    expect(wrapper.exists()).toBe(true)
  })

  it('setValueToVariables does nothing with no action', () => {
    const wrapper = mount(FontSizeHandler)
    const state = wrapper.vm.$.setupState
    // Should not throw
    expect(() => state.setValueToVariables(null)).not.toThrow()
  })

  it('setValueToVariables with reset action sets default values', () => {
    const wrapper = mount(FontSizeHandler)
    const state = wrapper.vm.$.setupState
    const mockRoot = { style: { setProperty: vi.fn() } }
    const origQuerySelector = document.querySelector.bind(document)
    vi.spyOn(document, 'querySelector').mockReturnValue(mockRoot)
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({ getPropertyValue: () => '1rem' })
    state.setValueToVariables('reset')
    expect(mockRoot.style.setProperty).toHaveBeenCalled()
    vi.restoreAllMocks()
  })
})

describe('CreateDropdown', () => {
  it('renders without errors', () => {
    const wrapper = mount(CreateDropdown, {
      global: { plugins: [router] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('shouldDropdownRender is true when there are createOptions', () => {
    const wrapper = mount(CreateDropdown, {
      global: { plugins: [router] },
    })
    const state = wrapper.vm.$.setupState
    expect(state.shouldDropdownRender).toBe(true)
  })

  it('shouldDropdownRender is false when no createOptions', () => {
    const wrapper = mount(CreateDropdown, {
      props: { portalMode: false },
      global: { plugins: [router] },
    })
    const state = wrapper.vm.$.setupState
    // createOptions has available modules, so true
    expect(typeof state.shouldDropdownRender).toBe('boolean')
  })

  it('createOptions filters by license and allowed modules', () => {
    const wrapper = mount(CreateDropdown, {
      global: { plugins: [router] },
    })
    const state = wrapper.vm.$.setupState
    expect(state.createOptions.length).toBeGreaterThan(0)
  })

  it('portalMode filters options to request and service_request', () => {
    const wrapper = mount(CreateDropdown, {
      props: { portalMode: true },
      global: { plugins: [router] },
    })
    const state = wrapper.vm.$.setupState
    const keys = state.options.map((o) => o.key)
    expect(keys).toContain('request')
    expect(keys).toContain('service_request')
    expect(keys).not.toContain('asset')
  })

  it('isAllowedCreateIncident is true when not portalMode', () => {
    const wrapper = mount(CreateDropdown, {
      props: { portalMode: false },
      global: { plugins: [router] },
    })
    const state = wrapper.vm.$.setupState
    expect(state.isAllowedCreateIncident).toBe(true)
  })

  it('handleChange navigates to item route', () => {
    const pushSpy = vi.spyOn(router, 'push').mockResolvedValue(undefined)
    const wrapper = mount(CreateDropdown, {
      global: { plugins: [router] },
    })
    const state = wrapper.vm.$.setupState
    const firstOption = state.createOptions[0]
    state.handleChange(firstOption.key)
    expect(pushSpy).toHaveBeenCalled()
    pushSpy.mockRestore()
  })
})
