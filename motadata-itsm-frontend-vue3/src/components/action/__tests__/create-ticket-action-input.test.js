import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/components/data-picker/service-catalog-picker.vue', () => ({
  default: {
    name: 'ServiceCatalogPicker',
    props: ['modelValue', 'asInput', 'status'],
    emits: ['update:modelValue'],
    template: '<div class="service-catalog-picker" />',
  },
}))

import CreateTicketActionInput from '../create-ticket-action-input.vue'

describe('CreateTicketActionInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mount(CreateTicketActionInput, { props: { modelValue: {} } })
    expect(wrapper.exists()).toBe(true)
  })

  it('reads serviceCatalogId from modelValue', () => {
    const wrapper = mount(CreateTicketActionInput, {
      props: { modelValue: { serviceCatalogId: 99 } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.serviceCatalogId).toBe(99)
  })

  it('emits update:modelValue with serviceCatalogId when set', async () => {
    const wrapper = mount(CreateTicketActionInput, { props: { modelValue: {} } })
    const state = wrapper.vm.$.setupState
    state.serviceCatalogId = 123
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ serviceCatalogId: 123 })
  })

  it('does not lose other modelValue keys when setting serviceCatalogId', async () => {
    const wrapper = mount(CreateTicketActionInput, {
      props: { modelValue: { extra: 'keep', serviceCatalogId: 0 } },
    })
    const state = wrapper.vm.$.setupState
    state.serviceCatalogId = 5
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0][0].extra).toBe('keep')
  })

  it('handles undefined modelValue gracefully', () => {
    const wrapper = mount(CreateTicketActionInput, { props: { modelValue: undefined } })
    const state = wrapper.vm.$.setupState
    expect(state.serviceCatalogId).toBeUndefined()
  })
})
