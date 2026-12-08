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
import GetRecordsInput from '../get-records-input.vue'
import constants from '@/constants'

const buildProvide = (nodeOverrides = {}, wfOverrides = {}) => ({
  canvasContext: {
    selectedNode: { moduleName: 'request', attributes: {}, ...nodeOverrides },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: {
    workflow: { moduleName: 'request', type: 'event' },
    subModuleName: '',
    ...wfOverrides,
  },
})

const baseProps = (overrides = {}) => ({
  modelValue: {},
  sortOptions: [{ value: 'id', label: 'ID' }],
  qualificationOptions: [],
  ...overrides,
})

describe('get-records-input.vue (deep)', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- mount variants ---

  it('mounts with empty modelValue', () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with full modelValue', () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps({
        modelValue: {
          sortBy: 'name',
          sortByOrder: 'desc',
          fetchLimit: 10,
          condition: { groups: [{ id: 'g1', conditions: [] }], operators: ['and'] },
        },
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
    expect(w.vm.$.setupState.formData.sortBy).toBe('name')
    expect(w.vm.$.setupState.formData.sortByOrder).toBe('desc')
    expect(w.vm.$.setupState.formData.fetchLimit).toBe(10)
  })

  // --- defaultFetchLimit branches ---

  it('defaultFetchLimit uses modelValue.fetchLimit when present', () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps({ modelValue: { fetchLimit: 5 } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.fetchLimit).toBe(5)
  })

  it('defaultFetchLimit is 0 for periodic workflow when no fetchLimit in modelValue', () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps({ modelValue: {} }),
      global: {
        provide: buildProvide({}, { workflow: { moduleName: 'request', type: 'periodic' } }),
      },
    })
    expect(w.vm.$.setupState.formData.fetchLimit).toBe(0)
  })

  it('defaultFetchLimit is 1 for non-periodic when no fetchLimit in modelValue', () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.fetchLimit).toBe(1)
  })

  // --- moduleName computed branches ---

  it('moduleName returns ASSET for ASSET_HARDWARE node', () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps(),
      global: { provide: buildProvide({ moduleName: constants.ASSET_HARDWARE }) },
    })
    expect(w.vm.$.setupState.moduleName).toBe(constants.ASSET)
  })

  it('moduleName returns ASSET for ASSET_SOFTWARE node', () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps(),
      global: { provide: buildProvide({ moduleName: constants.ASSET_SOFTWARE }) },
    })
    expect(w.vm.$.setupState.moduleName).toBe(constants.ASSET)
  })

  it('moduleName returns ASSET for ASSET_NON_IT node', () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps(),
      global: { provide: buildProvide({ moduleName: constants.ASSET_NON_IT }) },
    })
    expect(w.vm.$.setupState.moduleName).toBe(constants.ASSET)
  })

  it('moduleName returns node moduleName when not an asset subtype', () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps(),
      global: { provide: buildProvide({ moduleName: 'change' }) },
    })
    expect(w.vm.$.setupState.moduleName).toBe('change')
  })

  it('moduleName returns undefined when node moduleName is null', () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps(),
      global: { provide: buildProvide({ moduleName: null }) },
    })
    expect(w.vm.$.setupState.moduleName).toBeNull()
  })

  // --- subModuleName computed ---

  it('subModuleName returns node moduleName', () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps(),
      global: { provide: buildProvide({ moduleName: 'asset_hardware' }) },
    })
    expect(w.vm.$.setupState.subModuleName).toBe('asset_hardware')
  })

  // --- emitChange (via onMounted) ---

  it('emits update:modelValue on mount via emitChange', async () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps({ modelValue: { sortBy: 'id' } }),
      global: { provide: buildProvide() },
    })
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
  })

  it('emitChange emits current formData', async () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps({ modelValue: { sortBy: 'name', sortByOrder: 'desc' } }),
      global: { provide: buildProvide() },
    })
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    const last = emitted[emitted.length - 1][0]
    expect(last.sortBy).toBe('name')
    expect(last.sortByOrder).toBe('desc')
  })

  // --- handleChange ---

  it('handleChange updates formData.condition and conditionType', () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    const newCondition = { groups: [{ id: 'c1', conditions: [] }], operators: ['and'] }
    w.vm.$.setupState.handleChange(newCondition)
    expect(w.vm.$.setupState.formData.condition).toEqual(newCondition)
    expect(w.vm.$.setupState.formData.conditionType).toBe('qualification')
  })

  it('handleChange calls emitChange (emits update:modelValue)', () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    const before = (w.emitted('update:modelValue') || []).length
    w.vm.$.setupState.handleChange({ groups: [], operators: [] })
    const after = (w.emitted('update:modelValue') || []).length
    expect(after).toBeGreaterThan(before)
  })

  it('handleChange with empty condition sets groups and operators', () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.handleChange({ groups: [], operators: [] })
    expect(w.vm.$.setupState.formData.condition).toEqual({ groups: [], operators: [] })
  })

  // --- handleDescriptionChange ---

  it('handleDescriptionChange emits description-change', () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.handleDescriptionChange('my description')
    expect(w.emitted('description-change')).toBeTruthy()
    expect(w.emitted('description-change')[0]).toEqual(['my description'])
  })

  it('handleDescriptionChange emits empty string', () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.handleDescriptionChange('')
    expect(w.emitted('description-change')[0]).toEqual([''])
  })

  // --- modelValue watcher ---

  it('watcher updates formData when modelValue prop changes', async () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps({ modelValue: { sortBy: 'id', sortByOrder: 'asc', fetchLimit: 1 } }),
      global: { provide: buildProvide() },
    })
    await w.setProps({
      modelValue: { sortBy: 'name', sortByOrder: 'desc', fetchLimit: 20 },
    })
    await nextTick()
    expect(w.vm.$.setupState.formData.sortBy).toBe('name')
    expect(w.vm.$.setupState.formData.sortByOrder).toBe('desc')
    expect(w.vm.$.setupState.formData.fetchLimit).toBe(20)
  })

  it('watcher fills defaults when new modelValue has no sortBy/sortByOrder/fetchLimit', async () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps({ modelValue: { sortBy: 'name' } }),
      global: { provide: buildProvide() },
    })
    await w.setProps({ modelValue: {} })
    await nextTick()
    expect(w.vm.$.setupState.formData.sortBy).toBe('id')
    expect(w.vm.$.setupState.formData.sortByOrder).toBe('asc')
    expect(w.vm.$.setupState.formData.fetchLimit).toBe(1)
  })

  it('watcher fills default condition when not in new modelValue', async () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    await w.setProps({ modelValue: { sortBy: 'name' } })
    await nextTick()
    expect(w.vm.$.setupState.formData.condition).toEqual({ groups: [], operators: [] })
  })

  it('watcher preserves condition when provided in new modelValue', async () => {
    const cond = { groups: [{ id: 'x' }], operators: ['and'] }
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    await w.setProps({ modelValue: { condition: cond } })
    await nextTick()
    expect(w.vm.$.setupState.formData.condition).toEqual(cond)
  })

  // --- periodic workflow hides fetchLimit (v-if branch) ---

  it('mounts for periodic workflow type', () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps(),
      global: {
        provide: buildProvide({}, { workflow: { moduleName: 'request', type: 'periodic' } }),
      },
    })
    expect(w.exists()).toBe(true)
  })

  // --- availableAssetType prop ---

  it('mounts with availableAssetType prop', () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps({ availableAssetType: 'asset_hardware' }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  // --- subModuleName branch: selectedNode with no moduleName ---

  it('subModuleName returns undefined when selectedNode has no moduleName', () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps(),
      global: { provide: buildProvide({ moduleName: undefined }) },
    })
    expect(w.vm.$.setupState.subModuleName).toBeUndefined()
  })

  // --- template event handler coverage: emitChange called via form mutations ---

  it('emitChange is callable directly and emits', async () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps({ modelValue: { sortBy: 'name' } }),
      global: { provide: buildProvide() },
    })
    const before = (w.emitted('update:modelValue') || []).length
    w.vm.$.setupState.emitChange()
    expect((w.emitted('update:modelValue') || []).length).toBeGreaterThan(before)
  })

  it('formData.sortBy mutation followed by emitChange emits new sortBy', async () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps({ modelValue: { sortBy: 'id' } }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData.sortBy = 'createdTime'
    w.vm.$.setupState.emitChange()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last.sortBy).toBe('createdTime')
  })

  it('formData.sortByOrder mutation followed by emitChange emits new sortByOrder', async () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData.sortByOrder = 'desc'
    w.vm.$.setupState.emitChange()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last.sortByOrder).toBe('desc')
  })

  it('formData.fetchLimit mutation followed by emitChange emits new fetchLimit', async () => {
    const w = shallowMountWithPlugins(GetRecordsInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData.fetchLimit = 50
    w.vm.$.setupState.emitChange()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last.fetchLimit).toBe(50)
  })
})
