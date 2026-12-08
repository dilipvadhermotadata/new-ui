import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { ref } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'

const mockReplace = vi.fn()

vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useRouter: () => ({ replace: mockReplace }),
  }
})

vi.mock('@constants', () => ({
  default: { CONTRACT: 'contract' },
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(),
}))

import Main from '../../views/main.vue'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useLicenseComputed } from '@/state/license/helpers'

const buildRouter = () =>
  createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { template: '<div />' } }],
  })

const mountMain = ({ allowedModules = [], availableModules = [] } = {}) => {
  usePreferenceComputed.mockReturnValueOnce({
    myAllowedModules: ref(allowedModules),
  })
  useLicenseComputed.mockReturnValueOnce({
    availableModules: ref(availableModules),
  })
  return shallowMount(Main, {
    global: { plugins: [buildRouter()] },
  })
}

describe('ContractManagementModule (views/main.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  describe('permission check — admin.contract_management module', () => {
    it('redirects to 404 when admin.contract_management is missing', () => {
      mountMain({ allowedModules: [], availableModules: ['contract'] })
      expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
    })

    it('redirects to 404 when allowed modules list is empty', () => {
      mountMain({ allowedModules: [], availableModules: [] })
      expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
    })

    it('redirects to 404 when other modules are present but not admin.contract_management', () => {
      mountMain({
        allowedModules: ['admin', 'admin.user_management'],
        availableModules: ['contract'],
      })
      expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
    })
  })

  describe('license check — contract module availability', () => {
    it('redirects to upgrade-plan when contract is not in available license modules', () => {
      mountMain({
        allowedModules: ['admin.contract_management'],
        availableModules: [],
      })
      expect(mockReplace).toHaveBeenCalledWith({ name: 'upgrade-plan' })
    })

    it('redirects to upgrade-plan when other modules are licensed but not contract', () => {
      mountMain({
        allowedModules: ['admin.contract_management'],
        availableModules: ['asset', 'request'],
      })
      expect(mockReplace).toHaveBeenCalledWith({ name: 'upgrade-plan' })
    })

    it('does NOT redirect to upgrade-plan when contract IS in available modules', () => {
      mountMain({
        allowedModules: ['admin.contract_management'],
        availableModules: ['contract'],
      })
      expect(mockReplace).not.toHaveBeenCalledWith({ name: 'upgrade-plan' })
    })
  })

  describe('permission check order — module check before license check', () => {
    it('redirects to 404 (not upgrade-plan) when module is missing even if license is present', () => {
      mountMain({
        allowedModules: [],
        availableModules: ['contract'],
      })
      expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
      expect(mockReplace).not.toHaveBeenCalledWith({ name: 'upgrade-plan' })
    })
  })

  describe('successful permission grant', () => {
    it('does NOT redirect when both module and license conditions are met', () => {
      mountMain({
        allowedModules: ['admin.contract_management'],
        availableModules: ['contract'],
      })
      expect(mockReplace).not.toHaveBeenCalled()
    })

    it('renders RouterView when all conditions pass', () => {
      const wrapper = mountMain({
        allowedModules: ['admin.contract_management'],
        availableModules: ['contract'],
      })
      expect(wrapper.find('.stub-RouterView').exists()).toBe(true)
    })

    it('does NOT render RouterView when permission is denied', () => {
      const wrapper = mountMain({ allowedModules: [], availableModules: [] })
      expect(wrapper.find('.stub-RouterView').exists()).toBe(false)
    })

    it('does NOT render RouterView when license check fails', () => {
      const wrapper = mountMain({
        allowedModules: ['admin.contract_management'],
        availableModules: [],
      })
      expect(wrapper.find('.stub-RouterView').exists()).toBe(false)
    })
  })
})
