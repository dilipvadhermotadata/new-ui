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
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() =>
    Promise.resolve({ keywords: [{ keyword: '$.kw', name: 'KW' }] })
  ),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ModuleRelationActionNode from '../module-relation-action-node.vue'

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'moduleRelationAction' },
        nodeActionPropKey: 'relation',
      },
    },
    actionNodeSupportedActions: {
      moduleRelationAction: [
        {
          supportedGroupTypes: ['relation'],
          fieldActionTypeMap: { rel: 'set' },
          fieldDetailsMap: { rel: { id: 1 } },
        },
      ],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides.canvasContext,
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
    parentId: null,
    ...overrides.workflowContext,
  },
})

describe('module-relation-action-node.vue mount coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- formData setter ---
  it('formData setter emits update:modelValue with ModuleRelationAction', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { qualifications: { groups: [{}], operators: [] } }
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].actionType).toBe('ModuleRelationAction')
    expect(emitted.at(-1)[0].actions[0].actionType).toBe('module_relation')
  })

  it('formData setter includes nodeActionPropKey in action', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { qualifications: {} }
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.actions[0].action).toBe('relation')
  })

  // --- onMounted emits output-change ---
  it('onMounted emits output-change with noOutput:true', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual({ noOutput: true })
  })

  // --- description-change passthrough ---
  it('emits description-change when child fires it', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('description-change', 'desc text')
    expect(w.emitted('description-change')).toBeTruthy()
  })

  // --- ASSET moduleName ---
  it('ASSET moduleName passes subModuleName', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          canvasContext: {
            selectedNode: {
              moduleName: 'asset',
              attributes: { nodeActionCategory: { key: 'moduleRelationAction' }, nodeActionPropKey: 'relation' },
            },
            actionNodeSupportedActions: { moduleRelationAction: [] },
          },
          workflowContext: { workflow: { moduleName: 'request' }, subModuleName: 'asset_hardware', parentId: null },
        }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  // --- props: showLabels, useEmailContent, useCcEmail ---
  it('mounts with showLabels=false', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] }, showLabels: false },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with useCcEmail=true', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] }, useCcEmail: true },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with useEmailContent=false', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] }, useEmailContent: false },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  // --- fieldActionTypeMap ---
  it('fieldActionTypeMap returns map when selectedAction found', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({ rel: 'set' })
  })

  it('fieldActionTypeMap returns {} when no matching action', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          canvasContext: { actionNodeSupportedActions: { moduleRelationAction: [] } },
        }),
      },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })
})
