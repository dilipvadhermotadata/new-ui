import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import BulkUpdateErrorDrawer from '../bulk-update-error-drawer.vue'

describe('components/bulk-update-error-drawer.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required errors + moduleName', () => {
    const w = shallowMountWithPlugins(BulkUpdateErrorDrawer, {
      props: { errors: [{ id: 1, message: 'fail' }], moduleName: 'patch_remote_deployment' },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with empty errors array', () => {
    const w = shallowMountWithPlugins(BulkUpdateErrorDrawer, {
      props: { errors: [], moduleName: 'patch_remote_deployment' },
    })
    expect(w.exists()).toBe(true)
  })
})
