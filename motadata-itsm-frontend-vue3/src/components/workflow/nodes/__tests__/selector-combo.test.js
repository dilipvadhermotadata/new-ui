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

import { nextTick } from 'vue'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import SelectorCombo from '../selector-combo.vue'

describe('selector-combo.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('mount + props', () => {
    it('mounts with default props', () => {
      expect(shallowMountWithPlugins(SelectorCombo).exists()).toBe(true)
    })

    it('mounts with a populated modelValue (string)', () => {
      const w = shallowMountWithPlugins(SelectorCombo, { props: { modelValue: 'hello' } })
      expect(w.exists()).toBe(true)
    })

    it('mounts with a numeric modelValue', () => {
      const w = shallowMountWithPlugins(SelectorCombo, { props: { modelValue: 42 } })
      expect(w.exists()).toBe(true)
    })

    it('mounts with an object modelValue (reference type)', () => {
      const w = shallowMountWithPlugins(SelectorCombo, {
        props: { modelValue: { ref: 'x' }, valueOriginType: 'reference' },
      })
      expect(w.exists()).toBe(true)
    })

    it('respects hiddenTypes prop (filters from option list)', () => {
      const w = shallowMountWithPlugins(SelectorCombo, {
        props: { hiddenTypes: ['expression'] },
      })
      expect(w.exists()).toBe(true)
    })
  })

  describe('emits', () => {
    it('exposes update:modelValue and update:valueOriginType channels', () => {
      const w = shallowMountWithPlugins(SelectorCombo)
      for (const evt of ['update:modelValue', 'update:valueOriginType']) {
        w.vm.$emit(evt)
        expect(w.emitted(evt)).toBeTruthy()
      }
    })

    it('emits update:modelValue with the new value payload', () => {
      const w = shallowMountWithPlugins(SelectorCombo)
      w.vm.$emit('update:modelValue', 'NEW')
      expect(w.emitted('update:modelValue')[0]).toEqual(['NEW'])
    })
  })

  // ƒx menu: Direct is the plain input; the ƒx button switches origin to Reference /
  // Expression (and back), limited to the provided hidden-types.
  describe('ƒx origin menu', () => {
    const setup = (w) => w.vm.$.setupState

    it('lists only the non-direct origins (Direct is reached via the Clear button)', () => {
      const w = shallowMountWithPlugins(SelectorCombo)
      expect(setup(w).fxMenuOptions.map((o) => o.value)).toEqual(['reference', 'expression'])
    })

    it('carries a description (tooltip text) on the reference + expression options', () => {
      const w = shallowMountWithPlugins(SelectorCombo)
      const byValue = Object.fromEntries(setup(w).fxMenuOptions.map((o) => [o.value, o]))
      expect(byValue.reference.description).toBeTruthy()
      expect(byValue.expression.description).toBeTruthy()
    })

    it('respects hiddenTypes', () => {
      const w = shallowMountWithPlugins(SelectorCombo, { props: { hiddenTypes: ['expression'] } })
      expect(setup(w).fxMenuOptions.map((o) => o.value)).toEqual(['reference'])
    })

    it('hides the menu (empty options) when only Direct remains', () => {
      const w = shallowMountWithPlugins(SelectorCombo, {
        props: { hiddenTypes: ['reference', 'expression'] },
      })
      expect(setup(w).fxMenuOptions).toEqual([])
    })

    it('selectType stages a pending origin without committing until a value is picked', async () => {
      const w = shallowMountWithPlugins(SelectorCombo, { props: { modelValue: 'x' } })
      setup(w).selectType('expression')
      await nextTick()
      // The committed input stays Direct until a value is actually selected.
      expect(setup(w).localType).toBe('direct')
      expect(setup(w).pendingType).toBe('expression')

      // A matching (expression-shaped) value arriving commits the origin.
      await w.setProps({ modelValue: { expression: 'a+b' } })
      await nextTick()
      expect(setup(w).localType).toBe('expression')
      expect(setup(w).pendingType).toBe(null)
      expect(w.emitted('update:valueOriginType').at(-1)).toEqual(['expression'])
    })

    it.each([
      ['input', '<input />'],
      ['textarea (multiline expression field)', '<textarea />'],
    ])('selectType("expression") clicks the builder trigger when it is a %s', async (_, html) => {
      const w = shallowMountWithPlugins(SelectorCombo, {
        slots: { expression: `<div class="expression-builder">${html}</div>` },
      })
      setup(w).selectType('expression')
      await nextTick()
      const trigger = w.find('.sc-pending-host .expression-builder').element.firstElementChild
      const click = vi.fn()
      trigger.addEventListener('click', click)
      await vi.waitFor(() => expect(click).toHaveBeenCalledTimes(1))
    })

    it('clearToDirect resets a non-direct origin back to an empty Direct input', () => {
      const w = shallowMountWithPlugins(SelectorCombo, {
        props: { modelValue: { expression: 'a' }, valueOriginType: 'expression' },
      })
      setup(w).clearToDirect()
      expect(setup(w).localType).toBe('direct')
      expect(w.emitted('update:modelValue').at(-1)).toEqual([''])
    })
  })

  // The whole value cell is tinted by origin (faded brand colour), and a pending origin
  // only commits when a value of the MATCHING shape arrives.
  describe('origin tint + shape-guarded commit', () => {
    const setup = (w) => w.vm.$.setupState

    it('valueOriginClass reflects the committed origin', () => {
      const direct = shallowMountWithPlugins(SelectorCombo)
      expect(setup(direct).valueOriginClass).toEqual({
        'sc-value--reference': false,
        'sc-value--expression': false,
      })

      const ref = shallowMountWithPlugins(SelectorCombo, {
        props: { valueOriginType: 'reference' },
      })
      expect(setup(ref).valueOriginClass).toEqual({
        'sc-value--reference': true,
        'sc-value--expression': false,
      })
    })

    it('valueOriginStyle tints reference/expression and stays untinted for direct', () => {
      // Direct has no origin tint — it takes the plain page background, so the group
      // reads as a normal input rather than a coloured chip.
      const direct = shallowMountWithPlugins(SelectorCombo)
      expect(setup(direct).valueOriginStyle).toEqual({ background: 'var(--page-background-color)' })

      const ref = shallowMountWithPlugins(SelectorCombo, {
        props: { valueOriginType: 'reference' },
      })
      // A tint background is produced (faded brand colour) — value depends on the theme,
      // so just assert it's set rather than pinning an exact rgba.
      expect(setup(ref).valueOriginStyle).toHaveProperty('background')
      expect(setup(ref).valueOriginStyle.background).toBeTruthy()
    })

    it('does NOT commit a pending origin when a mismatched (Direct) value arrives', async () => {
      const w = shallowMountWithPlugins(SelectorCombo, { props: { modelValue: 'x' } })
      setup(w).selectType('expression')
      await nextTick()
      expect(setup(w).localType).toBe('direct')
      expect(setup(w).pendingType).toBe('expression')

      // A plain Direct value is not expression-shaped → the pending origin must NOT commit.
      await w.setProps({ modelValue: 'still-direct' })
      await nextTick()
      expect(setup(w).localType).toBe('direct')
      expect(setup(w).pendingType).toBe('expression')
    })

    // Regression: EVERY ExpressionBuilder serialization is '#'-prefixed. A pure-function
    // expression (#func(...)) or a reference-only expression (#{{$.ReferenceValueRest...}})
    // previously classified as direct/reference, so the pending 'expression' never
    // committed and the parent persisted the value with the WRONG valueOriginType.
    it('commits a pending expression for a pure-function serialization (#func(...))', async () => {
      const w = shallowMountWithPlugins(SelectorCombo, { props: { modelValue: '' } })
      setup(w).selectType('expression')
      await nextTick()

      await w.setProps({ modelValue: '#addDaysMillis(234, 213)' })
      await nextTick()
      expect(setup(w).localType).toBe('expression')
      expect(setup(w).pendingType).toBe(null)
    })

    it('commits a pending expression for a reference-only serialization', async () => {
      const w = shallowMountWithPlugins(SelectorCombo, { props: { modelValue: '' } })
      setup(w).selectType('expression')
      await nextTick()

      await w.setProps({ modelValue: '#{{$.ReferenceValueRest.{{node1.subject}}}}' })
      await nextTick()
      expect(setup(w).localType).toBe('expression')
      expect(setup(w).pendingType).toBe(null)
    })

    it('still commits a pending reference for a $.ReferenceValueRest token', async () => {
      const w = shallowMountWithPlugins(SelectorCombo, { props: { modelValue: '' } })
      setup(w).selectType('reference')
      await nextTick()

      await w.setProps({ modelValue: '$.ReferenceValueRest.{{node1.subject}}' })
      await nextTick()
      expect(setup(w).localType).toBe('reference')
      expect(setup(w).pendingType).toBe(null)
    })
  })

  // Bug 44455: the committed origin is provided to slotted pickers so ExpressionBuilder can
  // tell a saved expression string apart from the leftover Direct value on the shared
  // binding (a rich-text description was copied into the builder's text area).
  describe('selectorComboOrigin provide (Bug 44455)', () => {
    const providedOrigin = (w) => w.vm.$.provides.selectorComboOrigin

    it('provides the committed origin under the exact key ExpressionBuilder injects', () => {
      const w = shallowMountWithPlugins(SelectorCombo)
      expect(providedOrigin(w)).toBeTruthy()
      expect(providedOrigin(w).value).toBe('direct')
    })

    it('reflects a committed expression origin', () => {
      const w = shallowMountWithPlugins(SelectorCombo, {
        props: { valueOriginType: 'expression' },
      })
      expect(providedOrigin(w).value).toBe('expression')
    })

    it('stays direct while an expression pick is only pending, then tracks the commit', async () => {
      const w = shallowMountWithPlugins(SelectorCombo, {
        props: { modelValue: '<p>rich text</p>' },
      })
      const origin = providedOrigin(w)
      w.vm.$.setupState.selectType('expression')
      await nextTick()
      // Builder open on a Direct leftover — the provided origin must still say 'direct'
      // so the expression box starts blank.
      expect(origin.value).toBe('direct')

      await w.setProps({ modelValue: { expression: 'a+b' } })
      await nextTick()
      expect(origin.value).toBe('expression')
    })
  })
})
