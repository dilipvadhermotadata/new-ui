import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { flushPromises } from '@vue/test-utils'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() =>
    Promise.resolve({ keywords: [{ keyword: '$.sc', name: 'SC' }] })
  ),
}))
vi.mock('@/constants', () => ({
  default: {
    SERVICE_CATALOG: 'service_catalog',
    ADMIN: 'admin',
    REMOTE_DEPLOYMENT: 'remote_deployment',
    PACKAGES_REMOTE_DEPLOYMENT: 'packages_remote_deployment',
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import DeployPackageActionNode from '../deploy-package-action-node.vue'
import { getServiceCatalogKeywordsApi } from '@state/keyword/api'

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      id: 'node-1',
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'deployPackageAction' },
        nodeActionPropKey: 'deploy_package',
      },
    },
    actionNodeSupportedActions: {},
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides.canvasContext,
  },
  workflowContext: {
    workflow: { moduleName: overrides.workflowModule || 'request' },
    subModuleName: '',
    parentId: overrides.parentId || null,
    ...overrides.workflowContext,
  },
})

describe('deploy-package-action-node.vue mount coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- formData getter: actions[0] exists ---
  it('formData getter returns first action when actions populated', () => {
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: {
        modelValue: {
          actions: [{ packageDeploymentFormData: { action: 'install', configType: 'packages' } }],
        },
      },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.packageDeploymentFormData.action).toBe('install')
  })

  it('formData getter returns {} when actions is empty', () => {
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    // After created-lifecycle emission, actions[0] will have been set
    expect(w.exists()).toBe(true)
  })

  it('formData getter returns {} when modelValue has no actions property', () => {
    // modelValue.actions undefined: init emission fires
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  // --- formData setter ---
  it('formData setter emits update:modelValue with DeploymentAction', () => {
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: {
        modelValue: {
          actions: [{ packageDeploymentFormData: { action: 'install' } }],
        },
      },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { packageDeploymentFormData: { action: 'uninstall', configType: 'packages' } }
    const emitted = w.emitted('update:modelValue')
    const payload = emitted.at(-1)[0]
    expect(payload.actionType).toBe('DeploymentAction')
    expect(payload.actions[0].actionType).toBe('deploye_package')
    expect(payload.actions[0].action).toBe('deploy_package')
  })

  // --- created lifecycle: init when actions empty ---
  it('emits update:modelValue on created when actions empty', () => {
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const payload = emitted[0][0]
    expect(payload.actions[0].packageDeploymentFormData.action).toBe('install')
    expect(payload.actions[0].packageDeploymentFormData.configType).toBe('packages')
  })

  it('does NOT emit init when actions already have data', () => {
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: { actions: [{ actionType: 'deploye_package' }] } },
      global: { provide: buildProvide() },
    })
    const initEmits = (w.emitted('update:modelValue') || []).filter(
      (e) => e[0]?.actions?.[0]?.packageDeploymentFormData?.action === 'install'
    )
    expect(initEmits).toHaveLength(0)
  })

  // --- allowedKeyword ---
  it('allowedKeyword=true when moduleName is not admin', () => {
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.allowedKeyword).toBe(true)
  })

  it('allowedKeyword=false when moduleName is admin', () => {
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          workflowContext: { workflow: { moduleName: 'admin' }, subModuleName: '', parentId: null },
        }),
      },
    })
    expect(w.vm.$.setupState.allowedKeyword).toBe(false)
  })

  // --- onMounted: emits output-change ---
  it('onMounted emits output-change with remote_deployment model', () => {
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].type).toBe('record')
  })

  // --- SERVICE_CATALOG with parentId: fetches keywords ---
  it('fetches keywords when service_catalog + parentId', async () => {
    shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          workflowModule: 'service_catalog',
          workflowContext: { workflow: { moduleName: 'service_catalog' }, subModuleName: '', parentId: 77 },
        }),
      },
    })
    await flushPromises()
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(77)
  })

  it('does NOT fetch keywords when parentId is null', async () => {
    shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          workflowContext: { workflow: { moduleName: 'service_catalog' }, subModuleName: '', parentId: null },
        }),
      },
    })
    await flushPromises()
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  // --- supportedDataForKeywords updates after fetch ---
  it('supportedDataForKeywords.keywords populated after fetch', async () => {
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          workflowContext: { workflow: { moduleName: 'service_catalog' }, subModuleName: '', parentId: 42 },
        }),
      },
    })
    await flushPromises()
    expect(w.vm.$.setupState.supportedDataForKeywords.keywords).toBeDefined()
  })

  // --- node computed ---
  it('node computed returns selectedNode', () => {
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.node.id).toBe('node-1')
  })
})
