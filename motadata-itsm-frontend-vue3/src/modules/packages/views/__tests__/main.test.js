import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { mountWithPlugins } from '@tests/helpers/mount-helper'

const mockReplace = vi.fn()
vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useRouter: () => ({ replace: mockReplace }),
  }
})

const mockMyAllowedModules = ref(['admin.deployment'])
const mockAvailableModules = ref(['deployment'])

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: mockMyAllowedModules }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: mockAvailableModules }),
}))

import PackagesMain from '../main.vue'

const mount = (props = {}) =>
  mountWithPlugins(PackagesMain, {
    props,
    global: {
      stubs: {
        RouterView: { name: 'RouterView', template: '<div class="router-view-stub" />' },
      },
    },
  })

describe('packages/views/main.vue', () => {
  beforeEach(() => {
    mockReplace.mockClear()
    mockMyAllowedModules.value = ['admin.deployment']
    mockAvailableModules.value = ['deployment']
  })

  it('has component name PackagesModule', () => {
    const wrapper = mount()
    expect(wrapper.vm.$options.name).toBe('PackagesModule')
  })

  it('redirects to upgrade-plan when DEPLOYMENT not in availableModules', async () => {
    mockAvailableModules.value = []
    mount()
    await flushPromises()
    expect(mockReplace).toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })

  it('redirects to 404 when admin.deployment not in myAllowedModules', async () => {
    mockMyAllowedModules.value = []
    mount()
    await flushPromises()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('does not redirect when both checks pass', async () => {
    mount()
    await flushPromises()
    expect(mockReplace).not.toHaveBeenCalled()
  })

  it('handles undefined availableModules (defaults to empty array)', async () => {
    mockAvailableModules.value = undefined
    mount()
    await flushPromises()
    expect(mockReplace).toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })

  it('renders RouterView when permission granted', async () => {
    const wrapper = mount()
    await flushPromises()
    expect(wrapper.find('.router-view-stub').exists()).toBe(true)
  })

  it('does not render RouterView when permission denied', async () => {
    mockAvailableModules.value = []
    const wrapper = mount()
    await flushPromises()
    expect(wrapper.find('.router-view-stub').exists()).toBe(false)
  })
})
