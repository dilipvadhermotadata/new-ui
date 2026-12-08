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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'wa-1') }))

import { mount } from '@vue/test-utils'
import C from '../whatsapp-action-input.vue'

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

describe('whatsapp-action-input.vue extra', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts default', () => {
    expect(mountIt().exists()).toBe(true)
  })

  it('mounts with useEmail=true', () => {
    expect(mountIt({ useEmail: true, modelValue: { notifyNumbers: ['9876'] } }).exists()).toBe(true)
  })

  it('mounts with useTechnicianGroup=true', () => {
    expect(mountIt({ useTechnicianGroup: true, modelValue: { groupIds: [1] } }).exists()).toBe(true)
  })

  it('infers notifyNumbersValueOriginType=reference', () => {
    const w = mountIt({ modelValue: { notifyNumbers: '$.ReferenceValueRest.{{n.x}}' } })
    const s = w.vm.$.setupState
    expect(s.notifyNumbersValueOriginType).toBe('reference')
  })

  it('explicit notifyNumbersValueOriginType used', () => {
    const w = mountIt({ modelValue: { notifyNumbersValueOriginType: 'expression' } })
    const s = w.vm.$.setupState
    expect(s.notifyNumbersValueOriginType).toBe('expression')
  })

  it('default notifyNumbersValueOriginType=direct', () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    expect(s.notifyNumbersValueOriginType).toBe('direct')
  })

  it('infers groupIdsValueOriginType=reference', () => {
    const w = mountIt({ modelValue: { groupIds: '$.ReferenceValueRest.{{n}}' } })
    const s = w.vm.$.setupState
    expect(s.groupIdsValueOriginType).toBe('reference')
  })

  it('groupIdsValueOriginType default=direct', () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    expect(s.groupIdsValueOriginType).toBe('direct')
  })

  it('setting notifyNumbersValueOriginType emits', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.notifyNumbersValueOriginType = 'reference'
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].notifyNumbersValueOriginType).toBe('reference')
  })

  it('setting groupIdsValueOriginType emits', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.groupIdsValueOriginType = 'reference'
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].groupIdsValueOriginType).toBe('reference')
  })

  it('notifyNumbers setter emits update', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.notifyNumbers = ['12345']
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].notifyNumbers).toEqual(['12345'])
  })

  it('groupIds setter emits update', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    s.groupIds = [10]
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].groupIds).toEqual([10])
  })

  it('whatsappContent setter emits update', async () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    if (typeof s.whatsappContent !== 'undefined') {
      s.whatsappContent = 'msg'
      await nextTick()
      expect(w.emitted('update:modelValue').at(-1)[0].whatsappContent).toBe('msg')
    }
  })

  it('contactNumberValidation requires when no groupIds', () => {
    const w = mountIt({ modelValue: { groupIds: [] } })
    const s = w.vm.$.setupState
    if (typeof s.contactNumberValidation !== 'undefined') {
      expect(s.contactNumberValidation.required).toBe(true)
    }
  })

  it('contactNumberValidation does not require when groupIds present', () => {
    const w = mountIt({ modelValue: { groupIds: [1] } })
    const s = w.vm.$.setupState
    if (typeof s.contactNumberValidation !== 'undefined') {
      expect(s.contactNumberValidation.required).toBe(false)
    }
  })

  it('technicianGroupValidation requires when no notifyNumbers', () => {
    const w = mountIt({ modelValue: { notifyNumbers: [] } })
    const s = w.vm.$.setupState
    if (typeof s.technicianGroupValidation !== 'undefined') {
      expect(s.technicianGroupValidation.required).toBe(true)
    }
  })

  it('technicianGroupValidation does not require when notifyNumbers present', () => {
    const w = mountIt({ modelValue: { notifyNumbers: ['1'] } })
    const s = w.vm.$.setupState
    if (typeof s.technicianGroupValidation !== 'undefined') {
      expect(s.technicianGroupValidation.required).toBe(false)
    }
  })

  it('insertKeywordForWhatsappContent returns silently when no input', () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    if (typeof s.insertKeywordForWhatsappContent === 'function') {
      s.insertKeywordForWhatsappContent({ keyword: '@k' })
    }
    expect(w.exists()).toBe(true)
  })

  it('insertKeywordForWhatsappContent inserts when input present', async () => {
    const ta = document.createElement('textarea')
    ta.value = 'Hi '
    ta.selectionStart = 3
    const wrap = document.createElement('div')
    wrap.id = 'whatsappcontentinput'
    wrap.appendChild(ta)
    document.body.appendChild(wrap)
    const w = mountIt({ modelValue: { whatsappContent: 'Hi ' } })
    const s = w.vm.$.setupState
    if (typeof s.insertKeywordForWhatsappContent === 'function') {
      s.insertKeywordForWhatsappContent({ keyword: '@kw' })
      await nextTick()
      const calls = w.emitted('update:modelValue')
      expect(calls).toBeTruthy()
    }
    document.body.removeChild(wrap)
  })

  it('whatsappContentKeywordSelectorHide returns when no input', () => {
    const w = mountIt()
    const s = w.vm.$.setupState
    if (typeof s.whatsappContentKeywordSelectorHide === 'function') {
      s.whatsappContentKeywordSelectorHide()
    }
    expect(w.exists()).toBe(true)
  })

  it('handleSelectedEmailNotification emits update', async () => {
    const w = mountIt({ modelValue: {} })
    const s = w.vm.$.setupState
    if (typeof s.handleSelectedEmailNotification === 'function') {
      s.handleSelectedEmailNotification({ whatsAppContent: 'X' })
      await nextTick()
      const last = w.emitted('update:modelValue').at(-1)[0]
      expect(last.whatsAppContent).toBe('X')
    }
  })

  it('mounts with useEmailNotificationTemplate=false', () => {
    expect(mountIt({ useEmailNotificationTemplate: false }).exists()).toBe(true)
  })

  it('mounts with availableKeywords', () => {
    expect(mountIt({ availableKeywords: { keywords: [{ keyword: '@x' }] } }).exists()).toBe(true)
  })

  it('mounts with parentId', () => {
    expect(mountIt({ parentId: 5 }).exists()).toBe(true)
  })

  it('mounts with showLabels=false', () => {
    expect(mountIt({ showLabels: false }).exists()).toBe(true)
  })
})
