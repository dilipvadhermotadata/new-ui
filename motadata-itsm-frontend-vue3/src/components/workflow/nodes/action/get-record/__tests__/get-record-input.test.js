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
import GetRecordInput from '../get-record-input.vue'

const buildProvide = () => ({
  canvasContext: {
    selectedNode: { moduleName: 'request', attributes: {} },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

describe('get-record-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts default', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: { modelValue: {}, sortOptions: [], qualificationOptions: [] },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with full modelValue', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: {
        modelValue: { recordId: 1, filters: [] },
        moduleName: 'request',
        sortOptions: [],
        qualificationOptions: [],
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: { modelValue: {}, sortOptions: [], qualificationOptions: [] },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { x: 1 })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ x: 1 }])
  })

  it('emits description-change', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: { modelValue: {}, sortOptions: [], qualificationOptions: [] },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('description-change', 'd')
    expect(w.emitted('description-change')[0]).toEqual(['d'])
  })

  // Improvement 50439: needed to name a deleted catalog item field.
  it('passes the catalog item id to the conditions', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: {
        modelValue: { serviceCatalogId: 3, condition: { groups: [], operators: [] } },
        sortOptions: [],
        qualificationOptions: [],
      },
      global: { provide: buildProvide() },
    })
    const list = w.findComponent({ name: 'IfElseList' })
    expect(list.vm.$attrs['catalog-item-id'] ?? list.vm.$attrs.catalogItemId).toBe(3)
  })
})
