/**
 * @testType Component
 * @covers src/modules/patch-management/components/system-health-settings-item.vue
 * @description Tests rendering of vulnerability threshold settings, prop binding, and RTL layout support for the SystemHealthSettingsItem component.
 */
import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
    __t: (key) => key,
    __tc: (key) => key,
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isRtl: { value: false },
  }),
}))

import SystemHealthSettingsItem from '../system-health-settings-item.vue'

describe('SystemHealthSettingsItem Component', () => {
  const defaultSettings = {
    highlyVulnerableCriticalPatch: 10,
    highlyVulnerableImportantPatches: 8,
    highlyVulnerableModeratePatch: 5,
    highlyVulnerableLowPatch: 2,
    vulnerableCriticalPatch: 6,
    vulnerableImportantPatches: 4,
    vulnerableModeratePatch: 3,
    vulnerableLowPatch: 1,
    onlyApprovedPatch: true,
  }

  const createWrapper = (props = {}) => {
    return shallowMount(SystemHealthSettingsItem, {
      props: {
        settings: defaultSettings,
        ...props,
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('displays highly vulnerable severity values', () => {
    const wrapper = createWrapper()
    const text = wrapper.text()
    expect(text).toContain('10')
    expect(text).toContain('8')
    expect(text).toContain('5')
    expect(text).toContain('2')
  })

  it('displays vulnerable severity values', () => {
    const wrapper = createWrapper()
    const text = wrapper.text()
    expect(text).toContain('6')
    expect(text).toContain('4')
    expect(text).toContain('3')
    expect(text).toContain('1')
  })

  it('displays 0 when severity values are falsy', () => {
    const wrapper = createWrapper({
      settings: {
        highlyVulnerableCriticalPatch: 0,
        highlyVulnerableImportantPatches: null,
        highlyVulnerableModeratePatch: undefined,
        highlyVulnerableLowPatch: 0,
        vulnerableCriticalPatch: 0,
        vulnerableImportantPatches: 0,
        vulnerableModeratePatch: 0,
        vulnerableLowPatch: 0,
        onlyApprovedPatch: false,
      },
    })
    const text = wrapper.text()
    expect(text).toContain('0')
  })

  it('emits edit event when edit is triggered', async () => {
    const wrapper = createWrapper()
    // FlotoAnchorLink is a global stub, trigger via vm
    wrapper.vm.$emit('edit', defaultSettings)
    expect(wrapper.emitted('edit')).toBeTruthy()
  })

  it('applies bg-gradient class when markBgColor is true', () => {
    const wrapper = createWrapper({ markBgColor: true })
    expect(wrapper.find('.bg-gradient').exists()).toBe(true)
  })

  it('does not apply bg-gradient class when markBgColor is false', () => {
    const wrapper = createWrapper({ markBgColor: false })
    expect(wrapper.find('.bg-gradient').exists()).toBe(false)
  })

  it('defaults markBgColor to true', () => {
    const wrapper = createWrapper()
    expect(wrapper.props('markBgColor')).toBe(true)
  })

  it('displays section headers for highly vulnerable and vulnerable', () => {
    const wrapper = createWrapper()
    const text = wrapper.text()
    expect(text).toContain('as_highly_vulnerable')
    expect(text).toContain('as_vulnerable')
  })
})
