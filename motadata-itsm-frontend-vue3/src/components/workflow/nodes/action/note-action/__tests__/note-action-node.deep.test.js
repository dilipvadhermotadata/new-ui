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
vi.mock('@/constants', () => ({
  default: {
    SERVICE_CATALOG: 'service_catalog',
    ASSET: 'asset',
  },
}))
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() => Promise.resolve({ keywords: ['kw1', 'kw2'] })),
}))
vi.mock('./note-action-input.vue', () => ({
  default: { name: 'NoteActionInput', template: '<div />' },
}))
vi.mock('../note-action-input.vue', () => ({
  default: { name: 'NoteActionInput', template: '<div />' },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import NoteActionNode from '../note-action-node.vue'

const buildProvide = (overrides = {}, workflowOverrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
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
          fieldActionTypeMap: { field1: 'text' },
          fieldDetailsMap: { field1: {} },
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
    ...workflowOverrides,
  },
})

describe('note-action-node.vue deep coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- formData initialization ---
  it('initializes formData from modelValue[0]', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{ content: 'My note', visibility: 'internal' }] },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.content).toBe('My note')
    expect(w.vm.$.setupState.formData.visibility).toBe('internal')
  })

  it('initializes formData with empty object when modelValue is empty array', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [] },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toEqual({})
  })

  // --- node computed ---
  it('node computed returns canvasContext.selectedNode', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{}] },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.node.moduleName).toBe('request')
  })

  // --- selectedAction computed ---
  it('selectedAction finds matching action', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{}] },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    expect(state.selectedAction.value).toBe('add_note')
  })

  it('selectedAction returns {} when no match', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{}] },
      global: {
        provide: buildProvide({ actionNodeSupportedActions: { noteAction: [] } }),
      },
    })
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  // --- fieldActionTypeMap ---
  it('fieldActionTypeMap returns from selectedAction', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{}] },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({ field1: 'text' })
  })

  it('fieldActionTypeMap returns {} when selectedAction has no fieldActionTypeMap', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{}] },
      global: {
        provide: buildProvide({
          actionNodeSupportedActions: {
            noteAction: [{ value: 'add_note', supportedGroupTypes: ['add_note'] }],
          },
        }),
      },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  // --- fieldDetailsMap ---
  it('fieldDetailsMap returns from selectedAction', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{}] },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({ field1: {} })
  })

  it('fieldDetailsMap returns {} when selectedAction is empty', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{}] },
      global: {
        provide: buildProvide({ actionNodeSupportedActions: { noteAction: [] } }),
      },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({})
  })

  // --- formData watcher ---
  it('formData deep watch emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{ content: 'A' }] },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData.content = 'B'
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0]).toEqual([w.vm.$.setupState.formData])
  })

  it('formData watcher emits array wrapping formData', async () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{ content: 'X' }] },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData.visibility = 'public'
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    const last = emitted[emitted.length - 1][0]
    expect(Array.isArray(last)).toBe(true)
    expect(last[0].visibility).toBe('public')
  })

  // --- service catalog keywords ---
  it('fetches keywords when service_catalog and parentId', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    const provide = buildProvide(
      {},
      { workflow: { moduleName: 'service_catalog' }, subModuleName: '', parentId: 99 }
    )
    shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{}] },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(99)
  })

  it('does not fetch keywords when not service_catalog', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{}] },
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  it('service catalog keywords populate supportedDataForKeywords', async () => {
    const { getServiceCatalogKeywordsApi } = await import('@state/keyword/api')
    getServiceCatalogKeywordsApi.mockResolvedValueOnce({ keywords: ['$.kw1', '$.kw2'] })
    const provide = buildProvide(
      {},
      { workflow: { moduleName: 'service_catalog' }, subModuleName: '', parentId: 7 }
    )
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{}] },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 10))
    await nextTick()
    expect(w.vm.$.setupState.supportedDataForKeywords.keywords).toEqual(['$.kw1', '$.kw2'])
  })
})
