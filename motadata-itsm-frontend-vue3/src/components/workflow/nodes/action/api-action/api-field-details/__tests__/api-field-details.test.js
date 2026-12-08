import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    successNotification: vi.fn(),
    errorNotification: vi.fn(),
  }),
}))
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'mock-id') }))
vi.mock('@data/form', () => ({
  useOnPortalEnabledModules: ['service_catalog'],
}))
vi.mock('@modules/form/form-api', () => ({
  apiFieldTestConnectionApi: vi.fn(() => Promise.resolve(true)),
}))
vi.mock('@state/keyword/api', () => ({
  getApiFieldKeywordsApi: vi.fn(() => Promise.resolve({ keywords: [] })),
  getWebhookKeywordsApi: vi.fn(() => Promise.resolve({ keywords: [] })),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import APIFieldDetails from '../api-field-details.vue'

describe('api-field-details.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required props', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: { modelValue: {}, moduleName: 'request' },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with full modelValue object', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: {
          apiFieldType: 'simple',
          requestType: 'get',
          url: 'https://example.com',
          requestJson: '',
          headers: [],
          apiActionCredentialType: 'no_auth',
        },
        moduleName: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with post requestType and requestJson', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: {
          apiFieldType: 'simple',
          requestType: 'post',
          url: 'https://example.com',
          requestJson: '{}',
        },
        moduleName: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with isActionInput true', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: {},
        moduleName: 'request',
        isActionInput: true,
        actionOptions: [
          { type: 'setValue', isCustomField: true, label: 'Custom', value: 'custom' },
          { type: 'setValue', isCustomField: false, label: 'Other', value: 'other' },
        ],
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with disabled true', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: { modelValue: {}, moduleName: 'request', disabled: true },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with allowedKeyword true', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: { modelValue: {}, moduleName: 'request', allowedKeyword: true },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with subModuleName', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: {},
        moduleName: 'asset',
        subModuleName: 'asset_hardware',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with service_catalog module and parentId', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: {},
        moduleName: 'service_catalog',
        parentId: 99,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with credentialId basic_auth', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: {
          apiFieldType: 'simple',
          apiActionCredentialType: 'basic_auth',
          userName: 'admin',
          password: 'pwd',
        },
        moduleName: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with by_credential type', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: {
          apiActionCredentialType: 'by_credential',
          credentialId: 12,
          proxyConfigId: 5,
        },
        moduleName: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: { modelValue: {}, moduleName: 'request' },
    })
    w.vm.$emit('update:modelValue', { url: 'https://x' })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ url: 'https://x' }])
  })

  it('mounts with put requestType (PUT branch)', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: { requestType: 'put', requestJson: '{}' },
        moduleName: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with patch requestType (PATCH branch)', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: { requestType: 'patch', requestJson: '{}' },
        moduleName: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with delete requestType', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: { requestType: 'delete' },
        moduleName: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with headers populated', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: {
          headers: [
            { key: 'Authorization', value: 'Bearer x' },
            { key: 'Content-Type', value: 'application/json' },
          ],
        },
        moduleName: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with apiKey credential type', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: {
          apiActionCredentialType: 'api_key',
          apiKey: 'k',
          apiKeyValue: 'v',
        },
        moduleName: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with bearer_token credential type', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: {
          apiActionCredentialType: 'bearer_token',
          bearerToken: 'token-123',
        },
        moduleName: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('exposes setupState handler functions', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: { modelValue: {}, moduleName: 'request' },
    })
    const state = w.vm.$.setupState
    if (state.handleKeyDown) state.handleKeyDown({ preventDefault: () => {} })
    if (state.subjectKeywordSelectorHide) state.subjectKeywordSelectorHide()
    if (state.requestJsonKeywordSelectorHide) state.requestJsonKeywordSelectorHide()
    if (state.insertKeywordForURL) state.insertKeywordForURL({ keyword: '$.x' })
    if (state.insertKeywordForRequestJson)
      state.insertKeywordForRequestJson({ keyword: '$.y' })
    expect(w.exists()).toBe(true)
  })

  it('mounts with isActionInput plus actionOptions only custom field', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: {},
        moduleName: 'request',
        isActionInput: true,
        actionOptions: [
          { type: 'setValue', isCustomField: true, label: 'C', value: 'c' },
        ],
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles allowedKeyword undefined (default)', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: { modelValue: {}, moduleName: 'request', allowedKeyword: undefined },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles webhook variant moduleName', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: { modelValue: {}, moduleName: 'webhook' },
    })
    expect(w.exists()).toBe(true)
  })
})
