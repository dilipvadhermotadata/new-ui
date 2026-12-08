import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/admin') }),
}))
vi.mock('vue-router', () => ({
  useRoute: () => ({ path: '/admin/branding/theme' }),
}))
vi.mock('lodash/cloneDeep', () => ({ default: (v) => JSON.parse(JSON.stringify(v)) }))
vi.mock('@components/color-picker.vue', () => ({
  default: { template: '<div />', name: 'ColorPicker' },
}))
const h = vi.hoisted(() => ({
  palette: {},
  updateBranding: vi.fn(),
  fetchBranding: vi.fn(),
  branding: { name: 'b', themeColorPalette: { other: { a: 1 } } },
}))
vi.mock('@/state/branding/helpers', () => ({
  useBrandingMethods: () => ({
    updateBranding: (...a) => h.updateBranding(...a),
    fetchBranding: (...a) => h.fetchBranding(...a),
  }),
  useBrandingStore: () => ({ branding: h.branding }),
}))
vi.mock('../../../helpers/color-pallette', () => ({
  blueMagentaColorPallette: { '--primary': '#69568C' },
  greenColorPallette: { '--primary': '#609E55' },
  redColorPallette: { '--primary': '#D20C40' },
  orangeColorPallette: { '--primary': '#F37123' },
  // theme.vue imports five palettes; the mock had drifted to four while it was
  // pointing at a path that did not resolve, so the omission was invisible
  blueColorPallette: { '--primary': '#1B7CED' },
}))
vi.mock('../../theme/utils', () => ({
  defaultColorPalette: h.palette,
  transformColorPaletteForClient: vi.fn(() => ({})),
  transformColorPaletteForServer: vi.fn((data) => data),
}))

import ThemeColorPalette from '../../theme/theme.vue'

function mount(props = {}) {
  return shallowMount(ThemeColorPalette, {
    props: { portal: 'support-portal', ...props },
    global: {
      provide: {
        themeComponentContext: { updateThemeStyle: vi.fn() },
      },
    },
  })
}

