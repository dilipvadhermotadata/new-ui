import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import PatchTab from '../patch-tab.vue'

describe('components/patch-tab.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required resourceId', () => {
    const w = shallowMountWithPlugins(PatchTab, { props: { resourceId: 1 } })
    expect(w.exists()).toBe(true)
  })

  it('passes the deployment-flavoured empty subtitle to the list', () => {
    const w = shallowMountWithPlugins(PatchTab, { props: { resourceId: 1 } })
    const list = w.findComponent({ name: 'PatchSelectionList' })
    expect(list.attributes('empty-subtitle') ?? list.props('emptySubtitle')).toBe(
      'no_deployment_patches_subtitle'
    )
  })

  it('accepts resource object', () => {
    const w = shallowMountWithPlugins(PatchTab, {
      props: { resourceId: 1, resource: { id: 1, patchIds: [1, 2] } },
    })
    expect(w.exists()).toBe(true)
  })
})
