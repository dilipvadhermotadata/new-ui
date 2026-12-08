import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import RegistryTab from '../registry-tab.vue'

describe('components/registry-tab.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required resourceId', () => {
    const w = shallowMountWithPlugins(RegistryTab, { props: { resourceId: 1 } })
    expect(w.exists()).toBe(true)
  })

  it('accepts resource object', () => {
    const w = shallowMountWithPlugins(RegistryTab, {
      props: { resourceId: 1, resource: { id: 1 } },
    })
    expect(w.exists()).toBe(true)
  })
})
