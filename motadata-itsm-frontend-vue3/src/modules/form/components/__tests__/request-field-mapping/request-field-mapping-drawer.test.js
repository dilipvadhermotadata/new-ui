import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '1' }, query: {} }),
}))

vi.mock('@state/form/helpers', () => ({
  useFormComputed: vi.fn(() => ({
    formFields: { value: [] },
    userFields: vi.fn(() => []),
    requestFields: vi.fn(() => []),
    userForm: { value: { id: 1 } },
    requestForm: { value: { id: 2 } },
  })),
}))

vi.mock('@state/msp-config/helpers', () => ({
  useMspConfigComputed: vi.fn(() => ({
    isMspEnabled: { value: false },
    enableMsp: { value: false },
  })),
}))

vi.mock('@state/field-mapping/fieldMappingStore', () => ({
  useFieldMappingStore: vi.fn(() => ({
    requestFieldMappingFetch: vi.fn(),
  })),
}))

vi.mock('@modules/form/form-api', () => ({
  getFormApi: vi.fn(() => Promise.resolve({ fields: [], id: 99 })),
}))

vi.mock('@modules/form/request-field-mapping-api', () => ({
  getFieldMappingApi: vi.fn(() => Promise.resolve({ mapping: [] })),
  updateFieldMappingApi: vi.fn(() => Promise.resolve()),
}))

vi.mock('@data/form', () => ({
  flattenFields: vi.fn((fields) => fields || []),
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-id-' + Math.random()),
}))

vi.mock('../../request-field-mapping/field-mapping.vue', () => ({
  default: { template: '<div />', name: 'FieldMapping' },
}))

import { shallowMount } from '@vue/test-utils'
import RequestFieldMappingDrawer from '../../request-field-mapping/request-field-mapping-drawer.vue'

describe('RequestFieldMappingDrawer', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(RequestFieldMappingDrawer, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('isDrawerOpen defaults to false', () => {
    const wrapper = shallowMount(RequestFieldMappingDrawer, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
  })

  it('cancelAction sets isDrawerOpen to false', async () => {
    const wrapper = shallowMount(RequestFieldMappingDrawer, {
      props: { moduleName: 'request' },
    })
    wrapper.vm.$.setupState.isDrawerOpen = true
    await wrapper.vm.$.setupState.cancelAction()
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
  })

  it('accepts moduleName prop', () => {
    const wrapper = shallowMount(RequestFieldMappingDrawer, {
      props: { moduleName: 'incident' },
    })
    expect(wrapper.props('moduleName')).toBe('incident')
  })

  it('accepts formId prop', () => {
    const wrapper = shallowMount(RequestFieldMappingDrawer, {
      props: { moduleName: 'request', formId: 42 },
    })
    expect(wrapper.props('formId')).toBe(42)
  })

  it('formData defaults with mapping array', () => {
    const wrapper = shallowMount(RequestFieldMappingDrawer, {
      props: { moduleName: 'request' },
    })
    expect(Array.isArray(wrapper.vm.$.setupState.formData.mapping)).toBe(true)
  })

  it('canAddMapping is computed based on userFieldOptions', () => {
    const wrapper = shallowMount(RequestFieldMappingDrawer, {
      props: { moduleName: 'request' },
    })
    // With no user fields, canAddMapping depends on userFieldOptions
    expect(typeof wrapper.vm.$.setupState.canAddMapping).toBe('boolean')
  })
})
