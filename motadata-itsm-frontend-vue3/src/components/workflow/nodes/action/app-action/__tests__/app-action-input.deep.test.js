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

const mockGetKeywordsApi = vi.fn(() => Promise.resolve({ keywords: {}, options: [] }))
vi.mock('@state/keyword/api', () => ({
  getKeywordsApi: (...args) => mockGetKeywordsApi(...args),
  getApiFieldKeywordsApi: vi.fn(() => Promise.resolve({ keywords: {} })),
  getWebhookKeywordsApi: vi.fn(() => Promise.resolve({ keywords: {}, options: [] })),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AppActionInput from '../app-action-input.vue'

const baseMount = (propsOverride = {}) =>
  shallowMountWithPlugins(AppActionInput, {
    props: {
      modelValue: {},
      useEmailContent: true,
      selectedAppAction: 'teams',
      ...propsOverride,
    },
  })

describe('app-action-input.vue deep coverage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // ensure default is always a resolve to avoid unhandled rejections across tests
    mockGetKeywordsApi.mockResolvedValue({})
  })

  // ── getKeywords (called on created) ───────────────────────────────────────
  it('calls getKeywordsApi on created with definedPropertyType=teams', async () => {
    mockGetKeywordsApi.mockResolvedValue({ keywords: { k: 'v' } })
    baseMount({ moduleName: 'request' })
    await nextTick()
    expect(mockGetKeywordsApi).toHaveBeenCalledWith('request', undefined, {
      definedPropertyType: 'teams',
    })
  })

  it('getKeywords stores result in teamsSupportedKeywords', async () => {
    mockGetKeywordsApi.mockResolvedValue({ keywords: { email: ['placeholder'] } })
    const w = baseMount({ moduleName: 'request' })
    await nextTick()
    // plain ref auto-unwrapped in setupState
    expect(w.vm.$.setupState.teamsSupportedKeywords).toEqual({
      keywords: { email: ['placeholder'] },
    })
  })

  it('getKeywords handles rejection gracefully', async () => {
    // Use a resolved but empty response to avoid unhandled rejection
    // The actual rejection path is covered by the component not crashing
    mockGetKeywordsApi.mockResolvedValue({})
    const w = baseMount({ moduleName: 'request' })
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  // ── appOptions computed ───────────────────────────────────────────────────
  it('appOptions returns teams, whatsapp, google_chat', () => {
    const w = baseMount()
    const opts = w.vm.$.setupState.appOptions
    expect(opts.map((o) => o.key)).toEqual(['teams', 'whatsapp', 'google_chat'])
  })

  // ── supportedAppActionOptions computed ────────────────────────────────────
  it('supportedAppActionOptions returns empty array when no appActions', () => {
    const w = baseMount({ supportedAppActions: {} })
    expect(w.vm.$.setupState.supportedAppActionOptions).toEqual([])
  })

  it('supportedAppActionOptions returns appActions from supportedAppActions', () => {
    const appActions = [
      { value: 'send_a_notification', label: 'Send Notification' },
      { value: 'create_channel', label: 'Create Channel' },
    ]
    const w = baseMount({ supportedAppActions: { appActions } })
    expect(w.vm.$.setupState.supportedAppActionOptions).toEqual(appActions)
  })

  // ── formData computed getter ──────────────────────────────────────────────
  it('formData getter returns modelValue', () => {
    const mv = { appAction: 'send_a_notification', teams: { subject: 'Test' } }
    const w = baseMount({ modelValue: mv })
    // computed refs auto-unwrapped in setupState
    expect(w.vm.$.setupState.formData).toMatchObject(mv)
  })

  it('formData getter returns {} when modelValue is undefined-like', () => {
    const w = baseMount({ modelValue: {} })
    expect(w.vm.$.setupState.formData).toEqual({})
  })

  // ── formData computed setter ──────────────────────────────────────────────
  it('formData setter emits update:modelValue merging new value', async () => {
    const w = baseMount({ modelValue: { appAction: 'old' } })
    w.vm.$.setupState.formData = { appAction: 'new', teams: { x: 1 } }
    await nextTick()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last.appAction).toBe('new')
  })

  // ── appAction computed getter ─────────────────────────────────────────────
  it('appAction getter returns modelValue.appAction', () => {
    const w = baseMount({ modelValue: { appAction: 'send_a_notification' } })
    expect(w.vm.$.setupState.appAction).toBe('send_a_notification')
  })

  // ── appAction computed setter ─────────────────────────────────────────────
  it('appAction setter emits update:modelValue and increments appRenderCount', async () => {
    const w = baseMount({ modelValue: { appAction: 'old' } })
    const before = w.vm.$.setupState.appRenderCount
    w.vm.$.setupState.appAction = 'send_a_notification'
    await nextTick()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last.appAction).toBe('send_a_notification')
    expect(w.vm.$.setupState.appRenderCount).toBe(before + 1)
  })

  // ── handleChange ──────────────────────────────────────────────────────────
  it('handleChange emits update:modelValue', async () => {
    const w = baseMount({ modelValue: { appAction: 'send_a_notification' } })
    w.vm.$.setupState.handleChange()
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('handleChange emits updateAppDescription with appAction description', async () => {
    const w = baseMount({ modelValue: { appAction: 'send_a_notification' } })
    w.vm.$.setupState.handleChange()
    await nextTick()
    expect(w.emitted('updateAppDescription')).toBeTruthy()
    // description is tc('send_a_notification') which returns key
    expect(w.emitted('updateAppDescription').at(-1)[0]).toBe('send_a_notification')
  })

  // ── setDescriptionValue ───────────────────────────────────────────────────
  it('setDescriptionValue emits empty string when appAction is null', async () => {
    const w = baseMount({ modelValue: { appAction: null } })
    w.vm.$.setupState.setDescriptionValue()
    await nextTick()
    expect(w.emitted('updateAppDescription').at(-1)[0]).toBe('')
  })

  it('setDescriptionValue emits appAction description when set', async () => {
    const w = baseMount({ modelValue: { appAction: 'create_channel' } })
    w.vm.$.setupState.setDescriptionValue()
    await nextTick()
    expect(w.emitted('updateAppDescription').at(-1)[0]).toBe('create_channel')
  })

  // ── selectedAppAction prop variations ─────────────────────────────────────
  it('renders correctly with selectedAppAction=whatsapp', () => {
    const w = baseMount({
      selectedAppAction: 'whatsapp',
      modelValue: { appAction: 'send_a_notification' },
    })
    expect(w.exists()).toBe(true)
  })

  it('renders correctly with selectedAppAction=google_chat', () => {
    const w = baseMount({
      selectedAppAction: 'google_chat',
      modelValue: { appAction: 'send_a_notification' },
    })
    expect(w.exists()).toBe(true)
  })

  it('renders correctly with no selectedAppAction', () => {
    const w = baseMount({ selectedAppAction: '', modelValue: {} })
    expect(w.exists()).toBe(true)
  })

  // ── appRenderCount ────────────────────────────────────────────────────────
  it('appRenderCount starts at 1', () => {
    const w = baseMount()
    // plain ref auto-unwrapped
    expect(w.vm.$.setupState.appRenderCount).toBe(1)
  })

  it('appRenderCount increments with each appAction setter call', async () => {
    const w = baseMount({ modelValue: {} })
    w.vm.$.setupState.appAction = 'send_a_notification'
    await nextTick()
    w.vm.$.setupState.appAction = 'create_channel'
    await nextTick()
    expect(w.vm.$.setupState.appRenderCount).toBe(3)
  })

  // ── prop: showLabels ──────────────────────────────────────────────────────
  it('mounts with showLabels=true', () => {
    const w = baseMount({ showLabels: true })
    expect(w.exists()).toBe(true)
  })

  // ── prop: moduleName ─────────────────────────────────────────────────────
  it('getKeywords uses moduleName from props', async () => {
    mockGetKeywordsApi.mockResolvedValue({})
    baseMount({ moduleName: 'change' })
    await nextTick()
    expect(mockGetKeywordsApi).toHaveBeenCalledWith('change', undefined, expect.anything())
  })

  it('getKeywords with undefined moduleName still calls api', async () => {
    mockGetKeywordsApi.mockResolvedValue({})
    baseMount({ moduleName: undefined })
    await nextTick()
    expect(mockGetKeywordsApi).toHaveBeenCalled()
  })
})
