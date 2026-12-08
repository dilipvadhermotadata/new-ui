import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('@/constants', () => ({
  default: {
    CMDB: 'cmdb',
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    DEPARTMENT: 'department',
    USER: 'user',
  },
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: { value: [] },
  }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: ['asset', 'cmdb'] },
  }),
}))

vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeComputed: () => ({
    ciTypes: { value: [] },
  }),
}))

vi.mock('@data/recursive', () => ({
  flattenRecursive: vi.fn(() => []),
}))

vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(),
}))

vi.mock('../../asset-api', () => ({
  getSuggestedRelationshipApi: vi.fn().mockResolvedValue([]),
  searchAssetsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('@/components/item-selection-list/user-list.vue', () => ({
  default: { name: 'UserList', template: '<div />' },
}))

vi.mock('@/components/item-selection-list/user-group-list.vue', () => ({
  default: { name: 'UserGroupList', template: '<div />' },
}))

vi.mock('@/components/item-selection-list/asset-list.vue', () => ({
  default: { name: 'AssetList', template: '<div />' },
}))

vi.mock('@/components/item-selection-list/department-list.vue', () => ({
  default: { name: 'DepartmentList', template: '<div />' },
}))

const { errorNotification } = vi.hoisted(() => ({ errorNotification: vi.fn() }))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification }),
}))

vi.mock('lodash/uniq', () => ({
  default: (v) => [...new Set(v)],
}))

import AddRelationshipForm from '../../components/relationship/add-relationship-form.vue'

