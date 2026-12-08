import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'

// ── Mocks ──────────────────────────────────────────────
vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
    PROJECT: 'project',
    CONTRACT: 'contract',
    SERVICE_CATALOG: 'service_catalog',
    KNOWLEDGE: 'knowledge',
    REPORT: 'report',
    PATCH: 'patch',
    PATCH_REMOTE_DEPLOYMENT: 'patch_remote_deployment',
    PATCH_COMPUTERS: 'patch_computers',
    AGENT: 'agent',
    DEPLOYMENT: 'deployment',
    PACKAGES_REMOTE_DEPLOYMENT: 'packages_remote_deployment',
    REGISTRY_REMOTE_DEPLOYMENT: 'registry_remote_deployment',
    PACKAGES_COMPUTERS: 'packages_computers',
    VULN: 'vulnerability',
    VULN_ENDPOINT_SCOPE: 'endpoint_scope',
    TASK: 'task',
  },
}))

vi.mock('@components/custom-icon/custom-icon.vue', () => ({
  default: { name: 'CustomIcon', template: '<span class="stub-CustomIcon" />' },
}))

const mockAuth = vi.hoisted(() => ({
  user: {
    id: 1,
    name: 'Test',
    cxoUser: false,
    superAdminRole: false,
    roleNames: [],
    allowDelegateApprovalTeam: false,
  },
}))

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({
    loggedIn: { value: true },
    user: {
      get value() {
        return mockAuth.user
      },
    },
    isPortalLogin: { value: false },
  }),
}))

const mockModules = vi.hoisted(() => ({
  availableModules: ['request', 'problem', 'change', 'release', 'asset', 'cmdb', 'project'],
  myAllowedModules: ['request', 'problem', 'change', 'release', 'asset', 'cmdb', 'project'],
}))

vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: mockModules.availableModules },
    hasProjectRequesterLicense: { value: false },
  }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: { value: mockModules.myAllowedModules },
  }),
}))

vi.mock('@state/support-portal-config/helpers', () => ({
  useSupportPortalConfigComputed: () => ({
    allowReqToAccessMyChanges: { value: false },
    allowRequesterToAccessServiceRequest: { value: false },
    allowReqToAccessMyAsset: { value: false },
    allowReqToAccessMyCi: { value: false },
    allowRequesterToAccessKB: { value: false },
    allowRequesterToAccessMyApprovals: { value: false },
  }),
}))

vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({
    availableModules: [
      { getName: () => 'dashboard' },
      { getName: () => 'ticket' },
      { getName: () => 'asset' },
      { getName: () => 'cmdb' },
      { getName: () => 'project' },
      { getName: () => 'knowledge' },
      { getName: () => 'reports' },
      { getName: () => 'my-approval' },
      { getName: () => 'my-tasks' },
      { getName: () => 'my-team' },
    ],
    getModuleRoute: vi.fn((mod, action, opts) => ({
      name: `${mod}-${action || 'list'}`,
      params: opts?.params || {},
    })),
    currentModule: null,
  }),
}))

const baseAllowedModules = [...mockModules.myAllowedModules]

// ── Component & Router ─────────────────────────────────
import Navbar from '../navbar.vue'

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/', name: 'home', component: { template: '<div />' } },
    {
      path: '/computer/:configType/:id?',
      name: 'computer',
      component: { template: '<div />' },
    },
  ],
})

const additionalStubs = {
  MLayoutSider: {
    name: 'MLayoutSider',
    template: '<div class="stub-MLayoutSider"><slot /></div>',
    props: ['collapsed', 'collapsedWidth', 'width', 'collapsible', 'trigger'],
  },
  MMenu: {
    name: 'MMenu',
    template: '<div class="stub-MMenu"><slot /></div>',
    props: ['selectedKeys', 'openKeys'],
  },
  MSubMenu: {
    name: 'MSubMenu',
    template: '<div class="stub-MSubMenu"><slot /><slot name="title" /></div>',
  },
  MMenuItem: { name: 'MMenuItem', template: '<div class="stub-MMenuItem"><slot /></div>' },
  FlotoLink: {
    name: 'FlotoLink',
    template: '<div class="stub-FlotoLink"><slot /></div>',
    props: ['to'],
  },
}

function mountComponent(props = {}) {
  return mount(Navbar, {
    props: { portalMode: false, pinned: false, ...props },
    global: {
      plugins: [router],
      stubs: additionalStubs,
    },
  })
}

