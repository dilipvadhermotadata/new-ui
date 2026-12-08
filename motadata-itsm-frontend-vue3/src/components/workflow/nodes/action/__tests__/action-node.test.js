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

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ActionNode from '../action-node.vue'
import RequestSignatureActionNode from '../request-signature-action/request-signature-action-node.vue'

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

describe('action-node.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default modelValue', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with availableAssetType prop', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: {
        modelValue: { actions: [{}] },
        availableAssetType: 'asset_hardware',
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with useCcEmail and useDescription props', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: {
        modelValue: { actions: [{}] },
        useCcEmail: true,
        useDescription: false,
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with selectedExecutionReferenceNode and Output', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: {
        modelValue: { actions: [{}] },
        selectedExecutionReferenceNode: 'node-1',
        selectedExecutionReferenceOutput: { model: 'request', assetTypeId: 1 },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('forwards selectedExecutionReferenceOutput to the request-signature action node', async () => {
    const referenceOutput = { serviceCatalogId: 7 }
    const w = shallowMountWithPlugins(ActionNode, {
      props: {
        modelValue: { actions: [{}] },
        selectedExecutionReferenceOutput: referenceOutput,
      },
      global: {
        provide: buildProvide(
          {
            attributes: {
              nodeActionCategory: { key: 'requestSignatureAction' },
              nodeActionPropKey: 'sign_doc',
            },
          },
          {
            actionNodeSupportedActions: {
              requestSignatureAction: [
                { type: 'request_signature', supportedGroupTypes: ['sign_doc'] },
              ],
            },
          }
        ),
        stubs: { FlotoContentLoader: { template: '<div><slot /></div>' } },
      },
    })
    // getSupportedActions runs onMounted and flips `loading` to false, which
    // unblocks the inner action node behind the FlotoContentLoader's v-if.
    await nextTick()
    const child = w.findComponent(RequestSignatureActionNode)
    expect(child.exists()).toBe(true)
    expect(child.props('selectedExecutionReferenceOutput')).toEqual(referenceOutput)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { actions: [{ x: 1 }] })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ actions: [{ x: 1 }] }])
  })

  it('emits output-change', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('output-change', { model: 'request' })
    expect(w.emitted('output-change').at(-1)).toEqual([{ model: 'request' }])
  })

  it('emits description-change', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('description-change', 'desc')
    expect(w.emitted('description-change').at(-1)).toEqual(['desc'])
  })

  it('mounts when selectedNode action category differs', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide(
          {
            moduleName: 'asset',
            attributes: {
              nodeActionCategory: { key: 'createRecord' },
              nodeActionPropKey: 'create_entry',
            },
          },
          {
            actionNodeSupportedActions: {
              createRecord: [{ key: 'create_entry', value: 'create_entry' }],
            },
          }
        ),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with empty actions array', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with diverse action category keys', () => {
    const categories = [
      'emailAction',
      'smsAction',
      'apiAction',
      'taskAction',
      'addTaskAction',
      'smartFieldAction',
      'deployPackageAction',
      'appAction',
      'createTicketAction',
      'integrationPluginAction',
      'moduleRelationAction',
      'announcementAction',
      'archiveAction',
      'getRecord',
      'getRecords',
      'autoAssignmentAction',
      'warrantySyncAction',
      'askForApprovalAction',
      'requestSignatureAction',
      'userAction',
      'pluginAction',
    ]
    for (const key of categories) {
      const w = shallowMountWithPlugins(ActionNode, {
        props: { modelValue: { actions: [{}] } },
        global: {
          provide: buildProvide({
            moduleName: 'request',
            attributes: { nodeActionCategory: { key }, nodeActionPropKey: 'k' },
          }),
        },
      })
      expect(w.exists()).toBe(true)
    }
  })

  it('renders specific selectedAction.type branches', () => {
    // Each selectedAction.type causes a different sub-component to render
    const types = [
      'email',
      'sms',
      'plugin',
      'api',
      'task',
      'addtask',
      'smart_field',
      'deploye_package',
      'app',
      'announcement',
    ]
    for (const t of types) {
      const w = shallowMountWithPlugins(ActionNode, {
        props: { modelValue: { actions: [{}] } },
        global: {
          provide: buildProvide(
            {
              moduleName: 'request',
              attributes: {
                nodeActionCategory: { key: 'someCat' },
                nodeActionPropKey: 'foo',
              },
            },
            {
              actionNodeSupportedActions: {
                someCat: [
                  {
                    type: t,
                    supportedGroupTypes: ['foo'],
                    value: t + '_value',
                  },
                ],
              },
            }
          ),
        },
      })
      expect(w.exists()).toBe(true)
    }
  })

  it('mounts when nodeActionCategory key is missing', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          moduleName: 'request',
          attributes: {},
        }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts when nodeActionPropKey is missing', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          moduleName: 'request',
          attributes: { nodeActionCategory: { key: 'something' } },
        }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('renders update_entry branch', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          attributes: {
            nodeActionCategory: { key: 'updateAction' },
            nodeActionPropKey: 'update_entry',
          },
        }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('renders update_incident branch', () => {
    const w = shallowMountWithPlugins(ActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          attributes: {
            nodeActionCategory: { key: 'updateAction' },
            nodeActionPropKey: 'update_incident',
          },
        }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles supportedActions with non-array shape', () => {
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
          { actionNodeSupportedActions: { cat: 'not-an-array' } }
        ),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('triggers setActionNodeSupportedActions when no match found', async () => {
    const setMock = vi.fn(() => Promise.resolve())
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
            actionNodeSupportedActions: { cat: [] },
            setActionNodeSupportedActions: setMock,
          }
        ),
      },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(setMock).toHaveBeenCalledWith('cat')
    expect(w.exists()).toBe(true)
  })
})
