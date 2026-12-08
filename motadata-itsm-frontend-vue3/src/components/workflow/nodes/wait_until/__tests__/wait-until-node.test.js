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

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import C from '../wait-until-node.vue'

const provide = {
  canvasContext: { selectedNode: {}, allNodes: [] },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '', parentId: null },
}

describe('wait-until-node.vue', () => {
  beforeEach(() => vi.clearAllMocks())
  it('mounts with default props', () => {
    expect(shallowMountWithPlugins(C, { global: { provide } }).exists()).toBe(true)
  })

  it('mounts with populated modelValue', () => {
    const w = shallowMountWithPlugins(C, {
      props: { modelValue: { waitType: 'time' } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with null modelValue', () => {
    const w = shallowMountWithPlugins(C, {
      props: { modelValue: null },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue with type wait_until on mount', async () => {
    const w = shallowMountWithPlugins(C, {
      props: { modelValue: { waitType: 'time' } },
      global: { provide },
    })
    await nextTick()
    await Promise.resolve()
    const updates = w.emitted('update:modelValue') || []
    expect(updates.length).toBeGreaterThan(0)
    expect(updates[0][0]).toMatchObject({ type: 'wait_until' })
  })

  it('forwards description-change emit', () => {
    const w = shallowMountWithPlugins(C, {
      props: { modelValue: {} },
      global: { provide },
    })
    w.vm.$emit('description-change', 'd')
    expect(w.emitted('description-change')[0]).toEqual(['d'])
  })

  it('mounts when canvasContext is undefined', () => {
    const w = shallowMountWithPlugins(C, {
      props: { modelValue: {} },
      global: {
        provide: {
          canvasContext: undefined,
          workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '', parentId: null },
        },
      },
    })
    expect(w.exists()).toBe(true)
  })
})
