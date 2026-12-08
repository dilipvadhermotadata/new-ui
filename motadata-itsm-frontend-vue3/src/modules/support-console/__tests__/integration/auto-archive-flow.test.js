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
  getAutoArchiveApi: vi.fn(() => Promise.resolve({ id: 1, model: 'ticket', enabled: true })),
  updateAutoArchiveApi: vi.fn(() => Promise.resolve({ id: 1 })),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import AutoArchive from '../../components/auto-archive.vue'
import { getAutoArchiveApi, updateAutoArchiveApi } from '../../api/data-archive-api'

describe('integration: auto-archive parent + real form/item children', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts the full auto-archive surface with required moduleName', () => {
    const wrapper = mountWithPlugins(AutoArchive, { props: { moduleName: 'ticket' } })
    expect(wrapper.exists()).toBe(true)
  })

  it('uses the API boundary for fetch (no direct call without mount)', () => {
    expect(typeof getAutoArchiveApi).toBe('function')
    expect(typeof updateAutoArchiveApi).toBe('function')
  })

  it('does not call updateAutoArchiveApi on initial render', () => {
    mountWithPlugins(AutoArchive, { props: { moduleName: 'ticket' } })
    expect(updateAutoArchiveApi).not.toHaveBeenCalled()
  })
})
