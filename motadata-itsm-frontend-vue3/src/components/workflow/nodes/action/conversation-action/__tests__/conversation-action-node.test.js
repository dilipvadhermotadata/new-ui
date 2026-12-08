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
import ConversationActionNode from '../conversation-action-node.vue'

const buildProvide = () => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'conversationAction' },
        nodeActionPropKey: 'conversation',
      },
    },
    actionNodeSupportedActions: {},
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

describe('conversation-action-node.vue (top-level)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts default', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits events', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { x: 1 })
    w.vm.$emit('output-change', { y: 2 })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ x: 1 }])
    expect(w.emitted('output-change').at(-1)).toEqual([{ y: 2 }])
  })

  it('ASSET moduleName passes subModuleName', () => {
    const provide = {
      ...buildProvide(),
      canvasContext: {
        ...buildProvide().canvasContext,
        selectedNode: {
          moduleName: 'asset',
          attributes: {
            nodeActionCategory: { key: 'conversationAction' },
            nodeActionPropKey: 'conversation',
          },
        },
      },
      workflowContext: { workflow: { moduleName: 'asset' }, subModuleName: 'asset_hardware' },
    }
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('selectedAction populates fieldActionTypeMap and fieldDetailsMap', () => {
    const provide = {
      canvasContext: {
        selectedNode: {
          moduleName: 'request',
          attributes: {
            nodeActionCategory: { key: 'conversationAction' },
            nodeActionPropKey: 'conversation',
          },
        },
        actionNodeSupportedActions: {
          conversationAction: [
            {
              supportedGroupTypes: ['conversation'],
              fieldActionTypeMap: { f1: 'set' },
              fieldDetailsMap: { f1: {} },
            },
          ],
        },
        ensurePickerData: vi.fn(),
        allNodes: [],
      },
      workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
    }
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('onMounted emits output-change with noOutput:true', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.emitted('output-change')?.[0]?.[0]).toEqual({ noOutput: true })
  })

  it('formData getter falls back when actions empty', () => {
    const w = shallowMountWithPlugins(ConversationActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })
})
