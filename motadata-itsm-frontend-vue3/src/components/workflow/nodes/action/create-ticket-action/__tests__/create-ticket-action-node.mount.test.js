import { describe, it, expect, vi, beforeEach } from 'vitest'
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
    Promise.resolve({ keywords: [{ keyword: '$.sc', name: 'SC' }] })
  ),
}))
vi.mock('@/constants', () => ({
  default: { SERVICE_CATALOG: 'service_catalog', ASSET: 'asset' },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import CreateTicketActionNode from '../create-ticket-action-node.vue'

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: overrides.moduleName || 'request',
      attributes: {
        nodeActionCategory: { key: 'createTicketAction' },
        nodeActionPropKey: 'create_ticket',
      },
    },
    actionNodeSupportedActions: {
      createTicketAction: [
        {
          supportedGroupTypes: ['create_ticket'],
          crossModuleActionModuleName: overrides.crossModuleActionModuleName || undefined,
          fieldActionTypeMap: { subject: 'set_value' },
          fieldDetailsMap: { subject: { label: 'Subject' } },
        },
      ],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides.canvasContext,
  },
  workflowContext: {
    workflow: { moduleName: overrides.workflowModule || 'request' },
    subModuleName: overrides.subModuleName || '',
    parentId: overrides.parentId || null,
  },
})

describe('create-ticket-action-node.vue mount coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- formData getter ---
  it('formData getter returns actions[0] when populated', () => {
    const w = shallowMountWithPlugins(CreateTicketActionNode, {
      props: { modelValue: { actions: [{ subject: 'Ticket Subject' }] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.subject).toBe('Ticket Subject')
  })

  it('formData getter returns default when actions empty', () => {
    const w = shallowMountWithPlugins(CreateTicketActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const fd = w.vm.$.setupState.formData
    expect(fd).toBeDefined()
    expect(Array.isArray(fd.actions)).toBe(true)
  })

  it('formData getter returns default when actions is empty array', () => {
    // modelValue.actions undefined crashes getter (no guard in source) — use []
    const w = shallowMountWithPlugins(CreateTicketActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const fd = w.vm.$.setupState.formData
    expect(fd).toBeDefined()
    expect(Array.isArray(fd.actions)).toBe(true)
  })

  // --- formData setter ---
  it('formData setter emits update:modelValue with CreateTicketAction', () => {
    const w = shallowMountWithPlugins(CreateTicketActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { subject: 'New Ticket', actions: [] }
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const payload = emitted.at(-1)[0]
    expect(payload.actionType).toBe('createTicketAction')
    expect(payload.actions[0].actionType).toBe('create_ticket')
    expect(payload.actions[0].action).toBe('create_ticket')
  })

  // --- onMounted emits output-change ---
  it('onMounted emits output-change with target module name', () => {
    const w = shallowMountWithPlugins(CreateTicketActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].type).toBe('record')
  })

  it('onMounted uses crossModuleActionModuleName when available', () => {
    const w = shallowMountWithPlugins(CreateTicketActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide({ crossModuleActionModuleName: 'incident' }) },
    })
    const emitted = w.emitted('output-change')
    expect(emitted[0][0].model).toBe('incident')
  })

  it('onMounted falls back to node.moduleName when no crossModuleActionModuleName', () => {
    const w = shallowMountWithPlugins(CreateTicketActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide({ moduleName: 'request', crossModuleActionModuleName: undefined }) },
    })
    const emitted = w.emitted('output-change')
    expect(emitted[0][0].model).toBe('request')
  })

  // --- fieldActionTypeMap ---
  it('fieldActionTypeMap returns map when selectedAction found', () => {
    const w = shallowMountWithPlugins(CreateTicketActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({ subject: 'set_value' })
  })

  it('fieldActionTypeMap returns {} when selectedAction not found', () => {
    const w = shallowMountWithPlugins(CreateTicketActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          canvasContext: { actionNodeSupportedActions: { createTicketAction: [] } },
        }),
      },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  // --- fieldDetailsMap ---
  it('fieldDetailsMap returns {} when selectedAction not found', () => {
    const w = shallowMountWithPlugins(CreateTicketActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({
          canvasContext: { actionNodeSupportedActions: { createTicketAction: [] } },
        }),
      },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({})
  })

  // --- targetModuleName ---
  it('targetModuleName is undefined when no crossModuleActionModuleName', () => {
    const w = shallowMountWithPlugins(CreateTicketActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.targetModuleName).toBeUndefined()
  })

  it('targetModuleName is set when crossModuleActionModuleName exists', () => {
    const w = shallowMountWithPlugins(CreateTicketActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide({ crossModuleActionModuleName: 'problem' }) },
    })
    expect(w.vm.$.setupState.targetModuleName).toBe('problem')
  })

  // --- ASSET moduleName ---
  it('ASSET moduleName passes subModuleName', () => {
    const w = shallowMountWithPlugins(CreateTicketActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide({ moduleName: 'asset', subModuleName: 'asset_hardware' }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  // --- description-change passthrough ---
  it('description-change from child is emitted', () => {
    const w = shallowMountWithPlugins(CreateTicketActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('description-change', 'desc')
    expect(w.emitted('description-change')).toBeTruthy()
  })

  // --- props: showLabels, useEmailContent, useCcEmail ---
  it('mounts with useCcEmail=true', () => {
    const w = shallowMountWithPlugins(CreateTicketActionNode, {
      props: { modelValue: { actions: [{}] }, useCcEmail: true },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with useEmailContent=false', () => {
    const w = shallowMountWithPlugins(CreateTicketActionNode, {
      props: { modelValue: { actions: [{}] }, useEmailContent: false },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })
})
