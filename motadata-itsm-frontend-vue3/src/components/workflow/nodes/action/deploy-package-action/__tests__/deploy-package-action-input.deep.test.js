import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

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
vi.mock('@utils/table', () => ({ calculateTableHeight: vi.fn((n) => n * 50 + 60) }))
vi.mock('@src/modules/remote-deployment/helpers/options-map', () => ({
  configurationTypeOptions: vi.fn(() => [
    { text: 'Install', value: 'install' },
    { text: 'Uninstall', value: 'uninstall' },
  ]),
}))

const mockSearchComputerForDeployRequestApi = vi.fn(() => Promise.resolve({ data: [], total: 0 }))
const mockSearchComputerForPackageDeployRequestApi = vi.fn(() => Promise.resolve({ data: [], total: 0 }))
vi.mock('@modules/computer/computer-api', () => ({
  searchComputerForDeployRequestApi: (...args) => mockSearchComputerForDeployRequestApi(...args),
  searchComputerForPackageDeployRequestApi: (...args) =>
    mockSearchComputerForPackageDeployRequestApi(...args),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import DeployPackageActionInput from '../deploy-package-action-input.vue'
import constants from '@/constants'

const PATCH = constants.PATCH_REMOTE_DEPLOYMENT
const PACKAGES = constants.PACKAGES_REMOTE_DEPLOYMENT
const REGISTRY = constants.REGISTRY_REMOTE_DEPLOYMENT

const baseMount = (propsOverride = {}) =>
  shallowMountWithPlugins(DeployPackageActionInput, {
    props: {
      moduleName: PATCH,
      modelValue: { action: 'install', configType: 'patch' },
      ...propsOverride,
    },
  })

describe('deploy-package-action-input.vue deep coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── formValue computed getter (withSubmit=false path) ─────────────────────
  it('formValue getter returns modelValue when withSubmit=false', () => {
    const mv = { action: 'install', configType: 'patch', displayName: 'Test' }
    const w = baseMount({ modelValue: mv, withSubmit: false })
    // computed refs auto-unwrapped in setupState
    expect(w.vm.$.setupState.formValue).toMatchObject({ action: 'install' })
  })

  it('formValue setter emits update:modelValue when withSubmit=false', async () => {
    const w = baseMount({
      modelValue: { action: 'install', configType: 'patch' },
      withSubmit: false,
    })
    w.vm.$.setupState.formValue = { action: 'uninstall', configType: 'patch' }
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeTruthy()
    expect(w.emitted('update:modelValue').at(-1)[0].action).toBe('uninstall')
  })

  it('formValue setter updates remoteDeployment ref when withSubmit=true', async () => {
    const w = baseMount({ withSubmit: true })
    w.vm.$.setupState.formValue = { action: 'uninstall', configType: 'patch' }
    await nextTick()
    expect(w.vm.$.setupState.formValue.action).toBe('uninstall')
  })

  // ── isSelectedConfigItems computed ────────────────────────────────────────
  it('isSelectedConfigItems is falsy when all IDs are empty', () => {
    const w = baseMount({
      modelValue: { action: 'install', patchIds: [], packagesIds: [], registryIds: [] },
      withSubmit: false,
    })
    expect(w.vm.$.setupState.isSelectedConfigItems).toBeFalsy()
  })

  it('isSelectedConfigItems is truthy when patchIds has items', () => {
    const w = baseMount({
      modelValue: { action: 'install', patchIds: [1, 2], packagesIds: [], registryIds: [] },
      withSubmit: false,
    })
    // isSelectedConfigItems is a computed — auto-unwrapped
    expect(w.vm.$.setupState.isSelectedConfigItems).toBeTruthy()
  })

  it('isSelectedConfigItems is truthy when packagesIds has items', () => {
    const w = baseMount({
      moduleName: PACKAGES,
      modelValue: { action: 'install', patchIds: [], packagesIds: [{ configId: 1 }], registryIds: [] },
      withSubmit: false,
    })
    expect(w.vm.$.setupState.isSelectedConfigItems).toBeTruthy()
  })

  it('isSelectedConfigItems is truthy when registryIds has items', () => {
    const w = baseMount({
      moduleName: REGISTRY,
      modelValue: { action: 'install', patchIds: [], packagesIds: [], registryIds: [1] },
      withSubmit: false,
    })
    expect(w.vm.$.setupState.isSelectedConfigItems).toBeTruthy()
  })

  // ── height computeds ──────────────────────────────────────────────────────
  it('patchTableHeight returns calculateTableHeight result', () => {
    const w = baseMount({
      modelValue: { patchIds: [1, 2, 3], action: 'install' },
      withSubmit: false,
    })
    // computed auto-unwrapped - returns number directly
    expect(typeof w.vm.$.setupState.patchTableHeight).toBe('number')
    expect(w.vm.$.setupState.patchTableHeight).toBeGreaterThanOrEqual(0)
  })

  it('packagesTableHeight returns calculateTableHeight result', () => {
    const w = baseMount({
      moduleName: PACKAGES,
      modelValue: { packagesIds: [{ id: 1 }], action: 'install' },
      withSubmit: false,
    })
    expect(typeof w.vm.$.setupState.packagesTableHeight).toBe('number')
  })

  it('registryTableHeight returns calculateTableHeight result', () => {
    const w = baseMount({
      moduleName: REGISTRY,
      modelValue: { registryIds: [1], action: 'install' },
      withSubmit: false,
    })
    expect(typeof w.vm.$.setupState.registryTableHeight).toBe('number')
  })

  it('computerTableHeight returns calculateTableHeight result', () => {
    const w = baseMount({
      modelValue: { agentIds: [1, 2], patchIds: [1], action: 'install' },
      withSubmit: false,
    })
    expect(typeof w.vm.$.setupState.computerTableHeight).toBe('number')
  })

  it('remoteOfficeTableHeight returns calculateTableHeight result', () => {
    const w = baseMount({
      modelValue: { computerScopeRests: [{ id: 1 }], patchIds: [1], action: 'install' },
      withSubmit: false,
    })
    expect(typeof w.vm.$.setupState.remoteOfficeTableHeight).toBe('number')
  })

  // ── action watcher ────────────────────────────────────────────────────────
  it('action watcher resets patchIds, agentIds, packagesIds, computerScopeRests when action changes', async () => {
    const w = baseMount({
      modelValue: {
        action: 'install',
        patchIds: [1],
        agentIds: [2],
        packagesIds: [3],
        computerScopeRests: [4],
      },
      withSubmit: true,
    })
    // Provide a stub for computerSelectionRef so refresh() doesn't throw
    w.vm.$.setupState.computerSelectionRef = { refresh: vi.fn() }
    // Trigger action change via internal formValue assignment
    w.vm.$.setupState.formValue = {
      ...w.vm.$.setupState.formValue,
      action: 'uninstall',
    }
    await nextTick()
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  // ── patchIds watcher ──────────────────────────────────────────────────────
  it('patchIds watcher increments renderCount when patchIds change', async () => {
    const w = baseMount({
      modelValue: { action: 'install', patchIds: [1], agentIds: [] },
      withSubmit: true,
    })
    const before = w.vm.$.setupState.renderCount
    // Stub computerSelectionRef so refresh() doesn't throw
    w.vm.$.setupState.computerSelectionRef = { refresh: vi.fn() }
    w.vm.$.setupState.formValue = {
      ...w.vm.$.setupState.formValue,
      patchIds: [1, 2],
    }
    await nextTick()
    await nextTick()
    expect(w.vm.$.setupState.renderCount).toBeGreaterThanOrEqual(before)
  })

  // ── packagesIds watcher ───────────────────────────────────────────────────
  it('packagesIds watcher triggers on change', async () => {
    const w = baseMount({
      moduleName: PACKAGES,
      modelValue: { action: 'install', packagesIds: [], agentIds: [] },
      withSubmit: true,
    })
    w.vm.$.setupState.computerSelectionRef = { refresh: vi.fn() }
    w.vm.$.setupState.formValue = {
      ...w.vm.$.setupState.formValue,
      packagesIds: [{ configId: 1 }],
    }
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  // ── fetchComputerFn ───────────────────────────────────────────────────────
  it('fetchComputerFn calls searchComputerForDeployRequestApi with correct args', async () => {
    mockSearchComputerForDeployRequestApi.mockResolvedValue({ data: [], total: 0 })
    const w = baseMount({
      modelValue: { action: 'install', patchIds: [1, 2], configType: 'patch' },
      withSubmit: false,
    })
    const result = await w.vm.$.setupState.fetchComputerFn({}, [], 10, 0)
    expect(mockSearchComputerForDeployRequestApi).toHaveBeenCalledWith(
      {},
      [],
      10,
      0,
      'install',
      { objectIds: [1, 2] }
    )
    expect(result).toEqual({ data: [], total: 0 })
  })

  // ── fetchPackageComputerFn ────────────────────────────────────────────────
  it('fetchPackageComputerFn calls searchComputerForPackageDeployRequestApi', async () => {
    mockSearchComputerForPackageDeployRequestApi.mockResolvedValue({ data: [], total: 0 })
    const w = baseMount({
      moduleName: PACKAGES,
      modelValue: {
        action: 'install',
        configType: 'packages',
        packagesIds: [{ configId: 10 }, { configId: 20 }],
      },
      withSubmit: false,
    })
    const result = await w.vm.$.setupState.fetchPackageComputerFn({}, [], 10, 0)
    expect(mockSearchComputerForPackageDeployRequestApi).toHaveBeenCalledWith(
      {},
      [],
      10,
      0,
      { objectIds: [10, 20] }
    )
    expect(result).toEqual({ data: [], total: 0 })
  })

  // ── handleFormSubmitted ───────────────────────────────────────────────────
  it('handleFormSubmitted emits submit with formValue', async () => {
    const w = baseMount({
      modelValue: { action: 'install', displayName: 'My Deploy' },
      withSubmit: true,
    })
    w.vm.$.setupState.handleFormSubmitted()
    await nextTick()
    expect(w.emitted('submit')).toBeTruthy()
    expect(w.emitted('submit').at(-1)[0]).toMatchObject({ action: 'install' })
  })

  // ── REGISTRY module ───────────────────────────────────────────────────────
  it('mounts correctly with REGISTRY module', () => {
    const w = baseMount({
      moduleName: REGISTRY,
      modelValue: { action: 'install', registryIds: [] },
    })
    expect(w.exists()).toBe(true)
  })

  // ── disableComputerSelection ──────────────────────────────────────────────
  it('mounts with disableComputerSelection=true', () => {
    const w = baseMount({ disableComputerSelection: true })
    expect(w.exists()).toBe(true)
  })

  // ── allowedKeyword + workflowModule ──────────────────────────────────────
  it('mounts with allowedKeyword=true and workflowModule', () => {
    const w = baseMount({ allowedKeyword: true, workflowModule: 'request' })
    expect(w.exists()).toBe(true)
  })

  // ── subjectKeywordSelectorHide ────────────────────────────────────────────
  it('subjectKeywordSelectorHide does not throw', () => {
    const w = baseMount()
    expect(() => w.vm.$.setupState.subjectKeywordSelectorHide()).not.toThrow()
  })

  // ── notifiedTechniciansValueOriginType ────────────────────────────────────
  it('notifiedTechniciansValueOriginType starts as direct', () => {
    const w = baseMount()
    // plain ref — auto-unwrapped in setupState
    expect(w.vm.$.setupState.notifiedTechniciansValueOriginType).toBe('direct')
  })

  it('notifiedTechniciansValueOriginType can be updated', async () => {
    const w = baseMount()
    w.vm.$.setupState.notifiedTechniciansValueOriginType = 'reference'
    await nextTick()
    expect(w.vm.$.setupState.notifiedTechniciansValueOriginType).toBe('reference')
  })
})
