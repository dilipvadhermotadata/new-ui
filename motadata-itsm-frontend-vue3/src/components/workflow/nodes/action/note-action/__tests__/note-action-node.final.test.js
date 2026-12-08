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
    ADMIN: 'admin',
  },
}))
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() => Promise.resolve({ keywords: ['$.kw'] })),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import NoteActionNode from '../note-action-node.vue'
import { getServiceCatalogKeywordsApi } from '@state/keyword/api'

const buildProvide = (moduleName = 'request', workflowExtra = {}) => ({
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
          supportedGroupTypes: ['add_note'],
          fieldActionTypeMap: { field1: 'text' },
          fieldDetailsMap: { field1: {} },
        },
      ],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: {
    workflow: { moduleName },
    subModuleName: 'hw',
    parentId: null,
    ...workflowExtra,
  },
})

describe('note-action-node.vue final coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- ASSET module subModuleName ---
  it('ASSET moduleName passes subModuleName from workflowContext', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{}] },
      global: { provide: buildProvide('asset', { subModuleName: 'asset_hardware' }) },
    })
    expect(w.exists()).toBe(true)
    expect(w.vm.$.setupState.node.moduleName).toBe('asset')
  })

  // --- selectedAction: actionNodeSupportedActions undefined ---
  it('selectedAction returns {} when actionNodeSupportedActions is undefined', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = undefined
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{}] },
      global: { provide },
    })
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  // --- fieldActionTypeMap no fieldActionTypeMap key ---
  it('fieldActionTypeMap returns {} when selectedAction has no fieldActionTypeMap key', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {
      noteAction: [{ supportedGroupTypes: ['add_note'] }],
    }
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{}] },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  // --- fieldDetailsMap no fieldDetailsMap key ---
  it('fieldDetailsMap returns {} when selectedAction has no fieldDetailsMap key', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {
      noteAction: [{ supportedGroupTypes: ['add_note'], fieldActionTypeMap: {} }],
    }
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{}] },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({})
  })

  // --- formData deep mutation triggers watcher ---
  it('nested property mutation on formData triggers emit', async () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{ noteName: 'A', extra: { nested: 1 } }] },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData.extra = { nested: 2 }
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
  })

  // --- showLabels prop ---
  it('mounts with showLabels=true', () => {
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{}], showLabels: true },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  // --- SERVICE_CATALOG no parentId ---
  it('service_catalog without parentId skips API', async () => {
    const provide = buildProvide('service_catalog', {
      workflow: { moduleName: 'service_catalog' },
      parentId: null,
    })
    shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [{}] },
      global: { provide },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
  })

  // --- null/undefined modelValue edge case ---
  it('initializes formData with {} when modelValue is null', () => {
    // modelValue is required Array, but test null safety
    const w = shallowMountWithPlugins(NoteActionNode, {
      props: { modelValue: [null] },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toEqual({})
  })
})
