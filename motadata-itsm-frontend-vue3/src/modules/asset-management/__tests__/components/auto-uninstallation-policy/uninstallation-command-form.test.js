import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
}))

vi.mock('@/modules/asset-management/components/shared/platform-uninstall-action.vue', () => ({
  default: {
    name: 'PlatformUninstallAction',
    props: ['formData', 'variant', 'disabled', 'detectedCommands'],
    template: '<div class="platform-action-stub"/>',
  },
}))

import UninstallCommandForm from '@/modules/asset-management/components/auto-uninstallation-policy/uninstallation-command-form.vue'

describe('UninstallCommandForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountComponent = (formData) =>
    shallowMount(UninstallCommandForm, {
      props: { formData: formData ?? { uninstallCommandType: 'pre_uninstall_command' } },
      global: { plugins: [createPinia()] },
    })

  it('renders the OS-tabbed PlatformUninstallAction in policy variant', () => {
    const wrapper = mountComponent()
    const child = wrapper.findComponent({ name: 'PlatformUninstallAction' })
    expect(child.exists()).toBe(true)
    expect(child.props('variant')).toBe('policy')
  })

  it('seeds an empty platform map when no actions or legacy fields exist', () => {
    const formData = {}
    mountComponent(formData)
    expect(Object.keys(formData.platformActionMap)).toEqual(['windows', 'unix', 'mac'])
  })

  it('hydrates the tabs from platformActions', () => {
    const formData = {
      platformActions: [
        {
          platform: 'unix',
          actionType: 'script_uninstall_command',
          uninstallScript: '#!/bin/bash',
          scriptType: 'sh',
        },
      ],
    }
    mountComponent(formData)
    expect(formData.platformActionMap.unix.uninstallScript).toBe('#!/bin/bash')
  })

  it('seeds the Windows tab from legacy flat fields', () => {
    const formData = {
      uninstallCommandType: 'custom_uninstall_command',
      silentUninstallCommand: 'msiexec /x {GUID} /qn',
    }
    mountComponent(formData)
    expect(formData.platformActionMap.windows.actionType).toBe('custom_uninstall_command')
    expect(formData.platformActionMap.windows.silentUninstallCommand).toBe('msiexec /x {GUID} /qn')
  })

  it('exposes detectedCommands built from the seeded map', () => {
    const formData = {
      uninstallCommandType: 'pre_uninstall_command',
      silentUninstallCommand: 'msiexec /x {GUID} /qn',
    }
    const wrapper = mountComponent(formData)
    expect(wrapper.vm.$.setupState.detectedCommands.windows).toBe('msiexec /x {GUID} /qn')
  })
})
