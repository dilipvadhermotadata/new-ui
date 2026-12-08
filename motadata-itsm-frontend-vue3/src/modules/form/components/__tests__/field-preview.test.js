import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../../state', () => ({
  data: {},
  methods: {
    duplicateField: vi.fn(),
    setCurrentActiveItem: vi.fn(),
    addFormElement: vi.fn(),
    moveElement: vi.fn(),
    removeFormElement: vi.fn(),
    updateSingleField: vi.fn(),
    setCurrentHoverActiveItemId: vi.fn(),
    clearCurrentHoverActiveItemId: vi.fn(),
    onDraggingStarted: vi.fn(),
    onDraggingEnded: vi.fn(),
  },
}))

vi.mock('vue-draggable-plus', () => ({
  VueDraggable: { template: '<div><slot /></div>', name: 'VueDraggable' },
}))

vi.mock('../fields/section.vue', () => ({ default: { template: '<div />', name: 'Section' } }))
vi.mock('../fields/text.vue', () => ({ default: { template: '<div />', name: 'TextField' } }))
vi.mock('../fields/dropdown.vue', () => ({ default: { template: '<div />', name: 'Dropdown' } }))
vi.mock('../fields/dependent.vue', () => ({ default: { template: '<div />', name: 'Dependent' } }))
vi.mock('../fields/radio.vue', () => ({ default: { template: '<div />', name: 'Radio' } }))
vi.mock('../fields/checkbox.vue', () => ({ default: { template: '<div />', name: 'Checkbox' } }))
vi.mock('../fields/attachment.vue', () => ({
  default: { template: '<div />', name: 'Attachment' },
}))
vi.mock('../fields/label.vue', () => ({ default: { template: '<div />', name: 'Label' } }))
vi.mock('../fields/datetime.vue', () => ({ default: { template: '<div />', name: 'Datetime' } }))
vi.mock('../fields/system.vue', () => ({ default: { template: '<div />', name: 'System' } }))
vi.mock('../fields/spacer.vue', () => ({ default: { template: '<div />', name: 'Spacer' } }))
vi.mock('../fields/api.vue', () => ({ default: { template: '<div />', name: 'Api' } }))
vi.mock('../fields/dynamic.vue', () => ({ default: { template: '<div />', name: 'Dynamic' } }))
vi.mock('../fields/rating.vue', () => ({ default: { template: '<div />', name: 'Rating' } }))
vi.mock('../fields/slider.vue', () => ({ default: { template: '<div />', name: 'Slider' } }))
vi.mock('../fields/boolean.vue', () => ({ default: { template: '<div />', name: 'BooleanField' } }))
vi.mock('../fields/rich-text-area.vue', () => ({
  default: { template: '<div />', name: 'RichTextArea' },
}))
vi.mock('../fields/url.vue', () => ({ default: { template: '<div />', name: 'UrlField' } }))
vi.mock('../fields/currency.vue', () => ({
  default: { template: '<div />', name: 'CurrencyField' },
}))

import { shallowMount } from '@vue/test-utils'
import FieldPreview from '../field-preview.vue'

const baseField = { id: 1, type: 'text', attributes: {}, fields: [] }

describe('FieldPreview', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(FieldPreview, {
      props: { field: { ...baseField } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('previewControl returns Text component for unknown types', async () => {
    const wrapper = shallowMount(FieldPreview, {
      props: { field: { ...baseField, type: 'unknown' } },
    })
    const Text = (await import('../fields/text.vue')).default
    expect(wrapper.vm.$.setupState.previewControl).toBe(Text)
  })

  it('previewControl returns Section for type "section"', async () => {
    const wrapper = shallowMount(FieldPreview, {
      props: { field: { ...baseField, type: 'section' } },
    })
    const Section = (await import('../fields/section.vue')).default
    expect(wrapper.vm.$.setupState.previewControl).toBe(Section)
  })

  it('previewControl returns Dropdown for type "dropdown"', async () => {
    const wrapper = shallowMount(FieldPreview, {
      props: { field: { ...baseField, type: 'dropdown' } },
    })
    const Dropdown = (await import('../fields/dropdown.vue')).default
    expect(wrapper.vm.$.setupState.previewControl).toBe(Dropdown)
  })

  it('previewControl returns Api for type "api"', async () => {
    const wrapper = shallowMount(FieldPreview, {
      props: { field: { ...baseField, type: 'api' } },
    })
    const Api = (await import('../fields/api.vue')).default
    expect(wrapper.vm.$.setupState.previewControl).toBe(Api)
  })

  it('previewControl returns Rating for type "rating"', async () => {
    const wrapper = shallowMount(FieldPreview, {
      props: { field: { ...baseField, type: 'rating' } },
    })
    const Rating = (await import('../fields/rating.vue')).default
    expect(wrapper.vm.$.setupState.previewControl).toBe(Rating)
  })

  it('previewControl returns System for isSystemField', async () => {
    const wrapper = shallowMount(FieldPreview, {
      props: { field: { ...baseField, type: 'text', isSystemField: true } },
    })
    const System = (await import('../fields/system.vue')).default
    expect(wrapper.vm.$.setupState.previewControl).toBe(System)
  })

  it('widthClassOverride returns full class for section type', () => {
    const wrapper = shallowMount(FieldPreview, {
      props: { field: { ...baseField, type: 'section' } },
    })
    expect(wrapper.vm.$.setupState.widthClassOverride).toContain('!basis-full')
  })

  it('widthClassOverride returns correct class for w-1/2', () => {
    const wrapper = shallowMount(FieldPreview, {
      props: { field: { ...baseField, type: 'text', attributes: { widthClass: 'w-1/2' } } },
    })
    expect(wrapper.vm.$.setupState.widthClassOverride).toContain('!basis-1/2')
  })

  it('widthClassOverride returns basis-full for unknown widthClass', () => {
    const wrapper = shallowMount(FieldPreview, {
      props: { field: { ...baseField, type: 'text', attributes: { widthClass: 'w-unknown' } } },
    })
    expect(wrapper.vm.$.setupState.widthClassOverride).toContain('!basis-full')
  })
})
