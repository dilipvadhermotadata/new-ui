import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const mockGetEnabledLanguagesApi = vi.fn().mockResolvedValue([])

vi.mock('@modules/support-console/api/language-preference-api', () => ({
  getEnabledLanguagesApi: (...args) => mockGetEnabledLanguagesApi(...args),
}))

vi.mock('@utils/language-map', () => ({
  LANGUAGE_MAP: { en: 'en', ar: 'ar' },
}))

import FlotoLanguageSelector from '../_base-language-selector.vue'

describe('FlotoLanguageSelector', () => {
  beforeEach(() => {
    mockGetEnabledLanguagesApi.mockClear()
    mockGetEnabledLanguagesApi.mockResolvedValue([])
  })

  const mountComponent = (props = {}) => {
    return shallowMount(FlotoLanguageSelector, {
      props: {
        ...props,
      },
      global: {
        mocks: {
          $t: (k) => k,
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoDropdownPicker', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.exists()).toBe(true)
  })

  it('calls getEnabledLanguagesApi on mount', async () => {
    mountComponent()
    await flushPromises()
    expect(mockGetEnabledLanguagesApi).toHaveBeenCalledTimes(1)
  })

  it('emits update:modelValue when item selected', async () => {
    mockGetEnabledLanguagesApi.mockResolvedValue([
      { key: 'en', value: 'English' },
      { key: 'ar', value: 'Arabic' },
    ])
    const wrapper = mountComponent({ modelValue: '' })
    await flushPromises()

    // Simulate handleSelected by calling the component's internal method
    // via the slot. We can trigger it by finding the menu-item slot content.
    // Since the FlotoDropdownPicker is stubbed, we invoke handleSelected directly.
    wrapper.vm.handleSelected({ key: 'ar', value: 'ar', name: 'Arabic' })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual(['ar'])
  })
})
