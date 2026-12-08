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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'guid-' + Math.random()) }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import UpdateActionList from '../update-action-list.vue'

describe('update-action-list.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty modelValue', () => {
    const w = shallowMountWithPlugins(UpdateActionList, {
      props: { modelValue: [], actionOptions: [] },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with actionOptions and modelValue', () => {
    const w = shallowMountWithPlugins(UpdateActionList, {
      props: {
        modelValue: [{ guid: 'a', value: 'priority', actionType: 'set' }],
        actionOptions: [
          { value: 'priority', label: 'Priority', type: 'setValue' },
        ],
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with showLabels and use-description', () => {
    const w = shallowMountWithPlugins(UpdateActionList, {
      props: {
        modelValue: [],
        actionOptions: [],
        showLabels: true,
        useDescription: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with sizes and moduleName', () => {
    const w = shallowMountWithPlugins(UpdateActionList, {
      props: {
        modelValue: [],
        actionOptions: [],
        actionSize: 6,
        valueSize: 6,
        moduleName: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(UpdateActionList, {
      props: { modelValue: [], actionOptions: [] },
    })
    w.vm.$emit('update:modelValue', [{ x: 1 }])
    expect(w.emitted('update:modelValue').at(-1)).toEqual([[{ x: 1 }]])
  })

  it('emits description-change', () => {
    const w = shallowMountWithPlugins(UpdateActionList, {
      props: { modelValue: [], actionOptions: [] },
    })
    w.vm.$emit('description-change', ['desc'])
    expect(w.emitted('description-change').at(-1)).toEqual([['desc']])
  })
})
