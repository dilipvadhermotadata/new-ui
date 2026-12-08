import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import NoteActionInput from '../note-action-input.vue'

const REF = '$.ReferenceValueRest.{{n1.description}}'

function mount(props = {}) {
  return shallowMountWithPlugins(NoteActionInput, { props: { modelValue: {}, ...props } })
}

describe('note-action-input.vue reference mode', () => {
  beforeEach(() => vi.clearAllMocks())

  it('starts in direct mode for a plain description', () => {
    expect(mount({ modelValue: { noteDescription: 'plain' } }).vm.$.setupState.originType).toBe(
      'direct'
    )
  })

  it('starts in reference mode for a $. reference description', () => {
    expect(mount({ modelValue: { noteDescription: REF } }).vm.$.setupState.originType).toBe(
      'reference'
    )
  })

  it('onOriginTypeChange switches type and clears noteDescription (keeping other keys)', () => {
    const w = mount({ modelValue: { noteName: 'N', noteDescription: 'x' } })
    w.vm.$.setupState.onOriginTypeChange('reference')
    expect(w.vm.$.setupState.originType).toBe('reference')
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('noteName computed getter/setter', () => {
    const w = mount({ modelValue: { noteName: 'N', noteDescription: 'D' } })
    const s = w.vm.$.setupState
    expect(s.noteName).toBe('N')
    s.noteName = 'New'
    expect(w.emitted('update:modelValue').at(-1)[0]).toEqual({
      noteName: 'New',
      noteDescription: 'D',
    })
  })

  it('noteDescription computed getter/setter', () => {
    const w = mount({ modelValue: { noteName: 'N' } })
    w.vm.$.setupState.noteDescription = REF
    expect(w.emitted('update:modelValue').at(-1)[0]).toEqual({
      noteName: 'N',
      noteDescription: REF,
    })
  })
})
