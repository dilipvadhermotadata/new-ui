import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import * as router from 'vue-router'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', async () => {
  const { reactive } = await import('vue')
  const state = reactive({ params: {}, query: {}, meta: {}, name: 'test-route' })
  return {
    useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
    useRoute: () => state,
    __state: state,
  }
})
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/modules/organization/components/asset-preferences-form.vue', () => ({
  default: {
    template: '<div class="c-prefs" />',
    name: 'AssetPreferencesForm',
    props: ['type', 'hideTabs', 'availableFields'],
  },
}))
vi.mock(
  '@/modules/asset-management/components/mandatory-software/mandatory-software-container.vue',
  () => ({
    default: { template: '<div class="c-mandatory" />', name: 'MandatorySoftwareContainer' },
  })
)
vi.mock(
  '@/modules/asset-management/components/prohibited-software-rule/prohibited-software-rule-container.vue',
  () => ({
    default: { template: '<div class="c-prohibited" />', name: 'ProhibitedSoftwareRule' },
  })
)
vi.mock(
  '../../components/software-normalization-rule/software-normalization-rule-container.vue',
  () => ({ default: { template: '<div class="c-norm" />', name: 'SoftwareNormalizationRule' } })
)
vi.mock(
  '../../components/auto-uninstallation-policy/auto-uninstallation-policy-container.vue',
  () => ({
    default: { template: '<div class="c-auto" />', name: 'AutoUninstallationPolicyContainer' },
  })
)

import AssetSoftwareRules from '../../views/asset-software-rules.vue'

describe('AssetSoftwareRules view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(AssetSoftwareRules, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes currentTab to software_type_settings', () => {
    const wrapper = shallowMount(AssetSoftwareRules, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.currentTab).toBe('software_type_settings')
  })

  it('currentTab can be changed', () => {
    const wrapper = shallowMount(AssetSoftwareRules, {
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.currentTab = 'prohibited_software_rule'
    expect(wrapper.vm.currentTab).toBe('prohibited_software_rule')
  })
})

describe('AssetSoftwareRules tabs', () => {
  const mountIt = () =>
    mount(AssetSoftwareRules, {
      global: {
        plugins: [createPinia()],
        stubs: {
          AdminPage: { template: '<div><slot /></div>' },
          MTab: { props: ['activeKey'], template: '<div><slot /></div>' },
        },
      },
    })

  beforeEach(() => {
    router.__state.query = {}
  })

  it('renders only the software type settings tab by default with its field config', () => {
    const w = mountIt()
    const prefs = w.findComponent({ name: 'AssetPreferencesForm' })
    expect(prefs.props()).toMatchObject({
      type: 'software_type_settings',
      hideTabs: true,
      availableFields: ['defaultSoftwareType'],
    })
    expect(w.find('.c-prohibited').exists()).toBe(false)
    expect(w.find('.c-mandatory').exists()).toBe(false)
  })

  it.each([
    ['prohibited_software_rule', '.c-prohibited'],
    ['mandatory_software', '.c-mandatory'],
    ['software_normalization_rule', '.c-norm'],
    ['auto_uninstallation_policy', '.c-auto'],
  ])('opens the %s tab from the query string', (tab, selector) => {
    router.__state.query = { tab }
    const w = mountIt()
    expect(w.find(selector).exists()).toBe(true)
    expect(w.findComponent({ name: 'AssetPreferencesForm' }).exists()).toBe(false)
  })

  it('follows later changes of the tab query but ignores an empty one', async () => {
    const w = mountIt()
    router.__state.query = { tab: 'mandatory_software' }
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.currentTab).toBe('mandatory_software')
    router.__state.query = {}
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.currentTab).toBe('mandatory_software')
  })

  it('switches content when the tab model changes', async () => {
    const w = mountIt()
    w.vm.$.setupState.currentTab = 'software_normalization_rule'
    await w.vm.$nextTick()
    expect(w.find('.c-norm').exists()).toBe(true)
  })
})
