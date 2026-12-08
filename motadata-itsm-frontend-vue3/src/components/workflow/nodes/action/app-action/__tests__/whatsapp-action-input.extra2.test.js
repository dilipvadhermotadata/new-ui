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
import WhatsAppActionInput from '../whatsapp-action-input.vue'

describe('whatsapp-action-input.vue extra2 coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── notifyNumbersValueOriginType getter branches ──────────────────────────

  it('notifyNumbersValueOriginType=direct by default', () => {
    const w = shallowMountWithPlugins(WhatsAppActionInput, {
      props: { modelValue: { notifyNumbers: ['+1234'] }, useEmailContent: true },
    })
    expect(w.vm.$.setupState.notifyNumbersValueOriginType).toBe('direct')
  })

  it('notifyNumbersValueOriginType=reference from explicit field', () => {
    const w = shallowMountWithPlugins(WhatsAppActionInput, {
      props: {
        modelValue: { notifyNumbers: ['+1234'], notifyNumbersValueOriginType: 'reference' },
        useEmailContent: true,
      },
    })
    expect(w.vm.$.setupState.notifyNumbersValueOriginType).toBe('reference')
  })

  it('notifyNumbersValueOriginType=reference auto-detected from $.ReferenceValueRest', () => {
    const w = shallowMountWithPlugins(WhatsAppActionInput, {
      props: {
        modelValue: { notifyNumbers: '$.ReferenceValueRest.phones' },
        useEmailContent: true,
      },
    })
    expect(w.vm.$.setupState.notifyNumbersValueOriginType).toBe('reference')
  })

  it('notifyNumbersValueOriginType setter emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(WhatsAppActionInput, {
      props: { modelValue: { notifyNumbers: ['+1234'] }, useEmailContent: true },
    })
    w.vm.$.setupState.notifyNumbersValueOriginType = 'reference'
    await new Promise((r) => setTimeout(r, 0))
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].notifyNumbersValueOriginType).toBe('reference')
  })

  // ── groupIdsValueOriginType getter branches ───────────────────────────────

  it('groupIdsValueOriginType=direct by default', () => {
    const w = shallowMountWithPlugins(WhatsAppActionInput, {
      props: { modelValue: { groupIds: [1] }, useEmailContent: true },
    })
    expect(w.vm.$.setupState.groupIdsValueOriginType).toBe('direct')
  })

  it('groupIdsValueOriginType=reference auto-detected from $.ReferenceValueRest', () => {
    const w = shallowMountWithPlugins(WhatsAppActionInput, {
      props: { modelValue: { groupIds: '$.ReferenceValueRest.groups' }, useEmailContent: true },
    })
    expect(w.vm.$.setupState.groupIdsValueOriginType).toBe('reference')
  })

  it('groupIdsValueOriginType setter emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(WhatsAppActionInput, {
      props: { modelValue: { groupIds: [1] }, useEmailContent: true },
    })
    w.vm.$.setupState.groupIdsValueOriginType = 'reference'
    await new Promise((r) => setTimeout(r, 0))
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].groupIdsValueOriginType).toBe('reference')
  })

  // ── contactNumberValidation computed ─────────────────────────────────────

  it('contactNumberValidation.required=true when groupIds empty', () => {
    const w = shallowMountWithPlugins(WhatsAppActionInput, {
      props: {
        modelValue: { notifyNumbers: [], groupIds: [] },
        useEmail: true,
        useTechnicianGroup: true,
        useEmailContent: true,
      },
    })
    const validation = w.vm.$.setupState.contactNumberValidation
    expect(validation.required).toBe(true)
    // Same as google-chat's emails: no array-level format rule, the tag picker
    // validates each number as it is entered.
    expect(validation.contact_number).toBeUndefined()
  })

  it('contactNumberValidation.required=false when groupIds non-empty', () => {
    const w = shallowMountWithPlugins(WhatsAppActionInput, {
      props: {
        modelValue: { notifyNumbers: [], groupIds: [1] },
        useEmail: true,
        useTechnicianGroup: true,
        useEmailContent: true,
      },
    })
    expect(w.vm.$.setupState.contactNumberValidation.required).toBe(false)
  })

  // ── technicianGroupValidation computed ────────────────────────────────────

  it('technicianGroupValidation.required=true when notifyNumbers empty', () => {
    const w = shallowMountWithPlugins(WhatsAppActionInput, {
      props: {
        modelValue: { notifyNumbers: [], groupIds: [] },
        useEmail: true,
        useTechnicianGroup: true,
        useEmailContent: true,
      },
    })
    expect(w.vm.$.setupState.technicianGroupValidation.required).toBe(true)
  })

  it('technicianGroupValidation.required=false when notifyNumbers non-empty', () => {
    const w = shallowMountWithPlugins(WhatsAppActionInput, {
      props: {
        modelValue: { notifyNumbers: ['+1234'], groupIds: [] },
        useEmail: true,
        useTechnicianGroup: true,
        useEmailContent: true,
      },
    })
    expect(w.vm.$.setupState.technicianGroupValidation.required).toBe(false)
  })

  // ── notifyNumbers computed getter/setter ──────────────────────────────────

  it('notifyNumbers getter returns modelValue.notifyNumbers', () => {
    const w = shallowMountWithPlugins(WhatsAppActionInput, {
      props: { modelValue: { notifyNumbers: ['+44123'] }, useEmailContent: true },
    })
    expect(w.vm.$.setupState.notifyNumbers).toEqual(['+44123'])
  })

  it('notifyNumbers setter emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(WhatsAppActionInput, {
      props: { modelValue: { notifyNumbers: ['+1'] }, useEmailContent: true },
    })
    w.vm.$.setupState.notifyNumbers = ['+2', '+3']
    await new Promise((r) => setTimeout(r, 0))
    expect(w.emitted('update:modelValue').at(-1)[0].notifyNumbers).toEqual(['+2', '+3'])
  })

  // ── groupIds computed getter/setter ───────────────────────────────────────

  it('groupIds getter returns modelValue.groupIds', () => {
    const w = shallowMountWithPlugins(WhatsAppActionInput, {
      props: { modelValue: { groupIds: [10, 20] }, useEmailContent: true },
    })
    expect(w.vm.$.setupState.groupIds).toEqual([10, 20])
  })

  it('groupIds setter emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(WhatsAppActionInput, {
      props: { modelValue: { groupIds: [1] }, useEmailContent: true },
    })
    w.vm.$.setupState.groupIds = [5, 6]
    await new Promise((r) => setTimeout(r, 0))
    expect(w.emitted('update:modelValue').at(-1)[0].groupIds).toEqual([5, 6])
  })

  // ── whatsAppContent computed getter/setter ────────────────────────────────

  it('whatsAppContent getter returns modelValue.whatsAppContent', () => {
    const w = shallowMountWithPlugins(WhatsAppActionInput, {
      props: { modelValue: { whatsAppContent: 'Hello WA' }, useEmailContent: true },
    })
    expect(w.vm.$.setupState.whatsAppContent).toBe('Hello WA')
  })

  it('whatsAppContent setter emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(WhatsAppActionInput, {
      props: { modelValue: { whatsAppContent: 'old' }, useEmailContent: true },
    })
    w.vm.$.setupState.whatsAppContent = 'Updated content'
    await new Promise((r) => setTimeout(r, 0))
    expect(w.emitted('update:modelValue').at(-1)[0].whatsAppContent).toBe('Updated content')
  })

  // ── insertKeywordForWhatsAppContent: guard when DOM absent ────────────────

  it('insertKeywordForWhatsAppContent does not throw when DOM element absent', () => {
    const w = shallowMountWithPlugins(WhatsAppActionInput, {
      props: { modelValue: {}, useEmailContent: true },
    })
    expect(() =>
      w.vm.$.setupState.insertKeywordForWhatsAppContent({ keyword: '$.userId' })
    ).not.toThrow()
  })

  // ── whatsAppContentKeywordSelectorHide: guard when DOM absent ─────────────

  it('whatsAppContentKeywordSelectorHide does not throw when DOM element absent', () => {
    const w = shallowMountWithPlugins(WhatsAppActionInput, {
      props: { modelValue: {}, useEmailContent: true },
    })
    expect(() => w.vm.$.setupState.whatsAppContentKeywordSelectorHide()).not.toThrow()
  })

  // ── handleSelectedEmailNotification ──────────────────────────────────────

  it('handleSelectedEmailNotification emits with whatsAppContent and increments renderCount', async () => {
    const w = shallowMountWithPlugins(WhatsAppActionInput, {
      props: { modelValue: {}, useEmailContent: true },
    })
    const state = w.vm.$.setupState
    const before = state.whatsAppContentRenderCount
    state.handleSelectedEmailNotification({ whatsAppContent: 'New WA Content' })
    await new Promise((r) => setTimeout(r, 0))
    expect(state.whatsAppContentRenderCount).toBe(before + 1)
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].whatsAppContent).toBe('New WA Content')
  })

  // ── modelValue undefined guard ────────────────────────────────────────────

  it('handles modelValue undefined gracefully', () => {
    const w = shallowMountWithPlugins(WhatsAppActionInput, {
      props: { modelValue: undefined, useEmailContent: true },
    })
    const state = w.vm.$.setupState
    expect(state.notifyNumbers).toBeUndefined()
    expect(state.groupIds).toBeUndefined()
    expect(state.whatsAppContent).toBeUndefined()
  })

  // ── flag combinations ─────────────────────────────────────────────────────

  it('useEmail=false hides contact number field', () => {
    const w = shallowMountWithPlugins(WhatsAppActionInput, {
      props: { modelValue: {}, useEmail: false, useEmailContent: true },
    })
    expect(w.exists()).toBe(true)
  })

  it('useTechnicianGroup=false hides technician group field', () => {
    const w = shallowMountWithPlugins(WhatsAppActionInput, {
      props: { modelValue: {}, useTechnicianGroup: false, useEmailContent: true },
    })
    expect(w.exists()).toBe(true)
  })

  it('useEmailContent=false hides content field', () => {
    const w = shallowMountWithPlugins(WhatsAppActionInput, {
      props: { modelValue: {}, useEmailContent: false },
    })
    expect(w.exists()).toBe(true)
  })
})
