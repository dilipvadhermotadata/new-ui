import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock(
  '../../../../api/usb-configuration-api.js',
  () => ({
    getUsbConfigurationSupportedDataApi: vi.fn(() =>
      Promise.resolve({ unix: ['block', 'allow'], windows: ['block'] })
    ),
  }),
  { virtual: true }
)
vi.mock(
  '../../../../helpers/option-map.js',
  () => ({
    usbConfigurationActionOptions: vi.fn(() => [{ key: 'block', text: 'Block' }]),
    runAsUserTypeOptions: vi.fn(() => [{ key: 'current_user', text: 'Current User' }]),
    usbConfigurationPlatformOptions: vi.fn(() => [{ key: 'unix', text: 'Unix' }]),
  }),
  { virtual: true }
)

vi.mock('@/components/data-picker/usb-configuration-type-picker.vue', () => ({
  default: {
    name: 'UsbConfigurationTypePicker',
    props: ['modelValue', 'options', 'placeholder'],
    emits: ['update:modelValue'],
    template: '<div />',
  },
}))

import UsbConfigurationForm from '../../../../components/asset-configuration/usb-configuration/usb-configuration-form.vue'

describe('UsbConfigurationForm', () => {
  const resetForm = vi.fn()
  const defaultFormData = {
    name: '',
    platform: 'unix',
    usbConfigType: '',
    usbConfigAction: 'block',
    configApplicableOn: 'current_user',
    description: '',
  }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(UsbConfigurationForm, {
      props: { formData: defaultFormData, resetForm },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts formData prop', () => {
    const wrapper = shallowMount(UsbConfigurationForm, {
      props: { formData: defaultFormData, resetForm },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('formData')).toEqual(defaultFormData)
  })

  it('defaults disabled to false', () => {
    const wrapper = shallowMount(UsbConfigurationForm, {
      props: { formData: defaultFormData, resetForm },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('handles platform change', async () => {
    const wrapper = shallowMount(UsbConfigurationForm, {
      props: { formData: defaultFormData, resetForm },
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.handleUsbConfigurationPlatformChange('unix')
    expect(resetForm).toHaveBeenCalled()
  })

  describe('rendered behaviour', () => {
    const stubs = {
      MRadioGroup: {
        name: 'MRadioGroup',
        props: ['modelValue', 'options', 'disabled'],
        emits: ['update:modelValue', 'change'],
        template: '<div />',
      },
    }
    const mountIt = async (props = {}) => {
      const formData = { ...defaultFormData, ...(props.formData || {}) }
      const w = mount(UsbConfigurationForm, {
        props: { resetForm, ...props, formData },
        global: { stubs },
      })
      await flushPromises()
      return { w, formData }
    }

    it('loads supported data on mount and derives type options for the current platform', async () => {
      const { w } = await mountIt()
      const picker = w.findComponent({ name: 'UsbConfigurationTypePicker' })
      expect(picker.props('options')).toEqual([
        { text: 'block', key: 'block' },
        { text: 'allow', key: 'allow' },
      ])
      expect(resetForm).toHaveBeenCalledWith({ ...defaultFormData, usbConfigType: '' })
    })

    it('recomputes type options when the platform radio changes (event or raw value)', async () => {
      const { w } = await mountIt()
      const platform = w.findAllComponents({ name: 'MRadioGroup' })[0]
      platform.vm.$emit('change', { target: { value: 'windows' } })
      await w.vm.$nextTick()
      expect(w.findComponent({ name: 'UsbConfigurationTypePicker' }).props('options')).toEqual([
        { text: 'block', key: 'block' },
      ])
      platform.vm.$emit('change', 'nonexistent')
      await w.vm.$nextTick()
      expect(w.findComponent({ name: 'UsbConfigurationTypePicker' }).props('options')).toEqual([])
      expect(resetForm).toHaveBeenCalledTimes(3)
    })

    it('writes every control back to the form data', async () => {
      const { w, formData } = await mountIt()
      const items = w.findAllComponents({ name: 'FlotoFormItem' })
      items[0].vm.$emit('update:modelValue', 'My cfg')
      items[1].vm.$emit('update:modelValue', 'windows')
      items[2].vm.$emit('update:modelValue', 'block')
      items[3].vm.$emit('update:modelValue', 'allow')
      items[4].vm.$emit('update:modelValue', 'all_users')
      items[5].vm.$emit('update:modelValue', 'desc')
      expect(formData).toMatchObject({
        name: 'My cfg',
        platform: 'windows',
        usbConfigType: 'block',
        usbConfigAction: 'allow',
        configApplicableOn: 'all_users',
        description: 'desc',
      })
      const radios = w.findAllComponents({ name: 'MRadioGroup' })
      radios[0].vm.$emit('update:modelValue', 'unix')
      radios[1].vm.$emit('update:modelValue', 'block')
      radios[2].vm.$emit('update:modelValue', 'current_user')
      w.findComponent({ name: 'UsbConfigurationTypePicker' }).vm.$emit('update:modelValue', 'x')
      expect(formData).toMatchObject({
        platform: 'unix',
        usbConfigAction: 'block',
        configApplicableOn: 'current_user',
        usbConfigType: 'x',
      })
    })

    it('disables radios and shows a placeholder when disabled', async () => {
      const { w } = await mountIt({ disabled: true })
      w.findAllComponents({ name: 'MRadioGroup' }).forEach((r) =>
        expect(r.props('disabled')).toBe(true)
      )
      expect(w.findComponent({ name: 'UsbConfigurationTypePicker' }).props('placeholder')).toBe(
        '---'
      )
    })

    it('passes platform, action and applicable-on options to the radios', async () => {
      const { w } = await mountIt()
      const radios = w.findAllComponents({ name: 'MRadioGroup' })
      expect(radios[0].props('options')).toEqual([{ key: 'unix', text: 'Unix' }])
      expect(radios[1].props('options')).toEqual([{ key: 'block', text: 'Block' }])
      expect(radios[2].props('options')).toEqual([{ key: 'current_user', text: 'Current User' }])
    })
  })
})
