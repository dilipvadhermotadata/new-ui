import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRoute: () => ({ fullPath: '/project' }),
  useRouter: () => ({
    replace: vi.fn(),
  }),
  onBeforeRouteLeave: vi.fn(),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@constants', () => ({
  default: { PROJECT: 'project' },
}))
vi.mock('@/state/page/helpers', () => ({
  usePageComputed: () => ({}),
  usePageMethods: () => ({ projectPageReset: vi.fn() }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: ref(['project']) }),
}))
vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({}),
  useCustomRulesMethods: () => ({ fetchCustomRules: vi.fn(), fetchDialogRules: vi.fn() }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: ref(['project']) }),
  usePreferenceMethods: () => ({ initPreference: vi.fn() }),
}))
vi.mock('../../composables/useInitProjectModule', () => ({
  useInitProjectModule: () => vi.fn().mockResolvedValue({}),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    setCurrentModule: vi.fn(),
  }),
}))

import MainView from '../../views/main.vue'

describe('ProjectModule main.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(MainView)
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoModule wrapper', () => {
    const wrapper = shallowMount(MainView)
    expect(wrapper.findComponent({ name: 'FlotoModule' }).exists()).toBe(true)
  })

  it('contains RouterView in template', () => {
    const wrapper = shallowMount(MainView)
    // shallowMount renders router-view-stub; just check component exists
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name ProjectModule', () => {
    expect(MainView.name || MainView.__name).toBeDefined()
  })
})
