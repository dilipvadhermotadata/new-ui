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

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import NoteActionInput from '../note-action-input.vue'

describe('note-action-input.vue deep coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- noteName computed getter ---
  it('noteName getter returns modelValue.noteName', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { noteName: 'My Note', noteDescription: 'Desc' } },
    })
    expect(w.vm.noteName).toBe('My Note')
  })

  it('noteName getter returns undefined when noteName missing', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { noteDescription: 'Desc' } },
    })
    expect(w.vm.noteName).toBeUndefined()
  })

  it('noteName getter returns undefined when modelValue is undefined', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: undefined },
    })
    expect(w.vm.noteName).toBeUndefined()
  })

  it('noteName getter returns undefined when modelValue is null', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: null },
    })
    expect(w.vm.noteName).toBeUndefined()
  })

  // --- noteName computed setter ---
  it('noteName setter emits update:modelValue with new noteName', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { noteName: 'Old', noteDescription: 'Desc' } },
    })
    w.vm.noteName = 'New Name'
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].noteName).toBe('New Name')
  })

  it('noteName setter preserves noteDescription in emit', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { noteName: 'A', noteDescription: 'Keep Me' } },
    })
    w.vm.noteName = 'B'
    const emitted = w.emitted('update:modelValue')
    expect(emitted[0][0].noteDescription).toBe('Keep Me')
  })

  it('noteName setter with undefined modelValue emits correctly', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: undefined },
    })
    w.vm.noteName = 'NewNote'
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].noteName).toBe('NewNote')
  })

  // --- noteDescription computed getter ---
  it('noteDescription getter returns modelValue.noteDescription', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { noteName: 'A', noteDescription: 'Some description' } },
    })
    expect(w.vm.noteDescription).toBe('Some description')
  })

  it('noteDescription getter returns undefined when missing', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: {} },
    })
    expect(w.vm.noteDescription).toBeUndefined()
  })

  it('noteDescription getter returns undefined when modelValue is undefined', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: undefined },
    })
    expect(w.vm.noteDescription).toBeUndefined()
  })

  // --- noteDescription computed setter ---
  it('noteDescription setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { noteName: 'X', noteDescription: 'Old desc' } },
    })
    w.vm.noteDescription = 'Updated desc'
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].noteDescription).toBe('Updated desc')
  })

  it('noteDescription setter preserves noteName', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { noteName: 'Keep', noteDescription: 'Old' } },
    })
    w.vm.noteDescription = 'New'
    const emitted = w.emitted('update:modelValue')
    expect(emitted[0][0].noteName).toBe('Keep')
  })

  it('noteDescription setter with undefined modelValue emits correctly', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: undefined },
    })
    w.vm.noteDescription = 'Desc'
    const emitted = w.emitted('update:modelValue')
    expect(emitted[0][0].noteDescription).toBe('Desc')
  })

  // --- multiple emits ---
  it('emitting noteName then noteDescription produces two separate emits', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { noteName: 'A', noteDescription: 'B' } },
    })
    w.vm.noteName = 'C'
    w.vm.noteDescription = 'D'
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toHaveLength(2)
    expect(emitted[0][0].noteName).toBe('C')
    expect(emitted[1][0].noteDescription).toBe('D')
  })
})
