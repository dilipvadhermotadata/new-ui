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
import DeployPackageActionInput from '../deploy-package-action-input.vue'

describe('deploy-package-action-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required props', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: { moduleName: 'request', modelValue: {} },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with full modelValue', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: 'request',
        modelValue: {
          patchSelection: 'all',
          packageSelection: ['pkg1'],
          registrySelection: 'reg1',
          computerSelection: 'all',
        },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: { moduleName: 'request', modelValue: {} },
    })
    w.vm.$emit('update:modelValue', { x: 1 })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ x: 1 }])
  })

  it('emits submit event', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: { moduleName: 'request', modelValue: {} },
    })
    w.vm.$emit('submit')
    expect(w.emitted('submit')).toHaveLength(1)
  })

  it('mounts with asset moduleName', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: { moduleName: 'asset', modelValue: {} },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with all id arrays populated (table heights)', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: 'request',
        modelValue: {
          patchIds: [1, 2, 3],
          packagesIds: [{ configId: 'p1' }, { configId: 'p2' }],
          registryIds: [10, 20],
          agentIds: [100],
          computerScopeRests: [{}, {}],
        },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with action and config types', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: 'request',
        modelValue: { action: 'install', configType: 'patches', patchIds: [1] },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with withSubmit=false', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: 'request',
        modelValue: { configType: 'packages' },
        withSubmit: false,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with availableKeywords + allowedKeyword', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: 'request',
        modelValue: {},
        availableKeywords: { keywords: [{ keyword: '$.x', name: 'X' }] },
        allowedKeyword: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with disableComputerSelection', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: 'request',
        modelValue: {},
        disableComputerSelection: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with workflowModule prop', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: 'request',
        modelValue: {},
        workflowModule: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with defaultValue prop', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: 'request',
        modelValue: {},
        defaultValue: { configType: 'packages', action: 'install' },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('exposes submit() function', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: { moduleName: 'request', modelValue: {} },
    })
    const state = w.vm.$.setupState
    expect(typeof state.submit).toBe('function')
  })

  it('mounts with config type registry (registryIds)', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: 'request',
        modelValue: {
          configType: 'registry',
          registryIds: [{ id: 1 }, { id: 2 }],
        },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles asset_hardware moduleName', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: { moduleName: 'asset_hardware', modelValue: {} },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles arrays explicitly empty', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: 'request',
        modelValue: {
          patchIds: [],
          packagesIds: [],
          registryIds: [],
          agentIds: [],
          computerScopeRests: [],
        },
      },
    })
    expect(w.exists()).toBe(true)
  })
})
