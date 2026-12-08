import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }) }))
vi.mock('../../helpers/utils', () => ({ getValidationRulesForDurationBefore: vi.fn(() => ({})) }))
vi.mock('../../api/data-archive-api', () => ({
  getAutoPurgeApi: vi.fn(() => Promise.resolve({})),
  updateAutoPurgeApi: vi.fn(() => Promise.resolve({})),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AutoPurge from '../auto-purge.vue'

describe('auto-purge.vue', () => {
  beforeEach(() => vi.clearAllMocks())
  it('mounts with required moduleName', () => {
    const w = shallowMountWithPlugins(AutoPurge, { props: { moduleName: 'ticket' } })
    expect(w.exists()).toBe(true)
  })
})
