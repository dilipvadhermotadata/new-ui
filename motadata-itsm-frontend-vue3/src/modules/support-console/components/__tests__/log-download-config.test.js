import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }) }))
vi.mock('../../support-console-api', () => ({
  updateLogInfoApi: vi.fn(() => Promise.resolve({})),
  getLogInfoApi: vi.fn(() => Promise.resolve({ level: 'INFO' })),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import LogDownloadConfig from '../log-download-config.vue'

describe('log-download-config.vue', () => {
  beforeEach(() => vi.clearAllMocks())
  it('mounts', () => {
    expect(shallowMountWithPlugins(LogDownloadConfig).exists()).toBe(true)
  })
})
