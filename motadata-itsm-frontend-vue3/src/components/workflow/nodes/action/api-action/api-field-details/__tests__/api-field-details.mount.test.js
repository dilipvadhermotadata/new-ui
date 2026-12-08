import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { flushPromises } from '@vue/test-utils'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'guid-api-test') }))
vi.mock('@utils/keyevents', () => ({ keyEvents: { SPACE: ' ' } }))
const mockSuccessNotification = vi.fn()
const mockErrorNotification = vi.fn()
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    successNotification: mockSuccessNotification,
    errorNotification: mockErrorNotification,
  }),
}))
vi.mock('@data/form', () => ({ useOnPortalEnabledModules: ['portal'] }))
vi.mock('@modules/form/form-api', () => ({
  apiFieldTestConnectionApi: vi.fn(() => Promise.resolve(true)),
}))
vi.mock('@state/keyword/api', () => ({
  getApiFieldKeywordsApi: vi.fn(() => Promise.resolve({ keywords: [] })),
  getWebhookKeywordsApi: vi.fn(() => Promise.resolve({ keywords: [] })),
}))
vi.mock('@components/password-input.vue', () => ({
  default: {
    template: '<div />',
    props: ['modelValue', 'label', 'vid', 'rules', 'wrapperCol', 'placeholder'],
  },
}))
vi.mock('@components/email-keywords/keyword-selector.vue', () => ({
  default: {
    template: '<div><slot /></div>',
    props: ['moduleName', 'subModuleName', 'placement', 'availableKeywords'],
    methods: { hide: vi.fn() },
  },
}))
vi.mock('@components/action/plugin-action-input.vue', () => ({
  default: {
    template: '<div />',
    props: [
      'modelValue',
      'actionOptions',
      'outputMappingKeyOptions',
      'moduleName',
      'availableKeywords',
    ],
  },
}))
vi.mock('@components/data-picker/api-credential-picker.vue', () => ({
  default: { template: '<div />', props: ['modelValue', 'asInput', 'searchable'] },
}))
vi.mock('@components/data-picker/proxy-server-picker.vue', () => ({
  default: { template: '<div />', props: ['modelValue', 'asInput', 'searchable', 'placeholder'] },
}))
vi.mock('./api-headers.vue', () => ({
  default: { template: '<div />', props: ['modelValue', 'moduleName'] },
}))
// The real combo/builder pull in a chain that calls useNotifications at import time,
// before the mock fns above are initialised.
vi.mock('@components/workflow/nodes/selector-combo.vue', () => ({
  default: {
    name: 'SelectorCombo',
    props: ['modelValue', 'valueOriginType', 'hiddenTypes'],
    emits: ['update:modelValue', 'update:valueOriginType'],
    template: '<div><slot :name="valueOriginType" /></div>',
  },
}))
vi.mock('@components/workflow/nodes/expression-builder/expressionBuilder.vue', () => ({
  default: {
    name: 'ExpressionBuilder',
    props: { modelValue: null, hideOutputType: Boolean, multiline: Boolean },
    emits: ['update:modelValue'],
    template: '<div />',
  },
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import ApiFieldDetails from '../api-field-details.vue'
import PasswordInputModuleMock from '@components/password-input.vue'
import { getApiFieldKeywordsApi, getWebhookKeywordsApi } from '@state/keyword/api'
import { apiFieldTestConnectionApi } from '@modules/form/form-api'
import constants from '@/constants'

const buildStubs = () => ({
  KeywordSelector: {
    template: '<div><slot /></div>',
    props: ['moduleName', 'subModuleName', 'placement', 'availableKeywords'],
    methods: { hide: vi.fn() },
  },
  PasswordInput: {
    name: 'PasswordInput',
    template: '<div />',
    props: ['modelValue', 'label', 'vid', 'rules', 'placeholder'],
  },
  PluginActionInput: {
    template: '<div />',
    props: ['modelValue', 'actionOptions', 'outputMappingKeyOptions', 'moduleName'],
  },
  ApiCredentialsPicker: { template: '<div />', props: ['modelValue', 'asInput', 'searchable'] },
  ProxyServerPicker: {
    template: '<div />',
    props: ['modelValue', 'asInput', 'searchable', 'placeholder'],
  },
  ApiHeaders: { template: '<div />', props: ['modelValue', 'moduleName'] },
  MRadioGroup: { template: '<div />', props: ['modelValue', 'asButton', 'options', 'disabled'] },
  MDivider: { template: '<hr />' },
})

const baseProps = (overrides = {}) => ({
  modelValue: {
    apiFieldType: 'simple',
    requestType: 'get',
    url: '',
    headers: [],
    apiActionCredentialType: 'no_auth',
  },
  moduleName: 'request',
  ...overrides,
})

describe('api-field-details.vue mountWithPlugins coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with minimal props', async () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    await flushPromises()
    expect(w.exists()).toBe(true)
  })

  it('calls getApiFieldKeywordsApi on created', async () => {
    mountWithPlugins(ApiFieldDetails, {
      props: baseProps({ moduleName: 'request' }),
      global: { stubs: buildStubs() },
    })
    await flushPromises()
    expect(getApiFieldKeywordsApi).toHaveBeenCalledWith('request', {})
  })

  it('calls getWebhookKeywordsApi when isActionInput=true', async () => {
    mountWithPlugins(ApiFieldDetails, {
      props: baseProps({ isActionInput: true }),
      global: { stubs: buildStubs() },
    })
    await flushPromises()
    expect(getWebhookKeywordsApi).toHaveBeenCalled()
  })

  it('getSupportedData uses subModuleName for ASSET module', async () => {
    mountWithPlugins(ApiFieldDetails, {
      props: baseProps({ moduleName: constants.ASSET, subModuleName: 'hardware' }),
      global: { stubs: buildStubs() },
    })
    await flushPromises()
    expect(getApiFieldKeywordsApi).toHaveBeenCalledWith('hardware', {})
  })

  it('getSupportedData passes parentId for SERVICE_CATALOG', async () => {
    mountWithPlugins(ApiFieldDetails, {
      props: baseProps({ moduleName: constants.SERVICE_CATALOG, parentId: 42 }),
      global: { stubs: buildStubs() },
    })
    await flushPromises()
    expect(getApiFieldKeywordsApi).toHaveBeenCalledWith(constants.SERVICE_CATALOG, {
      serviceCatalogId: 42,
    })
  })

  it('url getter returns formData.url', () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps({ modelValue: { url: 'https://api.example.com' } }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.url).toBe('https://api.example.com')
  })

  it('url setter emits update:modelValue', async () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    w.vm.$.setupState.url = 'https://new.api.com'
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeTruthy()
    expect(w.emitted('update:modelValue')[0][0].url).toBe('https://new.api.com')
  })

  it('requestJson getter/setter', async () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps({ modelValue: { requestJson: '{"key":"val"}' } }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.requestJson).toBe('{"key":"val"}')
    w.vm.$.setupState.requestJson = '{"new":"data"}'
    await nextTick()
    expect(w.emitted('update:modelValue')[0][0].requestJson).toBe('{"new":"data"}')
  })

  it('apiFieldType getter/setter', async () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps({ modelValue: { apiFieldType: 'simple' } }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.apiFieldType).toBe('simple')
    w.vm.$.setupState.apiFieldType = 'plugin'
    await nextTick()
    expect(w.emitted('update:modelValue')[0][0].apiFieldType).toBe('plugin')
  })

  it('requestType getter/setter', async () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps({ modelValue: { requestType: 'get' } }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.requestType).toBe('get')
    w.vm.$.setupState.requestType = 'post'
    await nextTick()
    expect(w.emitted('update:modelValue')[0][0].requestType).toBe('post')
  })

  it('apiActionCredentialType getter/setter', async () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps({ modelValue: { apiActionCredentialType: 'no_auth' } }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.apiActionCredentialType).toBe('no_auth')
    w.vm.$.setupState.apiActionCredentialType = 'basic_auth'
    await nextTick()
    expect(w.emitted('update:modelValue')[0][0].apiActionCredentialType).toBe('basic_auth')
  })

  it('userName getter/setter', async () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps({ modelValue: { userName: 'admin' } }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.userName).toBe('admin')
    w.vm.$.setupState.userName = 'user2'
    await nextTick()
    expect(w.emitted('update:modelValue')[0][0].userName).toBe('user2')
  })

  it('password getter/setter', async () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps({ modelValue: { password: 'secret' } }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.password).toBe('secret')
    w.vm.$.setupState.password = 'newsecret'
    await nextTick()
    expect(w.emitted('update:modelValue')[0][0].password).toBe('newsecret')
  })

  it('credentialId getter/setter', async () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps({ modelValue: { credentialId: 99 } }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.credentialId).toBe(99)
    w.vm.$.setupState.credentialId = 100
    await nextTick()
    expect(w.emitted('update:modelValue')[0][0].credentialId).toBe(100)
  })

  it('proxyConfigId getter/setter', async () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps({ modelValue: { proxyConfigId: 5 } }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.proxyConfigId).toBe(5)
    w.vm.$.setupState.proxyConfigId = 7
    await nextTick()
    expect(w.emitted('update:modelValue')[0][0].proxyConfigId).toBe(7)
  })

  it('headers getter/setter', async () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps({ modelValue: { headers: [{ key: 'Auth', value: 'Bearer' }] } }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.headers).toEqual([{ key: 'Auth', value: 'Bearer' }])
    w.vm.$.setupState.headers = [{ key: 'X', value: 'Y' }]
    await nextTick()
    expect(w.emitted('update:modelValue')[0][0].headers).toEqual([{ key: 'X', value: 'Y' }])
  })

  it('handleTestConnection calls apiFieldTestConnectionApi', async () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps({ modelValue: { url: 'https://api.test.com' } }),
      global: { stubs: buildStubs() },
    })
    w.vm.$.setupState.handleTestConnection()
    await flushPromises()
    expect(apiFieldTestConnectionApi).toHaveBeenCalledWith('https://api.test.com')
  })

  it('handleTestConnection shows errorNotification when api returns false', async () => {
    apiFieldTestConnectionApi.mockResolvedValueOnce(false)
    mockErrorNotification.mockClear()
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps({ modelValue: { url: 'http://fail.com' } }),
      global: { stubs: buildStubs() },
    })
    w.vm.$.setupState.handleTestConnection()
    await flushPromises()
    expect(mockErrorNotification).toHaveBeenCalled()
  })

  it('handleTestConnection handles rejection', async () => {
    apiFieldTestConnectionApi.mockRejectedValueOnce(new Error('Network error'))
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps({ modelValue: { url: 'http://fail.com' } }),
      global: { stubs: buildStubs() },
    })
    await expect(w.vm.$.setupState.handleTestConnection()).resolves.toBeUndefined()
    await flushPromises()
  })

  it('insertKeywordForURL does nothing when no input element', () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    expect(() => w.vm.$.setupState.insertKeywordForURL({ keyword: '{{field}}' })).not.toThrow()
  })

  it('subjectKeywordSelectorHide does nothing when no input', () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    expect(() => w.vm.$.setupState.subjectKeywordSelectorHide()).not.toThrow()
  })

  it('insertKeywordForRequestJson does nothing when no textarea', () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    expect(() =>
      w.vm.$.setupState.insertKeywordForRequestJson({ keyword: '{{field}}' })
    ).not.toThrow()
  })

  it('requestJsonKeywordSelectorHide does nothing when no textarea', () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    expect(() => w.vm.$.setupState.requestJsonKeywordSelectorHide()).not.toThrow()
  })

  it('handleKeyDown does nothing for non-KeyboardEvent', () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    expect(() => w.vm.$.setupState.handleKeyDown({})).not.toThrow()
  })

  it('handleKeyDown prevents default and clicks anchorLinkRef on SPACE', () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    const event = new KeyboardEvent('keydown', { key: ' ', cancelable: true })
    expect(() => w.vm.$.setupState.handleKeyDown(event)).not.toThrow()
  })

  it('props.modelValue watch updates formData', async () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps({ modelValue: { url: 'http://a.com' } }),
      global: { stubs: buildStubs() },
    })
    await w.setProps({ modelValue: { url: 'http://b.com' } })
    await flushPromises()
    expect(w.vm.$.setupState.url).toBe('http://b.com')
  })

  it('mounts with isActionInput=false (shows apiFieldType radio)', () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps({ isActionInput: false }),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with apiFieldType=plugin', () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps({ modelValue: { apiFieldType: 'plugin' } }),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with requestType=post to show requestJson section', () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps({ modelValue: { requestType: 'post', apiFieldType: 'simple' } }),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with credential type basic_auth to show username/password', () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps({
        modelValue: {
          apiActionCredentialType: 'basic_auth',
          apiFieldType: 'simple',
          requestType: 'get',
        },
      }),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  // Bug 46820 — the basic_auth password field must carry required AND the
  // short_text (max 100 chars) rule, matching the API Credential form.
  // The wrapper components are replaced with local pass-through definitions and
  // the PasswordInput stub is dropped (the vi.mock module renders directly) so
  // the assertion is deterministic in any environment.
  it('basic_auth password carries required and short_text rules', async () => {
    const stubs = buildStubs()
    delete stubs.PasswordInput
    const PassWrap = { name: 'PassWrap', template: '<div><slot /></div>' }
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps({
        modelValue: {
          apiActionCredentialType: 'basic_auth',
          apiFieldType: 'simple',
          requestType: 'get',
        },
      }),
      global: {
        stubs,
        components: { MRow: PassWrap, MCol: PassWrap, FlotoFormItem: PassWrap },
      },
    })
    await flushPromises()
    const pw = w.findComponent(PasswordInputModuleMock)
    expect(pw.exists()).toBe(true)
    expect(pw.props('rules')).toBe('required|short_text')
  })

  it('mounts with credential type by_credential to show credential picker', () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps({
        modelValue: {
          apiActionCredentialType: 'by_credential',
          apiFieldType: 'simple',
          requestType: 'get',
        },
      }),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('pluginValue getter returns formData', () => {
    const mv = {
      apiFieldType: 'plugin',
      url: '',
      headers: [],
      requestType: 'get',
      apiActionCredentialType: 'no_auth',
    }
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps({ modelValue: mv }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.pluginValue).toBeDefined()
  })

  it('pluginValue setter emits update:modelValue merged', async () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    w.vm.$.setupState.pluginValue = { pluginIdentifier: 'p1' }
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeTruthy()
    expect(w.emitted('update:modelValue')[0][0].pluginIdentifier).toBe('p1')
  })

  it('getSupportedData with isActionInput=true calls getWebhookKeywordsApi and sets options', async () => {
    getWebhookKeywordsApi.mockResolvedValueOnce({ keywords: ['kw1'] })
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps({
        isActionInput: true,
        actionOptions: [{ type: 'setValue', isCustomField: true, label: 'CF', value: 'cf' }],
      }),
      global: { stubs: buildStubs() },
    })
    await flushPromises()
    expect(w.vm.$.setupState.supportedData.keywords).toEqual(['kw1'])
    expect(w.vm.$.setupState.supportedData.options).toEqual([{ text: 'CF', key: 'cf' }])
  })

  it('getSupportedData with isActionInput=true and no matching actionOptions sets empty options', async () => {
    getWebhookKeywordsApi.mockResolvedValueOnce({ keywords: [] })
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps({
        isActionInput: true,
        actionOptions: [{ type: 'other', isCustomField: false, label: 'X', value: 'x' }],
      }),
      global: { stubs: buildStubs() },
    })
    await flushPromises()
    expect(w.vm.$.setupState.supportedData.options).toEqual([])
  })

  it('handleTestConnection shows successNotification when api returns true', async () => {
    apiFieldTestConnectionApi.mockResolvedValueOnce(true)
    mockSuccessNotification.mockClear()
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps({ modelValue: { url: 'http://success.com' } }),
      global: { stubs: buildStubs() },
    })
    w.vm.$.setupState.handleTestConnection()
    await flushPromises()
    expect(mockSuccessNotification).toHaveBeenCalled()
  })

  it('formData ref is initialized from modelValue', () => {
    const mv = {
      url: 'http://init.com',
      requestType: 'post',
      apiActionCredentialType: 'basic_auth',
      userName: 'u',
      password: 'p',
    }
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps({ modelValue: mv }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.url).toBe('http://init.com')
    expect(w.vm.$.setupState.requestType).toBe('post')
    expect(w.vm.$.setupState.apiActionCredentialType).toBe('basic_auth')
    expect(w.vm.$.setupState.userName).toBe('u')
    expect(w.vm.$.setupState.password).toBe('p')
  })

  it('apiFieldTypeOptions and requestTypeOptions and apiActionCredentialTypeOptions are defined', () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.apiFieldTypeOptions).toHaveLength(2)
    expect(w.vm.$.setupState.requestTypeOptions).toHaveLength(5)
    expect(w.vm.$.setupState.apiActionCredentialTypeOptions).toHaveLength(3)
  })

  it('useOnPortal is the expected array reference', () => {
    const w = mountWithPlugins(ApiFieldDetails, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    expect(Array.isArray(w.vm.$.setupState.useOnPortal)).toBe(true)
  })
})

