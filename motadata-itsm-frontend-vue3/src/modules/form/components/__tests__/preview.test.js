import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../../state', () => ({
  data: {
    currentFormElements: [],
    currentHoverActiveItemId: null,
    isDraggingField: false,
    currentActiveItem: null,
  },
  methods: {
    onDraggingStarted: vi.fn(),
    onDraggingEnded: vi.fn(),
    setCurrentActiveItem: vi.fn(),
    duplicateField: vi.fn(),
    updateSingleField: vi.fn(),
    removeFormElement: vi.fn(),
    setCurrentHoverActiveItemId: vi.fn(),
    clearCurrentHoverActiveItemId: vi.fn(),
    addFormElement: vi.fn(),
    moveElement: vi.fn(),
  },
}))

vi.mock('@modules/form/form-api', () => ({
  getSystemFieldSupportedDataApi: vi.fn(() => Promise.resolve([])),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { moduleName: 'request', id: '1' }, query: {} }),
}))

vi.mock('vue-draggable-plus', () => ({
  VueDraggable: { template: '<div><slot /></div>', name: 'VueDraggable' },
}))

vi.mock('../edit-field.vue', () => ({
  default: { template: '<div />', name: 'EditField' },
}))

vi.mock('../field-preview.vue', () => ({
  default: { template: '<div />', name: 'FieldPreview' },
}))

vi.mock('../request-field-mapping/request-field-mapping-drawer.vue', () => ({
  default: { template: '<div />', name: 'RequestFieldMappingDrawer' },
}))

import { shallowMount } from '@vue/test-utils'
import FormControlPreview from '../preview.vue'
import * as state from '../../state'

describe('FormControlPreview', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(FormControlPreview, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts required moduleName prop', () => {
    const wrapper = shallowMount(FormControlPreview, {
      props: { moduleName: 'incident' },
    })
    expect(wrapper.props('moduleName')).toBe('incident')
  })

  it('has correct default props', () => {
    const wrapper = shallowMount(FormControlPreview, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.props('usePadding')).toBe(false)
    expect(wrapper.props('allowSplitField')).toBe(true)
    expect(wrapper.props('allowRequestFieldMapping')).toBe(false)
    expect(wrapper.props('hideAction')).toBe(false)
  })

  it('currentFormElements reflects state.data.currentFormElements', () => {
    state.data.currentFormElements = [{ guid: 'test1' }]
    const wrapper = shallowMount(FormControlPreview, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.vm.$.setupState.formElements).toEqual([{ guid: 'test1' }])
    state.data.currentFormElements = []
  })

  it('currentHoverActiveItemId reflects state.data value', () => {
    state.data.currentHoverActiveItemId = 'hover-id-123'
    const wrapper = shallowMount(FormControlPreview, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.vm.$.setupState.currentHoverActiveItemId).toBe('hover-id-123')
    state.data.currentHoverActiveItemId = null
  })

  it('isDraggingField reflects state.data.isDraggingField', () => {
    state.data.isDraggingField = true
    const wrapper = shallowMount(FormControlPreview, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.vm.$.setupState.isDraggingField).toBe(true)
    state.data.isDraggingField = false
  })

  it('emits defined events', () => {
    const wrapper = shallowMount(FormControlPreview, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.emitted()).toBeDefined()
  })
})