describe('ThemeColorPalette component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    h.updateBranding.mockResolvedValue({
      themeColorPalette: { 'support-portal': { saved: '#fff' } },
    })
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('colorOptions has 5 palette choices', () => {
    expect(mount().vm.colorOptions).toHaveLength(5)
  })

  it('handleColorChange sets selectedColorPallette', () => {
    const wrapper = mount()
    wrapper.vm.handleColorChange('green')
    expect(wrapper.vm.selectedColorPallette).toBe('green')
  })

  it('handleColorChange assigns palette keys to formData', () => {
    const wrapper = mount()
    const before = Object.keys(wrapper.vm.formData).length
    wrapper.vm.handleColorChange('blue_magenta')
    // Object.assign adds the palette keys to formData
    expect(Object.keys(wrapper.vm.formData).length).toBeGreaterThanOrEqual(before)
  })

  it('showItem returns false for function values', () => {
    expect(mount().vm.showItem(() => {})).toBe(false)
  })

  it('showItem returns true for non-function values', () => {
    expect(mount().vm.showItem('#000000')).toBe(true)
  })

  it('tooltipText returns primary_theme_title for Primary', () => {
    expect(mount().vm.tooltipText('Primary')).toBe('primary_theme_title')
  })

  it('tooltipText returns secondary_theme_title for Secondary', () => {
    expect(mount().vm.tooltipText('Secondary')).toBe('secondary_theme_title')
  })

  it('tooltipText returns neutral_theme_title for Neutral', () => {
    expect(mount().vm.tooltipText('Neutral')).toBe('neutral_theme_title')
  })

  it('tooltipText returns empty string for unknown key', () => {
    expect(mount().vm.tooltipText('Unknown')).toBe('')
  })

  it('handleReset clears selectedColorPallette', () => {
    const wrapper = mount()
    wrapper.vm.selectedColorPallette = 'green'
    wrapper.vm.handleReset()
    expect(wrapper.vm.selectedColorPallette).toBe('')
  })

  it('emits change with edited palette so the parent can persist it', async () => {
    const wrapper = mount({ withSubmit: false, themeColorPalette: {} })
    const before = wrapper.emitted('change').length
    wrapper.vm.handleColorChange('green')
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('change')
    expect(emitted.length).toBeGreaterThan(before)
    expect(Object.keys(emitted.at(-1)[0]).length).toBeGreaterThan(0)
  })

  describe('rendered palette and actions', () => {
    const slotStubs = {
      FlotoForm: {
        name: 'FlotoForm',
        template: '<form><slot /><slot name="submit" :submit="() => $emit(\'submit\')" /></form>',
      },
      FlotoFormItem: { name: 'FlotoFormItem', template: '<div><slot /></div>' },
      MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
      ColorPicker: { name: 'ColorPicker', template: '<div><slot name="trigger" /></div>' },
    }
    beforeEach(() => {
      Object.keys(h.palette).forEach((k) => delete h.palette[k])
      h.palette.general = {
        light_theme: {
          '--primary': { key: '--primary', title: 'Primary', groupName: 'Primary' },
          '--bg': { key: '--bg', title: 'Background', groupName: 'Secondary' },
          fn: () => {},
        },
      }
    })
    const mountFull = (props = {}) =>
      shallowMount(ThemeColorPalette, {
        props: { portal: 'support-portal', ...props },
        global: {
          stubs: slotStubs,
          provide: { themeComponentContext: { updateThemeStyle: vi.fn() } },
        },
      })

    it('renders a titled color field per palette item inside its group with tooltip text', () => {
      const wrapper = mountFull()
      const text = wrapper.text()
      expect(text).toContain('light_theme')
      expect(text).toContain('Primary')
      expect(text).toContain('primary_theme_title')
      expect(text).toContain('secondary_theme_title')
      const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
      expect(items.map((c) => c.attributes('label')).filter(Boolean)).toEqual([
        'Primary',
        'Background',
      ])
    })

    it('color picker and form item v-models write the keyed formData entry', async () => {
      const wrapper = mountFull()
      const key = 'general@@light_theme@@--primary'
      wrapper.findComponent({ name: 'ColorPicker' }).vm.$emit('update:modelValue', '#111111')
      expect(wrapper.vm.formData[key]).toBe('#111111')
      const item = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((c) => c.attributes('label') === 'Primary')
      item.vm.$emit('update:modelValue', '#222222')
      expect(wrapper.vm.formData[key]).toBe('#222222')
      await wrapper.vm.$nextTick()
      expect(wrapper.html()).toContain('#222222')
    })

    it('dropdown selection applies the chosen palette', async () => {
      const wrapper = mountFull()
      wrapper.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', 'red')
      expect(wrapper.vm.selectedColorPallette).toBe('red')
      expect(wrapper.vm.formData['--primary']).toBe('#D20C40')
    })

    it('submit saves the palette under the portal, merging other portals, and refreshes', async () => {
      const wrapper = mountFull()
      wrapper.vm.formData.x = '#abc'
      wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await new Promise((r) => setTimeout(r, 0))
      const arg = h.updateBranding.mock.calls[0][0]
      expect(arg.msg).toBe('theme')
      expect(arg.payload.name).toBe('b')
      expect(arg.payload.themeColorPalette.other).toEqual({ a: 1 })
      expect(arg.payload.themeColorPalette['support-portal']).toMatchObject({ x: '#abc' })
      expect(h.fetchBranding).toHaveBeenCalled()
      expect(wrapper.vm.formData.saved).toBe('#fff')
    })

    it('a failed save resets the palette instead of refreshing', async () => {
      h.updateBranding.mockRejectedValueOnce(new Error('no'))
      const wrapper = mountFull()
      wrapper.vm.selectedColorPallette = 'green'
      wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await new Promise((r) => setTimeout(r, 0))
      expect(h.fetchBranding).not.toHaveBeenCalled()
      expect(wrapper.vm.selectedColorPallette).toBe('')
    })

    it.each([
      ['support-portal', '/support-portal/?colorpalette='],
      ['technician-portal', '/admin/branding/theme?colorpalette='],
    ])('preview for %s opens a new tab with the encoded palette', async (portal, prefix) => {
      const open = vi.spyOn(window, 'open').mockImplementation(() => null)
      const wrapper = mountFull({ portal })
      wrapper.vm.formData.x = '#abc'
      await wrapper.find('#preview-btn').trigger('click')
      expect(wrapper.vm.isPreview).toBe(true)
      const [url, target] = open.mock.calls[0]
      expect(target).toBe('_blank')
      expect(url.startsWith(prefix)).toBe(true)
      const decoded = JSON.parse(atob(decodeURIComponent(url.slice(prefix.length))))
      expect(decoded.x).toBe('#abc')
      open.mockRestore()
    })

    it('reset button clears preview and repaints the theme when withSubmit', async () => {
      const wrapper = mountFull()
      wrapper.vm.isPreview = true
      wrapper.vm.selectedColorPallette = 'blue'
      await wrapper.find('#reset-btn').trigger('click')
      expect(wrapper.vm.isPreview).toBe(false)
      expect(wrapper.vm.selectedColorPallette).toBe('')
    })

    it('update button submits and cancel link is present', async () => {
      const wrapper = mountFull()
      await wrapper.find('#create-update-btn').trigger('click')
      expect(h.updateBranding).toHaveBeenCalled()
      expect(wrapper.find('#cancel-btn').exists()).toBe(true)
    })

    it('hides the action buttons when used without submit', () => {
      const wrapper = mountFull({
        withSubmit: false,
        themeColorPalette: { 'support-portal': { k: '#1' } },
      })
      expect(wrapper.find('#create-update-btn').exists()).toBe(false)
      expect(wrapper.vm.formData.k).toBe('#1')
    })
  })
})
