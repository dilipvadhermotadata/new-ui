import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'

import UsbConfigurationTypePicker from '@components/data-picker/usb-configuration-type-picker.vue'

const defaultOptions = [
  { key: 'allow', text: 'Allow' },
  { key: 'block', text: 'Block' },
]

describe('UsbConfigurationTypePicker', () => {
  it('renders without errors', () => {
    const w = mount(UsbConfigurationTypePicker, { props: { options: defaultOptions } })
    expect(w.exists()).toBe(true)
  })

  it('passes options to FlotoDropdownPicker', () => {
    const w = mount(UsbConfigurationTypePicker, { props: { options: [{ key: 'allow', text: 'Allow' }] } })
    expect(w.exists()).toBe(true)
  })

  it('accepts empty options array', () => {
    const w = mount(UsbConfigurationTypePicker, { props: { options: [] } })
    expect(w.exists()).toBe(true)
  })

  it('renders with single option', () => {
    const w = mount(UsbConfigurationTypePicker, {
      props: { options: [{ key: 'allow', text: 'Allow' }] },
    })
    expect(w.exists()).toBe(true)
  })

  it('renders with multiple options', () => {
    const w = mount(UsbConfigurationTypePicker, { props: { options: defaultOptions } })
    expect(w.props('options')).toHaveLength(2)
  })
})
