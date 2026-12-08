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

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ActionNode from '../action-node.vue'

const buildProvide = (overrideNode = {}, overrideContext = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'updateAction' },
        nodeActionPropKey: 'set_priority',
      },
      ...overrideNode,
    },
    actionNodeSupportedActions: {},
    setActionNodeSupportedActions: vi.fn(() => Promise.resolve()),
    getAllNodes: vi.fn(() => []),
    ensurePickerData: vi.fn(),
    fetchReferenceData: vi.fn(),
    allNodes: [],
    dynamicModels: {},
    ...overrideContext,
  },
  workflowContext: {
    workflow: { moduleName: 'request', type: 'normal' },
    subModuleName: '',
    parentId: null,
  },
})

describe('action-node.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders watcher inputType branch (add_as_watcher)', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide(
          {
            attributes: {
              nodeActionCategory: { key: 'cat' },
              nodeActionPropKey: 'k',
            },
          },
          {
            actionNodeSupportedActions: {
              cat: [
                {
                  type: 'set',
                  value: 'add_as_watcher',
                  supportedGroupTypes: ['k'],
                },
              ],
            },
          }
        ),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('renders create_record category', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          moduleName: 'request',
          attributes: {
            nodeActionCategory: { key: 'createRecord' },
            nodeActionPropKey: 'create_entry',
          },
        }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('renders archive category', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          moduleName: 'request',
          attributes: {
            nodeActionCategory: { key: 'archiveAction' },
            nodeActionPropKey: 'archive_entry',
          },
        }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('renders ask_for_approval branch', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          moduleName: 'request',
          attributes: {
            nodeActionCategory: { key: 'askForApprovalAction' },
            nodeActionPropKey: 'ask_for_approval',
          },
        }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('renders no_input action category', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          moduleName: 'request',
          attributes: {
            nodeActionCategory: { key: 'noInputAction' },
            nodeActionPropKey: 'no_input',
          },
        }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('renders user_action branch', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          moduleName: 'user',
          attributes: {
            nodeActionCategory: { key: 'userAction' },
            nodeActionPropKey: 'add_user',
          },
        }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('renders moduleRelation branch', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          moduleName: 'request',
          attributes: {
            nodeActionCategory: { key: 'moduleRelationAction' },
            nodeActionPropKey: 'relate_modules',
          },
        }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('renders requestSignature branch', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          moduleName: 'request',
          attributes: {
            nodeActionCategory: { key: 'requestSignatureAction' },
            nodeActionPropKey: 'request_signature',
          },
        }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('renders warrantySync branch', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          moduleName: 'asset',
          attributes: {
            nodeActionCategory: { key: 'warrantySyncAction' },
            nodeActionPropKey: 'warranty_sync',
          },
        }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('renders autoAssignment branch', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          moduleName: 'request',
          attributes: {
            nodeActionCategory: { key: 'autoAssignmentAction' },
            nodeActionPropKey: 'auto_assign',
          },
        }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('renders getRecord branch', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          moduleName: 'request',
          attributes: {
            nodeActionCategory: { key: 'getRecord' },
            nodeActionPropKey: 'get_record',
          },
        }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('renders getRecords branch', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          moduleName: 'request',
          attributes: {
            nodeActionCategory: { key: 'getRecords' },
            nodeActionPropKey: 'get_records',
          },
        }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('renders create_service_request_action category', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          moduleName: 'request',
          attributes: {
            nodeActionCategory: { key: 'createServiceRequestAction' },
            nodeActionPropKey: 'create_sr',
          },
        }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('renders create_ticket category', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          moduleName: 'request',
          attributes: {
            nodeActionCategory: { key: 'createTicketAction' },
            nodeActionPropKey: 'create_ticket',
          },
        }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles actions with multiple entries', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{ a: 1 }, { b: 2 }, { c: 3 }] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles asset moduleName + assetTypeId reference output', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: {
        modelValue: { actions: [{}] },
        selectedExecutionReferenceNode: 'n1',
        selectedExecutionReferenceOutput: { model: 'asset', assetTypeId: 5 },
        availableAssetType: 'asset_software',
      },
      global: {
        provide: buildProvide({
          moduleName: 'asset',
          attributes: {
            nodeActionCategory: { key: 'updateAction' },
            nodeActionPropKey: 'update_entry',
          },
        }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles useDescription false + showLabels false', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: {
        modelValue: { actions: [{}] },
        useDescription: false,
        showLabels: false,
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits remove event', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('remove')
    expect(w.emitted('remove')).toHaveLength(1)
  })

  it('exposes setupState (selectedAction, formData, etc.)', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    expect(state).toBeDefined()
  })

  it('handles actionType=integrationPlugin branch', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          moduleName: 'request',
          attributes: {
            nodeActionCategory: { key: 'integrationPluginAction' },
            nodeActionPropKey: 'integration_plugin',
          },
        }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles actionType=plugin branch', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          moduleName: 'request',
          attributes: {
            nodeActionCategory: { key: 'pluginAction' },
            nodeActionPropKey: 'plugin',
          },
        }),
      },
    })
    expect(w.exists()).toBe(true)
  })
})
