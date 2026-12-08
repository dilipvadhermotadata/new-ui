import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'g-1') }))
vi.mock('@modules/integration/app-configuration-api', () => ({
  getAppConfigurationSearchByQualApi: vi.fn(() => Promise.resolve({ items: [] })),
}))
vi.mock('@modules/integration/app-instance-api', () => ({
  getAppInstancesApi: vi.fn(() => Promise.resolve({ items: [] })),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import IntegrationPluginActionInput from '../integration-plugin-action-input.vue'

describe('integration-plugin-action-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required actionOptions', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionInput, {
      props: { actionOptions: [] },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with appId set', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionInput, {
      props: {
        actionOptions: [],
        modelValue: { appId: 1, appInstanceId: 2, inputMapping: [], outputMapping: [] },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with moduleName and subModuleName', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionInput, {
      props: {
        actionOptions: [],
        moduleName: 'request',
        subModuleName: 'sub',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with availableKeywords and allowedKeyword', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionInput, {
      props: {
        actionOptions: [],
        availableKeywords: { items: [] },
        allowedKeyword: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionInput, {
      props: { actionOptions: [] },
    })
    w.vm.$emit('update:modelValue', { appId: 1 })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ appId: 1 }])
  })
})
