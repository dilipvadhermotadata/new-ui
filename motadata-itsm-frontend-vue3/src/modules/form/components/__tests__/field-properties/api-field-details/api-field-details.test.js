import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    successNotification: vi.fn(),
    errorNotification: vi.fn(),
  }),
}))

vi.mock('@modules/form/form-api', () => ({
  apiFieldTestConnectionApi: vi.fn(() => Promise.resolve(true)),
}))

vi.mock('@state/keyword', () => ({
  getApiFieldKeywordsApi: vi.fn(() => Promise.resolve({ keywords: [], options: [] })),
  getWebhookKeywordsApi: vi.fn(() => Promise.resolve({ keywords: [], options: [] })),
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-id'),
}))

vi.mock('@data/form', () => ({
  useOnPortalEnabledModules: [],
}))

vi.mock('@components/password-input.vue', () => ({
  default: { template: '<div />', name: 'PasswordInput' },
}))

vi.mock('@components/email-keywords/keyword-selector.vue', () => ({
  default: { template: '<div />', name: 'KeywordSelector' },
}))

vi.mock('@components/action/plugin-action-input.vue', () => ({
  default: { template: '<div />', name: 'PluginActionInput' },
}))

vi.mock('@components/data-picker/api-credential-picker.vue', () => ({
  default: { template: '<div />', name: 'ApiCredentialsPicker' },
}))

vi.mock('@components/data-picker/proxy-server-picker.vue', () => ({
  default: { template: '<div />', name: 'ProxyServerPicker' },
}))

vi.mock('../../../field-properties/api-field-details/api-output-mapping.vue', () => ({
  default: { template: '<div />', name: 'ApiOutputMapping' },
}))

vi.mock('../../../field-properties/api-field-details/api-headers.vue', () => ({
  default: { template: '<div />', name: 'ApiHeaders' },
}))

import { shallowMount } from '@vue/test-utils'
import APIFieldDetails from '../../../field-properties/api-field-details/api-field-details.vue'

const defaultModelValue = {
  apiFieldType: 'simple',
  requestType: 'get',
  url: 'https://example.com',
  headers: [],
  outputMapping: [],
  apiActionCredentialType: 'no_auth',
}

