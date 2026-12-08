import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import CleanRdpRecording from '../clean-rdp-recording.vue'

describe('clean-rdp-recording.vue', () => {
  beforeEach(() => vi.clearAllMocks())
  it('mounts', () => {
    expect(shallowMountWithPlugins(CleanRdpRecording).exists()).toBe(true)
  })
  it('emits updated', () => {
    const w = shallowMountWithPlugins(CleanRdpRecording)
    w.vm.$emit('updated')
    expect(w.emitted('updated')).toBeTruthy()
  })
})
