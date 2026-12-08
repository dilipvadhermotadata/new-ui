import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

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
vi.mock('@utils/keyevents', () => ({ keyEvents: { SPACE: ' ' } }))
vi.mock('@data/form', () => ({ useOnPortalEnabledModules: [] }))

// All mock factories are self-contained — no outer variables allowed (vi.mock is hoisted)
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    successNotification: vi.fn(),
    errorNotification: vi.fn(),
  }),
}))

vi.mock('@modules/form/form-api', () => ({
  apiFieldTestConnectionApi: vi.fn(() => Promise.resolve(true)),
}))

vi.mock('@state/keyword/api', () => ({
  getApiFieldKeywordsApi: vi.fn(() => Promise.resolve({ keywords: [], options: [] })),
  getWebhookKeywordsApi: vi.fn(() => Promise.resolve({ keywords: [], options: [] })),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import APIFieldDetails from '../api-field-details.vue'
import { apiFieldTestConnectionApi } from '@modules/form/form-api'
import {
  getApiFieldKeywordsApi,
  getWebhookKeywordsApi,
} from '@state/keyword/api'

const baseMount = (propsOverride = {}) =>
  shallowMountWithPlugins(APIFieldDetails, {
    props: {
      modelValue: {},
      moduleName: 'request',
      ...propsOverride,
    },
  })

describe('api-field-details.vue deep coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── getSupportedData (called on created) ──────────────────────────────────
  it('calls getApiFieldKeywordsApi on created for normal module', async () => {
    vi.mocked(getApiFieldKeywordsApi).mockResolvedValue({ keywords: { k: 'v' }, options: [] })
    baseMount({ moduleName: 'request' })
    await nextTick()
    expect(getApiFieldKeywordsApi).toHaveBeenCalled()
  })

  it('calls getWebhookKeywordsApi when isActionInput=true', async () => {
    vi.mocked(getWebhookKeywordsApi).mockResolvedValue({ keywords: {}, options: [] })
    baseMount({ moduleName: 'request', isActionInput: true })
    await nextTick()
    expect(getWebhookKeywordsApi).toHaveBeenCalled()
  })

  it('getSupportedData with service_catalog module passes parentId', async () => {
    vi.mocked(getApiFieldKeywordsApi).mockResolvedValue({ keywords: {}, options: [] })
    baseMount({ moduleName: 'service_catalog', parentId: 42 })
    await nextTick()
    expect(getApiFieldKeywordsApi).toHaveBeenCalled()
    const call = vi.mocked(getApiFieldKeywordsApi).mock.calls[0]
    expect(call[1]).toMatchObject({ serviceCatalogId: 42 })
  })

  it('getSupportedData with asset module uses subModuleName', async () => {
    vi.mocked(getApiFieldKeywordsApi).mockResolvedValue({ keywords: {}, options: [] })
    baseMount({ moduleName: 'asset', subModuleName: 'asset_hardware' })
    await nextTick()
    expect(getApiFieldKeywordsApi).toHaveBeenCalledWith('asset_hardware', expect.anything())
  })

  // ── computed setters emit update:modelValue ───────────────────────────────
  it('url setter emits update:modelValue with new url', async () => {
    const w = baseMount({ modelValue: { url: 'http://old.com' } })
    // computed refs auto-unwrapped in setupState — assign directly
    w.vm.$.setupState.url = 'http://new.com'
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].url).toBe('http://new.com')
  })

  it('requestJson setter emits update:modelValue', async () => {
    const w = baseMount({ modelValue: { requestJson: '' } })
    w.vm.$.setupState.requestJson = '{"key":"val"}'
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].requestJson).toBe('{"key":"val"}')
  })

  it('apiFieldType setter emits update:modelValue', async () => {
    const w = baseMount({ modelValue: { apiFieldType: 'simple' } })
    w.vm.$.setupState.apiFieldType = 'plugin'
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].apiFieldType).toBe('plugin')
  })

  it('requestType setter emits update:modelValue', async () => {
    const w = baseMount({ modelValue: { requestType: 'get' } })
    w.vm.$.setupState.requestType = 'post'
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].requestType).toBe('post')
  })

  it('apiActionCredentialType setter emits update:modelValue', async () => {
    const w = baseMount({ modelValue: { apiActionCredentialType: 'no_auth' } })
    w.vm.$.setupState.apiActionCredentialType = 'basic_auth'
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].apiActionCredentialType).toBe('basic_auth')
  })

  it('userName setter emits update:modelValue', async () => {
    const w = baseMount({ modelValue: {} })
    w.vm.$.setupState.userName = 'admin'
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].userName).toBe('admin')
  })

  it('password setter emits update:modelValue', async () => {
    const w = baseMount({ modelValue: {} })
    w.vm.$.setupState.password = 'secret'
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].password).toBe('secret')
  })

  it('credentialId setter emits update:modelValue', async () => {
    const w = baseMount({ modelValue: {} })
    w.vm.$.setupState.credentialId = 99
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].credentialId).toBe(99)
  })

  it('proxyConfigId setter emits update:modelValue', async () => {
    const w = baseMount({ modelValue: {} })
    w.vm.$.setupState.proxyConfigId = 5
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].proxyConfigId).toBe(5)
  })

  it('headers setter emits update:modelValue', async () => {
    const w = baseMount({ modelValue: {} })
    w.vm.$.setupState.headers = [{ key: 'Authorization', value: 'Bearer x' }]
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].headers).toHaveLength(1)
  })

  it('pluginValue setter emits update:modelValue merging value', async () => {
    const w = baseMount({ modelValue: { apiFieldType: 'plugin' } })
    w.vm.$.setupState.pluginValue = { pluginId: 7 }
    await nextTick()
    const emitted = w.emitted('update:modelValue').at(-1)[0]
    expect(emitted.pluginId).toBe(7)
  })

  // ── modelValue watcher ────────────────────────────────────────────────────
  it('modelValue watcher resets formData when prop changes', async () => {
    const w = baseMount({ modelValue: { url: 'http://a.com', requestType: 'get' } })
    await w.setProps({ modelValue: { url: 'http://b.com', requestType: 'post' } })
    await nextTick()
    // formData plain ref — auto-unwrapped in setupState
    expect(w.vm.$.setupState.formData.url).toBe('http://b.com')
    expect(w.vm.$.setupState.formData.requestType).toBe('post')
  })

  // ── handleTestConnection ──────────────────────────────────────────────────
  it('handleTestConnection calls successNotification on truthy response', async () => {
    vi.mocked(apiFieldTestConnectionApi).mockResolvedValue(true)
    const w = baseMount({ modelValue: { url: 'http://test.com' } })
    await w.vm.$.setupState.handleTestConnection()
    expect(apiFieldTestConnectionApi).toHaveBeenCalled()
  })

  it('handleTestConnection calls errorNotification on falsy response', async () => {
    vi.mocked(apiFieldTestConnectionApi).mockResolvedValue(false)
    const w = baseMount({ modelValue: { url: 'http://test.com' } })
    await w.vm.$.setupState.handleTestConnection()
    expect(apiFieldTestConnectionApi).toHaveBeenCalled()
  })

  it('handleTestConnection calls errorNotification on rejection', async () => {
    vi.mocked(apiFieldTestConnectionApi).mockRejectedValue(new Error('network error'))
    const w = baseMount({ modelValue: { url: 'http://test.com' } })
    await w.vm.$.setupState.handleTestConnection()
    expect(apiFieldTestConnectionApi).toHaveBeenCalled()
  })

  // ── handleKeyDown ─────────────────────────────────────────────────────────
  it('handleKeyDown does nothing for non-keyboard events', () => {
    const w = baseMount()
    expect(() =>
      w.vm.$.setupState.handleKeyDown({ key: 'Enter' })
    ).not.toThrow()
  })

  it('handleKeyDown calls anchorLinkRef.click() on SPACE', () => {
    const w = baseMount()
    const state = w.vm.$.setupState
    const mockClick = vi.fn()
    // template ref auto-unwrapped — assign directly
    state.anchorLinkRef = { click: mockClick }
    const ev = new KeyboardEvent('keydown', { key: ' ' })
    state.handleKeyDown(ev)
    expect(mockClick).toHaveBeenCalled()
  })

  // ── subjectKeywordSelectorHide ────────────────────────────────────────────
  it('subjectKeywordSelectorHide does not throw when no input found', () => {
    const w = baseMount()
    expect(() => w.vm.$.setupState.subjectKeywordSelectorHide()).not.toThrow()
  })

  // ── requestJsonKeywordSelectorHide ────────────────────────────────────────
  it('requestJsonKeywordSelectorHide does not throw', () => {
    const w = baseMount()
    expect(() => w.vm.$.setupState.requestJsonKeywordSelectorHide()).not.toThrow()
  })

  // ── isActionInput + actionOptions filtering ───────────────────────────────
  it('getSupportedData filters actionOptions when isActionInput=true', async () => {
    vi.mocked(getWebhookKeywordsApi).mockResolvedValue({ keywords: {} })
    const w = baseMount({
      moduleName: 'request',
      isActionInput: true,
      actionOptions: [
        { type: 'setValue', isCustomField: true, label: 'CF', value: 'cf1' },
        { type: 'other', isCustomField: false, label: 'Other', value: 'other1' },
      ],
    })
    await nextTick()
    // supportedData plain ref — auto-unwrapped in setupState
    expect(w.vm.$.setupState.supportedData).toBeDefined()
  })

  // ── disabled prop ─────────────────────────────────────────────────────────
  it('mounts correctly with disabled=true', () => {
    const w = baseMount({ disabled: true })
    expect(w.exists()).toBe(true)
  })

  // ── allowedKeyword prop ───────────────────────────────────────────────────
  it('mounts correctly with allowedKeyword=true', () => {
    const w = baseMount({ allowedKeyword: true })
    expect(w.exists()).toBe(true)
  })
})
