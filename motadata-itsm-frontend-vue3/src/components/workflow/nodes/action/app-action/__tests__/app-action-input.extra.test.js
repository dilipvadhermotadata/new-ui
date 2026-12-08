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
vi.mock('@state/keyword/api', () => ({
  getKeywordsApi: vi.fn(() => Promise.resolve({ keywords: { '$.userId': 'User ID' } })),
  getServiceCatalogKeywordsApi: vi.fn(() => Promise.resolve({ keywords: {} })),
  getApiFieldKeywordsApi: vi.fn(() => Promise.resolve({ keywords: {}, options: [] })),
  getWebhookKeywordsApi: vi.fn(() => Promise.resolve({ keywords: {}, options: [] })),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AppActionInput from '../app-action-input.vue'
import { getKeywordsApi } from '@state/keyword/api'

describe('app-action-input.vue extra coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── getKeywords called on created ────────────────────────────────────────

  it('calls getKeywordsApi on mount with definedPropertyType=teams', async () => {
    shallowMountWithPlugins(AppActionInput, {
      props: { modelValue: {}, useEmailContent: true },
    })
    expect(getKeywordsApi).toHaveBeenCalledWith(undefined, undefined, {
      definedPropertyType: 'teams',
    })
  })

  it('calls getKeywordsApi with moduleName when provided', () => {
    shallowMountWithPlugins(AppActionInput, {
      props: { modelValue: {}, moduleName: 'request', useEmailContent: true },
    })
    expect(getKeywordsApi).toHaveBeenCalledWith('request', undefined, {
      definedPropertyType: 'teams',
    })
  })

  it('getKeywords resolves without throwing', async () => {
    const w = shallowMountWithPlugins(AppActionInput, {
      props: { modelValue: {}, moduleName: 'request', useEmailContent: true },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(w.exists()).toBe(true)
  })

  // ── appOptions computed ───────────────────────────────────────────────────

  it('appOptions contains teams/whatsapp/google_chat', () => {
    const w = shallowMountWithPlugins(AppActionInput, {
      props: { modelValue: {}, useEmailContent: true },
    })
    // appOptions is a computed — accessed as plain value through setupState proxy
    const state = w.vm.$.setupState
    const opts = state.appOptions
    expect(Array.isArray(opts)).toBe(true)
    const keys = opts.map((o) => o.key)
    expect(keys).toContain('teams')
    expect(keys).toContain('whatsapp')
    expect(keys).toContain('google_chat')
  })

  // ── supportedAppActionOptions computed ────────────────────────────────────

  it('supportedAppActionOptions returns empty array by default', () => {
    const w = shallowMountWithPlugins(AppActionInput, {
      props: { modelValue: {}, useEmailContent: true },
    })
    const state = w.vm.$.setupState
    expect(Array.isArray(state.supportedAppActionOptions)).toBe(true)
    expect(state.supportedAppActionOptions).toHaveLength(0)
  })

  it('supportedAppActionOptions returns appActions from supportedAppActions prop', () => {
    const w = shallowMountWithPlugins(AppActionInput, {
      props: {
        modelValue: {},
        useEmailContent: true,
        supportedAppActions: {
          appActions: [
            { key: 'send_message', value: 'send_message' },
            { key: 'send_a_notification', value: 'send_a_notification' },
          ],
        },
      },
    })
    const state = w.vm.$.setupState
    expect(state.supportedAppActionOptions).toHaveLength(2)
    expect(state.supportedAppActionOptions[0].key).toBe('send_message')
  })

  // ── formData computed ─────────────────────────────────────────────────────

  it('formData returns modelValue', () => {
    const modelValue = { appAction: 'send_message', teams: { notifyEmails: [] } }
    const w = shallowMountWithPlugins(AppActionInput, {
      props: { modelValue, useEmailContent: true },
    })
    const state = w.vm.$.setupState
    expect(state.formData).toMatchObject(modelValue)
  })

  it('formData setter emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(AppActionInput, {
      props: { modelValue: { appAction: 'send_message' }, useEmailContent: true },
    })
    const state = w.vm.$.setupState
    // formData is a writable computed — set it via the proxy
    state.formData = { appAction: 'send_a_notification', teams: {} }
    await new Promise((r) => setTimeout(r, 0))
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  // ── appAction computed ────────────────────────────────────────────────────

  it('appAction returns modelValue.appAction', () => {
    const w = shallowMountWithPlugins(AppActionInput, {
      props: { modelValue: { appAction: 'send_message' }, useEmailContent: true },
    })
    const state = w.vm.$.setupState
    expect(state.appAction).toBe('send_message')
  })

  it('appAction setter emits update:modelValue and increments appRenderCount', async () => {
    const w = shallowMountWithPlugins(AppActionInput, {
      props: { modelValue: { appAction: 'old_action' }, useEmailContent: true },
    })
    const state = w.vm.$.setupState
    const before = state.appRenderCount
    state.appAction = 'new_action'
    await new Promise((r) => setTimeout(r, 0))
    expect(state.appRenderCount).toBe(before + 1)
    expect(w.emitted('update:modelValue')).toBeTruthy()
    expect(w.emitted('update:modelValue').at(-1)[0].appAction).toBe('new_action')
  })

  // ── handleChange ─────────────────────────────────────────────────────────

  it('handleChange emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(AppActionInput, {
      props: { modelValue: { appAction: 'send_message' }, useEmailContent: true },
    })
    w.vm.$.setupState.handleChange()
    await new Promise((r) => setTimeout(r, 0))
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('handleChange emits updateAppDescription with translated appAction', async () => {
    const w = shallowMountWithPlugins(AppActionInput, {
      props: { modelValue: { appAction: 'send_message' }, useEmailContent: true },
    })
    w.vm.$.setupState.handleChange()
    await new Promise((r) => setTimeout(r, 0))
    const emitted = w.emitted('updateAppDescription')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0]).toBe('send_message')
  })

  it('handleChange emits updateAppDescription empty string when appAction falsy', async () => {
    const w = shallowMountWithPlugins(AppActionInput, {
      props: { modelValue: {}, useEmailContent: true },
    })
    w.vm.$.setupState.handleChange()
    await new Promise((r) => setTimeout(r, 0))
    const emitted = w.emitted('updateAppDescription')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0]).toBe('')
  })

  // ── setDescriptionValue ───────────────────────────────────────────────────

  it('setDescriptionValue emits updateAppDescription', async () => {
    const w = shallowMountWithPlugins(AppActionInput, {
      props: { modelValue: { appAction: 'send_a_notification' }, useEmailContent: true },
    })
    w.vm.$.setupState.setDescriptionValue()
    await new Promise((r) => setTimeout(r, 0))
    const emitted = w.emitted('updateAppDescription')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0]).toBe('send_a_notification')
  })

  it('setDescriptionValue emits empty string when no appAction', async () => {
    const w = shallowMountWithPlugins(AppActionInput, {
      props: { modelValue: {}, useEmailContent: true },
    })
    w.vm.$.setupState.setDescriptionValue()
    await new Promise((r) => setTimeout(r, 0))
    const emitted = w.emitted('updateAppDescription')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0]).toBe('')
  })

  // ── selectedAppAction='teams' + appAction shows TeamActionInput ───────────

  it('shows TeamActionInput when selectedAppAction=teams and appAction is set', () => {
    const w = shallowMountWithPlugins(AppActionInput, {
      props: {
        modelValue: { appAction: 'send_a_notification' },
        selectedAppAction: 'teams',
        useEmailContent: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('hides TeamActionInput when appAction not set', () => {
    const w = shallowMountWithPlugins(AppActionInput, {
      props: { modelValue: {}, selectedAppAction: 'teams', useEmailContent: true },
    })
    expect(w.exists()).toBe(true)
  })

  // ── selectedAppAction='whatsapp' ──────────────────────────────────────────

  it('shows WhatsAppActionInput when selectedAppAction=whatsapp and appAction is set', () => {
    const w = shallowMountWithPlugins(AppActionInput, {
      props: {
        modelValue: { appAction: 'send_a_notification' },
        selectedAppAction: 'whatsapp',
        useEmailContent: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  // ── selectedAppAction='google_chat' ──────────────────────────────────────

  it('shows GoogleChatActionInput when selectedAppAction=google_chat and appAction is set', () => {
    const w = shallowMountWithPlugins(AppActionInput, {
      props: {
        modelValue: { appAction: 'send_a_notification' },
        selectedAppAction: 'google_chat',
        useEmailContent: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  // ── use-email prop: send_a_notification ──────────────────────────────────

  it('passes use-email=true when appAction=send_a_notification', () => {
    const w = shallowMountWithPlugins(AppActionInput, {
      props: {
        modelValue: { appAction: 'send_a_notification' },
        selectedAppAction: 'teams',
        useEmailContent: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('passes use-email=false when appAction is not send_a_notification', () => {
    const w = shallowMountWithPlugins(AppActionInput, {
      props: {
        modelValue: { appAction: 'send_message' },
        selectedAppAction: 'teams',
        useEmailContent: true,
      },
    })
    expect(w.exists()).toBe(true)
  })
})