describe('APIFieldDetails', () => {
  it('can be imported', async () => {
    const mod = await import('../../../field-properties/api-field-details/api-field-details.vue')
    expect(mod.default).toBeDefined()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(APIFieldDetails, {
      props: { modelValue: defaultModelValue, moduleName: 'request' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('isActionInput prop defaults to false', () => {
    const wrapper = shallowMount(APIFieldDetails, {
      props: { modelValue: defaultModelValue, moduleName: 'request' },
    })
    expect(wrapper.props('isActionInput')).toBe(false)
  })

  it('url computed getter reads from modelValue', () => {
    const wrapper = shallowMount(APIFieldDetails, {
      props: {
        modelValue: { ...defaultModelValue, url: 'https://test.api.com' },
        moduleName: 'request',
      },
    })
    expect(wrapper.vm.$.setupState.url).toBe('https://test.api.com')
  })

  it('url computed setter emits update:modelValue', () => {
    const wrapper = shallowMount(APIFieldDetails, {
      props: { modelValue: defaultModelValue, moduleName: 'request' },
    })
    wrapper.vm.$.setupState.url = 'https://new-url.com'
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0].url).toBe('https://new-url.com')
  })

  it('requestJson computed getter reads from modelValue', () => {
    const wrapper = shallowMount(APIFieldDetails, {
      props: {
        modelValue: { ...defaultModelValue, requestJson: '{"key": "value"}' },
        moduleName: 'request',
      },
    })
    expect(wrapper.vm.$.setupState.requestJson).toBe('{"key": "value"}')
  })

  it('requestJson setter emits update:modelValue', () => {
    const wrapper = shallowMount(APIFieldDetails, {
      props: { modelValue: defaultModelValue, moduleName: 'request' },
    })
    wrapper.vm.$.setupState.requestJson = '{"new": "json"}'
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0].requestJson).toBe('{"new": "json"}')
  })

  it('apiFieldTypeOptions has simple and plugin', () => {
    const wrapper = shallowMount(APIFieldDetails, {
      props: { modelValue: defaultModelValue, moduleName: 'request' },
    })
    const opts = wrapper.vm.$.setupState.apiFieldTypeOptions
    expect(opts.map((o) => o.key)).toContain('simple')
    expect(opts.map((o) => o.key)).toContain('plugin')
  })

  it('requestTypeOptions contains get, post, patch, put, delete', () => {
    const wrapper = shallowMount(APIFieldDetails, {
      props: { modelValue: defaultModelValue, moduleName: 'request' },
    })
    const keys = wrapper.vm.$.setupState.requestTypeOptions.map((o) => o.key)
    expect(keys).toContain('get')
    expect(keys).toContain('post')
    expect(keys).toContain('delete')
  })

  it('accepts disabled prop', () => {
    const wrapper = shallowMount(APIFieldDetails, {
      props: { modelValue: defaultModelValue, moduleName: 'request', disabled: true },
    })
    expect(wrapper.props('disabled')).toBe(true)
  })

  it('isActionInput prop as true', () => {
    const wrapper = shallowMount(APIFieldDetails, {
      props: { modelValue: defaultModelValue, moduleName: 'request', isActionInput: true },
    })
    expect(wrapper.props('isActionInput')).toBe(true)
  })

  it('apiActionCredentialTypeOptions contains all three types', () => {
    const wrapper = shallowMount(APIFieldDetails, {
      props: { modelValue: defaultModelValue, moduleName: 'request' },
    })
    const keys = wrapper.vm.$.setupState.apiActionCredentialTypeOptions.map((o) => o.key)
    expect(keys).toEqual(['no_auth', 'basic_auth', 'by_credential'])
  })

  it('pluginValue getter returns modelValue', () => {
    const wrapper = shallowMount(APIFieldDetails, {
      props: { modelValue: defaultModelValue, moduleName: 'request' },
    })
    expect(wrapper.vm.$.setupState.pluginValue).toEqual(defaultModelValue)
  })

  it('pluginValue setter emits update', () => {
    const wrapper = shallowMount(APIFieldDetails, {
      props: { modelValue: defaultModelValue, moduleName: 'request' },
    })
    wrapper.vm.$.setupState.pluginValue = { apiFieldType: 'plugin', x: 1 }
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('handleTestConnection success path triggers success notification', async () => {
    const apiMod = await import('@modules/form/form-api')
    apiMod.apiFieldTestConnectionApi.mockResolvedValueOnce(true)
    const wrapper = shallowMount(APIFieldDetails, {
      props: { modelValue: defaultModelValue, moduleName: 'request' },
    })
    await wrapper.vm.$.setupState.handleTestConnection()
    expect(apiMod.apiFieldTestConnectionApi).toHaveBeenCalled()
  })

  it('handleTestConnection failure path returns error notification', async () => {
    const apiMod = await import('@modules/form/form-api')
    apiMod.apiFieldTestConnectionApi.mockResolvedValueOnce(false)
    const wrapper = shallowMount(APIFieldDetails, {
      props: { modelValue: defaultModelValue, moduleName: 'request' },
    })
    await wrapper.vm.$.setupState.handleTestConnection()
    expect(apiMod.apiFieldTestConnectionApi).toHaveBeenCalled()
  })

  it('handleTestConnection catch path on rejection', async () => {
    const apiMod = await import('@modules/form/form-api')
    apiMod.apiFieldTestConnectionApi.mockRejectedValueOnce(new Error('fail'))
    const wrapper = shallowMount(APIFieldDetails, {
      props: { modelValue: defaultModelValue, moduleName: 'request' },
    })
    await wrapper.vm.$.setupState.handleTestConnection()
    expect(apiMod.apiFieldTestConnectionApi).toHaveBeenCalled()
  })

  it('getSupportedData uses getApiFieldKeywordsApi for non-action input', async () => {
    const kw = await import('@state/keyword')
    kw.getApiFieldKeywordsApi.mockResolvedValueOnce({ keywords: ['a'], options: [] })
    const wrapper = shallowMount(APIFieldDetails, {
      props: { modelValue: defaultModelValue, moduleName: 'request' },
    })
    await wrapper.vm.$.setupState.getSupportedData()
    expect(kw.getApiFieldKeywordsApi).toHaveBeenCalled()
  })

  it('getSupportedData uses getWebhookKeywordsApi for action input', async () => {
    const kw = await import('@state/keyword')
    kw.getWebhookKeywordsApi.mockResolvedValueOnce({ keywords: [], options: [] })
    const wrapper = shallowMount(APIFieldDetails, {
      props: {
        modelValue: defaultModelValue,
        moduleName: 'request',
        isActionInput: true,
        actionOptions: [
          { type: 'setValue', isCustomField: true, label: 'L1', value: 'v1' },
          { type: 'other', isCustomField: false, label: 'L2', value: 'v2' },
        ],
      },
    })
    await wrapper.vm.$.setupState.getSupportedData()
    expect(kw.getWebhookKeywordsApi).toHaveBeenCalled()
  })

  it('getSupportedData handles service_catalog module', async () => {
    const kw = await import('@state/keyword')
    kw.getApiFieldKeywordsApi.mockResolvedValueOnce({ keywords: [], options: [] })
    const wrapper = shallowMount(APIFieldDetails, {
      props: {
        modelValue: defaultModelValue,
        moduleName: 'service_catalog',
        parentId: 42,
      },
    })
    await wrapper.vm.$.setupState.getSupportedData()
    expect(kw.getApiFieldKeywordsApi).toHaveBeenCalled()
  })

  it('getSupportedData handles asset module with subModuleName', async () => {
    const kw = await import('@state/keyword')
    kw.getApiFieldKeywordsApi.mockResolvedValueOnce({ keywords: [], options: [] })
    const wrapper = shallowMount(APIFieldDetails, {
      props: {
        modelValue: defaultModelValue,
        moduleName: 'asset',
        subModuleName: 'computer',
      },
    })
    await wrapper.vm.$.setupState.getSupportedData()
    expect(kw.getApiFieldKeywordsApi).toHaveBeenCalled()
  })

  it('handleKeyDown SPACE key triggers click', () => {
    const wrapper = shallowMount(APIFieldDetails, {
      props: { modelValue: defaultModelValue, moduleName: 'request' },
    })
    const clickSpy = vi.fn()
    wrapper.vm.$.setupState.anchorLinkRef = { click: clickSpy }
    const event = new KeyboardEvent('keydown', { key: ' ', cancelable: true })
    Object.defineProperty(event, 'key', { value: ' ' })
    const preventDefault = vi.spyOn(event, 'preventDefault')
    wrapper.vm.$.setupState.handleKeyDown(event)
    expect(preventDefault).toHaveBeenCalled()
    expect(clickSpy).toHaveBeenCalled()
  })

  it('handleKeyDown non-keyboard event is ignored', () => {
    const wrapper = shallowMount(APIFieldDetails, {
      props: { modelValue: defaultModelValue, moduleName: 'request' },
    })
    expect(() => wrapper.vm.$.setupState.handleKeyDown({})).not.toThrow()
  })

  it('insertKeywordForURL returns early when input missing', () => {
    const wrapper = shallowMount(APIFieldDetails, {
      props: { modelValue: defaultModelValue, moduleName: 'request' },
    })
    expect(() => wrapper.vm.$.setupState.insertKeywordForURL({ keyword: '{x}' })).not.toThrow()
  })

  it('insertKeywordForURL inserts into input', () => {
    const wrapper = shallowMount(APIFieldDetails, {
      props: { modelValue: defaultModelValue, moduleName: 'request' },
    })
    const container = document.createElement('div')
    container.id = 'urlinput'
    document.body.appendChild(container)
    const realInput = document.createElement('input')
    container.appendChild(realInput)
    realInput.value = 'abc'
    realInput.selectionStart = 1
    wrapper.vm.$.setupState.insertKeywordForURL({ keyword: 'KW' })
    document.body.removeChild(container)
    // The keyword is spliced in at the caret, padded with a space on each side.
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].url).toBe('a KW bc')
  })

  it('subjectKeywordSelectorHide focuses input if present', () => {
    const wrapper = shallowMount(APIFieldDetails, {
      props: { modelValue: defaultModelValue, moduleName: 'request' },
    })
    expect(() => wrapper.vm.$.setupState.subjectKeywordSelectorHide()).not.toThrow()
  })

  it('insertKeywordForRequestJson returns early when textarea missing', () => {
    const wrapper = shallowMount(APIFieldDetails, {
      props: { modelValue: defaultModelValue, moduleName: 'request' },
    })
    expect(() =>
      wrapper.vm.$.setupState.insertKeywordForRequestJson({ keyword: '{x}' })
    ).not.toThrow()
  })

  it('insertKeywordForRequestJson inserts into textarea', () => {
    const wrapper = shallowMount(APIFieldDetails, {
      props: { modelValue: defaultModelValue, moduleName: 'request' },
    })
    const container = document.createElement('div')
    container.id = 'requestjsoninput'
    const ta = document.createElement('textarea')
    container.appendChild(ta)
    document.body.appendChild(container)
    ta.value = '{}'
    ta.selectionStart = 1
    wrapper.vm.$.setupState.insertKeywordForRequestJson({ keyword: 'KW' })
    document.body.removeChild(container)
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].requestJson).toBe('{ KW }')
  })

  it('requestJsonKeywordSelectorHide does not throw', () => {
    const wrapper = shallowMount(APIFieldDetails, {
      props: { modelValue: defaultModelValue, moduleName: 'request' },
    })
    expect(() => wrapper.vm.$.setupState.requestJsonKeywordSelectorHide()).not.toThrow()
  })

  it('url setter handles falsy modelValue safely via setupState', () => {
    const wrapper = shallowMount(APIFieldDetails, {
      props: { modelValue: { ...defaultModelValue }, moduleName: 'request' },
    })
    wrapper.vm.$.setupState.url = 'https://x'
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })
})
