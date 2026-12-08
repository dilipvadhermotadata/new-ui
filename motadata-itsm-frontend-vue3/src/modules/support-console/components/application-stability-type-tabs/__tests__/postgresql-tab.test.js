import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }) }))
vi.mock('../../../api/application-stability-monitoring', () => ({
  getApplicationStabilityMonitoringApi: vi.fn(() => Promise.resolve({ items: [] })),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import PostgresqlTab from '../postgresql-tab.vue'

describe('postgresql-tab.vue', () => {
  beforeEach(() => vi.clearAllMocks())
  it('mounts with required type', () => {
    expect(shallowMountWithPlugins(PostgresqlTab, { props: { type: 'postgresql' } }).exists()).toBe(true)
  })
})
