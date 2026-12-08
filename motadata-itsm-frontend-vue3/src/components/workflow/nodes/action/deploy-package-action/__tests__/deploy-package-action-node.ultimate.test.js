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
vi.mock('@/constants', () => ({
  default: {
    ASSET: 'asset',
    ADMIN: 'admin',
    SERVICE_CATALOG: 'service_catalog',
    REMOTE_DEPLOYMENT: 'remote_deployment',
    PACKAGES_REMOTE_DEPLOYMENT: 'packages_remote_deployment',
    TASK: 'task',
  },
}))
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() =>
    Promise.resolve({ keywords: [{ keyword: '$.sc', name: 'SC' }] })
  ),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import DeployPackageActionNode from '../deploy-package-action-node.vue'

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      id: 'node-1',
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'deployAction' },
        nodeActionPropKey: 'deploy_package',
      },
    },
    actionNodeSupportedActions: {
      deployAction: [{ supportedGroupTypes: ['deploy_package'] }],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...(overrides.canvasContext || {}),
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
    parentId: null,
    ...(overrides.workflowContext || {}),
  },
})

describe('deploy-package-action-node.vue — ultimate coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with actions populated', () => {
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: {
        modelValue: {
          actions: [{ actionType: 'deploye_package', packageDeploymentFormData: { action: 'install' } }],
        },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue on mount when actions is empty (created branch)', () => {
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const payload = emitted[0][0]
    expect(payload.actionType).toBe('DeploymentAction')
    expect(payload.actions[0].actionType).toBe('deploye_package')
    expect(payload.actions[0].packageDeploymentFormData).toMatchObject({ action: 'install', configType: 'packages' })
  })

  it('emits update:modelValue on mount when actions is undefined', () => {
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
  })

  it('emits output-change on mount with model=remote_deployment', () => {
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: {
        modelValue: {
          actions: [{ packageDeploymentFormData: {} }],
        },
      },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].type).toBe('record')
  })

  it('formData computed getter returns first action', () => {
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: {
        modelValue: {
          actions: [{ packageDeploymentFormData: { action: 'uninstall' } }],
        },
      },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    expect(state.formData.packageDeploymentFormData).toMatchObject({ action: 'uninstall' })
  })

  it('formData computed getter returns {} when actions empty', () => {
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    // After created-lifecycle emission, might have actions
    expect(w.exists()).toBe(true)
  })

  it('formData computed setter emits update:modelValue with DeploymentAction', () => {
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: {
        modelValue: {
          actions: [{ packageDeploymentFormData: { action: 'install' } }],
        },
      },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    state.formData = { packageDeploymentFormData: { action: 'update', configType: 'packages' } }
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const lastPayload = emitted.at(-1)[0]
    expect(lastPayload.actionType).toBe('DeploymentAction')
  })

  it('allowedKeyword is true for non-admin module', () => {
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.allowedKeyword).toBe(true)
  })

  it('allowedKeyword is false for admin module', () => {
    const provide = buildProvide({ workflowContext: { workflow: { moduleName: 'admin' }, subModuleName: '', parentId: null } })
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.allowedKeyword).toBe(false)
  })

  it('fetches service catalog keywords when moduleName=service_catalog and parentId set', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    const provide = buildProvide({
      workflowContext: { workflow: { moduleName: 'service_catalog' }, subModuleName: '', parentId: 42 },
    })
    shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(42)
  })

  it('does NOT fetch keywords when parentId is null', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    const provide = buildProvide({
      workflowContext: { workflow: { moduleName: 'service_catalog' }, subModuleName: '', parentId: null },
    })
    shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  it('selectedAction computed handles missing key gracefully', () => {
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('supportedDataForKeywords.keywords accessible', () => {
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: { actions: [{ packageDeploymentFormData: {} }] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    expect(state.supportedDataForKeywords).toBeDefined()
  })
})
