import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/constants', () => ({ default: { REQUEST: 'request', PROBLEM: 'problem' } }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ConversationActionInput from '../conversation-action-input.vue'

const REF = '$.ReferenceValueRest.{{n1.field}}'

function mount(props = {}, attrs = {}) {
  return shallowMountWithPlugins(ConversationActionInput, {
    props: { modelValue: {}, action: {}, ...props },
    attrs,
  })
}

describe('conversation-action-input.vue reference mode', () => {
  beforeEach(() => vi.clearAllMocks())

  it('starts in direct mode for a plain value', () => {
    expect(mount({ modelValue: { conversationDetails: 'hello' } }).vm.$.setupState.originType).toBe(
      'direct'
    )
  })

  it('starts in reference mode when conversationDetails is a $. reference', () => {
    expect(mount({ modelValue: { conversationDetails: REF } }).vm.$.setupState.originType).toBe(
      'reference'
    )
  })

  it('onOriginTypeChange switches type and clears value + attachments + flag', () => {
    const w = mount({ modelValue: { conversationDetails: 'x', foo: 1 } })
    w.vm.$.setupState.onOriginTypeChange('reference')
    expect(w.vm.$.setupState.originType).toBe('reference')
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('referenceValue getter reads conversationDetails', () => {
    expect(mount({ modelValue: { conversationDetails: REF } }).vm.$.setupState.referenceValue).toBe(
      REF
    )
  })

  it('referenceValue setter bundles pending attachment + first-response refs then resets them', () => {
    const w = mount({ modelValue: { conversationDetails: '' } })
    const s = w.vm.$.setupState
    s.pendingAttachmentRef = 'ATT_REF'
    s.pendingFirstResponseRef = 'FLAG_REF'
    s.referenceValue = REF
    expect(w.emitted('update:modelValue').at(-1)).toEqual([
      {
        conversationDetails: REF,
        conversationFileAttachments: 'ATT_REF',
        conversationConsiderAsFirstResponse: 'FLAG_REF',
      },
    ])
    expect(s.pendingAttachmentRef).toBe(null)
    expect(s.pendingFirstResponseRef).toBe(null)
  })

  it('referenceValue setter defaults attachments/flag when no pending refs', () => {
    const w = mount({ modelValue: {} })
    w.vm.$.setupState.referenceValue = REF
    expect(w.emitted('update:modelValue').at(-1)[0]).toEqual({
      conversationDetails: REF,
      conversationFileAttachments: [],
      conversationConsiderAsFirstResponse: false,
    })
  })

  it('handleChange merges the change into modelValue', () => {
    const w = mount({ modelValue: { conversationDetails: 'x' } })
    w.vm.$.setupState.handleChange({ conversationConsiderAsFirstResponse: true })
    expect(w.emitted('update:modelValue').at(-1)[0]).toEqual({
      conversationDetails: 'x',
      conversationConsiderAsFirstResponse: true,
    })
  })

  it('allow* computeds gate on module-name attr', () => {
    const req = mount({}, { 'module-name': 'request' }).vm.$.setupState
    expect(req.allowConsiderAsFirstResponse).toBe(true)
    expect(req.allowTemplates).toBe(true)
    expect(req.allowKnowledges).toBe(true)
    const prob = mount({}, { 'module-name': 'problem' }).vm.$.setupState
    expect(prob.allowConsiderAsFirstResponse).toBe(false)
    expect(prob.allowKnowledges).toBe(true)
  })
})
