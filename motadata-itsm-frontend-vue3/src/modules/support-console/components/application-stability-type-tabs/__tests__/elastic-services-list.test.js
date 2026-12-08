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
import ElasticServicesList from '../elastic-services-list.vue'

describe('elastic-services-list.vue', () => {
  beforeEach(() => vi.clearAllMocks())
  it('mounts', () => {
    expect(shallowMountWithPlugins(ElasticServicesList).exists()).toBe(true)
  })
  it('mounts with resource', () => {
    expect(
      shallowMountWithPlugins(ElasticServicesList, { props: { resource: { id: 1 } } }).exists()
    ).toBe(true)
  })
})
