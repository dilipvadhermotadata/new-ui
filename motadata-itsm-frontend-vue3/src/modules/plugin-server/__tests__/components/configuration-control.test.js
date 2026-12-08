import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@components/password-input.vue', () => ({
  default: {
    name: 'PasswordInput',
    props: ['modelValue', 'enabledEncryption'],
    emits: ['update:modelValue'],
    template: '<div class="stub-PasswordInput"></div>',
  },
}))

import ConfigurationControl from '../../components/configuration-control.vue'

const FlotoFormItemWithProps = {
  name: 'FlotoFormItem',
  props: ['modelValue', 'label', 'type', 'rows'],
  emits: ['update:modelValue'],
  template: '<div class="stub-FlotoFormItem"><slot /></div>',
}

const FlotoDropdownPickerWithProps = {
  name: 'FlotoDropdownPicker',
  props: ['modelValue', 'options', 'asInput', 'allowClear'],
  emits: ['update:modelValue'],
  template: '<div class="stub-FlotoDropdownPicker"></div>',
}

const MRadioGroupWithProps = {
  name: 'MRadioGroup',
  props: ['modelValue', 'options'],
  emits: ['update:modelValue'],
  template: '<div class="stub-MRadioGroup"></div>',
}

function mountControl(fieldType, overrides = {}) {
  const field = { name: 'host', fieldType, displayName: 'Host', optionList: [], ...overrides.field }
  const modelValue = overrides.modelValue || []
  return mount(ConfigurationControl, {
    props: { modelValue, field },
    global: {
      stubs: {
        FlotoFormItem: FlotoFormItemWithProps,
        FlotoDropdownPicker: FlotoDropdownPickerWithProps,
        MRadioGroup: MRadioGroupWithProps,
      },
    },
  })
}

