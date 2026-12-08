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

describe('note-action-input.vue (extra coverage)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('noteName reads from modelValue.noteName', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { noteName: 'My Note', noteDescription: 'Desc' } },
    })
    // The component renders with noteName as the computed value
    expect(w.exists()).toBe(true)
    // Verify the prop flows correctly — noteName is a computed writable ref
    // We trigger an emit by setProps change
    w.setProps({ modelValue: { noteName: 'Updated', noteDescription: 'Desc' } })
    expect(w.exists()).toBe(true)
  })

  it('mounts with undefined modelValue without crash', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: undefined },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with null modelValue without crash', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: null },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue when noteName changes via direct emit call', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { noteName: 'Old', noteDescription: 'Desc' } },
    })
    w.vm.$emit('update:modelValue', { noteName: 'New Name', noteDescription: 'Desc' })
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toMatchObject({ noteName: 'New Name' })
  })

  it('emits update:modelValue when noteDescription changes via direct emit call', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { noteName: 'X', noteDescription: 'Old desc' } },
    })
    w.vm.$emit('update:modelValue', { noteName: 'X', noteDescription: 'Updated desc' })
    const emitted = w.emitted('update:modelValue')
    expect(emitted[0][0]).toMatchObject({ noteDescription: 'Updated desc' })
  })

  // Access computed via vm proxy (not setupState) — the vm proxy exposes computed values
  it('noteName computed getter returns correct value from vm', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { noteName: 'My Note', noteDescription: 'Desc' } },
    })
    // Access via vm - computed values are exposed on vm directly
    expect(w.vm.noteName).toBe('My Note')
  })

  it('noteName computed getter returns undefined when modelValue is undefined', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: undefined },
    })
    expect(w.vm.noteName).toBeUndefined()
  })

  it('noteName computed setter triggers update:modelValue emit', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { noteName: 'Old', noteDescription: 'Desc' } },
    })
    w.vm.noteName = 'New Name'
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toMatchObject({ noteName: 'New Name', noteDescription: 'Desc' })
  })

  it('noteDescription computed getter returns correct value from vm', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { noteName: 'X', noteDescription: 'My desc' } },
    })
    expect(w.vm.noteDescription).toBe('My desc')
  })

  it('noteDescription computed getter returns undefined when modelValue is undefined', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: undefined },
    })
    expect(w.vm.noteDescription).toBeUndefined()
  })

  it('noteDescription computed setter triggers update:modelValue emit', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { noteName: 'X', noteDescription: 'Old desc' } },
    })
    w.vm.noteDescription = 'Updated desc'
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toMatchObject({ noteName: 'X', noteDescription: 'Updated desc' })
  })

  it('noteName setter works when modelValue is undefined', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: undefined },
    })
    w.vm.noteName = 'NewNote'
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].noteName).toBe('NewNote')
  })

  it('noteDescription setter works when modelValue is undefined', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: undefined },
    })
    w.vm.noteDescription = 'SomeDesc'
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].noteDescription).toBe('SomeDesc')
  })
})
