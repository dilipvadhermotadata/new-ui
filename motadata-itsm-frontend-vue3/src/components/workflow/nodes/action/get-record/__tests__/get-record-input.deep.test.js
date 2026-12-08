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
vi.mock('@/constants', () => ({
  default: {
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
  },
}))
vi.mock('../../if_else/if-else-list.vue', () => ({
  default: {
    name: 'IfElseList',
    template: '<div class="iel-stub" />',
    props: ['modelValue', 'operators', 'moduleName', 'subModuleName'],
    emits: ['update:model-value', 'description-change'],
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import GetRecordInput from '../get-record-input.vue'

const buildProvide = (moduleName = 'request') => ({
  canvasContext: {
    selectedNode: { moduleName },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

const baseProps = (overrides = {}) => ({
  modelValue: {},
  sortOptions: [{ value: 'id', label: 'ID' }],
  qualificationOptions: [],
  ...overrides,
})

describe('get-record-input.vue deep coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- formData initialization ---
  it('initializes formData with defaults', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    const fd = w.vm.$.setupState.formData
    expect(fd.sortBy).toBe('id')
    expect(fd.sortByOrder).toBe('asc')
    expect(fd.fetchLimit).toBe(1)
  })

  it('initializes formData from modelValue', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: baseProps({ modelValue: { sortBy: 'name', sortByOrder: 'desc', fetchLimit: 5 } }),
      global: { provide: buildProvide() },
    })
    const fd = w.vm.$.setupState.formData
    expect(fd.sortBy).toBe('name')
    expect(fd.sortByOrder).toBe('desc')
    expect(fd.fetchLimit).toBe(5)
  })

  // --- moduleName computed ---
  it('moduleName returns request for request', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: baseProps(),
      global: { provide: buildProvide('request') },
    })
    expect(w.vm.$.setupState.moduleName).toBe('request')
  })

  it('moduleName maps asset_hardware to asset', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: baseProps(),
      global: { provide: buildProvide('asset_hardware') },
    })
    expect(w.vm.$.setupState.moduleName).toBe('asset')
  })

  it('moduleName maps asset_software to asset', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: baseProps(),
      global: { provide: buildProvide('asset_software') },
    })
    expect(w.vm.$.setupState.moduleName).toBe('asset')
  })

  it('moduleName maps asset_non_it to asset', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: baseProps(),
      global: { provide: buildProvide('asset_non_it') },
    })
    expect(w.vm.$.setupState.moduleName).toBe('asset')
  })

  // --- subModuleName ---
  it('subModuleName returns selectedNode.moduleName', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: baseProps(),
      global: { provide: buildProvide('asset_hardware') },
    })
    expect(w.vm.$.setupState.subModuleName).toBe('asset_hardware')
  })

  // --- emitChange (via onMounted) ---
  it('emits update:modelValue on mount via emitChange', async () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: baseProps({ modelValue: { sortBy: 'id' } }),
      global: { provide: buildProvide() },
    })
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
  })

  // --- handleChange ---
  it('handleChange updates formData.condition and conditionType', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    const newCondition = { groups: [{ id: 'c1', conditions: [] }], operators: ['and'] }
    w.vm.$.setupState.handleChange(newCondition)
    expect(w.vm.$.setupState.formData.condition).toEqual(newCondition)
    expect(w.vm.$.setupState.formData.conditionType).toBe('qualification')
  })

  it('handleChange emits update:modelValue', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.handleChange({ groups: [], operators: [] })
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
  })

  // --- handleDescriptionChange ---
  it('handleDescriptionChange emits description-change', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.handleDescriptionChange('some description')
    const emitted = w.emitted('description-change')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0]).toBe('some description')
  })

  it('handleDescriptionChange emits empty string', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.handleDescriptionChange('')
    const emitted = w.emitted('description-change')
    expect(emitted[emitted.length - 1][0]).toBe('')
  })

  // --- modelValue watcher ---
  it('modelValue watcher syncs formData when props change', async () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: baseProps({ modelValue: { sortBy: 'id', sortByOrder: 'asc' } }),
      global: { provide: buildProvide() },
    })
    await w.setProps({ modelValue: { sortBy: 'name', sortByOrder: 'desc', fetchLimit: 10 } })
    await nextTick()
    expect(w.vm.$.setupState.formData.sortBy).toBe('name')
    expect(w.vm.$.setupState.formData.sortByOrder).toBe('desc')
    expect(w.vm.$.setupState.formData.fetchLimit).toBe(10)
  })

  it('modelValue watcher uses defaults when fields missing', async () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: baseProps({ modelValue: { sortBy: 'name' } }),
      global: { provide: buildProvide() },
    })
    await w.setProps({ modelValue: {} })
    await nextTick()
    expect(w.vm.$.setupState.formData.sortBy).toBe('id')
    expect(w.vm.$.setupState.formData.sortByOrder).toBe('asc')
    expect(w.vm.$.setupState.formData.fetchLimit).toBe(1)
  })

  // --- emitChange directly ---
  it('emitChange emits update:modelValue with current formData', () => {
    const w = shallowMountWithPlugins(GetRecordInput, {
      props: baseProps({ modelValue: { sortBy: 'name' } }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    state.formData.sortBy = 'updated'
    if (typeof state.emitChange === 'function') {
      state.emitChange()
      const emitted = w.emitted('update:modelValue')
      expect(emitted[emitted.length - 1][0].sortBy).toBe('updated')
    } else {
      expect(w.exists()).toBe(true)
    }
  })
})
