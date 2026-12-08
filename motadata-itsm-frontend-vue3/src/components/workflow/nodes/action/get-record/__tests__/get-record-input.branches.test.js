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

const buildProvide = (moduleName = 'request', overrides = {}) => ({
  canvasContext: {
    selectedNode: { moduleName, attributes: {} },
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides,
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

describe('get-record-input.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('initializes formData with modelValue fields', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: {
        modelValue: { sortBy: 'name', sortByOrder: 'desc', fetchLimit: 5 },
        sortOptions: [],
        qualificationOptions: [],
      },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.sortBy).toBe('name')
    expect(w.vm.$.setupState.formData.sortByOrder).toBe('desc')
    expect(w.vm.$.setupState.formData.fetchLimit).toBe(5)
  })

  it('initializes formData with defaults when modelValue is empty', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: { modelValue: {}, sortOptions: [], qualificationOptions: [] },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.sortBy).toBe('id')
    expect(w.vm.$.setupState.formData.sortByOrder).toBe('asc')
    expect(w.vm.$.setupState.formData.fetchLimit).toBe(1)
  })

  // moduleName computed branches
  it('moduleName computed returns request for request selectedNode', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: { modelValue: {}, sortOptions: [], qualificationOptions: [] },
      global: { provide: buildProvide('request') },
    })
    expect(w.vm.$.setupState.moduleName).toBe('request')
  })

  it('moduleName computed maps asset_hardware to asset', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: { modelValue: {}, sortOptions: [], qualificationOptions: [] },
      global: { provide: buildProvide('asset_hardware') },
    })
    expect(w.vm.$.setupState.moduleName).toBe('asset')
  })

  it('moduleName computed maps asset_software to asset', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: { modelValue: {}, sortOptions: [], qualificationOptions: [] },
      global: { provide: buildProvide('asset_software') },
    })
    expect(w.vm.$.setupState.moduleName).toBe('asset')
  })

  it('moduleName computed maps asset_non_it to asset', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: { modelValue: {}, sortOptions: [], qualificationOptions: [] },
      global: { provide: buildProvide('asset_non_it') },
    })
    expect(w.vm.$.setupState.moduleName).toBe('asset')
  })

  it('subModuleName returns selectedNode.moduleName', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: { modelValue: {}, sortOptions: [], qualificationOptions: [] },
      global: { provide: buildProvide('asset_hardware') },
    })
    expect(w.vm.$.setupState.subModuleName).toBe('asset_hardware')
  })

  // emitChange function
  it('emitChange (via onMounted) emits update:modelValue on mount', async () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: { modelValue: { sortBy: 'id' }, sortOptions: [], qualificationOptions: [] },
      global: { provide: buildProvide() },
    })
    await w.vm.$nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
  })

  // handleChange function
  it('handleChange updates formData.condition and conditionType', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: { modelValue: {}, sortOptions: [], qualificationOptions: [] },
      global: { provide: buildProvide() },
    })
    const newCondition = { groups: [{ id: 'c1' }], operators: ['and'] }
    w.vm.$.setupState.handleChange(newCondition)
    expect(w.vm.$.setupState.formData.condition).toEqual(newCondition)
    expect(w.vm.$.setupState.formData.conditionType).toBe('qualification')
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
  })

  // handleDescriptionChange
  it('handleDescriptionChange emits description-change', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: { modelValue: {}, sortOptions: [], qualificationOptions: [] },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.handleDescriptionChange([{ key: 'id', label: 'ID', desc: 'Sort by ID' }])
    expect(w.emitted('description-change')).toBeTruthy()
  })

  // watch props.modelValue
  it('watch props.modelValue syncs formData', async () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: {
        modelValue: { sortBy: 'id', sortByOrder: 'asc', fetchLimit: 1 },
        sortOptions: [],
        qualificationOptions: [],
      },
      global: { provide: buildProvide() },
    })
    await w.setProps({
      modelValue: { sortBy: 'name', sortByOrder: 'desc', fetchLimit: 10 },
    })
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.formData.sortBy).toBe('name')
    expect(w.vm.$.setupState.formData.sortByOrder).toBe('desc')
    expect(w.vm.$.setupState.formData.fetchLimit).toBe(10)
  })

  it('watch props.modelValue uses defaults for missing fields', async () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: {
        modelValue: { sortBy: 'id' },
        sortOptions: [],
        qualificationOptions: [],
      },
      global: { provide: buildProvide() },
    })
    await w.setProps({ modelValue: {} })
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.formData.sortBy).toBe('id')
    expect(w.vm.$.setupState.formData.fetchLimit).toBe(1)
  })

  it('mounts with availableAssetType prop', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: {
        modelValue: {},
        sortOptions: [{ value: 'id', label: 'ID' }],
        qualificationOptions: [],
        availableAssetType: 'asset_hardware',
      },
      global: { provide: buildProvide('asset_hardware') },
    })
    expect(w.exists()).toBe(true)
  })
})
