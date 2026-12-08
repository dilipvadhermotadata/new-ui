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
import IntegrationPluginActionNode from '../integration-plugin-action-node.vue'

const buildProvide = () => ({
  canvasContext: {
    selectedNode: { moduleName: 'request', attributes: {} },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

describe('integration-plugin-action-node.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts default', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update + output', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { x: 1 })
    w.vm.$emit('output-change', { y: 2 })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ x: 1 }])
    expect(w.emitted('output-change').at(-1)).toEqual([{ y: 2 }])
  })

  it('emits output-change with integration_plugin model on mount', () => {
    const w = shallowMountWithPlugins(IntegrationPluginActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const outputEmits = w.emitted('output-change')
    expect(outputEmits).toBeTruthy()
    expect(outputEmits[0][0]).toEqual({ model: 'integration_plugin', type: 'json' })
  })
})
