import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import DetailEmptyState from '../detail-empty-state.vue'

describe('DetailEmptyState', () => {
  it('renders the title and subtitle at the default size', () => {
    const wrapper = mount(DetailEmptyState, { props: { title: 'No Tasks', subtitle: 'Add one' } })
    expect(wrapper.find('.des__title').text()).toBe('No Tasks')
    expect(wrapper.find('.des__subtitle').text()).toBe('Add one')
    expect(wrapper.classes()).not.toContain('des--small')
  })

  it('falls back to the generic message when no title is given', () => {
    const wrapper = mount(DetailEmptyState)
    expect(wrapper.find('.des__title').text()).toBe('no_data_message')
  })

  it('applies the compact modifier for the small size', () => {
    const wrapper = mount(DetailEmptyState, { props: { size: 'small' } })
    expect(wrapper.classes()).toContain('des--small')
  })

  it('renders actions only when the slot is provided', () => {
    const wrapper = mount(DetailEmptyState, { slots: { actions: '<span class="act" />' } })
    expect(wrapper.find('.act').exists()).toBe(true)
  })
})
