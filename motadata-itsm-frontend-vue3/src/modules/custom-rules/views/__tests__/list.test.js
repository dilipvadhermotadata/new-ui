import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'

const { routerReplace, getModuleRoute } = vi.hoisted(() => ({
  routerReplace: vi.fn(),
  getModuleRoute: vi.fn((mod, route, args) => ({
    name: route ? `${mod}.${route}` : mod,
    ...(args || {}),
  })),
}))

const route = ref({ query: { type: 'request' } })

vi.mock('vue-router', () => ({
  useRoute: () => route.value,
  useRouter: () => ({ replace: routerReplace }),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    KNOWLEDGE: 'knowledge',
    PURCHASE: 'purchase',
    PROJECT: 'project',
    CMDB: 'cmdb',
  },
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute }),
}))

const allowedModules = ref([])
const availableModules = ref([])

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: allowedModules }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules }),
}))

vi.mock('../../components/closure-rule.vue', () => ({
  default: {
    name: 'ClosureRules',
    props: ['parentId', 'status', 'moduleName', 'type'],
    template: '<div class="stub-ClosureRules" />',
  },
}))

vi.mock('../../components/worklog-rule.vue', () => ({
  default: {
    name: 'WorklogRules',
    props: ['moduleName', 'parentId'],
    template: '<div class="stub-WorklogRules" />',
  },
}))

vi.mock('../../components/asset-custom-rule.vue', () => ({
  default: {
    name: 'AssetCustomRule',
    props: ['moduleName', 'status'],
    template: '<div class="stub-AssetCustomRule" />',
  },
}))

import ListView from '../list.vue'

const stubs = {
  AdminPage: {
    name: 'AdminPage',
    template: '<div class="stub-AdminPage"><slot name="header-content" /><slot /></div>',
  },
}

const mountList = (props = {}) =>
  shallowMount(ListView, {
    props,
    global: { stubs },
  })

const mountWithHeader = (setAdminPageHeader, props = {}) =>
  shallowMount(ListView, {
    props,
    global: { stubs, provide: { setAdminPageHeader } },
  })

