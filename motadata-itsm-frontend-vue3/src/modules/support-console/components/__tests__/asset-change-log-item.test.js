import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }) }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AssetChangeLogItem from '../asset-change-log-item.vue'

describe('asset-change-log-item.vue', () => {
  beforeEach(() => vi.clearAllMocks())
  it('mounts with required changeLogArchive', () => {
    const w = shallowMountWithPlugins(AssetChangeLogItem, {
      props: { changeLogArchive: { id: 1 } },
    })
    expect(w.exists()).toBe(true)
  })
  it('renders with markBgColor toggled', () => {
    const w = shallowMountWithPlugins(AssetChangeLogItem, {
      props: { changeLogArchive: { id: 1 }, markBgColor: true },
    })
    expect(w.exists()).toBe(true)
  })
})
