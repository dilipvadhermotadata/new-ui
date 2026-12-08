import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/state/license/helpers', async () => {
  const { ref } = await import('vue')
  return {
    useLicenseComputed: vi.fn(() => ({
      aiEnabled: ref(true),
    })),
  }
})

vi.mock('@/state/preference/helpers', async () => {
  const { ref } = await import('vue')
  return {
    usePreferenceComputed: vi.fn(() => ({
      myAllowedModules: ref(['admin.ai']),
    })),
    usePreferenceMethods: vi.fn(() => ({})),
  }
})

const mockRouter = {
  replace: vi.fn(),
  push: vi.fn(),
}
const mockRoute = { fullPath: '/smart-suggestions', params: {} }

vi.mock('vue-router', () => ({
  useRoute: vi.fn(() => mockRoute),
  useRouter: vi.fn(() => mockRouter),
}))

import SmartSuggestionsMain from '../main.vue'

describe('SmartSuggestionsModule (main.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors when permissions are met', () => {
    const wrapper = shallowMount(SmartSuggestionsMain)
    expect(wrapper.exists()).toBe(true)
  })

  it('sets hasPermission to true when all checks pass', () => {
    const wrapper = shallowMount(SmartSuggestionsMain)
    const state = wrapper.vm.$.setupState
    expect(state.hasPermission).toBe(true)
  })

  it('redirects to 404 when admin.ai not in myAllowedModules', async () => {
    const { usePreferenceComputed } = await import('@/state/preference/helpers')
    const { ref } = await import('vue')
    vi.mocked(usePreferenceComputed).mockReturnValueOnce({
      myAllowedModules: ref([]),
    })
    shallowMount(SmartSuggestionsMain)
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: '404' })
  })

  it('redirects to 404 when aiEnabled is false', async () => {
    const { useLicenseComputed } = await import('@/state/license/helpers')
    const { ref } = await import('vue')
    vi.mocked(useLicenseComputed).mockReturnValueOnce({
      aiEnabled: ref(false),
    })
    shallowMount(SmartSuggestionsMain)
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: '404' })
  })
})
