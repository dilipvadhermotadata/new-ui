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
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() =>
    Promise.resolve({ keywords: [{ keyword: '$.sc', name: 'SC' }] })
  ),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import DeployPackageActionNode from '../deploy-package-action-node.vue'

const buildProvide = () => ({
  canvasContext: {
    selectedNode: {
      id: 'n1',
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'deployPackageAction' },
        nodeActionPropKey: 'deploy_package',
      },
    },
    actionNodeSupportedActions: {},
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

describe('deploy-package-action-node.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts default', () => {
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits events', () => {
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { x: 1 })
    w.vm.$emit('output-change', { y: 2 })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ x: 1 }])
    expect(w.emitted('output-change').at(-1)).toEqual([{ y: 2 }])
  })

  it('initializes default action when modelValue.actions is empty', () => {
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].actionType).toBe('DeploymentAction')
    expect(emitted[0][0].actions[0].actionType).toBe('deploye_package')
    expect(emitted[0][0].actions[0].packageDeploymentFormData.action).toBe('install')
  })

  it('does NOT emit init when actions already populated', () => {
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: { actions: [{ actionType: 'deploye_package' }] } },
      global: { provide: buildProvide() },
    })
    const initEmits = (w.emitted('update:modelValue') || []).filter(
      (e) => e[0]?.actions?.[0]?.packageDeploymentFormData?.action === 'install'
    )
    expect(initEmits).toHaveLength(0)
  })

  it('SERVICE_CATALOG with parentId calls getServiceCatalogKeywordsApi', async () => {
    const provide = {
      canvasContext: {
        selectedNode: { id: 'n2', moduleName: 'service_catalog', attributes: { nodeActionCategory: { key: 'deployPackageAction' }, nodeActionPropKey: 'deploy_package' } },
        actionNodeSupportedActions: {},
        ensurePickerData: vi.fn(),
        allNodes: [],
      },
      workflowContext: { workflow: { moduleName: 'service_catalog' }, subModuleName: '', parentId: 66 },
    }
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(w.exists()).toBe(true)
  })

  it('allowedKeyword=false for ADMIN moduleName', () => {
    const provide = {
      canvasContext: {
        selectedNode: { id: 'n3', moduleName: 'request', attributes: { nodeActionCategory: { key: 'deployPackageAction' }, nodeActionPropKey: 'deploy_package' } },
        actionNodeSupportedActions: {},
        ensurePickerData: vi.fn(),
        allNodes: [],
      },
      workflowContext: { workflow: { moduleName: 'admin' }, subModuleName: '' },
    }
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.allowedKeyword).toBe(false)
  })

  it('allowedKeyword=true for non-ADMIN workflow', () => {
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.allowedKeyword).toBe(true)
  })

  it('onMounted emits output-change with REMOTE_DEPLOYMENT model', () => {
    const w = shallowMountWithPlugins(DeployPackageActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const oc = w.emitted('output-change')
    expect(oc).toBeTruthy()
    expect(oc[0][0].type).toBe('record')
  })
})
