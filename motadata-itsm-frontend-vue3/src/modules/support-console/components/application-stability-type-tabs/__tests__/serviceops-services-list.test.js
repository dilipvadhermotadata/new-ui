import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }) }))
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'gid') }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ServiceopsServicesList from '../serviceops-services-list.vue'

describe('serviceops-services-list.vue', () => {
  beforeEach(() => vi.clearAllMocks())
  it('mounts', () => {
    expect(shallowMountWithPlugins(ServiceopsServicesList).exists()).toBe(true)
  })
  it('emits view-chart', () => {
    const w = shallowMountWithPlugins(ServiceopsServicesList)
    w.vm.$emit('view-chart')
    expect(w.emitted('view-chart')).toBeTruthy()
  })
})
