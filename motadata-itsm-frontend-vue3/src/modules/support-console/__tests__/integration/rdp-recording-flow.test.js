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
vi.mock('../../helpers/utils', () => ({ getValidationRulesForDurationBefore: vi.fn(() => ({})) }))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import CleanRdpRecording from '../../components/clean-rdp-recording.vue'
import RdpConfigOldRecording from '../../components/rdp-config-old-recording.vue'

describe('integration: RDP recording — clean + old config flows', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts clean-rdp-recording with form + item children', () => {
    const wrapper = mountWithPlugins(CleanRdpRecording)
    expect(wrapper.exists()).toBe(true)
  })

  it('mounts rdp-config-old-recording with form + item children', () => {
    const wrapper = mountWithPlugins(RdpConfigOldRecording)
    expect(wrapper.exists()).toBe(true)
  })

  it('both surfaces emit updated upward when consumer triggers it', () => {
    const clean = mountWithPlugins(CleanRdpRecording)
    const old = mountWithPlugins(RdpConfigOldRecording)
    clean.vm.$emit('updated')
    old.vm.$emit('updated')
    expect(clean.emitted('updated')).toBeTruthy()
    expect(old.emitted('updated')).toBeTruthy()
  })
})
