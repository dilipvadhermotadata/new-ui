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
import RequestSignatureActionNode from '../request-signature-action-node.vue'

const buildProvide = (nodeOverrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: { nodeActionPropKey: 'sign_doc' },
      ...nodeOverrides,
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

describe('request-signature-action-node.vue (deep)', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- node computed ---

  it('node computed returns canvasContext.selectedNode', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.node).toMatchObject({ moduleName: 'request' })
  })

  it('node.moduleName reflects injected selectedNode', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide({ moduleName: 'change' }) },
    })
    expect(w.vm.$.setupState.node.moduleName).toBe('change')
  })

  // --- formData getter ---

  it('formData getter returns first action when actions has data', () => {
    const action = { templateConfigId: 42, actionType: 'request_signature' }
    const w = shallowMountWithPlugins(RequestSignatureActionNode, {
      props: { modelValue: { actions: [action] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.templateConfigId).toBe(42)
    expect(w.vm.$.setupState.formData.actionType).toBe('request_signature')
  })

  it('formData getter returns {} when actions is empty', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toEqual({})
  })

  it('formData getter returns {} when modelValue has no actions property', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionNode, {
      props: { modelValue: { actionType: 'RequestSignatureAction' } },
      global: { provide: buildProvide() },
    })
    // modelValue.actions is undefined → actions[0] is undefined → fallback {}
    expect(w.vm.$.setupState.formData).toEqual({})
  })

  // --- formData setter ---

  it('formData setter emits update:modelValue with correct shape', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { templateConfigId: 99 }
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const payload = emitted[emitted.length - 1][0]
    expect(payload.actionType).toBe('RequestSignatureAction')
    expect(payload.actions[0].actionType).toBe('request_signature')
    expect(payload.actions[0].action).toBe('sign_doc')
    expect(payload.actions[0].templateConfigId).toBe(99)
  })

  it('formData setter uses node.attributes.nodeActionPropKey for action field', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide({ attributes: { nodeActionPropKey: 'approve_doc' } }) },
    })
    w.vm.$.setupState.formData = { templateConfigId: 5 }
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.actions[0].action).toBe('approve_doc')
  })

  it('formData setter merges new value with fixed actionType fields', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionNode, {
      props: { modelValue: { actions: [{ templateConfigId: 1 }] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { templateConfigId: 7, signerIds: [1, 2] }
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.actions[0].templateConfigId).toBe(7)
    expect(payload.actions[0].signerIds).toEqual([1, 2])
    expect(payload.actions[0].actionType).toBe('request_signature')
  })

  // --- init block: actions empty vs populated ---

  it('emits init update:modelValue when actions is empty', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const initPayload = emitted[0][0]
    expect(initPayload.actions[0].actionType).toBe('request_signature')
    expect(initPayload.actions[0].templateConfigId).toBeNull()
    expect(initPayload.actions[0].action).toBe('sign_doc')
    expect(initPayload.actionType).toBe('RequestSignatureAction')
  })

  it('does NOT emit init when actions already populated', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionNode, {
      props: { modelValue: { actions: [{ templateConfigId: 5 }] } },
      global: { provide: buildProvide() },
    })
    const initEmits = (w.emitted('update:modelValue') || []).filter(
      (e) => e[0]?.actions?.[0]?.templateConfigId === null
    )
    expect(initEmits).toHaveLength(0)
  })

  // --- onMounted output-change ---

  it('onMounted emits output-change with noOutput:true', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.emitted('output-change')?.[0]?.[0]).toEqual({ noOutput: true })
  })

  it('output-change is emitted exactly once on mount', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.emitted('output-change')).toHaveLength(1)
  })

  // --- node with null attributes ---

  it('handles node with no attributes gracefully (uses optional chaining)', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide({ attributes: undefined }) },
    })
    // formData getter still works
    expect(w.vm.$.setupState.formData).toEqual({})
  })
})
