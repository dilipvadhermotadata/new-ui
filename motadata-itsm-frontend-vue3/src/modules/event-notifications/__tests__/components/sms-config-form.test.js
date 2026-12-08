/**
 * Test type: Component
 * Covers: sms-config-form.vue — conditional fields by enable / httpMethod /
 * secureApi, requestBody computed bridge, two AdditionalParameters slots
 * (parameters + headers).
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/components/email-keywords/keyword-selector.vue', () => ({
  default: {
    name: 'KeywordSelector',
    props: ['moduleName', 'placement', 'availableKeywords'],
    emits: ['selected', 'hide'],
    template: '<div class="stub-keyword-selector"><slot /></div>',
  },
}))

vi.mock('@/components/password-input.vue', () => ({
  default: {
    name: 'PasswordInput',
    props: ['modelValue', 'label', 'rules', 'vid', 'wrapperCol', 'placeholder'],
    emits: ['update:modelValue'],
    template: '<div class="stub-password" :data-label="label" />',
  },
}))

vi.mock('../../components/additional-parameters.vue', () => ({
  default: {
    name: 'AdditionalParameters',
    props: ['modelValue', 'supportedData', 'moduleName'],
    emits: ['update:modelValue'],
    template: '<div class="stub-additional-params" :data-has-supported="!!supportedData" />',
  },
}))

import SmsConfigForm from '../../components/sms-config-form.vue'

const formItemStub = {
  name: 'FlotoFormItem',
  props: ['modelValue', 'label', 'rules', 'placeholder', 'rows', 'type'],
  template: '<div class="stub-form-item" :data-id="$attrs.id"><slot name="before-input" /><slot /></div>',
  inheritAttrs: false,
}

const mountForm = (modelValue = {}) =>
  mount(SmsConfigForm, {
    props: {
      modelValue: { httpHeaders: [], httpParameters: [], ...modelValue },
      moduleName: 'request',
    },
    global: {
      stubs: { FlotoFormItem: formItemStub },
    },
  })

describe('SmsConfigForm', () => {
  describe('rendering by enable flag', () => {
    it('renders only the enable switch when enable=false', () => {
      const wrapper = mountForm({ enable: false })
      const ids = wrapper.findAllComponents({ name: 'FlotoFormItem' }).map((f) =>
        f.attributes('data-id')
      )
      expect(ids).toContain('enable')
      expect(ids).not.toContain('api-url-input')
      expect(ids).not.toContain('request-type-radio')
    })

    it('renders the full form when enable=true', () => {
      const wrapper = mountForm({ enable: true, httpMethod: 'get' })
      const ids = wrapper.findAllComponents({ name: 'FlotoFormItem' }).map((f) =>
        f.attributes('data-id')
      )
      expect(ids).toContain('api-url-input')
      expect(ids).toContain('request-type-radio')
    })
  })

  describe('rendering by httpMethod', () => {
    it('hides content-type and requestBody when httpMethod is "get"', () => {
      const wrapper = mountForm({ enable: true, httpMethod: 'get' })
      const ids = wrapper.findAllComponents({ name: 'FlotoFormItem' }).map((f) =>
        f.attributes('data-id')
      )
      expect(ids).not.toContain('content-type')
      expect(ids).not.toContain('requestBodyContent')
    })

    it('shows content-type and requestBody when httpMethod is "post"', () => {
      const wrapper = mountForm({ enable: true, httpMethod: 'post', contentTypeData: [] })
      const ids = wrapper.findAllComponents({ name: 'FlotoFormItem' }).map((f) =>
        f.attributes('data-id')
      )
      expect(ids).toContain('content-type')
      expect(ids).toContain('requestBodyContent')
    })
  })

  describe('rendering by secureApi', () => {
    it('hides username/password when secureApi=false', () => {
      const wrapper = mountForm({ enable: true, httpMethod: 'get', secureApi: false })
      const ids = wrapper.findAllComponents({ name: 'FlotoFormItem' }).map((f) =>
        f.attributes('data-id')
      )
      expect(ids).not.toContain('username-input')
      expect(wrapper.findComponent({ name: 'PasswordInput' }).exists()).toBe(false)
    })

    it('shows username/password when secureApi=true', () => {
      const wrapper = mountForm({ enable: true, httpMethod: 'get', secureApi: true })
      const ids = wrapper.findAllComponents({ name: 'FlotoFormItem' }).map((f) =>
        f.attributes('data-id')
      )
      expect(ids).toContain('username-input')
      expect(wrapper.findComponent({ name: 'PasswordInput' }).exists()).toBe(true)
    })
  })

  describe('AdditionalParameters', () => {
    it('renders two AdditionalParameters instances (parameters + headers) when enabled', () => {
      const wrapper = mountForm({ enable: true, httpMethod: 'get' })
      const parts = wrapper.findAllComponents({ name: 'AdditionalParameters' })
      expect(parts).toHaveLength(2)
      // First instance gets supportedData (parameters); second gets undefined (headers)
      expect(parts[0].attributes('data-has-supported')).toBe('false') // supportedData not provided in this test
      expect(parts[1].attributes('data-has-supported')).toBe('false')
    })

    it('passes supportedData to the parameters slot only', () => {
      const wrapper = mountForm({
        enable: true,
        httpMethod: 'get',
        supportedData: { kw: [] },
      })
      const parts = wrapper.findAllComponents({ name: 'AdditionalParameters' })
      expect(parts[0].attributes('data-has-supported')).toBe('true')
      expect(parts[1].attributes('data-has-supported')).toBe('false')
    })
  })

  describe('requestBody computed bridge', () => {
    it('reads requestBody from modelValue', () => {
      const wrapper = mountForm({
        enable: true,
        httpMethod: 'post',
        requestBody: 'orig body',
        contentTypeData: [],
      })
      const requestBodyItem = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((f) => f.attributes('data-id') === 'requestBodyContent')
      expect(requestBodyItem.props('modelValue')).toBe('orig body')
    })

    it('emits update:modelValue with merged requestBody when set', async () => {
      const wrapper = mountForm({
        enable: true,
        httpMethod: 'post',
        contentTypeData: [],
        apiUrl: 'X',
      })
      const requestBodyItem = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((f) => f.attributes('data-id') === 'requestBodyContent')
      await requestBodyItem.vm.$emit('update:modelValue', 'new body')

      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      const payload = wrapper.emitted('update:modelValue')[0][0]
      expect(payload.requestBody).toBe('new body')
      expect(payload.apiUrl).toBe('X') // other fields preserved
    })

    it('handles undefined modelValue gracefully', async () => {
      const wrapper = mount(SmsConfigForm, {
        props: { modelValue: undefined, moduleName: 'request' },
        global: { stubs: { FlotoFormItem: formItemStub } },
      })
      // Should not crash; renders the enable section only
      expect(wrapper.exists()).toBe(true)
    })
  })

  describe('unicode + secureApi checkboxes', () => {
    it('renders unicode checkbox when enabled', () => {
      const wrapper = mountForm({ enable: true, httpMethod: 'get', unicodeMessageSupported: true })
      const checkboxes = wrapper.findAllComponents({ name: 'MCheckbox' })
      expect(checkboxes.length).toBeGreaterThanOrEqual(2) // secureApi + unicode
    })
  })

  describe('handleKeyDown', () => {
    it('Space key triggers click on the anchor link in the request body area', async () => {
      const wrapper = mountForm({
        enable: true,
        httpMethod: 'post',
        contentTypeData: [],
        supportedData: { kw: [] },
      })
      const anchor = wrapper.find('.keyword-trigger')
      expect(anchor.exists()).toBe(true)
      const clickSpy = vi.spyOn(anchor.element, 'click').mockImplementation(() => {})
      await anchor.trigger('keydown', { key: ' ' })
      expect(clickSpy).toHaveBeenCalled()
    })

    it('non-Space key does not trigger click', async () => {
      const wrapper = mountForm({
        enable: true,
        httpMethod: 'post',
        contentTypeData: [],
        supportedData: { kw: [] },
      })
      const anchor = wrapper.find('.keyword-trigger')
      const clickSpy = vi.spyOn(anchor.element, 'click').mockImplementation(() => {})
      await anchor.trigger('keydown', { key: 'Tab' })
      expect(clickSpy).not.toHaveBeenCalled()
    })
  })

  describe('insertKeywordForRequestBody', () => {
    it('inserts keyword at cursor position and emits update:modelValue', async () => {
      const mockInput = {
        selectionStart: 5,
        value: 'hello world',
        focus: vi.fn(),
      }
      const querySpy = vi.spyOn(document, 'querySelector').mockReturnValue(mockInput)

      const wrapper = mountForm({
        enable: true,
        httpMethod: 'post',
        contentTypeData: [],
        requestBody: 'hello world',
        supportedData: { kw: [] },
      })
      const keywordSelector = wrapper.findComponent({ name: 'KeywordSelector' })
      await keywordSelector.vm.$emit('selected', { keyword: '{#name#}' })
      await wrapper.vm.$nextTick()

      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      const payload = wrapper.emitted('update:modelValue')[0][0]
      expect(payload.requestBody).toContain('{#name#}')

      querySpy.mockRestore()
    })
  })

  describe('requestBodyKeywordSelectorHide', () => {
    it('focuses the request body textarea when @hide fires', async () => {
      const mockInput = { focus: vi.fn() }
      const querySpy = vi.spyOn(document, 'querySelector').mockReturnValue(mockInput)

      const wrapper = mountForm({
        enable: true,
        httpMethod: 'post',
        contentTypeData: [],
        supportedData: { kw: [] },
      })
      const keywordSelector = wrapper.findComponent({ name: 'KeywordSelector' })
      await keywordSelector.vm.$emit('hide')

      expect(mockInput.focus).toHaveBeenCalled()
      querySpy.mockRestore()
    })
  })
})