// ── Tests ──────────────────────────────────────────────
describe('Navbar', () => {
  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts portalMode and pinned props', () => {
    const wrapper = mountComponent({ portalMode: true, pinned: true })
    expect(wrapper.props('portalMode')).toBe(true)
    expect(wrapper.props('pinned')).toBe(true)
  })

  it('menuItems is computed and contains items for non-portal mode', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.menuItems.length).toBeGreaterThan(0)
    const keys = state.menuItems.map((m) => m.key)
    expect(keys).toContain('dashboard')
    expect(keys).toContain('request')
  })

  it('menuItems in portalMode returns portal specific items', () => {
    const wrapper = mountComponent({ portalMode: true })
    const state = wrapper.vm.$.setupState
    const keys = state.menuItems.map((m) => m.key)
    expect(keys).toContain('request')
    // dashboard should NOT be in portal mode
    expect(keys).not.toContain('dashboard')
  })

  it('selectedItem returns empty array when no module matched', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    // At root '/' with no currentModule
    expect(Array.isArray(state.selectedItem)).toBe(true)
  })

  it('selectedItem highlights vulnerability-endpoint on the endpoint scope list route', async () => {
    await router.push('/computer/endpoint_scope')
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.selectedItem).toEqual(['vulnerability-endpoint'])
  })

  it('selectedItem highlights vulnerability-endpoint on the endpoint scope detail route', async () => {
    await router.push('/computer/endpoint_scope/42')
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.selectedItem).toEqual(['vulnerability-endpoint'])
    expect(state.selectedParentSubmenu).toBe('vulnerability')
  })

  it('isLinkActive returns boolean', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(typeof state.isLinkActive('dashboard')).toBe('boolean')
  })

  it('openKeys depends on selectedParentSubmenu', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(Array.isArray(state.openKeys)).toBe(true)
  })

  it('updateScrollArrows does not throw when ref is null', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(() => state.updateScrollArrows()).not.toThrow()
  })

  it('scrollUp does not throw when ref is null', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(() => state.scrollUp()).not.toThrow()
  })

  it('scrollDown does not throw when ref is null', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(() => state.scrollDown()).not.toThrow()
  })

  it('menuItems filters out modules not in license', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    const keys = state.menuItems.map((m) => m.key)
    // purchase and contract are not in the mocked availableModules
    expect(keys).not.toContain('purchase')
  })

  it('each menuItem has key, name, and link or submenuItems', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.menuItems.forEach((item) => {
      expect(item).toHaveProperty('key')
      expect(item).toHaveProperty('name')
      expect(item.link || item.submenuItems).toBeTruthy()
    })
  })

  describe('cxo viewer roles', () => {
    const baseUser = { ...mockAuth.user }

    afterEach(() => {
      mockAuth.user = { ...baseUser }
      mockModules.myAllowedModules = [...baseAllowedModules]
    })

    it('shows only the dashboard item for a Dashboard Viewer', () => {
      mockAuth.user = { ...baseUser, cxoUser: true, roleNames: ['Dashboard Viewer'] }
      const keys = mountComponent().vm.$.setupState.menuItems.map((m) => m.key)
      expect(keys).toEqual(['dashboard'])
    })

    it('shows only the reports item for a Report Viewer', () => {
      mockAuth.user = { ...baseUser, cxoUser: true, roleNames: ['Report Viewer'] }
      mockModules.myAllowedModules = ['report']
      const keys = mountComponent().vm.$.setupState.menuItems.map((m) => m.key)
      expect(keys).toEqual(['reports'])
    })

    it('renders nothing for a cxo user whose roleNames have not loaded', () => {
      // Guards the store contract: dropping roleNames blanks the whole sidebar
      mockAuth.user = { ...baseUser, cxoUser: true, roleNames: undefined }
      expect(mountComponent().vm.$.setupState.menuItems).toEqual([])
    })
  })

  describe('reports menu item module availability', () => {
    const baseAvailable = [...mockModules.availableModules]
    const baseAllowed = [...mockModules.myAllowedModules]

    afterEach(() => {
      mockModules.availableModules = [...baseAvailable]
      mockModules.myAllowedModules = [...baseAllowed]
    })

    it('reports menu item is present when only the vuln module is available', () => {
      // VULN ('vulnerability') is the sole module that should satisfy reports.isModuleAvailable
      mockModules.availableModules = ['vulnerability']
      mockModules.myAllowedModules = ['report']
      const wrapper = mountComponent()
      const keys = wrapper.vm.$.setupState.menuItems.map((m) => m.key)
      expect(keys).toContain('reports')
    })

    it('reports menu item is absent when no reports-enabling module is available', () => {
      mockModules.availableModules = ['knowledge']
      mockModules.myAllowedModules = ['report']
      const wrapper = mountComponent()
      const keys = wrapper.vm.$.setupState.menuItems.map((m) => m.key)
      expect(keys).not.toContain('reports')
    })
  })
})
