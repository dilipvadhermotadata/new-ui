import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/state/license/helpers', async () => {
  const { ref } = await import('vue')
  return {
    useLicenseComputed: vi.fn(() => ({
      availableModules: ref(['request', 'problem', 'change']),
    })),
  }
})

vi.mock('@/state/preference/helpers', async () => {
  const { ref } = await import('vue')
  return {
    usePreferenceComputed: vi.fn(() => ({
      myAllowedModules: ref(['admin.request_management', 'admin.problem_management', 'admin.ai']),
    })),
    usePreferenceMethods: vi.fn(() => ({})),
  }
})

vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({
    getModuleRoute: vi.fn((module, route, args) => ({
      name: `${module}${route ? '.' + route : ''}`,
      ...args,
    })),
  })),
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    KNOWLEDGE: 'knowledge',
    PURCHASE: 'purchase',
    PROJECT: 'project',
  },
}))

const mockRouter = {
  replace: vi.fn(),
  push: vi.fn(),
}
const mockRoute = { fullPath: '/smart-suggestions', query: { type: 'request' }, params: {} }

vi.mock('vue-router', () => ({
  useRoute: vi.fn(() => mockRoute),
  useRouter: vi.fn(() => mockRouter),
}))

vi.mock('../components/suggestions-details.vue', () => ({
  default: { name: 'SuggestionsDetails', template: '<div />' },
}))

import SmartSuggestionList from '../list.vue'

describe('SmartSuggestion (list.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors when valid type query param', () => {
    const wrapper = shallowMount(SmartSuggestionList)
    expect(wrapper.exists()).toBe(true)
  })

  it('moduleName is set to route.query.type when valid', () => {
    const wrapper = shallowMount(SmartSuggestionList)
    const state = wrapper.vm.$.setupState
    expect(state.moduleName).toBe('request')
  })

  it('redirects to 404 when moduleName is not valid', async () => {
    const { useRoute } = await import('vue-router')
    vi.mocked(useRoute).mockReturnValueOnce({
      fullPath: '/smart-suggestions',
      query: { type: 'invalid_type' },
      params: {},
    })
    shallowMount(SmartSuggestionList)
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: '404' })
  })

  it('redirects to 404 when no type query param', async () => {
    const { useRoute } = await import('vue-router')
    vi.mocked(useRoute).mockReturnValueOnce({
      fullPath: '/smart-suggestions',
      query: {},
      params: {},
    })
    shallowMount(SmartSuggestionList)
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: '404' })
  })

  it('builds availableModules based on myAllowedModules', () => {
    const wrapper = shallowMount(SmartSuggestionList)
    const state = wrapper.vm.$.setupState
    expect(state.availableModules).toContain('request')
    expect(state.availableModules).toContain('problem')
  })

  it('handleModuleChange calls router.replace with correct route', () => {
    const wrapper = shallowMount(SmartSuggestionList)
    const state = wrapper.vm.$.setupState
    state.handleModuleChange('problem')
    expect(mockRouter.replace).toHaveBeenCalled()
  })
})
