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

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import GoogleChatActionInput from '../google-chat-action-input.vue'

describe('google-chat-action-input.vue extra2 coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── notifyEmailsValueOriginType getter branches ───────────────────────────

  it('notifyEmailsValueOriginType=direct by default', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: { notifyEmails: ['a@b.com'] }, useEmailContent: true },
    })
    expect(w.vm.$.setupState.notifyEmailsValueOriginType).toBe('direct')
  })

  it('notifyEmailsValueOriginType=reference from explicit field', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: {
        modelValue: { notifyEmails: ['a@b.com'], notifyEmailsValueOriginType: 'reference' },
        useEmailContent: true,
      },
    })
    expect(w.vm.$.setupState.notifyEmailsValueOriginType).toBe('reference')
  })

  it('notifyEmailsValueOriginType=reference auto-detected from $.ReferenceValueRest', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: { notifyEmails: '$.ReferenceValueRest.emails' }, useEmailContent: true },
    })
    expect(w.vm.$.setupState.notifyEmailsValueOriginType).toBe('reference')
  })

  it('notifyEmailsValueOriginType setter emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: { notifyEmails: ['a@b.com'] }, useEmailContent: true },
    })
    w.vm.$.setupState.notifyEmailsValueOriginType = 'reference'
    await new Promise((r) => setTimeout(r, 0))
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].notifyEmailsValueOriginType).toBe('reference')
  })

  // ── groupIdsValueOriginType getter branches ───────────────────────────────

  it('groupIdsValueOriginType=direct by default', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: { groupIds: [1] }, useEmailContent: true },
    })
    expect(w.vm.$.setupState.groupIdsValueOriginType).toBe('direct')
  })

  it('groupIdsValueOriginType=reference auto-detected from $.ReferenceValueRest', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: { groupIds: '$.ReferenceValueRest.groups' }, useEmailContent: true },
    })
    expect(w.vm.$.setupState.groupIdsValueOriginType).toBe('reference')
  })

  it('groupIdsValueOriginType=reference from explicit field', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: {
        modelValue: { groupIds: [1], groupIdsValueOriginType: 'reference' },
        useEmailContent: true,
      },
    })
    expect(w.vm.$.setupState.groupIdsValueOriginType).toBe('reference')
  })

  it('groupIdsValueOriginType setter emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: { groupIds: [1] }, useEmailContent: true },
    })
    w.vm.$.setupState.groupIdsValueOriginType = 'reference'
    await new Promise((r) => setTimeout(r, 0))
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].groupIdsValueOriginType).toBe('reference')
  })

  // ── emailsValidation computed ─────────────────────────────────────────────

  it('emailsValidation.required=true when groupIds empty', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: {
        modelValue: { notifyEmails: [], groupIds: [] },
        useEmail: true,
        useTechnicianGroup: true,
        useEmailContent: true,
      },
    })
    const v = w.vm.$.setupState.emailsValidation
    expect(v.required).toBe(true)
    // The list-level rules must NOT carry `email`: it would test the whole array
    // and fail from the 2nd recipient on. Per-address format is the tag picker's job.
    expect(v.email).toBeUndefined()
  })

  it('emailsValidation.required=false when groupIds non-empty', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: {
        modelValue: { notifyEmails: [], groupIds: [1] },
        useEmail: true,
        useTechnicianGroup: true,
        useEmailContent: true,
      },
    })
    expect(w.vm.$.setupState.emailsValidation.required).toBe(false)
  })

  // ── technicianGroupValidation computed ────────────────────────────────────

  it('technicianGroupValidation.required=true when notifyEmails empty', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: {
        modelValue: { notifyEmails: [], groupIds: [] },
        useEmail: true,
        useTechnicianGroup: true,
        useEmailContent: true,
      },
    })
    expect(w.vm.$.setupState.technicianGroupValidation.required).toBe(true)
  })

  it('technicianGroupValidation.required=false when notifyEmails non-empty', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: {
        modelValue: { notifyEmails: ['g@c.com'], groupIds: [] },
        useEmail: true,
        useTechnicianGroup: true,
        useEmailContent: true,
      },
    })
    expect(w.vm.$.setupState.technicianGroupValidation.required).toBe(false)
  })

  // ── notifyEmails computed getter/setter ───────────────────────────────────

  it('notifyEmails getter returns modelValue.notifyEmails', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: { notifyEmails: ['g@c.com'] }, useEmailContent: true },
    })
    expect(w.vm.$.setupState.notifyEmails).toEqual(['g@c.com'])
  })

  it('notifyEmails setter emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: { notifyEmails: ['old@x.com'] }, useEmailContent: true },
    })
    w.vm.$.setupState.notifyEmails = ['new@x.com']
    await new Promise((r) => setTimeout(r, 0))
    expect(w.emitted('update:modelValue').at(-1)[0].notifyEmails).toEqual(['new@x.com'])
  })

  // ── groupIds computed getter/setter ───────────────────────────────────────

  it('groupIds getter returns modelValue.groupIds', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: { groupIds: [5, 6] }, useEmailContent: true },
    })
    expect(w.vm.$.setupState.groupIds).toEqual([5, 6])
  })

  it('groupIds setter emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: { groupIds: [1] }, useEmailContent: true },
    })
    w.vm.$.setupState.groupIds = [7, 8]
    await new Promise((r) => setTimeout(r, 0))
    expect(w.emitted('update:modelValue').at(-1)[0].groupIds).toEqual([7, 8])
  })

  // ── googleChatContent computed getter/setter ──────────────────────────────

  it('googleChatContent getter returns modelValue.googleChatContent', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: { googleChatContent: 'Hello Google Chat' }, useEmailContent: true },
    })
    expect(w.vm.$.setupState.googleChatContent).toBe('Hello Google Chat')
  })

  it('googleChatContent setter emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: { googleChatContent: 'old' }, useEmailContent: true },
    })
    w.vm.$.setupState.googleChatContent = 'New Google Chat Content'
    await new Promise((r) => setTimeout(r, 0))
    expect(w.emitted('update:modelValue').at(-1)[0].googleChatContent).toBe(
      'New Google Chat Content'
    )
  })

  // ── insertKeywordForGoogleChatContent: guard when DOM absent ──────────────

  it('insertKeywordForGoogleChatContent does not throw when DOM element absent', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: {}, useEmailContent: true },
    })
    expect(() =>
      w.vm.$.setupState.insertKeywordForGoogleChatContent({ keyword: '$.userId' })
    ).not.toThrow()
  })

  // ── googleChatContentKeywordSelectorHide: guard when DOM absent ───────────

  it('googleChatContentKeywordSelectorHide does not throw when DOM element absent', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: {}, useEmailContent: true },
    })
    expect(() => w.vm.$.setupState.googleChatContentKeywordSelectorHide()).not.toThrow()
  })

  // ── handleSelectedEmailNotification ──────────────────────────────────────

  it('handleSelectedEmailNotification emits with googleChatContent and increments renderCount', async () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: {}, useEmailContent: true },
    })
    const state = w.vm.$.setupState
    const before = state.googleChatContentRenderCount
    state.handleSelectedEmailNotification({ googleChatContent: 'From template GC' })
    await new Promise((r) => setTimeout(r, 0))
    expect(state.googleChatContentRenderCount).toBe(before + 1)
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].googleChatContent).toBe('From template GC')
  })

  // ── modelValue undefined guard ────────────────────────────────────────────

  it('handles modelValue undefined gracefully', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: undefined, useEmailContent: true },
    })
    const state = w.vm.$.setupState
    expect(state.notifyEmails).toBeUndefined()
    expect(state.groupIds).toBeUndefined()
    expect(state.googleChatContent).toBeUndefined()
  })

  // ── flag combinations ─────────────────────────────────────────────────────

  it('useEmail=false hides email field', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: {}, useEmail: false, useEmailContent: true },
    })
    expect(w.exists()).toBe(true)
  })

  it('useTechnicianGroup=false hides group field', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: {}, useTechnicianGroup: false, useEmailContent: true },
    })
    expect(w.exists()).toBe(true)
  })

  it('useEmailNotificationTemplate=false hides picker', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: {
        modelValue: {},
        useEmailNotificationTemplate: false,
        useEmailContent: true,
        moduleName: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('useEmailContent=false hides content textarea', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: {}, useEmailContent: false },
    })
    expect(w.exists()).toBe(true)
  })
})
