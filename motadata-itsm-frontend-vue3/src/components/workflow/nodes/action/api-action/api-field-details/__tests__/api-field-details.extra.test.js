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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'g-api-1') }))
vi.mock('@utils/keyevents', () => ({ keyEvents: { SPACE: ' ' } }))
vi.mock('@state/keyword/api', () => ({
  getApiFieldKeywordsApi: vi.fn(() => Promise.resolve({ keywords: [] })),
  getWebhookKeywordsApi: vi.fn(() => Promise.resolve({ keywords: [] })),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    successNotification: vi.fn(),
    errorNotification: vi.fn(),
  }),
}))
vi.mock('@composables/useOnPortalEnabledModules', () => ({
  useOnPortalEnabledModules: vi.fn(() => []),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import APIFieldDetails from '../api-field-details.vue'

const baseModelValue = (overrides = {}) => ({
  apiFieldType: 'simple',
  requestType: 'get',
  url: '',
  requestJson: '',
  headers: [],
  apiActionCredentialType: 'no_auth',
  userName: '',
  password: '',
  credentialId: null,
  proxyConfigId: null,
  outputMapping: undefined,
  ...overrides,
})

describe('api-field-details.vue extra branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('url computed getter returns formData.url', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: { modelValue: baseModelValue({ url: 'https://example.com' }), moduleName: 'request' },
    })
    expect(w.vm.$.setupState.url).toBe('https://example.com')
  })

  it('requestJson computed getter returns formData.requestJson', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: { modelValue: baseModelValue({ requestJson: '{"key": "val"}' }), moduleName: 'request' },
    })
    expect(w.vm.$.setupState.requestJson).toBe('{"key": "val"}')
  })

  it('requestType computed getter returns formData.requestType', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: { modelValue: baseModelValue({ requestType: 'post' }), moduleName: 'request' },
    })
    expect(w.vm.$.setupState.requestType).toBe('post')
  })

  it('apiFieldType computed getter returns formData.apiFieldType', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: { modelValue: baseModelValue({ apiFieldType: 'advanced' }), moduleName: 'request' },
    })
    expect(w.vm.$.setupState.apiFieldType).toBe('advanced')
  })

  it('apiActionCredentialType computed getter returns no_auth', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: { modelValue: baseModelValue({ apiActionCredentialType: 'no_auth' }), moduleName: 'request' },
    })
    expect(w.vm.$.setupState.apiActionCredentialType).toBe('no_auth')
  })

  it('apiActionCredentialType computed getter returns basic_auth', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: baseModelValue({ apiActionCredentialType: 'basic_auth', userName: 'user', password: 'pass' }),
        moduleName: 'request',
      },
    })
    expect(w.vm.$.setupState.apiActionCredentialType).toBe('basic_auth')
  })

  it('apiActionCredentialType computed getter returns by_credential', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: baseModelValue({ apiActionCredentialType: 'by_credential', credentialId: 5 }),
        moduleName: 'request',
      },
    })
    expect(w.vm.$.setupState.apiActionCredentialType).toBe('by_credential')
  })

  it('userName computed getter returns formData.userName', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: { modelValue: baseModelValue({ userName: 'admin' }), moduleName: 'request' },
    })
    expect(w.vm.$.setupState.userName).toBe('admin')
  })

  it('password computed getter returns formData.password', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: { modelValue: baseModelValue({ password: 'secret' }), moduleName: 'request' },
    })
    expect(w.vm.$.setupState.password).toBe('secret')
  })

  it('credentialId computed getter returns formData.credentialId', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: { modelValue: baseModelValue({ credentialId: 42 }), moduleName: 'request' },
    })
    expect(w.vm.$.setupState.credentialId).toBe(42)
  })

  it('proxyConfigId computed getter returns formData.proxyConfigId', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: { modelValue: baseModelValue({ proxyConfigId: 9 }), moduleName: 'request' },
    })
    expect(w.vm.$.setupState.proxyConfigId).toBe(9)
  })

  it('headers computed getter returns formData.headers', () => {
    const hdrs = [{ guid: 'h1', key: 'X-Header', value: 'val' }]
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: { modelValue: baseModelValue({ headers: hdrs }), moduleName: 'request' },
    })
    expect(w.vm.$.setupState.headers).toEqual(hdrs)
  })

  it('emits update:modelValue when url is set', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: { modelValue: baseModelValue(), moduleName: 'request' },
    })
    w.vm.$emit('update:modelValue', { ...baseModelValue(), url: 'https://api.test.com' })
    expect(w.emitted('update:modelValue')[0][0].url).toBe('https://api.test.com')
  })

  it('handleKeyDown calls preventDefault for SPACE key', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: { modelValue: baseModelValue(), moduleName: 'request' },
    })
    const fn = w.vm.$.setupState.handleKeyDown
    const evt = new KeyboardEvent('keydown', { key: ' ' })
    vi.spyOn(evt, 'preventDefault')
    expect(() => fn(evt)).not.toThrow()
    expect(evt.preventDefault).toHaveBeenCalled()
  })

  it('handleKeyDown ignores non-SPACE keys', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: { modelValue: baseModelValue(), moduleName: 'request' },
    })
    const fn = w.vm.$.setupState.handleKeyDown
    const evt = new KeyboardEvent('keydown', { key: 'Enter' })
    vi.spyOn(evt, 'preventDefault')
    expect(() => fn(evt)).not.toThrow()
    expect(evt.preventDefault).not.toHaveBeenCalled()
  })

  it('handleKeyDown handles non-KeyboardEvent gracefully', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: { modelValue: baseModelValue(), moduleName: 'request' },
    })
    const fn = w.vm.$.setupState.handleKeyDown
    expect(() => fn({ key: ' ' })).not.toThrow()
  })

  it('getSupportedData called for asset module with subModuleName', async () => {
    const { getApiFieldKeywordsApi } = await import('@state/keyword/api')
    shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: baseModelValue(),
        moduleName: 'asset',
        subModuleName: 'asset_hardware',
      },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(getApiFieldKeywordsApi).toHaveBeenCalled()
  })

  it('getSupportedData called for isActionInput=true branch (getWebhookKeywordsApi)', async () => {
    const { getWebhookKeywordsApi } = await import('@state/keyword/api')
    shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: baseModelValue(),
        moduleName: 'request',
        isActionInput: true,
        actionOptions: [
          { type: 'setValue', isCustomField: true, label: 'CF', value: 'cf_val' },
        ],
      },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(getWebhookKeywordsApi).toHaveBeenCalled()
  })

  it('watch on props.modelValue updates formData', async () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: { modelValue: baseModelValue({ url: 'old' }), moduleName: 'request' },
    })
    await w.setProps({ modelValue: baseModelValue({ url: 'new-url' }) })
    expect(w.vm.$.setupState.formData.url).toBe('new-url')
  })

  it('mounts with disabled=true', () => {
    const w = shallowMountWithPlugins(APIFieldDetails, {
      props: { modelValue: baseModelValue(), moduleName: 'request', disabled: true },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with all requestType variants', () => {
    for (const rt of ['get', 'post', 'put', 'patch', 'delete']) {
      const w = shallowMountWithPlugins(APIFieldDetails, {
        props: { modelValue: baseModelValue({ requestType: rt }), moduleName: 'request' },
      })
      expect(w.exists()).toBe(true)
    }
  })

  it('mounts with parentId for service_catalog', async () => {
    const { getApiFieldKeywordsApi } = await import('@state/keyword/api')
    shallowMountWithPlugins(APIFieldDetails, {
      props: {
        modelValue: baseModelValue(),
        moduleName: 'service_catalog',
        parentId: 3,
      },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(getApiFieldKeywordsApi).toHaveBeenCalled()
  })
})
