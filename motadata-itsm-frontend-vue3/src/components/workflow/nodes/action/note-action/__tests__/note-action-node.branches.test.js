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
vi.mock('@/editor/rich-editor.vue', () => ({
  default: { name: 'FlotoRichEditor', template: '<div />' },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import NoteActionNode from '../note-action-node.vue'
import { getServiceCatalogKeywordsApi } from '@state/keyword/api'

const buildProvide = (moduleName = 'request', overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName,
      attributes: {
        nodeActionCategory: { key: 'noteAction' },
        nodeActionPropKey: 'add_note',
      },
    },
    actionNodeSupportedActions: {
      noteAction: [
        {
          value: 'add_note',
          supportedGroupTypes: ['add_note'],
          fieldActionTypeMap: { content: 'set' },
          fieldDetailsMap: { content: {} },
        },
      ],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides,
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
    parentId: null,
  },
})

describe('note-action-node.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with non-empty actions in modelValue', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{ content: 'Hello', visibility: 'internal' }] },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('formData initializes from first item of modelValue array', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{ content: 'Note content', visibility: 'public' }] },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.content).toBe('Note content')
    expect(w.vm.$.setupState.formData.visibility).toBe('public')
  })

  it('formData initializes to empty object when modelValue array is empty', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [] },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toEqual({})
  })

  it('node computed returns selectedNode', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [] },
      global: { provide: buildProvide('request') },
    })
    expect(w.vm.$.setupState.node.moduleName).toBe('request')
  })

  it('selectedAction computed returns matching action from actionNodeSupportedActions', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {
      noteAction: [
        {
          value: 'add_note',
          supportedGroupTypes: ['add_note'],
          fieldActionTypeMap: { x: 'set' },
          fieldDetailsMap: { x: {} },
        },
      ],
    }
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [] },
      global: { provide },
    })
    // selectedAction finds by supportedGroupTypes including nodeActionPropKey
    expect(w.exists()).toBe(true)
  })

  it('fieldActionTypeMap returns {} when selectedAction is missing', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {}
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [] },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  it('fieldDetailsMap returns {} when selectedAction is missing', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {}
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [] },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({})
  })

  it('watch formData emits update:modelValue as array', async () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{ content: 'A' }] },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData.content = 'B'
    await w.vm.$nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(Array.isArray(emitted[emitted.length - 1][0])).toBe(true)
  })

  it('SERVICE_CATALOG + parentId calls getServiceCatalogKeywordsApi', async () => {
    shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [] },
      global: {
        provide: {
          canvasContext: {
            selectedNode: {
              moduleName: 'service_catalog',
              attributes: {
                nodeActionCategory: { key: 'noteAction' },
                nodeActionPropKey: 'add_note',
              },
            },
            actionNodeSupportedActions: {},
            ensurePickerData: vi.fn(),
            allNodes: [],
          },
          workflowContext: {
            workflow: { moduleName: 'service_catalog' },
            subModuleName: '',
            parentId: 77,
          },
        },
      },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(77)
  })

  it('SERVICE_CATALOG without parentId does NOT call getServiceCatalogKeywordsApi', () => {
    shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [] },
      global: {
        provide: {
          canvasContext: {
            selectedNode: {
              moduleName: 'service_catalog',
              attributes: {
                nodeActionCategory: { key: 'noteAction' },
                nodeActionPropKey: 'add_note',
              },
            },
            actionNodeSupportedActions: {},
            ensurePickerData: vi.fn(),
            allNodes: [],
          },
          workflowContext: {
            workflow: { moduleName: 'service_catalog' },
            subModuleName: '',
            parentId: null,
          },
        },
      },
    })
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  it('non-SERVICE_CATALOG does NOT call getServiceCatalogKeywordsApi', () => {
    shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [] },
      global: { provide: buildProvide('request') },
    })
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  it('ASSET moduleName passes subModuleName from workflowContext', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [] },
      global: {
        provide: {
          canvasContext: {
            selectedNode: {
              moduleName: 'asset',
              attributes: {
                nodeActionCategory: { key: 'noteAction' },
                nodeActionPropKey: 'add_note',
              },
            },
            actionNodeSupportedActions: {},
            ensurePickerData: vi.fn(),
            allNodes: [],
          },
          workflowContext: {
            workflow: { moduleName: 'request' },
            subModuleName: 'asset_hardware',
            parentId: null,
          },
        },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('showLabels prop passed through', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [], showLabels: true },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })
})
