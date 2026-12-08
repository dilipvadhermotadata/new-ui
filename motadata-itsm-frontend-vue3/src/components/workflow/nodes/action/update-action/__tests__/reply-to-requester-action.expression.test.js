import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'g-1') }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ReplyToRequesterInput from '../reply-to-requester-action.vue'

const EXPR = { expression: '#addDays(2, 2)', outputType: 'string' }
const REF = '$.ReferenceValueRest.{{n1.description}}'
const EXPR_REF = '$.ExpressionValueRest.abc'

function mount(modelValue = {}) {
  return shallowMountWithPlugins(ReplyToRequesterInput, { props: { modelValue } })
}

describe('reply-to-requester-action.vue expression mode', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('originType classification (originOfValue)', () => {
    it('is expression for an inline expression object', () => {
      expect(mount({ content: { ...EXPR } }).vm.$.setupState.originType).toBe('expression')
    })

    it('is expression for a $.ExpressionValueRest reference (checked before plain $.)', () => {
      expect(mount({ content: EXPR_REF }).vm.$.setupState.originType).toBe('expression')
    })

    it('is expression for a leading-# expression string', () => {
      expect(mount({ content: '#now()' }).vm.$.setupState.originType).toBe('expression')
    })

    it('is reference for a $.ReferenceValueRest string', () => {
      expect(mount({ content: REF }).vm.$.setupState.originType).toBe('reference')
    })

    it('is direct for plain text', () => {
      expect(mount({ content: 'hello' }).vm.$.setupState.originType).toBe('direct')
    })
  })

  describe('referenceValue setter — attachment guard is reference-only', () => {
    it('an expression pick does NOT touch fileAttachments (preserves existing)', () => {
      const w = mount({ content: 'x', fileAttachments: [{ id: 1 }] })
      w.vm.$.setupState.referenceValue = { ...EXPR }
      expect(w.emitted('update:modelValue').at(-1)[0]).toEqual({
        content: { ...EXPR },
        fileAttachments: [{ id: 1 }],
      })
    })

    it('a reference pick sets fileAttachments from the pending attachment ref', () => {
      const w = mount({ content: 'x', fileAttachments: [{ id: 1 }] })
      w.vm.$.setupState.pendingAttachmentRef = [{ id: 9 }]
      w.vm.$.setupState.referenceValue = REF
      expect(w.emitted('update:modelValue').at(-1)[0]).toEqual({
        content: REF,
        fileAttachments: [{ id: 9 }],
      })
    })
  })

  it('onOriginTypeChange only tracks origin, never clears content', () => {
    const w = mount({ content: 'keep me', fileAttachments: [{ id: 1 }] })
    w.vm.$.setupState.onOriginTypeChange('expression')
    expect(w.vm.$.setupState.originType).toBe('expression')
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  // Regression: SelectorCombo's v-model echoes the just-committed value back once more.
  // That echo must NOT wipe the attachment reference the first set stored (val === prevContent).
  describe('v-model echo guard (attachment survives the re-emit)', () => {
    it('a repeated set of the same reference value keeps fileAttachments intact', async () => {
      const w = mount({ content: 'x' })
      w.vm.$.setupState.pendingAttachmentRef = [{ id: 9 }]

      // 1. fresh pick — content changes, so the sibling attachment is applied
      w.vm.$.setupState.referenceValue = REF
      expect(w.emitted('update:modelValue').at(-1)[0]).toEqual({
        content: REF,
        fileAttachments: [{ id: 9 }],
      })

      // 2. parent commits it, then SelectorCombo echoes the SAME value back
      await w.setProps({ modelValue: { content: REF, fileAttachments: [{ id: 9 }] } })
      w.vm.$.setupState.referenceValue = REF

      // echo runs with pendingAttachmentRef already null; the val===prevContent guard
      // skips the attachment block, so the reference attachment is preserved (not [])
      expect(w.emitted('update:modelValue').at(-1)[0]).toEqual({
        content: REF,
        fileAttachments: [{ id: 9 }],
      })
    })
  })

  describe('computed getters/setters', () => {
    it('content proxies modelValue.content', () => {
      const w = mount({ content: 'hi', fileAttachments: [] })
      expect(w.vm.$.setupState.content).toBe('hi')
      w.vm.$.setupState.content = 'bye'
      expect(w.emitted('update:modelValue').at(-1)[0]).toEqual({
        content: 'bye',
        fileAttachments: [],
      })
    })

    it('fileAttachments proxies modelValue.fileAttachments (manual upload path)', () => {
      const w = mount({ content: 'hi', fileAttachments: [{ id: 1 }] })
      expect(w.vm.$.setupState.fileAttachments).toEqual([{ id: 1 }])
      w.vm.$.setupState.fileAttachments = [{ id: 1 }, { id: 2 }]
      expect(w.emitted('update:modelValue').at(-1)[0]).toEqual({
        content: 'hi',
        fileAttachments: [{ id: 1 }, { id: 2 }],
      })
    })

    // Reference/expression mode stores a reference STRING in fileAttachments; the direct-mode
    // uploader must never see it as a value nor be able to overwrite it.
    it('fileAttachments getter coerces a non-array (reference string) to []', () => {
      const w = mount({ content: REF, fileAttachments: '$.ReferenceValueRest.{{n1.attachments}}' })
      expect(w.vm.$.setupState.fileAttachments).toEqual([])
    })

    it('fileAttachments setter is a no-op while the value is a reference (ref string preserved)', () => {
      const w = mount({ content: REF, fileAttachments: '$.ReferenceValueRest.{{n1.attachments}}' })
      // a spurious empty emit from the uploader while in reference mode
      w.vm.$.setupState.fileAttachments = []
      expect(w.emitted('update:modelValue')).toBeUndefined()
    })
  })

  it('handleInsertTemplate applies the template content + attachments', () => {
    const w = mount({ content: '', fileAttachments: [] })
    w.vm.$.setupState.handleInsertTemplate({
      content: '<p>Hi</p>',
      fileAttachments: [{ id: 5 }],
    })
    expect(w.emitted('update:modelValue').at(-1)[0]).toMatchObject({
      content: '<p>Hi</p>',
      fileAttachments: [{ id: 5 }],
    })
  })
})
