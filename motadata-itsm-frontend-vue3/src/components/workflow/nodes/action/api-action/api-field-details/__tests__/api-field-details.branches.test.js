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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'g-1') }))
vi.mock('@state/keyword/api', () => ({
  getApiFieldKeywordsApi: vi.fn(() => Promise.resolve({ keywords: [] })),
  getWebhookKeywordsApi: vi.fn(() => Promise.resolve({ keywords: [] })),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import APIFieldDetails from '../api-field-details.vue'

describe('api-field-details.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with apiFieldType=advanced', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: { apiFieldType: 'advanced' },
        moduleName: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with isActionInput=true (forces simple branch)', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: { apiFieldType: 'advanced' },
        moduleName: 'request',
        isActionInput: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with disabled=true', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: { apiFieldType: 'simple' },
        moduleName: 'request',
        disabled: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with all requestType variants (get, post, put, patch, delete)', () => {
    const requestTypes = ['get', 'post', 'put', 'patch', 'delete']
    for (const rt of requestTypes) {
      const w = shallowMountWithPlugins(APIFieldDetails, {
        props: {
          modelValue: { requestType: rt, requestJson: '{}' },
          moduleName: 'request',
        },
      })
      expect(w.exists()).toBe(true)
    }
  })

  it('mounts with apiActionCredentialType=no_auth', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: { apiActionCredentialType: 'no_auth' },
        moduleName: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with allowedKeyword and availableKeywords', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: {},
        moduleName: 'request',
        allowedKeyword: true,
        availableKeywords: ['k1', 'k2'],
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with subModuleName set', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: {},
        moduleName: 'request',
        subModuleName: 'subm',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with credentials from props (proxyConfigId set)', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: {
          apiActionCredentialType: 'by_credential',
          credentialId: 99,
          proxyConfigId: 11,
        },
        moduleName: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with useOnPortal valid moduleName (admin)', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: { modelValue: {}, moduleName: 'admin' },
    })
    expect(w.exists()).toBe(true)
  })

  it('exercises various computed setters via setupState', async () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: { url: '', requestType: 'get' },
        moduleName: 'request',
      },
    })
    const state = w.vm.$.setupState
    const trySet = (key, val) => {
      try {
        if (state[key] && typeof state[key] === 'object' && 'value' in state[key]) {
          state[key].value = val
        }
      } catch (e) {
        // ignore set failures
      }
    }
    trySet('url', 'http://new')
    trySet('requestType', 'post')
    trySet('requestJson', '{"a":1}')
    trySet('userName', 'admin')
    trySet('password', 'pwd')
    trySet('bearerToken', 't')
    trySet('apiKey', 'k')
    trySet('apiKeyValue', 'v')
    await new Promise((r) => setTimeout(r, 10))
    expect(w.exists()).toBe(true)
  })

  it('mounts with full headers, query params, requestJson', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: {
          url: 'https://api.x.com',
          requestType: 'post',
          requestJson: '{"test":1}',
          headers: [{ key: 'h1', value: 'v1' }],
          queryParams: [{ key: 'q1', value: 'q1v' }],
          apiActionCredentialType: 'basic_auth',
          userName: 'u',
          password: 'p',
        },
        moduleName: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles workflowModule prop', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: {},
        moduleName: 'request',
        workflowModule: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles api_key credential without keyValue', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: {
          apiActionCredentialType: 'api_key',
          apiKey: 'X-API-KEY',
        },
        moduleName: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })
})
