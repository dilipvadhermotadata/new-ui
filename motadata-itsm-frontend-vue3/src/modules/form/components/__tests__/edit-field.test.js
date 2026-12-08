import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../../state', () => ({
  data: {
    currentActiveItem: null,
    availableControls: { elements: [] },
  },
  methods: {
    cancelAddingItem: vi.fn(),
    clearCurrentActiveItem: vi.fn(),
    convertCurrentActiveItemToField: vi.fn(() => Promise.resolve()),
  },
}))

vi.mock('../field-properties/system/system-field-properties.vue', () => ({
  default: { template: '<div />', name: 'SystemFieldProperties' },
}))
vi.mock('../field-properties/section.vue', () => ({
  default: { template: '<div />', name: 'SectionFieldProperties' },
}))
vi.mock('../field-properties/text.vue', () => ({
  default: { template: '<div />', name: 'TextFieldProperties' },
}))
vi.mock('../field-properties/dropdown.vue', () => ({
  default: { template: '<div />', name: 'DropdownFieldProperties' },
}))
vi.mock('../field-properties/multi-select-dropdown.vue', () => ({
  default: { template: '<div />', name: 'MultiSelectDropdownProperties' },
}))
vi.mock('../field-properties/attachment.vue', () => ({
  default: { template: '<div />', name: 'AttachmentFieldProperties' },
}))
vi.mock('../field-properties/text-area.vue', () => ({
  default: { template: '<div />', name: 'TextAreaFieldProperties' },
}))
vi.mock('../field-properties/rich-text-area.vue', () => ({
  default: { template: '<div />', name: 'RichTextAreaFieldProperties' },
}))
vi.mock('../field-properties/label.vue', () => ({
  default: { template: '<div />', name: 'LabelFieldProperties' },
}))
vi.mock('../field-properties/datetime.vue', () => ({
  default: { template: '<div />', name: 'DatetimeFieldProperties' },
}))
vi.mock('../field-properties/number.vue', () => ({
  default: { template: '<div />', name: 'NumberFieldProperties' },
}))
vi.mock('../field-properties/dependent.vue', () => ({
  default: { template: '<div />', name: 'DependentFieldProperties' },
}))
vi.mock('../field-properties/api.vue', () => ({
  default: { template: '<div />', name: 'ApiFieldProperties' },
}))
vi.mock('../field-properties/dynamic.vue', () => ({
  default: { template: '<div />', name: 'DynamicFieldProperties' },
}))
vi.mock('../field-properties/rating.vue', () => ({
  default: { template: '<div />', name: 'RatingFieldProperties' },
}))
vi.mock('../field-properties/slider.vue', () => ({
  default: { template: '<div />', name: 'SliderFieldProperties' },
}))
vi.mock('../field-properties/boolean.vue', () => ({
  default: { template: '<div />', name: 'BooleanFieldProperties' },
}))

import { shallowMount } from '@vue/test-utils'
import EditField from '../edit-field.vue'
import * as state from '../../state'

describe('EditField', () => {
  it('can be imported', async () => {
    const mod = await import('../edit-field.vue')
    expect(mod.default).toBeDefined()
  })

  it('renders without errors when currentActiveItem is null', () => {
    state.data.currentActiveItem = null
    const wrapper = shallowMount(EditField, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('currentFieldPropertyComponent returns "div" when no currentActiveItem', () => {
    state.data.currentActiveItem = null
    const wrapper = shallowMount(EditField, {
      props: { moduleName: 'request' },
    })
    const comp = wrapper.vm.$.setupState.currentFieldPropertyComponent
    expect(comp).toBe('div')
  })

  it('currentFieldPropertyComponent returns "div" when type is unknown', () => {
    state.data.currentActiveItem = { type: 'unknown_type' }
    const wrapper = shallowMount(EditField, {
      props: { moduleName: 'request' },
    })
    const comp = wrapper.vm.$.setupState.currentFieldPropertyComponent
    expect(comp).toBe('div')
  })

  it('drawerWidth returns "50%" when currentActiveItem type is "api"', () => {
    state.data.currentActiveItem = { type: 'api' }
    const wrapper = shallowMount(EditField, {
      props: { moduleName: 'request' },
    })
    const width = wrapper.vm.$.setupState.drawerWidth
    expect(width).toBe('50%')
  })

  it('drawerWidth returns undefined for non-api types', () => {
    state.data.currentActiveItem = { type: 'text' }
    const wrapper = shallowMount(EditField, {
      props: { moduleName: 'request' },
    })
    const width = wrapper.vm.$.setupState.drawerWidth
    expect(width).toBeUndefined()
  })

  it('currentFieldPropertyComponent returns TextFieldProperties for type "text"', async () => {
    state.data.currentActiveItem = { type: 'text' }
    const wrapper = shallowMount(EditField, {
      props: { moduleName: 'request' },
    })
    const TextFieldProperties = (await import('../field-properties/text.vue')).default
    const comp = wrapper.vm.$.setupState.currentFieldPropertyComponent
    expect(comp).toBe(TextFieldProperties)
  })

  it('currentFieldPropertyComponent returns SystemFieldProperties for isSystemField', async () => {
    state.data.currentActiveItem = { type: 'text', isSystemField: true }
    const wrapper = shallowMount(EditField, {
      props: { moduleName: 'request' },
    })
    const SystemFieldProperties = (
      await import('../field-properties/system/system-field-properties.vue')
    ).default
    const comp = wrapper.vm.$.setupState.currentFieldPropertyComponent
    expect(comp).toBe(SystemFieldProperties)
  })
})