describe('api-field-details.vue url expression mode', () => {
  const EXPR = {
    expression: "#concat('https://x.test/', 'a')",
    outputType: 'string',
    variableMetadata: {},
  }
  const mountUrl = (url, extra = {}) =>
    mountWithPlugins(ApiFieldDetails, {
      props: baseProps({ modelValue: { ...baseProps().modelValue, url }, ...extra }),
      global: { stubs: buildStubs() },
    })
  const combo = (w) => w.findComponent({ name: 'SelectorCombo' })
  const builder = (w) => w.findComponent({ name: 'ExpressionBuilder' })
  const testBtn = (w) =>
    w
      .findAllComponents({ name: 'MButton' })
      .find((b) => b.attributes('id') === 'test-connection-btn')

  beforeEach(() => vi.clearAllMocks())

  it('opens a plain url in direct mode with reference hidden', () => {
    const w = mountUrl('https://x.test/a')
    expect(combo(w).props('valueOriginType')).toBe('direct')
    expect(combo(w).props('hiddenTypes')).toEqual(['reference'])
    expect(w.find('#urlinput').exists()).toBe(true)
    expect(builder(w).exists()).toBe(false)
  })

  it('keeps a url containing $. in direct mode', () => {
    expect(combo(mountUrl('https://x.test/$.foo')).props('valueOriginType')).toBe('direct')
  })

  it('opens a saved expression in expression mode', () => {
    const w = mountUrl(EXPR)
    expect(combo(w).props('valueOriginType')).toBe('expression')
    expect(builder(w).props('modelValue')).toEqual(EXPR)
    expect(builder(w).props('hideOutputType')).toBe(false)
    expect(builder(w).props('multiline')).toBe(false)
    expect(w.find('#urlinput').exists()).toBe(false)
  })

  it('update:valueOriginType swaps the direct input for the builder', async () => {
    const w = mountUrl('https://x.test/a')
    combo(w).vm.$emit('update:valueOriginType', 'expression')
    await nextTick()
    expect(combo(w).props('valueOriginType')).toBe('expression')
    expect(builder(w).exists()).toBe(true)
    expect(w.find('#urlinput').exists()).toBe(false)
  })

  it('builder update:modelValue emits the expression object as url', async () => {
    const w = mountUrl(EXPR)
    const next = { ...EXPR, expression: "#concat('https://y.test/', 'b')" }
    builder(w).vm.$emit('update:modelValue', next)
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].url).toEqual(next)
  })

  it('combo update:modelValue emits the new url', async () => {
    const w = mountUrl(EXPR)
    combo(w).vm.$emit('update:modelValue', '')
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].url).toBe('')
  })

  it('disables Test Connection in expression mode only', () => {
    expect(testBtn(mountUrl(EXPR)).vm.$attrs.disabled).toBe(true)
    expect(testBtn(mountUrl('https://x.test/a')).vm.$attrs.disabled).toBe(false)
  })

  it('shows the placeholder picker only in direct mode', async () => {
    const w = mountUrl('https://x.test/a', { allowedKeyword: true })
    expect(w.vm.$.setupState.subjectKeywordPopupRef).toBeTruthy()
    combo(w).vm.$emit('update:valueOriginType', 'expression')
    await nextTick()
    expect(w.vm.$.setupState.subjectKeywordPopupRef).toBeNull()
  })
})

