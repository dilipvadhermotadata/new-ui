import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

const attachmentPassword = ref('')

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ attachmentPassword }),
}))

import ExportPopover from '../_base-export-popover.vue'

const passthrough = (name, props = []) => ({
  name,
  props,
  template: '<div><slot name="trigger" /><slot name="content" /><slot /></div>',
})
const FlotoForm = {
  name: 'FlotoForm',
  emits: ['submit'],
  template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
}
const MRadioGroup = {
  name: 'MRadioGroup',
  props: ['modelValue', 'options'],
  emits: ['update:modelValue'],
  template: '<div />',
}
const MTab = {
  name: 'MTab',
  props: ['activeKey'],
  emits: ['update:activeKey'],
  template: '<div><slot /></div>',
}
const MSwitch = {
  name: 'MSwitch',
  props: ['checked'],
  emits: ['change'],
  template: '<div />',
}
const MButton = {
  name: 'MButton',
  props: ['loading', 'type'],
  emits: ['click'],
  template: '<button :type="type" @click="$emit(\'click\')"><slot /></button>',
}
const FlotoTagsPicker = {
  name: 'FlotoTagsPicker',
  props: ['modelValue'],
  emits: ['update:modelValue'],
  template: '<div />',
}

let wrapper
const mountIt = (props = {}) => {
  wrapper = shallowMount(ExportPopover, {
    props: {
      downloadFn: vi.fn().mockResolvedValue(),
      exportFn: vi.fn().mockResolvedValue(),
      ...props,
    },
    global: {
      stubs: {
        MPopover: passthrough('MPopover', ['open']),
        FlotoForm,
        FlotoFormItem: passthrough('FlotoFormItem', ['label', 'modelValue', 'rules']),
        MRadioGroup,
        MTab,
        MSwitch,
        MButton,
        FlotoTagsPicker,
        PasswordInput: passthrough('PasswordInput', ['modelValue', 'rules']),
      },
    },
  })
  return wrapper
}
const open = async (tab) => {
  wrapper.vm.show(tab)
  await flushPromises()
}
const submit = async () => {
  wrapper.findComponent(FlotoForm).vm.$emit('submit')
  await flushPromises()
}
const popoverOpen = () => wrapper.findComponent({ name: 'MPopover' }).props('open')

afterEach(() => {
  wrapper?.unmount()
  attachmentPassword.value = ''
})

