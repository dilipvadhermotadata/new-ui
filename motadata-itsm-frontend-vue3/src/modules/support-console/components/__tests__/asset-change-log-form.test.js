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
// ../../helpers/utils is deliberately NOT mocked — Asset Log Archive Rules is out of scope for
// improvement 42502 and must keep the legacy 24 months / 720 days caps.

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AssetChangeLogForm from '../asset-change-log-form.vue'

const mountForm = (formData = {}) =>
  shallowMountWithPlugins(AssetChangeLogForm, {
    props: { formData: { archiveAssetChangeLog: true, ...formData }, supportData: {} },
  })

const changeLogRules = (w) =>
  w
    .findAllComponents({ name: 'FlotoFormItem' })
    .map((item) => item.vm.$attrs.rules)
    .find((rules) => rules && typeof rules === 'object')

describe('asset-change-log-form.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required formData and supportData', () => {
    const w = shallowMountWithPlugins(AssetChangeLogForm, {
      props: { formData: {}, supportData: {} },
    })
    expect(w.exists()).toBe(true)
  })

  describe('stays on the legacy caps (regression guard for improvement 42502)', () => {
    it('caps months at 24, not 120', () => {
      const w = mountForm({ archiveAssetChangeLogTimeUnit: 'months', archiveAssetChangeLogTime: 1 })
      expect(changeLogRules(w)).toEqual({ nonzero: true, min_value: 1, max_value: 24 })
    })

    it('caps days at 720, not 3600', () => {
      const w = mountForm({ archiveAssetChangeLogTimeUnit: 'days', archiveAssetChangeLogTime: 1 })
      expect(changeLogRules(w)).toEqual({ nonzero: true, min_value: 1, max_value: 720 })
    })

    it('offers no years unit', () => {
      const attrs = mountForm({ archiveAssetChangeLogTimeUnit: 'months' }).findComponent({
        name: 'FlotoEstimatedTimePicker',
      }).vm.$attrs
      expect(attrs['allowed-units']).toEqual(['days', 'months'])
      expect(attrs['additional-units']).toBeUndefined()
    })
  })
})
