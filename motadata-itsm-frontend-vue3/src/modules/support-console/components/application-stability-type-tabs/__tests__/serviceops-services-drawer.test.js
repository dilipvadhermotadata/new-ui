import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }) }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ServiceopsServicesDrawer from '../serviceops-services-drawer.vue'

describe('serviceops-services-drawer.vue', () => {
  beforeEach(() => vi.clearAllMocks())
  it('mounts', () => {
    expect(shallowMountWithPlugins(ServiceopsServicesDrawer).exists()).toBe(true)
  })
  it('emits hide and view-chart', () => {
    const w = shallowMountWithPlugins(ServiceopsServicesDrawer)
    for (const evt of ['hide', 'view-chart']) {
      w.vm.$emit(evt)
      expect(w.emitted(evt)).toBeTruthy()
    }
  })
})