describe('ExportPopover', () => {
  it('defaults to pdf when no formats are given, with image first', () => {
    mountIt()
    const options = wrapper.findComponent(MRadioGroup).props('options')
    expect(options.map((o) => o.value)).toEqual(['image', 'pdf'])
    expect(wrapper.findComponent(MRadioGroup).props('modelValue')).toBe('pdf')
  })

  it('preselects the last custom format', () => {
    mountIt({
      formats: [
        { text: 'A', value: 'csv', icon: 'a' },
        { text: 'B', value: 'xlsx', icon: 'b' },
      ],
    })
    expect(wrapper.findComponent(MRadioGroup).props('modelValue')).toBe('xlsx')
  })

  it('show() opens the popover on the requested tab', async () => {
    mountIt()
    expect(popoverOpen()).toBe(false)
    await open('export')
    expect(popoverOpen()).toBe(true)
    expect(wrapper.findComponent(MTab).props('activeKey')).toBe('export')
  })

  it('cancel closes the popover without calling anything', async () => {
    mountIt()
    await open()
    await wrapper.findAllComponents(MButton)[0].trigger('click')
    expect(popoverOpen()).toBe(false)
    expect(wrapper.props('downloadFn')).not.toHaveBeenCalled()
  })

  it('image download emits download-image and skips downloadFn', async () => {
    mountIt()
    await open()
    wrapper.findComponent(MRadioGroup).vm.$emit('update:modelValue', 'image')
    await flushPromises()
    await submit()
    expect(wrapper.emitted('download-image')).toHaveLength(1)
    expect(wrapper.props('downloadFn')).not.toHaveBeenCalled()
    expect(popoverOpen()).toBe(false)
  })

  it('pdf download sends the form payload to downloadFn and closes', async () => {
    mountIt()
    await open()
    await submit()
    expect(wrapper.props('downloadFn')).toHaveBeenCalledWith({
      format: 'pdf',
      emails: [],
      enabled: false,
      protectedPassword: '',
    })
    expect(wrapper.props('exportFn')).not.toHaveBeenCalled()
    expect(popoverOpen()).toBe(false)
  })

  it('export tab mails via exportFn with the picked recipients, even if image was chosen', async () => {
    mountIt()
    await open('export')
    wrapper.findComponent(FlotoTagsPicker).vm.$emit('update:modelValue', ['a@b.com'])
    await flushPromises()
    await submit()
    expect(wrapper.props('exportFn')).toHaveBeenCalledWith(
      expect.objectContaining({ emails: ['a@b.com'] })
    )
    expect(wrapper.props('downloadFn')).not.toHaveBeenCalled()
    expect(wrapper.emitted('download-image')).toBeUndefined()
  })

  it('shows recipients picker only when emailing, and format picker only when downloading', async () => {
    mountIt()
    await open('download')
    expect(wrapper.findComponent(FlotoTagsPicker).exists()).toBe(false)
    expect(wrapper.findComponent(MRadioGroup).exists()).toBe(true)
    await open('export')
    expect(wrapper.findComponent(FlotoTagsPicker).exists()).toBe(true)
    expect(wrapper.findComponent(MRadioGroup).exists()).toBe(false)
  })

  describe('password protection', () => {
    const passwordInput = () => wrapper.findComponent({ name: 'PasswordInput' })

    it('is offered for pdf download and for export, but not for image download', async () => {
      mountIt()
      await open('download')
      expect(wrapper.findComponent(MSwitch).exists()).toBe(true)
      wrapper.findComponent(MRadioGroup).vm.$emit('update:modelValue', 'image')
      await flushPromises()
      expect(wrapper.findComponent(MSwitch).exists()).toBe(false)
      await open('export')
      expect(wrapper.findComponent(MSwitch).exists()).toBe(true)
    })

    it('shows the password input only once the switch is on', async () => {
      mountIt()
      await open()
      expect(passwordInput().exists()).toBe(false)
      wrapper.findComponent(MSwitch).vm.$emit('change', true)
      await flushPromises()
      expect(passwordInput().exists()).toBe(true)
    })

    it.each([
      ['no saved attachment password', '', true],
      ['a saved attachment password', 'saved', false],
    ])('password is required only with %s', async (_, saved, required) => {
      attachmentPassword.value = saved
      mountIt()
      await open()
      wrapper.findComponent(MSwitch).vm.$emit('change', true)
      await flushPromises()
      expect(passwordInput().props('rules')).toEqual({ required })
      expect(wrapper.text().includes('attachment_password_info')).toBe(!!saved)
    })

    it('sends the typed password with enabled=true', async () => {
      mountIt()
      await open()
      wrapper.findComponent(MSwitch).vm.$emit('change', true)
      await flushPromises()
      passwordInput().vm.$emit('update:modelValue', 's3cret')
      await flushPromises()
      await submit()
      expect(wrapper.props('downloadFn')).toHaveBeenCalledWith(
        expect.objectContaining({ enabled: true, protectedPassword: 's3cret' })
      )
    })
  })

  it('reopening resets recipients and password from the last run', async () => {
    mountIt()
    await open('export')
    wrapper.findComponent(FlotoTagsPicker).vm.$emit('update:modelValue', ['a@b.com'])
    wrapper.findComponent(MSwitch).vm.$emit('change', true)
    await flushPromises()
    await submit()
    await open('export')
    expect(wrapper.findComponent(FlotoTagsPicker).props('modelValue')).toEqual([])
    expect(wrapper.findComponent(MSwitch).props('checked')).toBe(false)
  })

  it('keeps the popover open and clears processing when the request fails', async () => {
    const downloadFn = vi.fn().mockRejectedValue(new Error('boom'))
    mountIt({ downloadFn })
    await open()
    // the real FlotoForm consumes the returned promise; call the handler to observe the rejection
    await expect(wrapper.vm.handleSubmit()).rejects.toThrow('boom')
    expect(popoverOpen()).toBe(true)
    const submitBtn = wrapper.findAllComponents(MButton)[1]
    expect(submitBtn.props('loading')).toBe(false)
  })

  it('uses a custom title when given, otherwise the export label', () => {
    mountIt({ title: 'My Report' })
    expect(wrapper.find('h5').text()).toBe('My Report')
    wrapper.unmount()
    mountIt()
    expect(wrapper.find('h5').text()).toBe('export')
  })
})
