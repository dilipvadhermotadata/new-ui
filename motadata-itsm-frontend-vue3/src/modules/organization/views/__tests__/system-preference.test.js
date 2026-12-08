import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const h = await vi.hoisted(async () => {
  const { reactive } = await import('vue')
  return {
    route: reactive({ query: {}, params: {}, path: '/', name: undefined }),
    modules: { value: [] },
  }
})
vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal()),
  useRoute: () => h.route,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), go: vi.fn(), back: vi.fn() }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PATCH: 'patch',
    PROJECT: 'project',
    PURCHASE: 'purchase',
    TASK: 'task',
    CONTRACT: 'contract',
  },
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: h.modules,
  }),
}))
vi.mock('../../components/tenant-preferences-form.vue', () => ({
  default: { template: '<div />', name: 'TenatPrefrencesForm' },
}))
vi.mock('../../components/request-preferences-form.vue', () => ({
  default: { template: '<div />', name: 'RequestPrefrencesForm' },
}))
vi.mock('../../components/asset-preferences-form.vue', () => ({
  default: { template: '<div />', name: 'AssetPrefrencesForm' },
}))
vi.mock('../../components/survey-preferences-form.vue', () => ({
  default: { template: '<div />', name: 'SurveyPrefrencesForm' },
}))
vi.mock('../../components/project-preferences-form.vue', () => ({
  default: { template: '<div />', name: 'ProjectPrefrencesForm' },
}))
vi.mock('../../components/agent-preference-form.vue', () => ({
  default: { template: '<div />', name: 'AgentPreferenceForm' },
}))
vi.mock('../../components/prefix-preference-form.vue', () => ({
  default: { template: '<div />', name: 'PrefixPreferenceForm' },
}))
vi.mock('../../components/search-preferences-form.vue', () => ({
  default: { template: '<div />', name: 'SearchPrefrencesForm' },
}))
vi.mock('../../components/task-preferences-form.vue', () => ({
  default: { template: '<div />', name: 'TaskPreferencesForm' },
}))

import SystemPreference from '../system-preference.vue'

function mount() {
  return shallowMount(SystemPreference, {
    global: { stubs: { AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' } } },
  })
}

describe('SystemPreference view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    h.route.query = {}
    h.modules.value = []
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('defaults to user_preference tab', () => {
    expect(mount().vm.currentTab).toBe('user_preference')
  })

  it('hasRequestModule is false when request not in availableModules', () => {
    expect(mount().vm.hasRequestModule).toBe(false)
  })

  it('hasAssetModule is false when asset not in availableModules', () => {
    expect(mount().vm.hasAssetModule).toBe(false)
  })

  it('hasCmdbModule is false when cmdb not in availableModules', () => {
    expect(mount().vm.hasCmdbModule).toBe(false)
  })

  it('hasPatchModule is false when patch not in availableModules', () => {
    expect(mount().vm.hasPatchModule).toBe(false)
  })

  it('hasProjectModule is false when project not in availableModules', () => {
    expect(mount().vm.hasProjectModule).toBe(false)
  })

  it('hasPurchaseModule is false when purchase not in availableModules', () => {
    expect(mount().vm.hasPurchaseModule).toBe(false)
  })

  it('hasTaskModule is false when task not in availableModules', () => {
    expect(mount().vm.hasTaskModule).toBe(false)
  })

  it('hasContractModule is false when contract not in availableModules', () => {
    expect(mount().vm.hasContractModule).toBe(false)
  })

  it('assetPreferenceTabTitle returns preference when no modules', () => {
    expect(mount().vm.assetPreferenceTabTitle).toContain('preference')
  })

  describe('tabs by license', () => {
    const ALL = ['request', 'asset', 'cmdb', 'patch', 'project', 'purchase', 'task', 'contract']
    const tabKeys = (wrapper) =>
      wrapper
        .findAllComponents({ name: 'MTabPane' })
        .map((p) => p.attributes('tabkey') ?? p.vm.$.vnode.key)

    it('always offers the unlicensed tabs and hides the licensed ones', () => {
      const keys = tabKeys(mount())
      expect(keys).toEqual([
        'user_preference',
        'survey_preference',
        'application_settings',
        'search_preference',
      ])
    })

    it('offers every tab when all modules are licensed', () => {
      h.modules.value = ALL
      expect(tabKeys(mount())).toEqual([
        'user_preference',
        'request_preference',
        'asset_preference',
        'purchase_order_preference',
        'agent_preference',
        'survey_preference',
        'project_preference',
        'application_settings',
        'search_preference',
        'task_preference',
        'contract_preference',
      ])
    })

    it.each([
      [['asset'], 'asset preference'],
      [['cmdb'], ' cmdb preference'],
      [['asset', 'cmdb'], 'asset / cmdb preference'],
    ])('asset tab title for %j is %j', (modules, title) => {
      h.modules.value = modules
      expect(mount().vm.assetPreferenceTabTitle).toBe(title)
    })

    it('agent tab is available for patch-only licenses', () => {
      h.modules.value = ['patch']
      expect(tabKeys(mount())).toContain('agent_preference')
    })
  })

  describe('active tab content', () => {
    const ALL = ['request', 'asset', 'cmdb', 'patch', 'project', 'purchase', 'task', 'contract']
    it.each([
      ['user_preference', 'TenatPrefrencesForm'],
      ['request_preference', 'RequestPrefrencesForm'],
      ['asset_preference', 'AssetPrefrencesForm'],
      ['purchase_order_preference', 'PrefixPreferenceForm'],
      ['agent_preference', 'AgentPreferenceForm'],
      ['survey_preference', 'SurveyPrefrencesForm'],
      ['project_preference', 'ProjectPrefrencesForm'],
      ['application_settings', 'TenatPrefrencesForm'],
      ['search_preference', 'SearchPrefrencesForm'],
      ['task_preference', 'TaskPreferencesForm'],
      ['contract_preference', 'PrefixPreferenceForm'],
    ])('tab %s renders only %s', async (tab, component) => {
      h.modules.value = ALL
      const wrapper = mount()
      wrapper.vm.currentTab = tab
      await wrapper.vm.$nextTick()
      const forms = [
        'TenatPrefrencesForm',
        'RequestPrefrencesForm',
        'AssetPrefrencesForm',
        'SurveyPrefrencesForm',
        'ProjectPrefrencesForm',
        'AgentPreferenceForm',
        'PrefixPreferenceForm',
        'SearchPrefrencesForm',
        'TaskPreferencesForm',
      ]
      forms.forEach((name) => {
        expect(wrapper.findComponent({ name }).exists(), name).toBe(name === component)
      })
    })

    it('the tab component writes the selected key back', async () => {
      const wrapper = mount()
      wrapper.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'search_preference')
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.currentTab).toBe('search_preference')
      expect(wrapper.findComponent({ name: 'SearchPrefrencesForm' }).exists()).toBe(true)
    })

    it('starts on the tab named in the query and follows later query changes', async () => {
      h.route.query = { tab: 'search_preference' }
      const wrapper = mount()
      expect(wrapper.vm.currentTab).toBe('search_preference')
      h.route.query = { tab: 'survey_preference' }
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.currentTab).toBe('survey_preference')
      h.route.query = {}
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.currentTab).toBe('survey_preference')
    })
  })
})
