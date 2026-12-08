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
import CreateTicketActionNode from '../create-ticket-action-node.vue'

const buildProvide = () => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'createTicketAction' },
        nodeActionPropKey: 'create_ticket',
      },
    },
    actionNodeSupportedActions: {},
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

describe('create-ticket-action-node.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts default', () => {
    const w = shallowMountWithPlugins(CreateTicketActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits events', () => {
    const w = shallowMountWithPlugins(CreateTicketActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { x: 1 })
    w.vm.$emit('output-change', { y: 2 })
    w.vm.$emit('description-change', 'd')
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ x: 1 }])
    expect(w.emitted('output-change').at(-1)).toEqual([{ y: 2 }])
    expect(w.emitted('description-change').at(-1)).toEqual(['d'])
  })
})
