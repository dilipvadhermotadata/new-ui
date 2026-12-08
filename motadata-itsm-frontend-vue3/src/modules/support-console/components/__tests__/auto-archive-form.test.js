import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick, reactive } from 'vue'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
// ../../helpers/utils is deliberately NOT mocked — the real caps are what this suite asserts.

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AutoArchiveForm from '../auto-archive-form.vue'

const mountForm = (formData = {}) =>
  shallowMountWithPlugins(AutoArchiveForm, {
    props: { formData, resetForm: vi.fn(), statusOptions: [], moduleName: 'request' },
  })

const attrsOf = (w, name) => w.findComponent({ name }).vm.$attrs

const durationRules = (w) =>
  w
    .findAllComponents({ name: 'FlotoFormItem' })
    .map((item) => item.vm.$attrs.rules)
    .find((rules) => rules && typeof rules === 'object')

describe('auto-archive-form.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required props', () => {
    expect(mountForm().exists()).toBe(true)
  })

  describe('duration before units', () => {
    it('offers years alongside months and days', () => {
      const attrs = attrsOf(mountForm({ durationBeforeUnit: 'months' }), 'FlotoEstimatedTimePicker')
      expect(attrs['allowed-units']).toEqual(['years', 'months', 'days'])
    })

    it('supplies years as an additional unit so it survives the picker filter', () => {
      const attrs = attrsOf(mountForm({ durationBeforeUnit: 'months' }), 'FlotoEstimatedTimePicker')
      expect(attrs['additional-units']).toEqual([
        expect.objectContaining({ value: 'years', key: 'years' }),
      ])
    })
  })

  describe('validation caps', () => {
    it.each([
      ['months', 120],
      ['days', 3600],
      ['years', 10],
    ])('caps %s at %i and keeps the nonzero rule', (unit, max) => {
      const w = mountForm({ durationBeforeUnit: unit, durationBefore: 1 })
      expect(durationRules(w)).toEqual({ nonzero: true, min_value: 1, max_value: max })
    })
  })

  describe('unit switch', () => {
    it('converts months to years so the field stays valid at the cap', async () => {
      const formData = reactive({ durationBeforeUnit: 'months', durationBefore: 120 })
      const w = mountForm(formData)
      formData.durationBeforeUnit = 'years'
      await nextTick()
      expect(formData.durationBefore).toBe(10)
      expect(durationRules(w)).toEqual({ nonzero: true, min_value: 1, max_value: 10 })
    })

    it('converts years back to months', async () => {
      const formData = reactive({ durationBeforeUnit: 'years', durationBefore: 10 })
      mountForm(formData)
      formData.durationBeforeUnit = 'months'
      await nextTick()
      expect(formData.durationBefore).toBe(120)
    })

    it('clamps to the target maximum instead of leaving an invalid value', async () => {
      const formData = reactive({ durationBeforeUnit: 'days', durationBefore: 3600 })
      mountForm(formData)
      formData.durationBeforeUnit = 'months'
      await nextTick()
      expect(formData.durationBefore).toBe(120)
    })
  })
})
