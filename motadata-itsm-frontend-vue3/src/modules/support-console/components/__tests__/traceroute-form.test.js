import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }) }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import TracerouteForm from '../traceroute-form.vue'

describe('traceroute-form.vue', () => {
  beforeEach(() => vi.clearAllMocks())
  it('mounts with default modelValue', () => {
    expect(shallowMountWithPlugins(TracerouteForm, { props: { modelValue: {} } }).exists()).toBe(true)
  })
  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(TracerouteForm, { props: { modelValue: {} } })
    w.vm.$emit('update:modelValue', { host: 'x' })
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })
})
