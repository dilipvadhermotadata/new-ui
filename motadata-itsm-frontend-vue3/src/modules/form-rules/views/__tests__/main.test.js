import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useRouter: vi.fn(() => ({ replace: vi.fn() })),
    useRoute: vi.fn(() => ({ name: 'admin.form-rules', params: { moduleName: 'request' }, fullPath: '/form-rules/request' })),
  }
})

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({
    myAllowedModules: { value: ['admin.request_management', 'admin.change_management', 'admin.problem_management', 'admin.asset_management'] },
  })),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({
    availableModules: { value: ['request', 'change', 'problem', 'asset'] },
  })),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({
    setCurrentModule: vi.fn(),
  })),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request', PROBLEM: 'problem', CHANGE: 'change', TASK: 'task', ASSET: 'asset',
  },
}))

import { useRoute, useRouter } from 'vue-router'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import { useModulesStore } from '@/state/modulesStore'
import FormRulesMain from '../main.vue'

describe('FormRulesMain', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useRouter).mockReturnValue({ replace: vi.fn() })
    vi.mocked(useModulesStore).mockReturnValue({ setCurrentModule: vi.fn() })
    vi.mocked(usePreferenceComputed).mockReturnValue({
      myAllowedModules: { value: ['admin.request_management', 'admin.change_management', 'admin.problem_management', 'admin.asset_management'] },
    })
    vi.mocked(useLicenseComputed).mockReturnValue({
      availableModules: { value: ['request', 'change', 'problem', 'asset'] },
    })
  })

  it('renders without errors', () => {
    vi.mocked(useRoute).mockReturnValue({ name: 'admin.form-rules', params: { moduleName: 'request' }, fullPath: '/form-rules/request' })
    const wrapper = shallowMountWithPlugins(FormRulesMain)
    expect(wrapper.exists()).toBe(true)
  })

  it('sets hasPermission=true when moduleName is in allowed forms', () => {
    vi.mocked(useRoute).mockReturnValue({ name: 'admin.form-rules', params: { moduleName: 'request' }, fullPath: '/form-rules/request' })
    const wrapper = shallowMountWithPlugins(FormRulesMain)
    expect(wrapper.vm.hasPermission).toBe(true)
  })

  it('sets hasPermission=true for custom-script routes without checking modules', () => {
    vi.mocked(useRoute).mockReturnValue({ name: 'admin.form-rules.custom-script', params: {}, fullPath: '/form-rules/custom-script' })
    const wrapper = shallowMountWithPlugins(FormRulesMain)
    expect(wrapper.vm.hasPermission).toBe(true)
  })

  it('redirects to 404 when moduleName not in allowed forms', () => {
    const replace = vi.fn()
    vi.mocked(useRouter).mockReturnValue({ replace })
    vi.mocked(useRoute).mockReturnValue({ name: 'admin.form-rules', params: { moduleName: 'unknown-module' }, fullPath: '/form-rules/unknown-module' })
    shallowMountWithPlugins(FormRulesMain)
    expect(replace).toHaveBeenCalledWith({ name: '404' })
  })

  it('removes request from allowed when admin.request_management not in myAllowedModules', () => {
    vi.mocked(usePreferenceComputed).mockReturnValue({
      myAllowedModules: { value: [] },
    })
    vi.mocked(useLicenseComputed).mockReturnValue({
      availableModules: { value: ['request', 'change', 'problem', 'asset'] },
    })
    const replace = vi.fn()
    vi.mocked(useRouter).mockReturnValue({ replace })
    vi.mocked(useRoute).mockReturnValue({ name: 'admin.form-rules', params: { moduleName: 'request' }, fullPath: '/form-rules/request' })
    shallowMountWithPlugins(FormRulesMain)
    expect(replace).toHaveBeenCalledWith({ name: '404' })
  })

  it('removes request when not in availableModules license', () => {
    vi.mocked(usePreferenceComputed).mockReturnValue({
      myAllowedModules: { value: ['admin.request_management'] },
    })
    vi.mocked(useLicenseComputed).mockReturnValue({
      availableModules: { value: [] },
    })
    const replace = vi.fn()
    vi.mocked(useRouter).mockReturnValue({ replace })
    vi.mocked(useRoute).mockReturnValue({ name: 'admin.form-rules', params: { moduleName: 'request' }, fullPath: '/form-rules/request' })
    shallowMountWithPlugins(FormRulesMain)
    expect(replace).toHaveBeenCalledWith({ name: '404' })
  })

  it('calls setCurrentModule with form-rules', () => {
    const setCurrentModule = vi.fn()
    vi.mocked(useModulesStore).mockReturnValue({ setCurrentModule })
    vi.mocked(useRoute).mockReturnValue({ name: 'admin.form-rules', params: { moduleName: 'request' }, fullPath: '/form-rules/request' })
    shallowMountWithPlugins(FormRulesMain)
    expect(setCurrentModule).toHaveBeenCalledWith('form-rules')
  })
})
