import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))
vi.mock('lodash/pick', () => ({
  default: (obj, keys) => {
    const r = {}
    keys.forEach((k) => {
      if (k in obj) r[k] = obj[k]
    })
    return r
  },
}))
vi.mock('@data/dependent-field-options', () => ({
  dependentFieldOptionKeys: ['key', 'text'],
}))
vi.mock('@data/recursive', () => ({
  flattenRecursive: vi.fn((arr) => arr),
}))
vi.mock('@state/auth/authStore', () => ({
  useAuthStore: () => ({ user: {}, isPortalLogin: false }),
}))
vi.mock('@state/page/pageStore', () => ({
  usePageStore: () => ({
    getPageProperty: vi.fn(() => []),
    updateSearchCriterias: vi.fn(),
  }),
}))
vi.mock('@modules/form/form-api', () => ({
  getFormApi: vi.fn().mockResolvedValue({ fields: [] }),
}))
vi.mock('@components/data-picker/service-catalog-picker.vue', () => ({
  default: { name: 'ServiceCatalogPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('../../sources', () => ({
  getSearchSources: vi.fn(() => []),
}))
vi.mock('../../value-input.vue', () => ({
  default: {
    name: 'ValueInput',
    props: ['type', 'allowDecimal', 'allowTime'],
    template: '<div />',
  },
}))
vi.mock('@constants', () => ({
  default: {
    SERVICE_CATALOG: 'service_catalog',
    REQUEST: 'request',
  },
}))

import ServiceCatalogCustomField from '../service-catalog-custom-field.vue'

describe('ServiceCatalogCustomField', () => {
  const defaultProps = {
    transformSourcesFn: vi.fn((s) => s),
    moduleName: 'request',
  }

  it('renders without errors', () => {
    const wrapper = mount(ServiceCatalogCustomField, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('defaults persistCriteria to false', () => {
    const wrapper = mount(ServiceCatalogCustomField, { props: defaultProps })
    expect(wrapper.props('persistCriteria')).toBe(false)
  })

  it('initializes with empty formData', () => {
    const wrapper = mount(ServiceCatalogCustomField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.formData).toEqual({})
  })

  it('initializes with empty fieldOptions', () => {
    const wrapper = mount(ServiceCatalogCustomField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.fieldOptions).toEqual([])
  })

  it('currentSelectedSource is undefined when no fieldId', () => {
    const wrapper = mount(ServiceCatalogCustomField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.currentSelectedSource).toBeUndefined()
  })

  it('handleSelectCatalog sets serviceCatalogName in formData', () => {
    const wrapper = mount(ServiceCatalogCustomField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.handleSelectCatalog({ text: 'Service A' })
    expect(state.formData.serviceCatalogName).toBe('Service A')
  })

  it('handleFieldChange sets fieldId in formData', () => {
    const wrapper = mount(ServiceCatalogCustomField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.handleFieldChange('myField')
    expect(state.formData.fieldId).toBe('myField')
  })

  it('currentSelectedSource finds matching source by paramName', () => {
    const wrapper = mount(ServiceCatalogCustomField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.allCustomFiledSources = [{ paramName: 'myField', name: 'My Field', valueType: 'text' }]
    state.formData.fieldId = 'myField'
    expect(state.currentSelectedSource).toEqual({
      paramName: 'myField',
      name: 'My Field',
      valueType: 'text',
    })
  })

  it('sourceOptions returns empty for no source', () => {
    const wrapper = mount(ServiceCatalogCustomField, { props: defaultProps })
    expect(wrapper.vm.$.setupState.sourceOptions).toEqual([])
  })

  it('sourceOptions returns options for dropdown custom field', () => {
    const wrapper = mount(ServiceCatalogCustomField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.allCustomFiledSources = [
      {
        paramName: 'f1',
        name: 'F1',
        customFieldType: 'dropdown',
        options: [{ text: 'A', key: 'a' }],
      },
    ]
    state.formData.fieldId = 'f1'
    const options = state.sourceOptions
    expect(options[0].text).toBe('none')
    expect(options[1].text).toBe('A')
  })

  it('sourceOptions appends fieldDetailsOptions when present', () => {
    const wrapper = mount(ServiceCatalogCustomField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.allCustomFiledSources = [
      {
        paramName: 'f1',
        name: 'F1',
        options: [],
        fieldDetailsOptions: [{ text: 'D' }],
      },
    ]
    state.formData.fieldId = 'f1'
    const opts = state.sourceOptions
    expect(opts.find((o) => o.text === 'D')?.disabled).toBe(true)
  })

  it('handleValueSelected emits change with proper payload', async () => {
    const wrapper = mount(ServiceCatalogCustomField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.allCustomFiledSources = [
      {
        paramName: 'f1',
        name: 'F1',
        valueType: 'text',
        paramType: 'string',
        options: [],
        inputType: 'text',
      },
    ]
    state.formData = { fieldId: 'f1', serviceCatalogId: 100, serviceCatalogName: 'SC' }
    state.handleValueSelected({ operator: 'eq', value: 'x', toValue: null })
    const emitted = wrapper.emitted('change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].paramName).toBe('f1')
    expect(emitted[0][0].operator).toBe('eq')
    expect(emitted[0][0].qualContext).toBe(100)
  })

  it('handleValueSelected returns early when no source', () => {
    const wrapper = mount(ServiceCatalogCustomField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.handleValueSelected({ operator: 'eq', value: 'x' })
    expect(wrapper.emitted('change')).toBeFalsy()
  })

  it('handleValueSelected includes leftOperandAdditionalParams for dependent fields', () => {
    const wrapper = mount(ServiceCatalogCustomField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.allCustomFiledSources = [
      {
        paramName: 'f1',
        name: 'F1',
        valueType: 'text',
        paramType: 'string',
        options: [],
        customFieldType: 'dependent',
      },
    ]
    state.formData = { fieldId: 'f1', serviceCatalogId: 1, serviceCatalogName: 'X' }
    state.handleValueSelected({ operator: 'eq', value: 'x' })
    const emitted = wrapper.emitted('change')
    expect(emitted[0][0].leftOperandAdditionalParams).toEqual({ dependentField: true })
  })

  it('getServiceForm fetches form data', async () => {
    const { getFormApi } = await import('@modules/form/form-api')
    const wrapper = mount(ServiceCatalogCustomField, { props: defaultProps })
    await wrapper.vm.$.setupState.getServiceForm(123)
    expect(getFormApi).toHaveBeenCalled()
  })

  it('value computed getter returns searchCriterias', () => {
    const wrapper = mount(ServiceCatalogCustomField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.value).toEqual([])
  })

  it('value computed setter updates searchCriterias', () => {
    const wrapper = mount(ServiceCatalogCustomField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.value = [{ x: 1 }]
    expect(state.searchCriterias).toEqual([{ x: 1 }])
  })

  // TFS-39761: sources here come from getSearchSources, so a datetime custom field already
  // carries allowTime and has already lost the whole-day operators — the picker must match.
  it('forwards allowTime to ValueInput for a date-time custom field', async () => {
    const wrapper = mount(ServiceCatalogCustomField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.allCustomFiledSources = [
      {
        paramName: 'f1',
        name: 'F1',
        inputType: 'createdDate',
        valueType: 'long',
        customFieldType: 'datetime',
        allowTime: true,
        options: [],
      },
    ]
    state.formData.fieldId = 'f1'
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'ValueInput' }).props('allowTime')).toBe(true)
  })

  it('does not enable time on a date-only custom field', async () => {
    const wrapper = mount(ServiceCatalogCustomField, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.allCustomFiledSources = [
      {
        paramName: 'f1',
        name: 'F1',
        inputType: 'createdDate',
        valueType: 'long',
        customFieldType: 'datetime',
        allowTime: false,
        options: [],
      },
    ]
    state.formData.fieldId = 'f1'
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'ValueInput' }).props('allowTime')).toBe(false)
  })

  it('value setter uses persistCriteria when set', () => {
    const wrapper = mount(ServiceCatalogCustomField, {
      props: { ...defaultProps, persistCriteria: true },
    })
    const state = wrapper.vm.$.setupState
    state.value = [{ y: 1 }]
    expect(state.value).toEqual([])
  })
})
