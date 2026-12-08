import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const { mockReplace, mockSetCurrentModule } = vi.hoisted(() => ({
  mockReplace: vi.fn(),
  mockSetCurrentModule: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRouter: vi.fn(() => ({ replace: mockReplace })),
  useRoute: vi.fn(() => ({ fullPath: '/admin/request-management' })),
  RouterView: { name: 'RouterView', template: '<div />' },
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({
    myAllowedModules: { value: ['admin.request_management'] },
  })),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ setCurrentModule: mockSetCurrentModule })),
}))

import Main from '../main.vue'
import { usePreferenceComputed } from '@/state/preference/helpers'

describe('views/main.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  const mountMain = (allowedModules = ['admin.request_management']) => {
    usePreferenceComputed.mockReturnValue({
      myAllowedModules: { value: allowedModules },
    })
    return shallowMount(Main, {
      global: {
        mocks: { $route: { fullPath: '/admin/request-management' } },
        stubs: {
          RouterView: true,
          FlotoModule: { name: 'FlotoModule', template: '<div><slot /></div>' },
        },
      },
    })
  }

  it('renders RouterView when user has admin.request_management permission', () => {
    const wrapper = mountMain(['admin.request_management'])
    expect(wrapper.findComponent({ name: 'RouterView' }).exists()).toBe(true)
  })

  it('redirects to 404 when user lacks admin.request_management permission', () => {
    mountMain([])
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('does not render RouterView when permission is missing', () => {
    const wrapper = mountMain([])
    expect(wrapper.findComponent({ name: 'RouterView' }).exists()).toBe(false)
  })

  it('calls setCurrentModule("request-management") on mount', () => {
    mountMain()
    expect(mockSetCurrentModule).toHaveBeenCalledWith('request-management')
  })
})
