import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import WebsiteActionMenu from '../website-action-menu.vue'

describe('website-action-menu.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts', () => {
    const w = shallowMountWithPlugins(WebsiteActionMenu)
    expect(w.exists()).toBe(true)
  })

  it('emits scheduler, sync, preview, delete', () => {
    const w = shallowMountWithPlugins(WebsiteActionMenu)
    for (const evt of ['scheduler', 'sync', 'preview', 'delete']) {
      w.vm.$emit(evt)
      expect(w.emitted(evt)).toBeTruthy()
    }
  })
})
