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
vi.mock('../../helpers/utils', () => ({
  getValidationRulesForDurationBefore: vi.fn(() => ({})),
  convertDurationBetweenUnits: vi.fn((v) => v),
  DATA_ARCHIVING_MAX: { months: 120, days: 3600, years: 10 },
}))
vi.mock('../../api/data-archive-api', () => ({
  getAutoPurgeApi: vi.fn(() => Promise.resolve({ id: 1, model: 'ticket', enabled: true })),
  updateAutoPurgeApi: vi.fn(() => Promise.resolve({})),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import AutoPurge from '../../components/auto-purge.vue'
import { getAutoPurgeApi, updateAutoPurgeApi } from '../../api/data-archive-api'

describe('integration: auto-purge parent + real form/item children', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts the full auto-purge surface', () => {
    expect(mountWithPlugins(AutoPurge, { props: { moduleName: 'ticket' } }).exists()).toBe(true)
  })

  it('does not call update on initial render', () => {
    mountWithPlugins(AutoPurge, { props: { moduleName: 'ticket' } })
    expect(updateAutoPurgeApi).not.toHaveBeenCalled()
  })

  it('exposes both fetch + update as HTTP boundary', () => {
    expect(typeof getAutoPurgeApi).toBe('function')
    expect(typeof updateAutoPurgeApi).toBe('function')
  })
})
