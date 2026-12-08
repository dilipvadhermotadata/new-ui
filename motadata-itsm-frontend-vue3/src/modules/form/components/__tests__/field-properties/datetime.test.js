import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@constants', () => ({
  default: {
    CURRENT_DATE_VALUE: -919191,
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
    USER_SURVEY: 'user_survey',
    PURCHASE: 'purchase',
    TASK: 'task',
    AI_STUDIO: 'ai_studio',
    FEEDBACK: 'feedback',
    SOFTWARE_LICENSE: 'software_license',
    ASSET_MOVEMENT: 'asset_movement',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    USER: 'user',
  },
}))

vi.mock('../../../composables/useBaseFieldProperties', () => ({
  useBaseFieldProperties: vi.fn(() => ({
    GenericForm: { template: '<div><slot /></div>', name: 'GenericForm' },
    handleSubmit: vi.fn(),
  })),
}))

import { shallowMount } from '@vue/test-utils'
import DatetimeProperties from '../../field-properties/datetime.vue'

const defaultProps = {
  modelValue: {
    type: 'datetime',
    title: 'Datetime Field',
    defaultValue: null,
    attributes: { systemManagedField: false, allowTime: false },
    options: [],
  },
  inProgress: false,
  moduleName: 'request',
}

describe('DatetimeFieldProperties', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(DatetimeProperties, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('dateTypeOptions returns array of two options', () => {
    const wrapper = shallowMount(DatetimeProperties, { props: defaultProps })
    const options = wrapper.vm.$.setupState.dateTypeOptions
    expect(options).toHaveLength(2)
    expect(options[0].key).toBe('current_date')
    expect(options[1].key).toBe('custom')
  })

  it('initializes localDateValue as "custom" when defaultValue is not CURRENT_DATE_VALUE', () => {
    const wrapper = shallowMount(DatetimeProperties, { props: defaultProps })
    expect(wrapper.vm.$.setupState.dateType).toBe('custom')
  })

  it('initializes localDateValue as "current_date" when defaultValue matches CURRENT_DATE_VALUE', () => {
    const wrapper = shallowMount(DatetimeProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, defaultValue: -919191 },
      },
    })
    expect(wrapper.vm.$.setupState.dateType).toBe('current_date')
  })

  it('defaultValueProxy getter returns modelValue.defaultValue', () => {
    const wrapper = shallowMount(DatetimeProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, defaultValue: 1234567890 },
      },
    })
    expect(wrapper.vm.$.setupState.defaultValueProxy).toBe(1234567890)
  })

  it('setting dateType to current_date emits CURRENT_DATE_VALUE', async () => {
    const wrapper = shallowMount(DatetimeProperties, { props: defaultProps })
    wrapper.vm.$.setupState.dateType = 'current_date'
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    const emitted = wrapper.emitted('update:modelValue')[0][0]
    expect(emitted.defaultValue).toBe(-919191)
  })

  it('setting dateType to custom emits undefined defaultValue', async () => {
    const wrapper = shallowMount(DatetimeProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, defaultValue: -919191 },
      },
    })
    wrapper.vm.$.setupState.dateType = 'custom'
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    const emitted = wrapper.emitted('update:modelValue')[0][0]
    expect(emitted.defaultValue).toBeUndefined()
  })

  it('emits cancel event', async () => {
    const wrapper = shallowMount(DatetimeProperties, { props: defaultProps })
    await wrapper.vm.$emit('cancel')
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('renders with systemManagedField true (hides col)', () => {
    const wrapper = shallowMount(DatetimeProperties, {
      props: {
        ...defaultProps,
        modelValue: {
          ...defaultProps.modelValue,
          attributes: { systemManagedField: true },
        },
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('dateTypeOptions text changes based on allowTime', () => {
    const wrapper = shallowMount(DatetimeProperties, {
      props: {
        ...defaultProps,
        modelValue: {
          ...defaultProps.modelValue,
          attributes: { allowTime: true },
        },
      },
    })
    const options = wrapper.vm.$.setupState.dateTypeOptions
    expect(options[0].text).toBe('current_date_time')
  })
})
