import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }) }))
vi.mock('../../helpers/utils', () => ({ getValidationRulesForDurationBefore: vi.fn(() => ({})) }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import RdpConfigOldRecordingForm from '../rdp-config-old-recording-form.vue'

describe('rdp-config-old-recording-form.vue', () => {
  beforeEach(() => vi.clearAllMocks())
  it('mounts with required formData', () => {
    expect(
      shallowMountWithPlugins(RdpConfigOldRecordingForm, { props: { formData: {} } }).exists()
    ).toBe(true)
  })
})
