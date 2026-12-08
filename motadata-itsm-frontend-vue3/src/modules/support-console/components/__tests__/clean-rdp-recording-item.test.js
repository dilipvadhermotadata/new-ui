import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }) }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import CleanRdpRecordingItem from '../clean-rdp-recording-item.vue'

describe('clean-rdp-recording-item.vue', () => {
  beforeEach(() => vi.clearAllMocks())
  it('mounts with required cleanRdpRecordingData', () => {
    const w = shallowMountWithPlugins(CleanRdpRecordingItem, {
      props: { cleanRdpRecordingData: { id: 1 } },
    })
    expect(w.exists()).toBe(true)
  })
})
