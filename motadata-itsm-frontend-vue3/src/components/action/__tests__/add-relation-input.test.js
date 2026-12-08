import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/constants', () => ({
  default: {
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    CMDB: 'cmdb',
  },
}))

vi.mock('@/modules/workflow/workflow-api', () => ({
  getSupportDataApi: vi.fn().mockResolvedValue({
    qualifications: [{ key: 'q1', text: 'Qual One' }],
  }),
}))

vi.mock('@/modules/asset/helpers/asset-custom-fields', () => ({
  customFieldAttributesModuleName: vi.fn((m) => m),
}))

vi.mock('@/modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: { asset_hardware: 'hardware' },
}))

vi.mock('@/components/qualification/qualification-list.vue', () => ({
  default: {
    name: 'QualificationList',
    props: [
      'modelValue',
      'moduleName',
      'subModuleName',
      'operators',
      'qualificationOptions',
      'availableAssetType',
    ],
    emits: ['update:modelValue'],
    template: '<div class="qualification-list" />',
  },
}))

import AddRelationInput from '../add-relation-input.vue'
import { getSupportDataApi } from '@/modules/workflow/workflow-api'

describe('AddRelationInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getSupportDataApi.mockResolvedValue({ qualifications: [] })
  })

  const defaultProps = { modelValue: {} }

  it('renders without errors', () => {
    const wrapper = mount(AddRelationInput, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes formData.moduleName from modelValue', () => {
    const wrapper = mount(AddRelationInput, {
      props: { modelValue: { moduleName: 'asset_hardware' } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.formData.moduleName).toBe('asset_hardware')
  })

  it('calls getSupportDataApi when moduleName is set in modelValue', async () => {
    mount(AddRelationInput, {
      props: { modelValue: { moduleName: 'asset_hardware' } },
    })
    await flushPromises()
    expect(getSupportDataApi).toHaveBeenCalledWith('asset_hardware')
  })

  it('does not call getSupportDataApi when moduleName is not set', async () => {
    mount(AddRelationInput, { props: defaultProps })
    await flushPromises()
    expect(getSupportDataApi).not.toHaveBeenCalled()
  })

  it('handleChange emits update:modelValue with merged formData', async () => {
    const wrapper = mount(AddRelationInput, {
      props: { modelValue: { guid: 'abc', moduleName: 'asset_hardware' } },
    })
    await flushPromises()
    const state = wrapper.vm.$.setupState
    state.handleChange()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('qualificationOptions computed returns qualifications from supportData', async () => {
    getSupportDataApi.mockResolvedValue({ qualifications: [{ key: 'q1', text: 'Qual One' }] })
    const wrapper = mount(AddRelationInput, {
      props: { modelValue: { moduleName: 'asset_hardware' } },
    })
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.qualificationOptions).toEqual([{ key: 'q1', text: 'Qual One' }])
  })

  it('loading is set to false after getSupportDataApi resolves', async () => {
    getSupportDataApi.mockResolvedValue({ qualifications: [] })
    const wrapper = mount(AddRelationInput, {
      props: { modelValue: { moduleName: 'asset_hardware' } },
    })
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.loading).toBe(false)
  })

  it('resetQualification sets qualifications to empty groups', async () => {
    const wrapper = mount(AddRelationInput, {
      props: {
        modelValue: { moduleName: 'asset_hardware', qualifications: { groups: [{ id: 1 }] } },
      },
    })
    await flushPromises()
    const state = wrapper.vm.$.setupState
    state.resetQualification()
    expect(state.formData.qualifications.groups).toEqual([])
    expect(state.formData.qualifications.operators).toEqual([])
  })

  it('moduleOptions contains all four asset module constants', () => {
    const wrapper = mount(AddRelationInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.moduleOptions).toContain('asset_hardware')
    expect(state.moduleOptions).toContain('asset_software')
    expect(state.moduleOptions).toContain('asset_non_it')
    expect(state.moduleOptions).toContain('cmdb')
  })
})
