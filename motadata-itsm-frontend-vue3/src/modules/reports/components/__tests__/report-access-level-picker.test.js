import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ReportAccessLevelPicker from '../report-access-level-picker.vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
  }),
}))

vi.mock('@modules/reports/helpers/report-access-level', () => ({
  getReportAccessLevelOptions: () => [
    { id: 'public', key: 'public', text: 'public' },
    { id: 'private', key: 'private', text: 'private' },
    { id: 'restricted', key: 'restricted', text: 'restricted' },
  ],
}))

describe('ReportAccessLevelPicker', () => {
  it('renders FlotoDropdownPicker component', () => {
    const wrapper = mount(ReportAccessLevelPicker, {
      props: {
        modelValue: 'private',
        asInput: true,
      },
      global: {
        stubs: {
          FlotoDropdownPicker: {
            template: '<div class="floto-dropdown-picker"><slot /></div>',
          },
        },
      },
    })

    expect(wrapper.find('.floto-dropdown-picker').exists()).toBe(true)
  })

  it('emits update:modelValue when value changes', async () => {
    const wrapper = mount(ReportAccessLevelPicker, {
      props: {
        modelValue: 'private',
        asInput: true,
      },
      global: {
        stubs: {
          FlotoDropdownPicker: {
            template: '<div></div>',
            emits: ['update:modelValue'],
            props: ['modelValue'],
          },
        },
      },
    })

    await wrapper.vm.handleUpdate('public')
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual(['public'])
  })

  it('passes asInput prop to FlotoDropdownPicker', () => {
    const wrapper = mount(ReportAccessLevelPicker, {
      props: {
        modelValue: 'private',
        asInput: true,
      },
      global: {
        stubs: {
          FlotoDropdownPicker: {
            name: 'FlotoDropdownPicker',
            template: '<div></div>',
            props: ['asInput', 'modelValue', 'options', 'disabled'],
          },
        },
      },
    })

    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('asInput')).toBe(true)
  })

  it('defaults asInput to false', () => {
    const wrapper = mount(ReportAccessLevelPicker, {
      props: {
        modelValue: 'private',
      },
      global: {
        stubs: {
          FlotoDropdownPicker: {
            name: 'FlotoDropdownPicker',
            template: '<div></div>',
            props: ['asInput', 'modelValue', 'options', 'disabled'],
          },
        },
      },
    })

    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.props('asInput')).toBe(false)
  })
})
