import { describe, it, expect, vi, beforeEach } from 'vitest'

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

describe('note-action-input.vue final coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- noteName getter: empty string value ---
  it('noteName getter returns empty string when set to empty', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { noteName: '', noteDescription: 'Desc' } },
    })
    expect(w.vm.noteName).toBe('')
  })

  // --- noteName setter: overwrites correctly ---
  it('noteName setter with same value still emits', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { noteName: 'Same', noteDescription: 'Desc' } },
    })
    w.vm.noteName = 'Same'
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  // --- noteDescription getter: empty string ---
  it('noteDescription getter returns empty string value', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { noteName: 'Name', noteDescription: '' } },
    })
    expect(w.vm.noteDescription).toBe('')
  })

  // --- noteDescription setter: multiple values ---
  it('noteDescription setter can be called multiple times', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { noteName: 'N', noteDescription: 'Old' } },
    })
    w.vm.noteDescription = 'First'
    w.vm.noteDescription = 'Second'
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toHaveLength(2)
    expect(emitted[1][0].noteDescription).toBe('Second')
  })

  // --- combined setters preserve other fields ---
  it('noteName setter with extra fields in modelValue preserves them', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { noteName: 'A', noteDescription: 'B', extra: 'C' } },
    })
    w.vm.noteName = 'NewA'
    expect(w.emitted('update:modelValue')[0][0].extra).toBe('C')
    expect(w.emitted('update:modelValue')[0][0].noteDescription).toBe('B')
  })

  it('noteDescription setter with extra fields in modelValue preserves them', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { noteName: 'A', noteDescription: 'B', extra: 'C' } },
    })
    w.vm.noteDescription = 'NewB'
    expect(w.emitted('update:modelValue')[0][0].extra).toBe('C')
    expect(w.emitted('update:modelValue')[0][0].noteName).toBe('A')
  })

  // --- rendering: component renders without errors with full modelValue ---
  it('renders without error with full modelValue', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { noteName: 'Full Note', noteDescription: 'Full description text' } },
    })
    expect(w.exists()).toBe(true)
  })
})
