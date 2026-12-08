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
vi.mock('../../helpers/utils', () => ({ getValidationRulesForDurationBefore: vi.fn(() => ({})) }))
vi.mock('../../api/data-archive-api', () => ({
  networkTroubleshootingApi: vi.fn(() => Promise.resolve({})),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AllLogFile from '../all-log-file.vue'

describe('all-log-file.vue', () => {
  beforeEach(() => vi.clearAllMocks())
  it('mounts with no props', () => {
    expect(shallowMountWithPlugins(AllLogFile).exists()).toBe(true)
  })
  it('mounts with dateFilter and moduleName', () => {
    const w = shallowMountWithPlugins(AllLogFile, {
      props: { dateFilter: { from: 1, to: 2 }, moduleName: 'asset' },
    })
    expect(w.exists()).toBe(true)
  })
})
