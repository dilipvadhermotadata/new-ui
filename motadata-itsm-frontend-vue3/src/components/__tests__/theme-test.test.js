import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('vue-router', () => ({
  useRoute: () => ({
    fullPath: '/test',
    query: {},
  }),
}))

vi.mock('@/composables/useBranding', () => ({
  useBrandingComposable: () => ({
    branding: ref({
      themeColorPalette: {},
    }),
  }),
}))

vi.mock('@/state/preference/preferenceStore', () => ({
  usePreferenceStore: () => ({}),
}))

vi.mock('@utils/color', () => ({
  getColorFadeValue: vi.fn((color) => `${color}-fade`),
  getContrastColor: vi.fn(() => '#1d2a3e'),
  getContrastRatio: vi.fn(() => 21),
}))

vi.mock('@modules/organization/views/theme/utils', () => ({
  transformColorPaletteForServer: vi.fn((palette) => palette),
  transformColorPaletteForClient: vi.fn((palette) => palette),
  defaultColorPalette: {
    helpdesk: {
      light_theme: {
        '--primary': '#123456',
        '--primary-alt': '#654321',
      },
      dark_theme: {
        '--primary': '#abcdef',
        '--primary-alt': '#fedcba',
      },
    },
  },
}))

import ThemeComponent from '@components/_base-theme-component.vue'

describe('FlotoThemeComponent', () => {
  beforeEach(() => {
    document.head.innerHTML = ''
  })

  afterEach(() => {
    document.head.innerHTML = ''
  })

  it('renders slot content without errors', () => {
    const wrapper = mount(ThemeComponent, {
      props: { portal: 'helpdesk' },
      attrs: { class: 'theme-wrapper' },
      slots: { default: '<span class="slot-content">content</span>' },
    })

    expect(wrapper.exists()).toBe(true)
    expect(wrapper.find('.slot-content').exists()).toBe(true)
    expect(wrapper.classes()).toContain('theme-wrapper')
  })

  it('creates the theme style tag on mount', () => {
    mount(ThemeComponent, {
      props: { portal: 'helpdesk' },
    })

    const styleTag = document.getElementById('custom-theme-style-tag')
    expect(styleTag).not.toBeNull()
  })

  it('writes root and dark theme CSS variables', () => {
    mount(ThemeComponent, {
      props: { portal: 'helpdesk' },
    })

    const styleTag = document.getElementById('custom-theme-style-tag')
    expect(styleTag?.innerText).toContain(':root')
    expect(styleTag?.innerText).toContain("[data-theme='dark-theme']")
    expect(styleTag?.innerText).toContain('--primary: #123456;')
    expect(styleTag?.innerText).toContain('--primary-button-hover-bg: #123456-fade;')
  })
})
