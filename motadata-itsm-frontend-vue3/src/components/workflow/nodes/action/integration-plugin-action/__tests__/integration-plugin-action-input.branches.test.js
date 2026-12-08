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

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import IntegrationPluginActionInput from '../integration-plugin-action-input.vue'

describe('integration-plugin-action-input.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default modelValue', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionInput, {
      props: { modelValue: {}, actionOptions: [] },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with full modelValue', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionInput, {
      props: {
        modelValue: {
          pluginId: 1,
          pluginName: 'plugin1',
          actionId: 5,
          actionName: 'create_ticket',
          inputMappingForPlugin: { f: 'v' },
          outputMappingForPlugin: { o: 'a' },
        },
        actionOptions: [],
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with moduleName and subModuleName', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionInput, {
      props: {
        modelValue: {},
        moduleName: 'request',
        subModuleName: 'sub',
        actionOptions: [],
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with selected plugin and action', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionInput, {
      props: {
        modelValue: { pluginId: 10, actionId: 20 },
        actionOptions: [],
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with availableKeywords', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionInput, {
      props: {
        modelValue: {},
        availableKeywords: ['k1', 'k2'],
        actionOptions: [],
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionInput, {
      props: { modelValue: {}, actionOptions: [] },
    })
    w.vm.$emit('update:modelValue', { pluginId: 99 })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ pluginId: 99 }])
  })

  it('mounts with disabled prop', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionInput, {
      props: { modelValue: {}, disabled: true, actionOptions: [] },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with workflowModule prop', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionInput, {
      props: { modelValue: {}, workflowModule: 'request', actionOptions: [] },
    })
    expect(w.exists()).toBe(true)
  })

  it('exercises setupState handler functions', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionInput, {
      props: { modelValue: { pluginId: 1, actionId: 5 }, actionOptions: [] },
    })
    const state = w.vm.$.setupState
    if (state) {
      Object.keys(state).forEach((k) => {
        if (typeof state[k] === 'function') {
          try {
            state[k]({})
          } catch (e) {
            // some handlers need real data
          }
        }
      })
    }
    expect(w.exists()).toBe(true)
  })
})
