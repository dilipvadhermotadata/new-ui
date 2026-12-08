import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import TicketWorkActionInput from '../ticket-work-action-input.vue'

const REF = '$.ReferenceValueRest.{{n1.solution}}'

function mount(props = {}) {
  return shallowMountWithPlugins(TicketWorkActionInput, {
    props: { modelValue: {}, action: {}, ...props },
  })
}

describe('ticket-work-action-input.vue reference mode', () => {
  beforeEach(() => vi.clearAllMocks())

  it('starts in direct mode for a plain value', () => {
    expect(mount({ modelValue: { conversationDetails: 'x' } }).vm.$.setupState.originType).toBe(
      'direct'
    )
  })

  it('starts in reference mode for a $. reference', () => {
    expect(mount({ modelValue: { conversationDetails: REF } }).vm.$.setupState.originType).toBe(
      'reference'
    )
  })

  it('onOriginTypeChange switches type and clears value + attachments (no first-response flag)', () => {
    const w = mount({ modelValue: { conversationDetails: 'x', keep: 1 } })
    w.vm.$.setupState.onOriginTypeChange('reference')
    expect(w.vm.$.setupState.originType).toBe('reference')
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('referenceValue setter bundles pending attachment ref then resets it', () => {
    const w = mount({ modelValue: {} })
    const s = w.vm.$.setupState
    s.pendingAttachmentRef = 'ATT_REF'
    s.referenceValue = REF
    expect(w.emitted('update:modelValue').at(-1)[0]).toEqual({
      conversationDetails: REF,
      conversationFileAttachments: 'ATT_REF',
    })
    expect(s.pendingAttachmentRef).toBe(null)
  })

  it('referenceValue setter defaults attachments to [] when no pending ref', () => {
    const w = mount({ modelValue: {} })
    w.vm.$.setupState.referenceValue = REF
    expect(w.emitted('update:modelValue').at(-1)[0].conversationFileAttachments).toEqual([])
  })

  it('handleChange merges the change into modelValue', () => {
    const w = mount({ modelValue: { a: 1 } })
    w.vm.$.setupState.handleChange({ b: 2 })
    expect(w.emitted('update:modelValue').at(-1)[0]).toEqual({ a: 1, b: 2 })
  })
})
