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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'test-guid') }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import WhatsappActionInput from '../whatsapp-action-input.vue'

const baseProps = (overrides = {}) => ({
  modelValue: {},
  useEmailContent: true,
  ...overrides,
})

describe('whatsapp-action-input.vue (deep)', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- notifyNumbersValueOriginType computed ---

  it('notifyNumbersValueOriginType returns explicit value when present', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps({ modelValue: { notifyNumbersValueOriginType: 'reference' } }),
    })
    expect(w.vm.$.setupState.notifyNumbersValueOriginType).toBe('reference')
  })

  it('notifyNumbersValueOriginType detects reference from ReferenceValueRest string', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps({ modelValue: { notifyNumbers: '$.ReferenceValueRest.field' } }),
    })
    expect(w.vm.$.setupState.notifyNumbersValueOriginType).toBe('reference')
  })

  it('notifyNumbersValueOriginType defaults to direct', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps({ modelValue: {} }),
    })
    expect(w.vm.$.setupState.notifyNumbersValueOriginType).toBe('direct')
  })

  it('notifyNumbersValueOriginType setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps({ modelValue: { notifyNumbers: ['1234'] } }),
    })
    w.vm.$.setupState.notifyNumbersValueOriginType = 'reference'
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0]).toMatchObject({
      notifyNumbersValueOriginType: 'reference',
    })
  })

  // --- groupIdsValueOriginType computed ---

  it('groupIdsValueOriginType returns explicit value when present', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps({ modelValue: { groupIdsValueOriginType: 'reference' } }),
    })
    expect(w.vm.$.setupState.groupIdsValueOriginType).toBe('reference')
  })

  it('groupIdsValueOriginType detects reference from ReferenceValueRest string', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps({ modelValue: { groupIds: '$.ReferenceValueRest.group' } }),
    })
    expect(w.vm.$.setupState.groupIdsValueOriginType).toBe('reference')
  })

  it('groupIdsValueOriginType defaults to direct', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps({ modelValue: {} }),
    })
    expect(w.vm.$.setupState.groupIdsValueOriginType).toBe('direct')
  })

  it('groupIdsValueOriginType setter emits update', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps({ modelValue: {} }),
    })
    w.vm.$.setupState.groupIdsValueOriginType = 'reference'
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ groupIdsValueOriginType: 'reference' })
  })

  // --- contactNumberValidation ---

  it('contactNumberValidation required=true when groupIds empty', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps({ modelValue: { groupIds: [] } }),
    })
    expect(w.vm.$.setupState.contactNumberValidation.required).toBe(true)
  })

  it('contactNumberValidation required=false when groupIds has items', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps({ modelValue: { groupIds: [1] } }),
    })
    expect(w.vm.$.setupState.contactNumberValidation.required).toBe(false)
  })

  // --- technicianGroupValidation ---

  it('technicianGroupValidation required=true when notifyNumbers empty', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps({ modelValue: { notifyNumbers: [] } }),
    })
    expect(w.vm.$.setupState.technicianGroupValidation.required).toBe(true)
  })

  it('technicianGroupValidation required=false when notifyNumbers has items', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps({ modelValue: { notifyNumbers: ['+1234'] } }),
    })
    expect(w.vm.$.setupState.technicianGroupValidation.required).toBe(false)
  })

  // --- notifyNumbers computed ---

  it('notifyNumbers getter reads from modelValue', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps({ modelValue: { notifyNumbers: ['+999'] } }),
    })
    expect(w.vm.$.setupState.notifyNumbers).toEqual(['+999'])
  })

  it('notifyNumbers setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps({ modelValue: {} }),
    })
    w.vm.$.setupState.notifyNumbers = ['+111']
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ notifyNumbers: ['+111'] })
  })

  // --- groupIds computed ---

  it('groupIds getter reads from modelValue', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps({ modelValue: { groupIds: [5] } }),
    })
    expect(w.vm.$.setupState.groupIds).toEqual([5])
  })

  it('groupIds setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps({ modelValue: {} }),
    })
    w.vm.$.setupState.groupIds = [10]
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ groupIds: [10] })
  })

  // --- whatsAppContent computed ---

  it('whatsAppContent getter reads from modelValue', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps({ modelValue: { whatsAppContent: 'Hello {{name}}' } }),
    })
    expect(w.vm.$.setupState.whatsAppContent).toBe('Hello {{name}}')
  })

  it('whatsAppContent setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps({ modelValue: {} }),
    })
    w.vm.$.setupState.whatsAppContent = 'New content'
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ whatsAppContent: 'New content' })
  })

  // --- insertKeywordForWhatsAppContent ---

  it('insertKeywordForWhatsAppContent does nothing when no textarea', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps({ modelValue: { whatsAppContent: 'abc' } }),
    })
    // no DOM textarea present in shallow mount — should not throw
    expect(() => w.vm.$.setupState.insertKeywordForWhatsAppContent({ keyword: 'KW' })).not.toThrow()
  })

  it('insertKeywordForWhatsAppContent inserts keyword at cursor position', async () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps({ modelValue: { whatsAppContent: 'hello world' } }),
    })
    // Mock DOM
    const textarea = document.createElement('textarea')
    textarea.value = 'hello world'
    textarea.selectionStart = 5
    const container = document.createElement('div')
    container.id = 'whatsappcontentinput'
    container.appendChild(textarea)
    document.body.appendChild(container)

    w.vm.$.setupState.insertKeywordForWhatsAppContent({ keyword: 'KW' })
    await nextTick()

    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    document.body.removeChild(container)
  })

  // --- whatsAppContentKeywordSelectorHide ---

  it('whatsAppContentKeywordSelectorHide does nothing when no textarea', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps(),
    })
    expect(() => w.vm.$.setupState.whatsAppContentKeywordSelectorHide()).not.toThrow()
  })

  it('whatsAppContentKeywordSelectorHide focuses textarea when present', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps(),
    })
    const textarea = document.createElement('textarea')
    const focused = vi.fn()
    textarea.focus = focused
    const container = document.createElement('div')
    container.id = 'whatsappcontentinput'
    container.appendChild(textarea)
    document.body.appendChild(container)

    w.vm.$.setupState.whatsAppContentKeywordSelectorHide()
    expect(focused).toHaveBeenCalled()
    document.body.removeChild(container)
  })

  // --- handleSelectedEmailNotification ---

  it('handleSelectedEmailNotification emits content and template name, and increments renderCount', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps({
        modelValue: { whatsAppContent: 'old', whatsAppTemplateName: 'old_template' },
      }),
    })
    const before = w.vm.$.setupState.whatsAppContentRenderCount
    w.vm.$.setupState.handleSelectedEmailNotification({
      whatsAppContent: 'new content',
      whatsAppTemplateName: 'new_template',
    })
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({
      whatsAppContent: 'new content',
      whatsAppTemplateName: 'new_template',
    })
    expect(w.vm.$.setupState.whatsAppContentRenderCount).toBe(before + 1)
  })

  it('handleSelectedEmailNotification clears a stale template name when the picked template has none', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps({
        modelValue: { whatsAppContent: 'old', whatsAppTemplateName: 'old_template' },
      }),
    })
    w.vm.$.setupState.handleSelectedEmailNotification({ whatsAppContent: 'new content' })
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0].whatsAppTemplateName).toBe('')
  })

  // --- null modelValue guards ---

  it('handles null modelValue gracefully for notifyNumbers', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps({ modelValue: null }),
    })
    expect(w.vm.$.setupState.notifyNumbers).toBeUndefined()
  })

  it('handles null modelValue gracefully for groupIds', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps({ modelValue: null }),
    })
    expect(w.vm.$.setupState.groupIds).toBeUndefined()
  })

  it('handles null modelValue for whatsAppContent', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: baseProps({ modelValue: null }),
    })
    expect(w.vm.$.setupState.whatsAppContent).toBeUndefined()
  })
})
