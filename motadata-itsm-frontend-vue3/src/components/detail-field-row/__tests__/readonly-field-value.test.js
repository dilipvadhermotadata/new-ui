import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ReadonlyFieldValue from '@/components/detail-field-row/readonly-field-value.vue'

describe('ReadonlyFieldValue', () => {
  it('renders the text on its own when there is no sub-text', () => {
    const w = mount(ReadonlyFieldValue, { props: { text: 'Install' } })
    expect(w.text()).toBe('Install')
  })

  it('appends the sub-text in parentheses on the same line', () => {
    const w = mount(ReadonlyFieldValue, {
      props: { text: '12 Aug 2025, 10:00 AM', subText: '2 hours ago' },
    })
    expect(w.text()).toBe('12 Aug 2025, 10:00 AM (2 hours ago)')
    expect(w.findAll('.rfv')).toHaveLength(1)
  })

  it('ignores an empty sub-text rather than rendering empty parentheses', () => {
    expect(mount(ReadonlyFieldValue, { props: { text: 'Install', subText: '' } }).text()).toBe(
      'Install'
    )
  })

  it('keeps the value at one size and colour', () => {
    const w = mount(ReadonlyFieldValue, { props: { text: 'a', subText: 'b' } })
    expect(w.find('.rfv').classes()).toEqual(expect.arrayContaining(['text-sm', 'text-regular']))
  })
})
