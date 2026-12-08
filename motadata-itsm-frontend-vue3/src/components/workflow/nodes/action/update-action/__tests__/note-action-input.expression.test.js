import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import NoteActionInput from '../note-action-input.vue'

const EXPR = { expression: '#addDays(2, 2)', outputType: 'string' }
const REF = '$.ReferenceValueRest.{{n1.description}}'
const EXPR_REF = '$.ExpressionValueRest.abc'

function mount(modelValue = {}) {
  return shallowMountWithPlugins(NoteActionInput, { props: { modelValue } })
}

describe('note-action-input.vue expression mode', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('originType classification (originOfValue)', () => {
    it('is expression for an inline expression object', () => {
      expect(mount({ noteDescription: { ...EXPR } }).vm.$.setupState.originType).toBe('expression')
    })

    it('is expression for a $.ExpressionValueRest reference', () => {
      expect(mount({ noteDescription: EXPR_REF }).vm.$.setupState.originType).toBe('expression')
    })

    it('is expression for a leading-# string', () => {
      expect(mount({ noteDescription: '#now()' }).vm.$.setupState.originType).toBe('expression')
    })

    it('is reference for a $.ReferenceValueRest string', () => {
      expect(mount({ noteDescription: REF }).vm.$.setupState.originType).toBe('reference')
    })

    it('is direct for plain text', () => {
      expect(mount({ noteDescription: 'plain' }).vm.$.setupState.originType).toBe('direct')
    })
  })

  it('noteDescription setter emits the expression object as the value', () => {
    const w = mount({ noteName: 'N' })
    w.vm.$.setupState.noteDescription = { ...EXPR }
    expect(w.emitted('update:modelValue').at(-1)[0]).toEqual({
      noteName: 'N',
      noteDescription: { ...EXPR },
    })
  })
})