describe('views/list.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    allowedModules.value = [
      'admin.request_management',
      'admin.problem_management',
      'admin.change_management',
    ]
    availableModules.value = ['request', 'change', 'release', 'cmdb', 'asset']
    route.value = { query: { type: 'request' } }
  })

  it('renders inside AdminPage when there is no parentId', () => {
    expect(mountList().find('.stub-AdminPage').exists()).toBe(true)
  })

  it('does NOT render AdminPage when parentId is provided (embedded mode)', () => {
    const wrapper = mountList({ parentId: 5, parentModule: 'request' })
    expect(wrapper.find('.stub-AdminPage').exists()).toBe(false)
  })

  it('hides the MTab nav in admin mode (no parentId) — sidebar drives tab selection', () => {
    const tab = mountList().find('.flex-tab')
    expect(tab.classes()).toContain('admin-hide-tabnav')
  })

  it('shows the MTab nav in embedded mode (parentId set) — no sidebar to drive it', () => {
    const tab = mountList({ parentId: 5, parentModule: 'request' }).find('.flex-tab')
    expect(tab.classes()).not.toContain('admin-hide-tabnav')
  })

  it('renders AssetCustomRule when moduleName is asset', () => {
    route.value = { query: { type: 'asset' } }
    const wrapper = mountList()
    expect(wrapper.findComponent({ name: 'AssetCustomRule' }).exists()).toBe(true)
  })

  it('renders ClosureRules tabs for non-asset modules', () => {
    const wrapper = mountList()
    expect(wrapper.findAllComponents({ name: 'ClosureRules' }).length).toBeGreaterThan(0)
  })

  it('exposes computedClosureRules = ["resolve","close"] for default (REQUEST)', () => {
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.computedClosureRules).toEqual(['resolve', 'close'])
  })

  it('exposes computedClosureRules = ["submitted","planning","implementation","review"] for CHANGE', () => {
    route.value = { query: { type: 'change' } }
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.computedClosureRules).toEqual([
      'submitted',
      'planning',
      'implementation',
      'review',
    ])
  })

  it('exposes computedClosureRules = ["submitted","planning","build","testing","deployment","review"] for RELEASE', () => {
    route.value = { query: { type: 'release' } }
    allowedModules.value = ['admin.release_management']
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.computedClosureRules).toEqual([
      'submitted',
      'planning',
      'build',
      'testing',
      'deployment',
      'review',
    ])
  })

  it('exposes computedClosureRules = ["publish","delete","restore"] for KNOWLEDGE', () => {
    route.value = { query: { type: 'knowledge' } }
    allowedModules.value = ['admin.knowledge_management']
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.computedClosureRules).toEqual(['publish', 'delete', 'restore'])
  })

  it('exposes computedClosureRules = ["sent_for_approval","close"] for PURCHASE', () => {
    route.value = { query: { type: 'purchase' } }
    allowedModules.value = ['admin.purchase_management']
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.computedClosureRules).toEqual(['sent_for_approval', 'close'])
  })

  it('exposes computedClosureRules = ["planning","implementation"] for PROJECT', () => {
    route.value = { query: { type: 'project' } }
    allowedModules.value = ['admin.project_management']
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.computedClosureRules).toEqual(['planning', 'implementation'])
  })

  it('initial currentActiveRuleTab is "submitted" for CHANGE', () => {
    route.value = { query: { type: 'change' } }
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.currentActiveRuleTab).toBe('submitted')
  })

  it('initial currentActiveRuleTab is "publish" for KNOWLEDGE', () => {
    route.value = { query: { type: 'knowledge' } }
    allowedModules.value = ['admin.knowledge_management']
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.currentActiveRuleTab).toBe('publish')
  })

  it('initial currentActiveRuleTab is "resolve" for REQUEST default', () => {
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.currentActiveRuleTab).toBe('resolve')
  })

  it('redirects to 404 when REQUEST without admin.request_management permission', () => {
    route.value = { query: { type: 'request' } }
    allowedModules.value = ['admin.problem_management']
    mountList()
    expect(routerReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('redirects to 404 when CHANGE without admin.change_management permission', () => {
    route.value = { query: { type: 'change' } }
    allowedModules.value = []
    mountList()
    expect(routerReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('redirects to 404 when ASSET in license but no admin.asset_management/cmdb_management', () => {
    route.value = { query: { type: 'asset' } }
    availableModules.value = ['asset', 'cmdb']
    allowedModules.value = []
    mountList()
    expect(routerReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('availableModules contains REQUEST + SERVICE_CATALOG when admin.request_management is allowed', () => {
    allowedModules.value = ['admin.request_management']
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.availableModules).toContain('request')
    expect(wrapper.vm.$.setupState.availableModules).toContain('service_catalog')
  })

  it('availableModules contains ASSET when either cmdb or asset_management is allowed', () => {
    allowedModules.value = ['admin.cmdb_management']
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.availableModules).toContain('asset')
  })

  it('handleModuleChange replaces route to selected module type', async () => {
    const wrapper = mountList()
    await wrapper.vm.$.setupState.handleModuleChange('change')
    expect(getModuleRoute).toHaveBeenCalledWith('custom-rules', '', { query: { type: 'change' } })
    expect(routerReplace).toHaveBeenCalledTimes(1)
  })

  it('handleModuleChange does nothing when target module equals current moduleName', async () => {
    const wrapper = mountList()
    routerReplace.mockClear()
    await wrapper.vm.$.setupState.handleModuleChange('request')
    expect(routerReplace).not.toHaveBeenCalled()
  })

  it('handleModuleChange does nothing when no module is provided', async () => {
    const wrapper = mountList()
    routerReplace.mockClear()
    await wrapper.vm.$.setupState.handleModuleChange(null)
    expect(routerReplace).not.toHaveBeenCalled()
  })

  // The Asset/CI tab is reached from two sidebar entries, so the shell header resolves to
  // only "CI Custom Rules". The page overrides it to name both (Asset / CI).
  describe('shell header override for the Asset/CI tab', () => {
    beforeEach(() => {
      // Both Asset and CMDB licensed + allowed → display name is "Asset / CI".
      availableModules.value = ['asset', 'cmdb']
      allowedModules.value = ['admin.asset_management', 'admin.cmdb_management']
    })

    it('overrides the header with a title when type=asset', () => {
      route.value = { query: { type: 'asset' } }
      const setHeader = vi.fn()
      mountWithHeader(setHeader)
      expect(setHeader).toHaveBeenCalledWith(expect.objectContaining({ title: expect.any(String) }))
      // Title carries a non-empty label (the resolved "Asset / CI Custom Rules" string).
      const arg = setHeader.mock.calls.at(-1)[0]
      expect(arg.title.length).toBeGreaterThan(0)
    })

    it('clears the override (null) for a non-asset module', () => {
      route.value = { query: { type: 'request' } }
      allowedModules.value = ['admin.request_management']
      const setHeader = vi.fn()
      mountWithHeader(setHeader)
      expect(setHeader).toHaveBeenLastCalledWith(null)
    })

    it('clears the override when the module changes away from asset', async () => {
      route.value = { query: { type: 'asset' } }
      const setHeader = vi.fn()
      const wrapper = mountWithHeader(setHeader)
      expect(setHeader).toHaveBeenLastCalledWith(
        expect.objectContaining({ title: expect.any(String) })
      )

      // Switch the active module to a non-asset type — override must clear.
      wrapper.vm.$.setupState.moduleName = 'problem'
      await wrapper.vm.$nextTick()
      expect(setHeader).toHaveBeenLastCalledWith(null)
    })

    it('does not touch the shell header in embedded mode (parentId set)', () => {
      route.value = { query: { type: 'asset' } }
      const setHeader = vi.fn()
      mountWithHeader(setHeader, { parentId: 5, parentModule: 'asset' })
      expect(setHeader).not.toHaveBeenCalled()
    })
  })
})
