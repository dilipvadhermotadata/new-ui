import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }) }))
vi.mock('../../api/data-archive-api', () => ({
  getAssetChangeLogArchiveApi: vi.fn(() => Promise.resolve({})),
  updateAssetChangeLogArchiveApi: vi.fn(() => Promise.resolve({})),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AssetChangeLogArchive from '../asset-change-log-archive.vue'

describe('asset-change-log-archive.vue', () => {
  beforeEach(() => vi.clearAllMocks())
  it('mounts', () => {
    expect(shallowMountWithPlugins(AssetChangeLogArchive).exists()).toBe(true)
  })
})
