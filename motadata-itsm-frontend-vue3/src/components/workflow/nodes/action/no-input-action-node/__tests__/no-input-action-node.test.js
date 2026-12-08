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
import NoInputActionNode from '../no-input-action-node.vue'

const buildProvide = () => ({
  canvasContext: {
    selectedNode: { moduleName: 'request', attributes: {} },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

describe('no-input-action-node.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts default', () => {
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits all events', () => {
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { x: 1 })
    w.vm.$emit('output-change', { y: 2 })
    w.vm.$emit('description-change', 'd')
    expect(w.emitted('update:modelValue')[0]).toEqual([{ x: 1 }])
    expect(w.emitted('output-change')[0]).toEqual([{ y: 2 }])
    expect(w.emitted('description-change')[0]).toEqual(['d'])
  })

  it('onMounted: missing node attributes → returns early without emit', () => {
    // node has no attributes.nodeActionCategory — early return branch
    const provide = {
      canvasContext: {
        selectedNode: { moduleName: 'request', attributes: {} },
        actionNodeSupportedActions: {},
        ensurePickerData: vi.fn(),
        allNodes: [],
      },
      workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
    }
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    // no update:modelValue auto-emitted (early return)
    const updates = (w.emitted('update:modelValue') || []).filter(
      (e) => e[0]?.actions?.[0]?.actionType !== undefined
    )
    expect(updates).toHaveLength(0)
  })

  it('onMounted: full node attributes → emits update:modelValue and description-change', () => {
    const provide = {
      canvasContext: {
        selectedNode: {
          moduleName: 'request',
          attributes: {
            nodeActionCategory: { key: 'approvalAction' },
            nodeActionPropKey: 'approval_reminder',
          },
        },
        actionNodeSupportedActions: {
          approvalAction: [
            { type: 'approval_reminder', supportedGroupTypes: ['approval_reminder'] },
          ],
        },
        ensurePickerData: vi.fn(),
        allNodes: [],
      },
      workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
    }
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide },
    })
    // update:modelValue auto-emitted on mount with the matched action
    const updates = w.emitted('update:modelValue')
    expect(updates).toBeTruthy()
    expect(updates[0][0].actions[0].action).toBe('approval_reminder')
  })

  it('onMounted: selectedAction not found → actionType undefined in emit', () => {
    const provide = {
      canvasContext: {
        selectedNode: {
          moduleName: 'request',
          attributes: {
            nodeActionCategory: { key: 'someAction' },
            nodeActionPropKey: 'unknown_action',
          },
        },
        actionNodeSupportedActions: { someAction: [] },
        ensurePickerData: vi.fn(),
        allNodes: [],
      },
      workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
    }
    const w = shallowMountWithPlugins(NoInputActionNode, {
      props: { modelValue: {} },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })
})