describe('ConfigurationControl (components/configuration-control.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getValue computed', () => {
    it('returns the value matching field.name from modelValue', () => {
      const wrapper = mountControl('text', {
        modelValue: [{ key: 'host', value: 'localhost' }],
        field: { name: 'host' },
      })
      const formItem = wrapper.findComponent({ name: 'FlotoFormItem' })
      expect(formItem.props('modelValue')).toBe('localhost')
    })

    it('returns undefined when key is not in modelValue', () => {
      const wrapper = mountControl('text', {
        modelValue: [{ key: 'port', value: '8080' }],
        field: { name: 'host' },
      })
      const formItem = wrapper.findComponent({ name: 'FlotoFormItem' })
      expect(formItem.props('modelValue')).toBeUndefined()
    })

    it('returns undefined when modelValue is empty', () => {
      const wrapper = mountControl('text', { modelValue: [] })
      const formItem = wrapper.findComponent({ name: 'FlotoFormItem' })
      expect(formItem.props('modelValue')).toBeUndefined()
    })
  })

  describe('handleChange', () => {
    it('emits update:modelValue with merged entry when key exists', async () => {
      const wrapper = mountControl('text', {
        modelValue: [{ key: 'host', value: 'localhost' }],
        field: { name: 'host' },
      })
      const formItem = wrapper.findComponent({ name: 'FlotoFormItem' })
      await formItem.vm.$emit('update:modelValue', 'newhost')
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({
        key: 'host',
        value: 'newhost',
      })
    })

    it('emits new entry when key does not exist in modelValue', async () => {
      const wrapper = mountControl('text', {
        modelValue: [],
        field: { name: 'host' },
      })
      const formItem = wrapper.findComponent({ name: 'FlotoFormItem' })
      await formItem.vm.$emit('update:modelValue', '127.0.0.1')
      const emitted = wrapper.emitted('update:modelValue')[0][0]
      expect(emitted.key).toBe('host')
      expect(emitted.value).toBe('127.0.0.1')
    })
  })

  describe('fieldType template branches', () => {
    it('renders FlotoDropdownPicker when fieldType is dropdown', () => {
      const wrapper = mountControl('dropdown', {
        field: { optionList: ['opt1', 'opt2'] },
      })
      expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'MRadioGroup' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'PasswordInput' }).exists()).toBe(false)
    })

    it('renders MRadioGroup when fieldType is radio', () => {
      const wrapper = mountControl('radio', {
        field: { optionList: ['yes', 'no'] },
      })
      expect(wrapper.findComponent({ name: 'MRadioGroup' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).exists()).toBe(false)
    })

    it('renders PasswordInput when fieldType is password', () => {
      const wrapper = mountControl('password')
      expect(wrapper.findComponent({ name: 'PasswordInput' }).exists()).toBe(true)
    })

    it('renders FlotoFormItem without special children for text fieldType (default)', () => {
      const wrapper = mountControl('text')
      expect(wrapper.findComponent({ name: 'FlotoFormItem' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'MRadioGroup' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'PasswordInput' }).exists()).toBe(false)
    })

    it('handles unknown fieldType with default FlotoFormItem', () => {
      const wrapper = mountControl('custom-type')
      expect(wrapper.findComponent({ name: 'FlotoFormItem' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'MRadioGroup' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'PasswordInput' }).exists()).toBe(false)
    })

    it('passes displayName as label to FlotoFormItem', () => {
      const wrapper = mountControl('text', {
        field: { name: 'host', displayName: 'Server Host' },
      })
      expect(wrapper.findComponent({ name: 'FlotoFormItem' }).props('label')).toBe('Server Host')
    })

    it('passes optionList mapped to options for dropdown', () => {
      const wrapper = mountControl('dropdown', {
        field: { optionList: ['http', 'https'] },
      })
      const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
      const options = picker.props('options')
      expect(options).toEqual([
        { text: 'http', key: 'http' },
        { text: 'https', key: 'https' },
      ])
    })

    it('passes optionList mapped to options for radio', () => {
      const wrapper = mountControl('radio', {
        field: { optionList: ['yes', 'no'] },
      })
      const radio = wrapper.findComponent({ name: 'MRadioGroup' })
      const options = radio.props('options')
      expect(options).toEqual([
        { text: 'yes', key: 'yes', value: 'yes' },
        { text: 'no', key: 'no', value: 'no' },
      ])
    })

    it('handles empty optionList for dropdown', () => {
      const wrapper = mountControl('dropdown', { field: { optionList: [] } })
      expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).props('options')).toEqual([])
    })

    it('renders FlotoFormItem with type textarea when fieldType is textarea', () => {
      const wrapper = mountControl('textarea', {
        field: { name: 'notes', displayName: 'Notes' },
      })
      const formItem = wrapper.findComponent({ name: 'FlotoFormItem' })
      expect(formItem.exists()).toBe(true)
      expect(formItem.props('type')).toBe('textarea')
      expect(formItem.props('rows')).toBe(1)
    })
  })

  describe('handleChange via component-specific event emitters', () => {
    it('calls handleChange when FlotoDropdownPicker emits update:modelValue', async () => {
      const wrapper = mountControl('dropdown', {
        modelValue: [{ key: 'host', value: 'http' }],
        field: { name: 'host', optionList: ['http', 'https'] },
      })
      const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
      await picker.vm.$emit('update:modelValue', 'https')
      expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ key: 'host', value: 'https' })
    })

    it('calls handleChange when MRadioGroup emits update:modelValue', async () => {
      const wrapper = mountControl('radio', {
        modelValue: [{ key: 'enabled', value: 'yes' }],
        field: { name: 'enabled', optionList: ['yes', 'no'] },
      })
      const radio = wrapper.findComponent({ name: 'MRadioGroup' })
      await radio.vm.$emit('update:modelValue', 'no')
      expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ key: 'enabled', value: 'no' })
    })

    it('calls handleChange when PasswordInput emits update:modelValue', async () => {
      const wrapper = mountControl('password', {
        modelValue: [{ key: 'secret', value: 'old' }],
        field: { name: 'secret' },
      })
      const pwd = wrapper.findComponent({ name: 'PasswordInput' })
      await pwd.vm.$emit('update:modelValue', 'new-secret')
      expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ key: 'secret', value: 'new-secret' })
    })

    it('calls handleChange when FlotoFormItem emits update:modelValue for textarea', async () => {
      const wrapper = mountControl('textarea', {
        modelValue: [{ key: 'notes', value: 'old text' }],
        field: { name: 'notes' },
      })
      const formItem = wrapper.findComponent({ name: 'FlotoFormItem' })
      await formItem.vm.$emit('update:modelValue', 'new text')
      expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ key: 'notes', value: 'new text' })
    })
  })

  describe('null / undefined edge cases', () => {
    it('uses empty array when optionList is null for dropdown (|| [] fallback)', () => {
      const wrapper = mountControl('dropdown', {
        field: { name: 'host', optionList: null },
      })
      const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
      expect(picker.props('options')).toEqual([])
    })

    it('uses empty array when optionList is null for radio (|| [] fallback)', () => {
      const wrapper = mountControl('radio', {
        field: { name: 'flag', optionList: null },
      })
      const radio = wrapper.findComponent({ name: 'MRadioGroup' })
      expect(radio.props('options')).toEqual([])
    })

    it('returns undefined from getValue when modelValue is null (|| [] fallback)', () => {
      const wrapper = mount(ConfigurationControl, {
        props: { modelValue: null, field: { name: 'host', fieldType: 'text', displayName: 'Host' } },
        global: {
          stubs: {
            FlotoFormItem: FlotoFormItemWithProps,
            FlotoDropdownPicker: FlotoDropdownPickerWithProps,
            MRadioGroup: MRadioGroupWithProps,
          },
        },
      })
      expect(wrapper.findComponent({ name: 'FlotoFormItem' }).props('modelValue')).toBeUndefined()
    })

    it('emits correct payload from handleChange when modelValue is null (|| [] fallback)', async () => {
      const wrapper = mount(ConfigurationControl, {
        props: { modelValue: null, field: { name: 'host', fieldType: 'text', displayName: 'Host' } },
        global: {
          stubs: {
            FlotoFormItem: FlotoFormItemWithProps,
            FlotoDropdownPicker: FlotoDropdownPickerWithProps,
            MRadioGroup: MRadioGroupWithProps,
          },
        },
      })
      await wrapper.findComponent({ name: 'FlotoFormItem' }).vm.$emit('update:modelValue', '127.0.0.1')
      expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ key: 'host', value: '127.0.0.1' })
    })
  })
})
