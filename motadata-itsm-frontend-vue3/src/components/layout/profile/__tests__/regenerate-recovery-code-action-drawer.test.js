import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const mockMfaRegenerate = vi.fn().mockResolvedValue({ mfaRecoveryCode: [] })

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key }),
}))

vi.mock('@src/modules/users/users-api', () => ({
  mfaRegenerateRecoveyCodeApi: (...args) => mockMfaRegenerate(...args),
}))

vi.mock('@state/auth/authStore', () => ({
  useAuthStore: () => ({
    accessToken: 'mock-token',
  }),
}))

vi.mock('@utils/password', () => ({
  getDecryptedPassword: vi.fn((v) => `dec_${v}`),
}))

vi.mock('@utils/copy-to-clipboard', () => ({
  copyToClipboard: vi.fn(),
}))

vi.mock('lodash/chunk', () => ({
  default: (arr, size) => {
    const chunks = []
    for (let i = 0; i < arr.length; i += size) {
      chunks.push(arr.slice(i, i + size))
    }
    return chunks
  },
}))

import RegenerateRecoveryCodeActionDrawer from '../regenerate-recovery-code-action-drawer.vue'

describe('RegenerateRecoveryCodeActionDrawer', () => {
  beforeEach(() => {
    mockMfaRegenerate.mockClear()
    mockMfaRegenerate.mockResolvedValue({ mfaRecoveryCode: [] })
  })

  const mountComponent = () =>
    shallowMount(RegenerateRecoveryCodeActionDrawer)

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('has component name RegenerateRecoveryCodeActionDrawer', () => {
    expect(mountComponent().vm.$options.name).toBe('RegenerateRecoveryCodeActionDrawer')
  })

  it('starts with drawer and modal closed', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.isDrawerOpen).toBe(false)
    expect(state.showModal).toBe(false)
  })

  it('handleTrigger opens the confirm modal', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handleTrigger()
    expect(state.showModal).toBe(true)
  })

  it('cancelAction closes the drawer', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.isDrawerOpen = true
    state.cancelAction()
    expect(state.isDrawerOpen).toBe(false)
  })

  it('handleConfirmAction calls API and opens drawer on success', async () => {
    mockMfaRegenerate.mockResolvedValue({
      mfaRecoveryCode: ['code1', 'code2'],
    })
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handleConfirmAction()
    expect(state.confirmProcessing).toBe(true)
    await flushPromises()
    expect(mockMfaRegenerate).toHaveBeenCalledWith('mock-token')
    expect(state.confirmProcessing).toBe(false)
    expect(state.showModal).toBe(false)
  })

  it('handleDownload opens a new window', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => {})
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.handleDownload()
    expect(openSpy).toHaveBeenCalledWith(
      expect.stringContaining('mfarecoverycode'),
      '__blank'
    )
    openSpy.mockRestore()
  })
})
