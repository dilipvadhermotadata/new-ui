import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/modules/organization/components/announcement-form.vue', () => ({
  default: {
    name: 'AnnouncementForm',
    props: ['announcement', 'affixToolbar', 'allowDuration'],
    emits: ['change'],
    template: '<div class="announcement-form" />',
  },
}))

import AnnouncementActionInput from '../announcement-action-input.vue'

const defaultModelValue = { title: 'Test', durationUnit: 'hours' }

describe('AnnouncementActionInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mount(AnnouncementActionInput, { props: { modelValue: defaultModelValue } })
    expect(wrapper.exists()).toBe(true)
  })

  it('passes modelValue as announcement to AnnouncementForm', () => {
    const wrapper = mount(AnnouncementActionInput, { props: { modelValue: defaultModelValue } })
    const form = wrapper.findComponent({ name: 'AnnouncementForm' })
    expect(form.props('announcement')).toMatchObject(defaultModelValue)
  })

  it('handleChange merges change with modelValue and emits update:modelValue', async () => {
    const wrapper = mount(AnnouncementActionInput, { props: { modelValue: defaultModelValue } })
    const form = wrapper.findComponent({ name: 'AnnouncementForm' })
    await form.vm.$emit('change', { title: 'Updated' })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({
      title: 'Updated',
      durationUnit: 'hours',
    })
  })

  it('does not lose existing keys on handleChange', async () => {
    const wrapper = mount(AnnouncementActionInput, {
      props: { modelValue: { ...defaultModelValue, extra: 42 } },
    })
    const form = wrapper.findComponent({ name: 'AnnouncementForm' })
    await form.vm.$emit('change', { title: 'New Title' })
    expect(wrapper.emitted('update:modelValue')[0][0].extra).toBe(42)
  })

  it('handles empty modelValue gracefully', () => {
    const wrapper = mount(AnnouncementActionInput, { props: { modelValue: {} } })
    expect(wrapper.exists()).toBe(true)
    const form = wrapper.findComponent({ name: 'AnnouncementForm' })
    expect(form.exists()).toBe(true)
  })
})
