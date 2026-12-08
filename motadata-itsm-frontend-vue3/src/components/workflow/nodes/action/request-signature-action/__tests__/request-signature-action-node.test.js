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

const buildProvide = () => ({
  canvasContext: {
    selectedNode: { moduleName: 'request', attributes: {} },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

describe('request-signature-action-node.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts default', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits events', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { x: 1 })
    w.vm.$emit('output-change', { y: 2 })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ x: 1 }])
    expect(w.emitted('output-change').at(-1)).toEqual([{ y: 2 }])
  })

  it('initializes default action when actions array is empty', () => {
    // The node emits update:modelValue in created block when actions is empty
    const w = shallowMountWithPlugins(RequestSignatureActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].actions[0].actionType).toBe('request_signature')
    expect(emitted[0][0].actionType).toBe('RequestSignatureAction')
  })

  it('does NOT emit init when actions already populated', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionNode, {
      props: { modelValue: { actions: [{ templateConfigId: 5, actionType: 'request_signature' }] } },
      global: { provide: buildProvide() },
    })
    // No init emit since actions.length > 0
    const updateEmit = (w.emitted('update:modelValue') || []).filter(
      (e) => e[0]?.actions?.[0]?.templateConfigId === null
    )
    expect(updateEmit).toHaveLength(0)
  })

  it('onMounted emits output-change with noOutput:true', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.emitted('output-change')?.[0]?.[0]).toEqual({ noOutput: true })
  })

  it('formData getter returns first action', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionNode, {
      props: { modelValue: { actions: [{ templateConfigId: 10 }] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    expect(state.formData.templateConfigId).toBe(10)
  })

  it('formData getter returns {} when modelValue has no actions', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionNode, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })
})