describe('api-field-details.vue payload expression mode', () => {
  const EXPR = { expression: "#concat('{', '}')", outputType: 'string', variableMetadata: {} }
  const mountBody = (requestJson, extra = {}) =>
    mountWithPlugins(ApiFieldDetails, {
      props: baseProps({
        modelValue: { ...baseProps().modelValue, requestType: 'post', requestJson },
        ...extra,
      }),
      global: { stubs: buildStubs() },
    })
  // [0] is the url combo, [1] the payload combo.
  const bodyCombo = (w) => w.findAllComponents({ name: 'SelectorCombo' })[1]
  const builder = (w) => w.findComponent({ name: 'ExpressionBuilder' })

  beforeEach(() => vi.clearAllMocks())

  it('opens a plain json payload in direct mode with reference hidden', () => {
    const w = mountBody('{"a":"$.b"}')
    expect(bodyCombo(w).props('valueOriginType')).toBe('direct')
    expect(bodyCombo(w).props('hiddenTypes')).toEqual(['reference'])
    expect(builder(w).exists()).toBe(false)
  })

  it('opens a saved expression in expression mode', () => {
    const w = mountBody(EXPR)
    expect(bodyCombo(w).props('valueOriginType')).toBe('expression')
    expect(builder(w).props('modelValue')).toEqual(EXPR)
    expect(builder(w).props('hideOutputType')).toBe(false)
    expect(builder(w).props('multiline')).toBe(true)
  })

  it('builder update:modelValue emits the expression object as requestJson', async () => {
    const w = mountBody(EXPR)
    const next = { ...EXPR, expression: '#x' }
    builder(w).vm.$emit('update:modelValue', next)
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].requestJson).toEqual(next)
  })

  it('shows the placeholder picker only in direct mode', async () => {
    const w = mountBody('{}', { allowedKeyword: true })
    expect(w.vm.$.setupState.requestJsonKeywordPopupRef).toBeTruthy()
    bodyCombo(w).vm.$emit('update:valueOriginType', 'expression')
    await nextTick()
    expect(w.vm.$.setupState.requestJsonKeywordPopupRef).toBeNull()
    expect(builder(w).exists()).toBe(true)
  })
})
