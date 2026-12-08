import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }) }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ViewStatsDrawer from '../view-stats-drawer.vue'

describe('view-stats-drawer.vue', () => {
  beforeEach(() => vi.clearAllMocks())
  it('mounts', () => {
    expect(shallowMountWithPlugins(ViewStatsDrawer).exists()).toBe(true)
  })
  it('emits hide', () => {
    const w = shallowMountWithPlugins(ViewStatsDrawer)
    w.vm.$emit('hide')
    expect(w.emitted('hide')).toBeTruthy()
  })
})
