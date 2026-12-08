import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ConversationActionInput from '../conversation-action-input.vue'

const EXPR = { expression: '#addDays(2, 2)', outputType: 'string' }
const REF = '$.ReferenceValueRest.{{n1.description}}'
const EXPR_REF = '$.ExpressionValueRest.abc'

function mount(modelValue = {}) {
  return shallowMountWithPlugins(ConversationActionInput, { props: { modelValue, action: {} } })
}

describe('conversation-action-input.vue expression mode', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('originType classification (originOfValue)', () => {
    it('is expression for an inline expression object', () => {
      expect(mount({ conversationDetails: { ...EXPR } }).vm.$.setupState.originType).toBe(
        'expression'
      )
    })

    it('is expression for a $.ExpressionValueRest reference', () => {
      expect(mount({ conversationDetails: EXPR_REF }).vm.$.setupState.originType).toBe('expression')
    })

    it('is reference for a $.ReferenceValueRest string', () => {
      expect(mount({ conversationDetails: REF }).vm.$.setupState.originType).toBe('reference')
    })

    it('is direct for plain text', () => {
      expect(mount({ conversationDetails: 'plain' }).vm.$.setupState.originType).toBe('direct')
    })
  })

  describe('referenceValue setter — attachment/first-response guard is reference-only', () => {
    it('an expression pick does NOT touch attachments or first-response flag', () => {
      const w = mount({
        conversationDetails: 'x',
        conversationFileAttachments: [{ id: 1 }],
        conversationConsiderAsFirstResponse: true,
      })
      w.vm.$.setupState.referenceValue = { ...EXPR }
      expect(w.emitted('update:modelValue').at(-1)[0]).toEqual({
        conversationDetails: { ...EXPR },
        conversationFileAttachments: [{ id: 1 }],
        conversationConsiderAsFirstResponse: true,
      })
    })

    it('a reference pick sets attachments + first-response from the pending refs', () => {
      const w = mount({ conversationDetails: 'x' })
      w.vm.$.setupState.pendingAttachmentRef = [{ id: 9 }]
      w.vm.$.setupState.pendingFirstResponseRef = true
      w.vm.$.setupState.referenceValue = REF
      expect(w.emitted('update:modelValue').at(-1)[0]).toEqual({
        conversationDetails: REF,
        conversationFileAttachments: [{ id: 9 }],
        conversationConsiderAsFirstResponse: true,
      })
    })

    // Regression: SelectorCombo's v-model echoes the committed value back once more; that
    // repeated set (pending refs already null) must NOT wipe the attachment / first-response.
    it('the v-model echo (same value) keeps attachments + first-response intact', async () => {
      const w = mount({ conversationDetails: 'x' })
      w.vm.$.setupState.pendingAttachmentRef = [{ id: 9 }]
      w.vm.$.setupState.pendingFirstResponseRef = true
      w.vm.$.setupState.referenceValue = REF
      await w.setProps({
        modelValue: {
          conversationDetails: REF,
          conversationFileAttachments: [{ id: 9 }],
          conversationConsiderAsFirstResponse: true,
        },
      })
      w.vm.$.setupState.referenceValue = REF
      expect(w.emitted('update:modelValue').at(-1)[0]).toEqual({
        conversationDetails: REF,
        conversationFileAttachments: [{ id: 9 }],
        conversationConsiderAsFirstResponse: true,
      })
    })
  })
})
