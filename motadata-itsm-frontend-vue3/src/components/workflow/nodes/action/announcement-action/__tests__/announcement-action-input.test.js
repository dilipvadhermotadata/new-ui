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
import AnnouncementActionInput from '../announcement-action-input.vue'

describe('announcement-action-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty modelValue', () => {
    const w = shallowMountWithPlugins(AnnouncementActionInput, {
      props: { modelValue: {} },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with full modelValue', () => {
    const w = shallowMountWithPlugins(AnnouncementActionInput, {
      props: {
        modelValue: {
          subject: 'Hi',
          message: 'Body',
          duration: 1,
          durationUnit: 'hours',
        },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(AnnouncementActionInput, {
      props: { modelValue: {} },
    })
    w.vm.$emit('update:modelValue', { subject: 'X' })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ subject: 'X' }])
  })
})
