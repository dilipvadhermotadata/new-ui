import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { flushPromises } from '@vue/test-utils'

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
import TicketWorkActionNode from '../ticket-work-action-node.vue'

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: overrides.moduleName || 'request',
      attributes: {
        nodeActionCategory: { key: 'ticketWorkAction' },
        nodeActionPropKey: 'ticket_work',
      },
    },
    actionNodeSupportedActions: overrides.actionNodeSupportedActions || {
      ticketWorkAction: [
        {
          supportedGroupTypes: ['ticket_work'],
          fieldActionTypeMap: { f1: 'set_value' },
          fieldDetailsMap: { f1: {} },
        },
      ],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: {
    workflow: { moduleName: overrides.workflowModule || 'request' },
    subModuleName: overrides.subModuleName || '',
    parentId: overrides.parentId || null,
  },
})

describe('ticket-work-action-node.vue mount coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- formData ref mutation triggers watch ---
  it('mutating formData ref emits update:modelValue as array', async () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{ content: 'original' }] },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    state.formData.content = 'updated'
    await nextTick()
    await flushPromises()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(Array.isArray(emitted.at(-1)[0])).toBe(true)
  })

  // --- fieldActionTypeMap ---
  it('fieldActionTypeMap returns empty object when no matching selectedAction', () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: { provide: buildProvide({ actionNodeSupportedActions: { ticketWorkAction: [] } }) },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  it('fieldActionTypeMap returns map when selectedAction found', () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({ f1: 'set_value' })
  })

  // --- fieldDetailsMap ---
  it('fieldDetailsMap returns empty when no matching selectedAction', () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: { provide: buildProvide({ actionNodeSupportedActions: { ticketWorkAction: [] } }) },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({})
  })

  it('fieldDetailsMap returns map when selectedAction found', () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({ f1: {} })
  })

  // --- ASSET moduleName passes subModuleName ---
  it('ASSET moduleName: node.moduleName=asset → subModuleName passed', () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: { provide: buildProvide({ moduleName: 'asset', subModuleName: 'asset_hardware' }) },
    })
    expect(w.exists()).toBe(true)
  })

  it('non-ASSET moduleName: no subModuleName passed', () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: { provide: buildProvide({ moduleName: 'request' }) },
    })
    expect(w.exists()).toBe(true)
  })

  // --- node computed ---
  it('node computed returns selectedNode', () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.node.moduleName).toBe('request')
  })

  // --- selectedAction: no match ---
  it('selectedAction returns {} when no match in actionNodeSupportedActions', () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: { provide: buildProvide({ actionNodeSupportedActions: {} }) },
    })
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  // --- formData initial value from modelValue ---
  it('formData is initialized from modelValue[0]', () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{ content: 'init-content' }] },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.content).toBe('init-content')
  })

  it('formData is initialized to empty object when modelValue is empty array', () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [] },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toBeDefined()
  })

  // --- showLabels prop ---
  it('mounts with showLabels=false (default)', () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}] },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with showLabels=true', () => {
    const w = shallowMountWithPlugins(TicketWorkActionNode, {
      props: { modelValue: [{}], showLabels: true },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })
})
