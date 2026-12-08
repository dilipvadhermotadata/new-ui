/**
 * @testType Component
 * @covers src/modules/patch-management/views/main.vue
 * @description Tests the PatchManagement main entry view including module access control,
 * current module registration, and redirect behavior for unauthorized access.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const mockReplace = vi.fn()
vi.mock('vue-router', () => ({
  useRoute: () => ({ fullPath: '/patch-management' }),
  useRouter: () => ({ replace: mockReplace }),
}))

const mockSetCurrentModule = vi.fn()
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ setCurrentModule: mockSetCurrentModule }),
}))

let mockAllowedModules = ['admin.patch_management']
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: { value: mockAllowedModules },
  }),
}))

import PatchManagementMain from '../main.vue'

describe('PatchManagement Main View', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockAllowedModules = ['admin.patch_management']
  })

  it('renders without errors', () => {
    expect(shallowMount(PatchManagementMain).exists()).toBe(true)
  })

  it('sets current module to patch-management', () => {
    shallowMount(PatchManagementMain)
    expect(mockSetCurrentModule).toHaveBeenCalledWith('patch-management')
  })

  it('sets hasPermission to true when module is allowed', () => {
    const wrapper = shallowMount(PatchManagementMain)
    expect(wrapper.vm.hasPermission).toBe(true)
  })

  it('redirects to 404 when module not allowed', () => {
    mockAllowedModules = []
    shallowMount(PatchManagementMain)
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })
})
