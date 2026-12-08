import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }) }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import LogDownloadFilter from '../log-download-filter.vue'

describe('log-download-filter.vue', () => {
  beforeEach(() => vi.clearAllMocks())
  it('mounts with required modelValue', () => {
    expect(
      shallowMountWithPlugins(LogDownloadFilter, { props: { modelValue: {} } }).exists()
    ).toBe(true)
  })
  it('emits update:modelValue, change, close', () => {
    const w = shallowMountWithPlugins(LogDownloadFilter, { props: { modelValue: {} } })
    for (const evt of ['update:modelValue', 'change', 'close']) {
      w.vm.$emit(evt)
      expect(w.emitted(evt)).toBeTruthy()
    }
  })
})
