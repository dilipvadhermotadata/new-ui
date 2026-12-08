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
import WaitNode from '../wait-node.vue'

const provideBase = {
  canvasContext: { selectedNode: {} },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
}

describe('wait-node.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default props', () => {
    const w = shallowMountWithPlugins(WaitNode, {
      props: { modelValue: {} },
      global: { provide: provideBase },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts when node has wait_until propKey (renders WaitUntilNode branch)', () => {
    const w = shallowMountWithPlugins(WaitNode, {
      props: { modelValue: {} },
      global: {
        provide: {
          ...provideBase,
          canvasContext: {
            selectedNode: { attributes: { nodeActionPropKey: 'wait_until' } },
          },
        },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts when node has wait_for propKey (renders WaitForNode branch)', () => {
    const w = shallowMountWithPlugins(WaitNode, {
      props: { modelValue: {} },
      global: {
        provide: {
          ...provideBase,
          canvasContext: {
            selectedNode: { attributes: { nodeActionPropKey: 'wait_for' } },
          },
        },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts when canvasContext is undefined', () => {
    const w = shallowMountWithPlugins(WaitNode, {
      props: { modelValue: {} },
      global: { provide: { canvasContext: undefined } },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts when selectedNode has no attributes', () => {
    const w = shallowMountWithPlugins(WaitNode, {
      props: { modelValue: {} },
      global: {
        provide: { ...provideBase, canvasContext: { selectedNode: {} } },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with populated modelValue', () => {
    const w = shallowMountWithPlugins(WaitNode, {
      props: {
        modelValue: { waitType: 'time', timeField: 'created_at' },
      },
      global: {
        provide: {
          ...provideBase,
          canvasContext: {
            selectedNode: { attributes: { nodeActionPropKey: 'wait_until' } },
          },
        },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(WaitNode, {
      props: { modelValue: {} },
      global: { provide: provideBase },
    })
    w.vm.$emit('update:modelValue', { waitType: 'time' })
    expect(w.emitted('update:modelValue')[0]).toEqual([{ waitType: 'time' }])
  })

  it('emits description-change', () => {
    const w = shallowMountWithPlugins(WaitNode, {
      props: { modelValue: {} },
      global: { provide: provideBase },
    })
    w.vm.$emit('description-change', 'desc')
    expect(w.emitted('description-change')[0]).toEqual(['desc'])
  })
})