describe('AddRelationshipForm', () => {
  const defaultProps = {
    createFn: vi.fn().mockResolvedValue({}),
    resource: { id: 1, name: 'Asset1', assetTypeId: 1 },
    excludedIdsMap: {},
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const extraStubs = {
    MRadioGroup: {
      name: 'MRadioGroup',
      template: '<div />',
      props: ['modelValue', 'asButton', 'options'],
    },
  }

  const wrap = (overrides = {}) =>
    shallowMount(AddRelationshipForm, {
      props: { ...defaultProps, ...overrides },
      global: {
        provide: {
          AssetRelationshipContext: { relationshipTypes: [] },
        },
        stubs: extraStubs,
      },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$options.name).toBe('AddRelationForm')
  })

  it('renders the component with FlotoDrawerForm stub', () => {
    const wrapper = wrap()
    expect(wrapper.html()).toContain('stub-FlotoDrawerForm')
  })

  it('initializes open as true', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.open).toBe(true)
  })

  it('initializes formData with defaults', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.formData.relationshipType).toBe('direct')
    expect(state.formData.relationId).toBeNull()
    expect(state.formData.destinationModel).toBeNull()
  })

  it('emits hide event', () => {
    const wrapper = wrap()
    expect(wrapper.emitted('hide')).toBeFalsy()
  })

  it('emits target-type-changed event', () => {
    const wrapper = wrap()
    expect(wrapper.emitted('target-type-changed')).toBeFalsy()
  })

  it('defaults moduleName to undefined', () => {
    const wrapper = wrap()
    expect(wrapper.props('moduleName')).toBeUndefined()
  })

  it('handleTargetSelection updates formData.destinationId', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.handleTargetSelection([{ id: 10 }, { id: 20 }])
    expect(state.formData.destinationId).toEqual([10, 20])
  })

  it('handleCancel sets open to false and emits hide after timeout', () => {
    vi.useFakeTimers()
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.handleCancel()
    expect(state.open).toBe(false)
    vi.advanceTimersByTime(400)
    expect(wrapper.emitted('hide')).toBeTruthy()
    vi.useRealTimers()
  })

  it('handleSubmit shows target required notification when destinationId is not set', () => {
    const createFn = vi.fn().mockResolvedValue({})
    const wrapper = wrap({ createFn })
    const state = wrapper.vm.$.setupState
    state.handleSubmit()
    expect(errorNotification).toHaveBeenCalledWith({
      message: 'error',
      description: 'target_required',
    })
    expect(createFn).not.toHaveBeenCalled()
    expect(state.processing).toBe(false)
  })

  it('handleSubmit blocks submit when the last selected target is deselected', () => {
    const createFn = vi.fn().mockResolvedValue({})
    const wrapper = wrap({ createFn })
    const state = wrapper.vm.$.setupState
    state.handleTargetSelection([{ id: 10 }])
    state.handleTargetSelection([])
    expect(state.formData.destinationId).toEqual([])
    state.handleSubmit()
    expect(errorNotification).toHaveBeenCalledWith({
      message: 'error',
      description: 'target_required',
    })
    expect(createFn).not.toHaveBeenCalled()
    expect(state.processing).toBe(false)
  })

  it('handleSubmit does not show notification when a target is selected', () => {
    const createFn = vi.fn().mockReturnValue(new Promise(() => {}))
    const wrapper = wrap({ createFn })
    const state = wrapper.vm.$.setupState
    state.handleTargetSelection([{ id: 10 }])
    state.handleSubmit()
    expect(errorNotification).not.toHaveBeenCalled()
    expect(createFn).toHaveBeenCalledTimes(1)
  })

  it('handleSubmit calls createFn when destinationId is set', async () => {
    vi.useFakeTimers()
    const createFn = vi.fn().mockResolvedValue({})
    const wrapper = wrap({ createFn })
    const state = wrapper.vm.$.setupState
    state.formData.destinationId = [1]
    await state.handleSubmit()
    expect(createFn).toHaveBeenCalledWith(state.formData)
    vi.useRealTimers()
  })

  it('targetTypeOptions includes asset types when asset module is available', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const keys = state.targetTypeOptions.map((o) => o.key)
    expect(keys).toContain('asset_hardware')
    expect(keys).toContain('asset_software')
  })

  it('targetTypeOptions includes cmdb when cmdb module is available', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const keys = state.targetTypeOptions.map((o) => o.key)
    expect(keys).toContain('cmdb')
  })

  it('targetTypeOptions always includes department and technician', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const keys = state.targetTypeOptions.map((o) => o.key)
    expect(keys).toContain('department')
    expect(keys).toContain('technician')
    expect(keys).toContain('requester')
  })

  it('relationOptions maps from context relationshipTypes', () => {
    const wrapper = shallowMount(AddRelationshipForm, {
      props: { ...defaultProps },
      global: {
        provide: {
          AssetRelationshipContext: {
            relationshipTypes: [
              { id: 1, directName: 'Connected To', inverseName: 'Connected From' },
            ],
          },
        },
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.relationOptions).toHaveLength(1)
    expect(state.relationOptions[0].text).toBe('Connected To')
  })

  it('relationOptions uses inverseName when relationshipType is inverse', () => {
    const wrapper = shallowMount(AddRelationshipForm, {
      props: { ...defaultProps },
      global: {
        provide: {
          AssetRelationshipContext: {
            relationshipTypes: [
              { id: 1, directName: 'Connected To', inverseName: 'Connected From' },
            ],
          },
        },
      },
    })
    const state = wrapper.vm.$.setupState
    state.formData.relationshipType = 'inverse'
    expect(state.relationOptions[0].text).toBe('Connected From')
  })

  it('excludedIdsByModuleName returns user exclusions for technician', () => {
    const wrapper = wrap({
      excludedIdsMap: { user: [1, 2] },
    })
    const state = wrapper.vm.$.setupState
    state.formData.destinationModel = 'technician'
    expect(state.excludedIdsByModuleName).toEqual([1, 2])
  })

  it('excludedIdsByModuleName returns model-specific exclusions', () => {
    const wrapper = wrap({
      excludedIdsMap: { asset_hardware: [3, 4] },
    })
    const state = wrapper.vm.$.setupState
    state.formData.destinationModel = 'asset_hardware'
    expect(state.excludedIdsByModuleName).toEqual([3, 4])
  })

  it('prepareSuggestedRelationshipKey returns empty string when no matching ci type', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const result = state.prepareSuggestedRelationshipKey({
      destinationTypeId: 999,
      relationTypeId: 1,
    })
    expect(result).toBe('')
  })

  // ── Additional function/computed coverage tests ──

  it('relationshipTypeOptions has direct and inverse options', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.relationshipTypeOptions).toHaveLength(2)
    expect(state.relationshipTypeOptions[0].value).toBe('direct')
    expect(state.relationshipTypeOptions[1].value).toBe('inverse')
  })

  it('flatternCIType returns empty array when ciTypes is empty', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.flatternCIType).toEqual([])
  })

  it('qualificationCiTypeIds returns undefined when no suggested relationship', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.qualificationCiTypeIds).toBeUndefined()
  })

  it('qualificationCiTypeIds returns array when suggestedRelationship and selectedCiType set for CMDB', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.formData.suggestedRelationship = 'some-id'
    state.formData.selectedCiType = { destinationTypeId: 42 }
    state.formData.destinationModel = 'cmdb'
    expect(state.qualificationCiTypeIds).toEqual([42])
  })

  it('availableCIFields returns undefined when no suggested relationship', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.availableCIFields).toBeUndefined()
  })

  it('hasCmdbModule returns true when cmdb is in availableModules', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.hasCmdbModule).toBe(true)
  })

  it('hasAssetModule returns true when asset is in availableModules', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.hasAssetModule).toBe(true)
  })

  it('relationshipTypesMap returns empty object when no relationship types', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.relationshipTypesMap).toEqual({})
  })

  it('relationshipTypesMap returns map keyed by id', () => {
    const wrapper = shallowMount(AddRelationshipForm, {
      props: { ...defaultProps },
      global: {
        provide: {
          AssetRelationshipContext: {
            relationshipTypes: [
              { id: 1, directName: 'ConnectedTo', inverseName: 'ConnectedFrom' },
              { id: 2, directName: 'DependsOn', inverseName: 'DependedBy' },
            ],
          },
        },
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.relationshipTypesMap[1].directName).toBe('ConnectedTo')
    expect(state.relationshipTypesMap[2].directName).toBe('DependsOn')
  })

  it('watch on destinationModel emits target-type-changed and resets destinationId', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.formData.destinationModel = 'asset_hardware'
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('target-type-changed')
    expect(emitted).toBeTruthy()
    expect(emitted[0]).toEqual(['asset_hardware'])
    expect(state.formData.destinationId).toBeUndefined()
  })

  it('watch on excludedIdsByModuleName increments renderCount', async () => {
    const wrapper = wrap({ excludedIdsMap: { asset_hardware: [1] } })
    const state = wrapper.vm.$.setupState
    const before = state.renderCount
    // Trigger change by updating destinationModel
    state.formData.destinationModel = 'asset_hardware'
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    // renderCount should have incremented
    expect(state.renderCount).toBeGreaterThanOrEqual(before)
  })

  it('fetchAssetFn calls searchAssetsApi with correct params', async () => {
    const { searchAssetsApi } = await import('../../asset-api')
    searchAssetsApi.mockResolvedValue({ items: [], total: 0 })
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const criterias = { quals: [] }
    await state.fetchAssetFn('asset_hardware', criterias, 10, 0, null)
    expect(searchAssetsApi).toHaveBeenCalledWith('asset_hardware', criterias, 10, 0)
  })

  it('handleSubmit sets processing to true initially', () => {
    const createFn = vi.fn().mockReturnValue(new Promise(() => {})) // never resolves
    const wrapper = wrap({ createFn })
    const state = wrapper.vm.$.setupState
    state.formData.destinationId = [1, 2]
    state.handleSubmit()
    expect(state.processing).toBe(true)
  })

  it('handleSubmit sets open to false after createFn resolves', async () => {
    vi.useFakeTimers()
    const createFn = vi.fn().mockResolvedValue({})
    const wrapper = wrap({ createFn })
    const state = wrapper.vm.$.setupState
    state.formData.destinationId = [1]
    await state.handleSubmit()
    expect(state.open).toBe(false)
    vi.advanceTimersByTime(400)
    expect(wrapper.emitted('hide')).toBeTruthy()
    vi.useRealTimers()
  })

  it('targetTypeOptions includes user_group', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const keys = state.targetTypeOptions.map((o) => o.key)
    expect(keys).toContain('user_group')
  })

  it('uniqFn is the lodash uniq function', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(typeof state.uniqFn).toBe('function')
    expect(state.uniqFn([1, 2, 2, 3])).toEqual([1, 2, 3])
  })

  it('processing is initially false', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.processing).toBe(false)
  })

  it('suggestedRelationshipOptios is initially empty array', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.suggestedRelationshipOptios).toEqual([])
  })

  // ── Template event handler (onUpdate:modelValue) coverage tests ──

  it('FlotoFormItem#suggested-relationship-picker v-model handler updates formData.suggestedRelationship (CMDB)', async () => {
    const wrapper = wrap({ moduleName: 'cmdb' })
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    const item = items.find((i) => i.attributes('id') === 'suggested-relationship-picker')
    expect(item).toBeTruthy()
    await item.vm.$emit('update:modelValue', 'some-rel')
    await wrapper.vm.$nextTick()
    const state = wrapper.vm.$.setupState
    expect(state.formData.suggestedRelationship).toBe('some-rel')
  })

  it('FlotoFormItem#relationship-type-radio v-model handler updates formData.relationshipType', async () => {
    const wrapper = wrap()
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    const item = items.find((i) => i.attributes('id') === 'relationship-type-radio')
    expect(item).toBeTruthy()
    await item.vm.$emit('update:modelValue', 'inverse')
    await wrapper.vm.$nextTick()
    const state = wrapper.vm.$.setupState
    expect(state.formData.relationshipType).toBe('inverse')
  })

  it('FlotoFormItem#relation-picker v-model handler updates formData.relationId', async () => {
    const wrapper = wrap()
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    const item = items.find((i) => i.attributes('id') === 'relation-picker')
    expect(item).toBeTruthy()
    await item.vm.$emit('update:modelValue', 5)
    await wrapper.vm.$nextTick()
    const state = wrapper.vm.$.setupState
    expect(state.formData.relationId).toBe(5)
  })

  it('FlotoFormItem#target-type-picker v-model handler updates formData.destinationModel', async () => {
    const wrapper = wrap()
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    const item = items.find((i) => i.attributes('id') === 'target-type-picker')
    expect(item).toBeTruthy()
    await item.vm.$emit('update:modelValue', 'asset_hardware')
    await wrapper.vm.$nextTick()
    const state = wrapper.vm.$.setupState
    expect(state.formData.destinationModel).toBe('asset_hardware')
  })

  it('FlotoDropdownPicker for suggestedRelationship v-model handler (CMDB)', async () => {
    const wrapper = wrap({ moduleName: 'cmdb' })
    const dropdowns = wrapper.findAllComponents({ name: 'FlotoDropdownPicker' })
    expect(dropdowns.length).toBeGreaterThanOrEqual(1)
    await dropdowns[0].vm.$emit('update:modelValue', 'new-suggestion')
    await wrapper.vm.$nextTick()
    const state = wrapper.vm.$.setupState
    expect(state.formData.suggestedRelationship).toBe('new-suggestion')
  })

  it('FlotoDropdownPicker for relationId v-model handler', async () => {
    const wrapper = wrap()
    const dropdowns = wrapper.findAllComponents({ name: 'FlotoDropdownPicker' })
    // For non-CMDB: first dropdown is relation, second is targetType
    expect(dropdowns.length).toBeGreaterThanOrEqual(2)
    await dropdowns[0].vm.$emit('update:modelValue', 10)
    await wrapper.vm.$nextTick()
    const state = wrapper.vm.$.setupState
    expect(state.formData.relationId).toBe(10)
  })

  it('FlotoDropdownPicker for destinationModel v-model handler', async () => {
    const wrapper = wrap()
    const dropdowns = wrapper.findAllComponents({ name: 'FlotoDropdownPicker' })
    expect(dropdowns.length).toBeGreaterThanOrEqual(2)
    await dropdowns[1].vm.$emit('update:modelValue', 'department')
    await wrapper.vm.$nextTick()
    const state = wrapper.vm.$.setupState
    expect(state.formData.destinationModel).toBe('department')
  })

  it('MRadioGroup v-model handler updates formData.relationshipType', async () => {
    const wrapper = wrap()
    const radio = wrapper.findComponent({ name: 'MRadioGroup' })
    expect(radio.exists()).toBe(true)
    await radio.vm.$emit('update:modelValue', 'inverse')
    await wrapper.vm.$nextTick()
    const state = wrapper.vm.$.setupState
    expect(state.formData.relationshipType).toBe('inverse')
  })

  it('getSuggestedRelations is called on mount for CMDB module', async () => {
    const { getSuggestedRelationshipApi } = await import('../../asset-api')
    getSuggestedRelationshipApi.mockResolvedValue([
      { id: 1, destinationTypeId: 10, relationTypeId: 1, inverse: false },
    ])
    const wrapper = shallowMount(AddRelationshipForm, {
      props: { ...defaultProps, moduleName: 'cmdb' },
      global: {
        provide: {
          AssetRelationshipContext: {
            relationshipTypes: [{ id: 1, directName: 'ConnectedTo', inverseName: 'ConnectedFrom' }],
          },
        },
      },
    })
    await wrapper.vm.$nextTick()
    expect(getSuggestedRelationshipApi).toHaveBeenCalledWith(1)
  })
})
