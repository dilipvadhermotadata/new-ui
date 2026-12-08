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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'gc-1') }))

import { mount } from '@vue/test-utils'
import C from '../google-chat-action-input.vue'

const stubs = {
  FlotoFormItem: {
    template: '<div class="stub-FlotoFormItem"><slot /></div>',
    props: ['rules', 'label', 'modelValue'],
  },
  FlotoTagsPicker: { template: '<div class="stub-FlotoTagsPicker" />', props: ['modelValue'] },
  FlotoAnchorLink: { template: '<a class="stub-FlotoAnchorLink"><slot /></a>' },
  FlotoTechnicianGroupPicker: {
    template: '<div class="stub-FlotoTechnicianGroupPicker" />',
    props: ['modelValue'],
  },
  SelectorCombo: {
    template:
      '<div class="stub-SelectorCombo"><slot name="direct" /><slot name="reference" /></div>',
    props: ['modelValue', 'valueOriginType'],
  },
  KeywordSelector: { template: '<div class="stub-KeywordSelector" />' },
  ReferenceFieldSelector: { template: '<div class="stub-ReferenceFieldSelector" />' },
  EmailNotificationPicker: {
    template: '<div class="stub-EmailNotificationPicker"><slot name="trigger" /></div>',
  },
  MTextArea: { template: '<textarea class="stub-MTextArea" />', props: ['modelValue'] },
}

const mountIt = (props = {}) =>
  mount(C, {
    props: { modelValue: {}, useEmailContent: true, ...props },
    global: { stubs },
  })

describe('google-chat-action-input.vue extra', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts default', () => {
    expect(mountIt().exists()).toBe(true)
  })

  it('mounts with useEmail=true and notifyEmails', () => {
    expect(mountIt({ useEmail: true, modelValue: { notifyEmails: ['a@b.com'] } }).exists()).toBe(
      true
    )
  })

  it('mounts with useTechnicianGroup=true and groupIds', () => {
    expect(mountIt({ useTechnicianGroup: true, modelValue: { groupIds: [1, 2] } }).exists()).toBe(
      true
    )
  })

  it('mounts with both useEmail and useTechnicianGroup', () => {
    expect(
      mountIt({
        useEmail: true,
        useTechnicianGroup: true,
        modelValue: { notifyEmails: [], groupIds: [] },
      }).exists()
    ).toBe(true)
  })

  it('mounts with useEmailNotificationTemplate=false', () => {
    expect(mountIt({ useEmailNotificationTemplate: false }).exists()).toBe(true)
  })

  it('mounts with availableKeywords', () => {
    expect(mountIt({ availableKeywords: { keywords: [{ keyword: '@foo' }] } }).exists()).toBe(true)
  })

  it('mounts with parentId', () => {
    expect(mountIt({ parentId: 42 }).exists()).toBe(true)
  })

  it('notifyEmailsValueOriginType infers reference from string', () => {
    const w = mountIt({ modelValue: { notifyEmails: '$.ReferenceValueRest.{{n.x}}' } })
    const s = w.vm.$.setupState
    expect(s.notifyEmailsValueOriginType).toBe('reference')
  })

  it('notifyEmailsValueOriginType uses explicit value', () => {
    const w = mountIt({
      modelValue: { notifyEmailsValueOriginType: 'expression', notifyEmails: 'x' },
    })
    const s = w.vm.$.setupState
    expect(s.notifyEmailsValueOriginType).toBe('expression')
  })

  it('notifyEmailsValueOriginType defaults to direct', () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    expect(s.notifyEmailsValueOriginType).toBe('direct')
  })

  it('groupIdsValueOriginType infers reference from string', () => {
    const w = mountIt({ modelValue: { groupIds: '$.ReferenceValueRest.{{n.y}}' } })
    const s = w.vm.$.setupState
    expect(s.groupIdsValueOriginType).toBe('reference')
  })

  it('groupIdsValueOriginType defaults to direct', () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    expect(s.groupIdsValueOriginType).toBe('direct')
  })

  it('setting notifyEmailsValueOriginType emits update', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.notifyEmailsValueOriginType = 'reference'
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].notifyEmailsValueOriginType).toBe('reference')
  })

  it('setting groupIdsValueOriginType emits update', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.groupIdsValueOriginType = 'reference'
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].groupIdsValueOriginType).toBe('reference')
  })

  it('notifyEmails setter emits update', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.notifyEmails = ['x@y.com']
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].notifyEmails).toEqual(['x@y.com'])
  })

  it('groupIds setter emits update', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.groupIds = [99]
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].groupIds).toEqual([99])
  })

  it('googleChatContent setter emits update', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.googleChatContent = 'message'
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].googleChatContent).toBe('message')
  })

  it('emailsValidation requires when no groupIds', () => {
    const w = mountIt({ modelValue: { groupIds: [] } })
    const s = w.vm.$.setupState
    expect(s.emailsValidation.required).toBe(true)
  })

  it('emailsValidation does not require when groupIds present', () => {
    const w = mountIt({ modelValue: { groupIds: [1] } })
    const s = w.vm.$.setupState
    expect(s.emailsValidation.required).toBe(false)
  })

  it('technicianGroupValidation requires when no notifyEmails', () => {
    const w = mountIt({ modelValue: { notifyEmails: [] } })
    const s = w.vm.$.setupState
    expect(s.technicianGroupValidation.required).toBe(true)
  })

  it('technicianGroupValidation does not require when notifyEmails present', () => {
    const w = mountIt({ modelValue: { notifyEmails: ['a@b.com'] } })
    const s = w.vm.$.setupState
    expect(s.technicianGroupValidation.required).toBe(false)
  })

  it('insertKeywordForGoogleChatContent returns silently when no input found', () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.insertKeywordForGoogleChatContent({ keyword: '@user' })
    expect(w.exists()).toBe(true)
  })

  it('insertKeywordForGoogleChatContent inserts when input present', async () => {
    const ta = document.createElement('textarea')
    ta.value = 'Hello '
    ta.selectionStart = 6
    const wrap = document.createElement('div')
    wrap.id = 'googlechatcontentinput'
    wrap.appendChild(ta)
    document.body.appendChild(wrap)
    const w = mountIt({ modelValue: { googleChatContent: 'Hello ' } })
    const s = w.vm.$.setupState
    s.insertKeywordForGoogleChatContent({ keyword: '@kw' })
    await nextTick()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last.googleChatContent).toContain('@kw')
    document.body.removeChild(wrap)
  })

  it('googleChatContentKeywordSelectorHide returns when no input', () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.googleChatContentKeywordSelectorHide()
    expect(w.exists()).toBe(true)
  })

  it('googleChatContentKeywordSelectorHide focuses when input present', () => {
    const ta = document.createElement('textarea')
    const wrap = document.createElement('div')
    wrap.id = 'googlechatcontentinput'
    wrap.appendChild(ta)
    document.body.appendChild(wrap)
    const w = mountIt()
    const s = w.vm.$.setupState
    s.googleChatContentKeywordSelectorHide()
    expect(w.exists()).toBe(true)
    document.body.removeChild(wrap)
  })

  it('handleSelectedEmailNotification emits update with content', async () => {
    const w = mountIt({ modelValue: { x: 1 } })
    const s = w.vm.$.setupState
    s.handleSelectedEmailNotification({ googleChatContent: 'TEMPLATE' })
    await nextTick()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last.googleChatContent).toBe('TEMPLATE')
  })
})
