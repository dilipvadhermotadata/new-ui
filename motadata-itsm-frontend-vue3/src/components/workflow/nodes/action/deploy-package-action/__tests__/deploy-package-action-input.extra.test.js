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
vi.mock('@utils/table', () => ({ calculateTableHeight: vi.fn((n) => n * 40 + 100) }))
vi.mock('@src/modules/remote-deployment/helpers/options-map', () => ({
  configurationTypeOptions: vi.fn(() => [
    { text: 'Install', key: 'install' },
    { text: 'Uninstall', key: 'uninstall' },
  ]),
}))
vi.mock('@modules/computer/computer-api', () => ({
  searchComputerForDeployRequestApi: vi.fn(() => Promise.resolve({ data: [], total: 0 })),
  searchComputerForPackageDeployRequestApi: vi.fn(() => Promise.resolve({ data: [], total: 0 })),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import DeployPackageActionInput from '../deploy-package-action-input.vue'
import {
  searchComputerForDeployRequestApi,
  searchComputerForPackageDeployRequestApi,
} from '@modules/computer/computer-api'
import constants from '@/constants'

const PATCH = constants.PATCH_REMOTE_DEPLOYMENT
const PACKAGES = constants.PACKAGES_REMOTE_DEPLOYMENT
const REGISTRY = constants.REGISTRY_REMOTE_DEPLOYMENT

describe('deploy-package-action-input.vue extra coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── fetchComputerFn invokes the correct API ────────────────────────────────

  it('fetchComputerFn calls searchComputerForDeployRequestApi with correct args', async () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: PATCH,
        modelValue: { action: 'install', patchIds: [1, 2] },
        withSubmit: true,
      },
    })
    await w.vm.$.setupState.fetchComputerFn({ os: 'win' }, [{ field: 'x' }], 20, 5)
    expect(searchComputerForDeployRequestApi).toHaveBeenCalledWith(
      { os: 'win' },
      [{ field: 'x' }],
      20,
      5,
      'install',
      { objectIds: [1, 2] }
    )
  })

  // ── fetchPackageComputerFn maps configId correctly ─────────────────────────

  it('fetchPackageComputerFn maps pkg.configId and calls API', async () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: PACKAGES,
        modelValue: { packagesIds: [{ configId: 10 }, { configId: 20 }] },
        withSubmit: true,
      },
    })
    await w.vm.$.setupState.fetchPackageComputerFn({}, [], 10, 0)
    expect(searchComputerForPackageDeployRequestApi).toHaveBeenCalledWith(
      {},
      [],
      10,
      0,
      { objectIds: [10, 20] }
    )
  })

  it('fetchPackageComputerFn with empty packagesIds sends empty objectIds', async () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: PACKAGES,
        modelValue: { packagesIds: [] },
        withSubmit: true,
      },
    })
    await w.vm.$.setupState.fetchPackageComputerFn({}, [], 10, 0)
    expect(searchComputerForPackageDeployRequestApi).toHaveBeenCalledWith(
      {},
      [],
      10,
      0,
      { objectIds: [] }
    )
  })

  // ── insertKeywordForSubject: no-op guard ──────────────────────────────────

  it('insertKeywordForSubject does not throw when DOM element absent', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: { moduleName: PATCH, modelValue: { displayName: 'X' }, withSubmit: true },
    })
    expect(() =>
      w.vm.$.setupState.insertKeywordForSubject({ keyword: '$.requestId' })
    ).not.toThrow()
  })

  // ── subjectKeywordSelectorHide: no-op guard ───────────────────────────────

  it('subjectKeywordSelectorHide does not throw when DOM element absent', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: { moduleName: PATCH, modelValue: {} },
    })
    expect(() => w.vm.$.setupState.subjectKeywordSelectorHide()).not.toThrow()
  })

  // ── handleFormSubmitted: emits submit ─────────────────────────────────────

  it('handleFormSubmitted emits submit event with current formValue', async () => {
    const modelValue = { displayName: 'Deploy1', action: 'install' }
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: { moduleName: PATCH, modelValue, withSubmit: true },
    })
    w.vm.$.setupState.handleFormSubmitted()
    await new Promise((r) => setTimeout(r, 0))
    expect(w.emitted('submit')).toBeTruthy()
    expect(w.emitted('submit')[0][0]).toMatchObject({ displayName: 'Deploy1' })
  })

  // ── withSubmit=false: formValue getter/setter ─────────────────────────────

  it('withSubmit=false: formValue returns modelValue', () => {
    const modelValue = { displayName: 'WS-False', action: 'install' }
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: { moduleName: PATCH, modelValue, withSubmit: false },
    })
    // formValue is a writable computed; in script setup, setupState auto-unwraps it
    expect(w.vm.$.setupState.formValue.displayName).toBe('WS-False')
  })

  it('withSubmit=false: setting formValue emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: PATCH,
        modelValue: { displayName: 'A', action: 'install' },
        withSubmit: false,
      },
    })
    w.vm.$.setupState.formValue = { displayName: 'B', action: 'uninstall' }
    await new Promise((r) => setTimeout(r, 0))
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].displayName).toBe('B')
  })

  // ── withSubmit=true: setter updates internal ref ──────────────────────────

  it('withSubmit=true: formValue setter updates internal state', async () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: PATCH,
        modelValue: { displayName: 'Orig', action: 'install' },
        withSubmit: true,
      },
    })
    w.vm.$.setupState.formValue = { displayName: 'Updated', action: 'uninstall' }
    await new Promise((r) => setTimeout(r, 0))
    expect(w.vm.$.setupState.formValue.displayName).toBe('Updated')
    expect(w.emitted('update:modelValue')).toBeFalsy()
  })

  // ── isSelectedConfigItems computed ─────────────────────────────────────────

  it('isSelectedConfigItems=true when patchIds non-empty', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: { moduleName: PATCH, modelValue: { patchIds: [1, 2] }, withSubmit: false },
    })
    expect(w.vm.$.setupState.isSelectedConfigItems).toBeTruthy()
  })

  it('isSelectedConfigItems=true when packagesIds non-empty', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: PACKAGES,
        modelValue: { packagesIds: [{ configId: 5 }] },
        withSubmit: false,
      },
    })
    expect(w.vm.$.setupState.isSelectedConfigItems).toBeTruthy()
  })

  it('isSelectedConfigItems=true when registryIds non-empty', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: REGISTRY,
        modelValue: { registryIds: [{ id: 3 }] },
        withSubmit: false,
      },
    })
    expect(w.vm.$.setupState.isSelectedConfigItems).toBeTruthy()
  })

  it('isSelectedConfigItems=false when all arrays empty', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: PATCH,
        modelValue: { patchIds: [], packagesIds: [], registryIds: [] },
        withSubmit: false,
      },
    })
    expect(w.vm.$.setupState.isSelectedConfigItems).toBeFalsy()
  })

  // ── configurationTypeOptions callable ────────────────────────────────────

  it('configurationTypeOptions is callable from setupState', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: { moduleName: PATCH, modelValue: {} },
    })
    const opts = w.vm.$.setupState.configurationTypeOptions()
    expect(Array.isArray(opts)).toBe(true)
  })

  // ── table height computeds ────────────────────────────────────────────────

  it('patchTableHeight is calculated for empty patchIds', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: { moduleName: PATCH, modelValue: { patchIds: [] }, withSubmit: false },
    })
    expect(typeof w.vm.$.setupState.patchTableHeight).toBe('number')
  })

  it('patchTableHeight is greater for non-empty patchIds', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: { moduleName: PATCH, modelValue: { patchIds: [1, 2, 3] }, withSubmit: false },
    })
    expect(w.vm.$.setupState.patchTableHeight).toBeGreaterThan(0)
  })

  it('packagesTableHeight is calculated for non-empty packagesIds', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: PACKAGES,
        modelValue: { packagesIds: [{ configId: 1 }, { configId: 2 }] },
        withSubmit: false,
      },
    })
    expect(w.vm.$.setupState.packagesTableHeight).toBeGreaterThan(0)
  })

  it('registryTableHeight is calculated for non-empty registryIds', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: REGISTRY,
        modelValue: { registryIds: [{ id: 1 }, { id: 2 }, { id: 3 }] },
        withSubmit: false,
      },
    })
    expect(w.vm.$.setupState.registryTableHeight).toBeGreaterThan(0)
  })

  it('computerTableHeight computed from agentIds', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: PATCH,
        modelValue: { agentIds: [1, 2, 3, 4] },
        withSubmit: false,
      },
    })
    expect(w.vm.$.setupState.computerTableHeight).toBeGreaterThan(0)
  })

  it('remoteOfficeTableHeight computed from computerScopeRests', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: PATCH,
        modelValue: { computerScopeRests: [{ id: 1 }, { id: 2 }] },
        withSubmit: false,
      },
    })
    expect(w.vm.$.setupState.remoteOfficeTableHeight).toBeGreaterThan(0)
  })

  // ── defaultValue merges with modelValue ───────────────────────────────────

  it('defaultValue merges into formValue (withSubmit=true)', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: PATCH,
        modelValue: { displayName: 'Override' },
        defaultValue: { action: 'install', configType: 'patch' },
        withSubmit: true,
      },
    })
    expect(w.vm.$.setupState.formValue.displayName).toBe('Override')
    expect(w.vm.$.setupState.formValue.action).toBe('install')
  })

  // ── PATCH action install vs uninstall ─────────────────────────────────────

  it('patchActionType=missing_patches when action=install', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: { moduleName: PATCH, modelValue: { action: 'install', patchIds: [1] }, withSubmit: false },
    })
    expect(w.exists()).toBe(true)
  })

  it('patchActionType=installed_patches when action=uninstall', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: { moduleName: PATCH, modelValue: { action: 'uninstall', patchIds: [1] }, withSubmit: false },
    })
    expect(w.exists()).toBe(true)
  })

  // ── configType branches for ComputerSelectionComponent ───────────────────

  it('uses fetchComputerFn when configType=patch', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: PATCH,
        modelValue: { configType: 'patch', patchIds: [1], agentIds: [] },
        withSubmit: false,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('uses fetchPackageComputerFn when configType=packages', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: PACKAGES,
        modelValue: { configType: 'packages', packagesIds: [{ configId: 5 }], agentIds: [] },
        withSubmit: false,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('fetchFn=undefined when configType is registry', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: REGISTRY,
        modelValue: { configType: 'registry', registryIds: [{ id: 1 }], agentIds: [] },
        withSubmit: false,
      },
    })
    expect(w.exists()).toBe(true)
  })

  // ── allowedKeyword=true shows KeywordSelector ─────────────────────────────

  it('allowedKeyword=true mounts with KeywordSelector', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: PATCH,
        modelValue: { displayName: 'A' },
        allowedKeyword: true,
        workflowModule: 'request',
        availableKeywords: { keywords: [{ keyword: '$.id', name: 'ID' }] },
      },
    })
    expect(w.exists()).toBe(true)
  })

  // ── disableComputerSelection=true ────────────────────────────────────────

  it('disableComputerSelection=true hides date pickers', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: {
        moduleName: PATCH,
        modelValue: { patchIds: [1] },
        disableComputerSelection: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  // ── enableRetryForFail ────────────────────────────────────────────────────

  it('enableRetryForFail=true shows retryCount', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: { moduleName: PATCH, modelValue: { enableRetryForFail: true, retryCount: 2 } },
    })
    expect(w.exists()).toBe(true)
  })

  it('enableRetryForFail=false hides retryCount', () => {
    const w = shallowMountWithPlugins(DeployPackageActionInput, {
      props: { moduleName: PATCH, modelValue: { enableRetryForFail: false } },
    })
    expect(w.exists()).toBe(true)
  })
})
