import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

// Stub the two workflow inputs so both SelectorCombo slots render and their bindings
// are assertable — the real SelectorCombo only renders one slot at a time.
vi.mock('../../../selector-combo.vue', () => ({
  default: {
    name: 'SelectorCombo',
    props: ['modelValue', 'valueOriginType', 'hiddenTypes'],
    emits: ['update:modelValue', 'update:valueOriginType'],
    template:
      '<div class="stub-SelectorCombo"><slot name="direct" /><slot name="reference" /></div>',
  },
}))
// ReferenceFieldSelector is already a global stub in setup.js — props-less, so its
// bindings arrive as attributes (see attributes() assertions below).

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import AnnouncementToggleInput from '../announcement-toggle-input.vue'

const REFERENCE = '$.ReferenceValueRest.{{node-action-1.id}}'

const mount = (modelValue = {}) =>
  mountWithPlugins(AnnouncementToggleInput, { props: { modelValue } })

describe('announcement-toggle-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders both a direct picker and a reference selector', () => {
    const w = mount()
    expect(w.findComponent({ name: 'FlotoAnnouncementPicker' }).exists()).toBe(true)
    expect(w.findComponent({ name: 'ReferenceFieldSelector' }).exists()).toBe(true)
  })

  it('reads objectId out of the action', () => {
    const w = mount({ objectId: 42 })
    expect(w.findComponent({ name: 'SelectorCombo' }).props('modelValue')).toBe(42)
  })

  it('emits the whole action with objectId set when the direct picker changes', async () => {
    const w = mount({ action: 'enable_announcement' })
    w.findComponent({ name: 'SelectorCombo' }).vm.$emit('update:modelValue', 42)
    await w.vm.$nextTick()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([
      { action: 'enable_announcement', objectId: 42 },
    ])
  })

  it('emits a reference token unchanged', async () => {
    const w = mount()
    w.findComponent({ name: 'ReferenceFieldSelector' }).vm.$emit('update:modelValue', REFERENCE)
    await w.vm.$nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].objectId).toBe(REFERENCE)
  })

  it('opens in the direct origin for a plain id', () => {
    expect(
      mount({ objectId: 42 }).findComponent({ name: 'SelectorCombo' }).props('valueOriginType')
    ).toBe('direct')
  })

  it('opens in the reference origin for a saved reference — the origin is not persisted', () => {
    expect(
      mount({ objectId: REFERENCE })
        .findComponent({ name: 'SelectorCombo' })
        .props('valueOriginType')
    ).toBe('reference')
  })

  it('hides the expression origin', () => {
    expect(mount().findComponent({ name: 'SelectorCombo' }).props('hiddenTypes')).toEqual([
      'expression',
    ])
  })

  it('scopes the reference picker to an announcement record id', () => {
    // Without inputType the picker offers every node's `id`; without valueType it offers
    // every announcement field. Both are needed to land on announcement > id.
    const ref = mount().findComponent({ name: 'ReferenceFieldSelector' })
    expect(ref.attributes('input-type')).toBe('announcement')
    expect(ref.attributes('value-type')).toBe('long')
  })

  it('tolerates a null modelValue', () => {
    const w = mountWithPlugins(AnnouncementToggleInput, { props: { modelValue: null } })
    expect(w.findComponent({ name: 'SelectorCombo' }).props('modelValue')).toBeUndefined()
  })
})
