import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import FieldRow from '../detail-field-row/field-row.vue'

describe('FieldRow', () => {
  it('renders the label and default (value) slot content', () => {
    const wrapper = mount(FieldRow, {
      props: { label: 'Subject:' },
      slots: { default: '<span class="value-content">[INC-30]</span>' },
    })
    expect(wrapper.find('.field-row-label').text()).toBe('Subject:')
    expect(wrapper.find('.value-content').exists()).toBe(true)
  })

  it('renders optional label-extra content (e.g. a pin toggle) next to the label', () => {
    const wrapper = mount(FieldRow, {
      props: { label: 'Status' },
      slots: { 'label-extra': '<button class="pin-btn">pin</button>' },
    })
    expect(wrapper.find('.pin-btn').exists()).toBe(true)
  })

  it('applies the stacked modifier class when stacked prop is true', () => {
    const wrapper = mount(FieldRow, { props: { label: 'Content:', stacked: true } })
    expect(wrapper.classes()).toContain('field-row--stacked')
  })

  it('applies the dense modifier class when dense prop is true', () => {
    const wrapper = mount(FieldRow, { props: { label: 'Status', dense: true } })
    expect(wrapper.classes()).toContain('field-row--dense')
    expect(mount(FieldRow, { props: { label: 'Status' } }).classes()).not.toContain(
      'field-row--dense'
    )
  })

  it('does not apply the stacked modifier by default', () => {
    const wrapper = mount(FieldRow, { props: { label: 'Subject:' } })
    expect(wrapper.classes()).not.toContain('field-row--stacked')
  })
})
