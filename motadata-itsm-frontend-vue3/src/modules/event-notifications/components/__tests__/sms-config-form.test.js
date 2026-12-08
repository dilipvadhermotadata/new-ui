import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/components/email-keywords/keyword-selector.vue', () => ({
  default: { name: 'KeywordSelector', template: '<div />' },
}))

vi.mock('@/components/password-input.vue', () => ({
  default: { name: 'PasswordInput', template: '<div />' },
}))

vi.mock('../additional-parameters.vue', () => ({
  default: { name: 'AdditionalParameters', template: '<div />' },
}))

vi.mock('@/utils/keyevents', () => ({
  keyEvents: { SPACE: ' ' },
}))

import SmsConfigForm from '../sms-config-form.vue'

const baseModel = () => ({
  enable: true,
  apiUrl: '',
  httpMethod: 'post',
  contentType: 'application/json',
  contentTypeData: [],
  requestBody: '',
  secureApi: false,
  userName: '',
  password: '',
  httpParameters: [],
  httpHeaders: [],
  supportedData: {},
  unicodeMessageSupported: false,
})

describe('SmsConfigForm', () => {
  it('mounts', () => {
    const wrapper = shallowMount(SmsConfigForm, {
      props: { modelValue: baseModel(), moduleName: 'sms' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('requestTypeOptions has GET and POST', () => {
    const wrapper = shallowMount(SmsConfigForm, {
      props: { modelValue: baseModel(), moduleName: 'sms' },
    })
    const opts = wrapper.vm.$.setupState.requestTypeOptions
    const keys = opts.map((o) => o.key)
    expect(keys).toEqual(['get', 'post'])
  })

  it('requestBody computed get reads from modelValue', () => {
    const m = baseModel()
    m.requestBody = 'hello'
    const wrapper = shallowMount(SmsConfigForm, {
      props: { modelValue: m, moduleName: 'sms' },
    })
    expect(wrapper.vm.$.setupState.requestBody).toBe('hello')
  })

  it('requestBody computed set emits update:modelValue', () => {
    const wrapper = shallowMount(SmsConfigForm, {
      props: { modelValue: baseModel(), moduleName: 'sms' },
    })
    wrapper.vm.$.setupState.requestBody = 'NEW_BODY'
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0].requestBody).toBe('NEW_BODY')
  })

  it('handleKeyDown invokes click on SPACE', () => {
    const wrapper = shallowMount(SmsConfigForm, {
      props: { modelValue: baseModel(), moduleName: 'sms' },
    })
    const clickFn = vi.fn()
    wrapper.vm.$.setupState.anchorLinkRef = { click: clickFn }
    const ev = new KeyboardEvent('keydown', { key: ' ' })
    wrapper.vm.$.setupState.handleKeyDown(ev)
    expect(clickFn).toHaveBeenCalled()
  })

  it('handleKeyDown ignores non-space key', () => {
    const wrapper = shallowMount(SmsConfigForm, {
      props: { modelValue: baseModel(), moduleName: 'sms' },
    })
    const clickFn = vi.fn()
    wrapper.vm.$.setupState.anchorLinkRef = { click: clickFn }
    const ev = new KeyboardEvent('keydown', { key: 'a' })
    wrapper.vm.$.setupState.handleKeyDown(ev)
    expect(clickFn).not.toHaveBeenCalled()
  })

  it('handleKeyDown ignores non-keyboard events', () => {
    const wrapper = shallowMount(SmsConfigForm, {
      props: { modelValue: baseModel(), moduleName: 'sms' },
    })
    expect(() => wrapper.vm.$.setupState.handleKeyDown({})).not.toThrow()
  })

  it('insertKeywordForRequestBody splices keyword into textarea', async () => {
    const textarea = document.createElement('textarea')
    textarea.id = 'requestBodyContent'
    textarea.value = 'AB'
    textarea.selectionStart = 1
    // mock querySelector to return our textarea
    document.querySelector = vi.fn(() => textarea)

    const wrapper = shallowMount(SmsConfigForm, {
      props: { modelValue: baseModel(), moduleName: 'sms' },
    })
    wrapper.vm.$.setupState.insertKeywordForRequestBody({ keyword: 'XY' })
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('requestBodyKeywordSelectorHide focuses textarea', () => {
    const textarea = { focus: vi.fn() }
    document.querySelector = vi.fn(() => textarea)
    const wrapper = shallowMount(SmsConfigForm, {
      props: { modelValue: baseModel(), moduleName: 'sms' },
    })
    wrapper.vm.$.setupState.requestBodyKeywordSelectorHide()
    expect(textarea.focus).toHaveBeenCalled()
  })

  it('mounts with disabled state', () => {
    const wrapper = shallowMount(SmsConfigForm, {
      props: { modelValue: { ...baseModel(), enable: false }, moduleName: 'sms' },
    })
    expect(wrapper.exists()).toBe(true)
  })
})
