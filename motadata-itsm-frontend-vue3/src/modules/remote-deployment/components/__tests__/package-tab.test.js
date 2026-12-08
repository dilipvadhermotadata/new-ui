import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import PackageTab from '../package-tab.vue'

describe('components/package-tab.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with resource.packagesIds present', () => {
    const w = shallowMountWithPlugins(PackageTab, {
      props: { resourceId: 1, resource: { id: 1, packagesIds: [] } },
    })
    expect(w.exists()).toBe(true)
  })

  it('accepts resource with packagesIds array of {configId}', () => {
    const w = shallowMountWithPlugins(PackageTab, {
      props: {
        resourceId: 1,
        resource: { id: 1, packagesIds: [{ configId: 5 }, { configId: 7 }] },
      },
    })
    expect(w.exists()).toBe(true)
  })
})
