import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount as fullMount, flushPromises } from '@vue/test-utils'
import { slotStubs, scopedStub } from '../../__tests__/slot-stubs'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockGetBrandingByIdApi = vi.fn().mockResolvedValue({ id: 1, name: 'portal' })
const mockUpdateBrandingByIdApi = vi.fn().mockResolvedValue({ id: 1 })

vi.mock('@/modules/it-infrastructure/api/support-portal-crud-api', () => ({
  getBrandingByIdApi: (...a) => mockGetBrandingByIdApi(...a),
  updateBrandingByIdApi: (...a) => mockUpdateBrandingByIdApi(...a),
}))
vi.mock('@/modules/organization/views/branding-details.vue', () => ({
  default: { template: '<div />', name: 'BrandingDetails' },
}))
vi.mock('@/modules/organization/views/theme/theme.vue', () => ({
  default: { template: '<div />', name: 'Theme' },
}))
vi.mock('@/modules/organization/views/theme/static-pages.vue', () => ({
  default: { template: '<div />', name: 'StaticPages' },
}))

import BrandingDrawer from '../branding-drawer.vue'

function mount(props = {}) {
  return shallowMount(BrandingDrawer, {
    props: { brandingId: 42, ...props },
  })
}

describe('BrandingDrawer component', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('starts with isDrawerOpen false', () => {
    expect(mount().vm.isDrawerOpen).toBe(false)
  })

  it('starts with currentTabKey details', () => {
    expect(mount().vm.currentTabKey).toBe('details')
  })

  it('triggerAction emits trigger', async () => {
    vi.useFakeTimers()
    const wrapper = mount()
    await wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.useRealTimers()
  })

  it('triggerAction calls getBrandingByIdApi with brandingId', async () => {
    const wrapper = mount()
    await wrapper.vm.triggerAction()
    await new Promise((r) => setTimeout(r, 150))
    expect(mockGetBrandingByIdApi).toHaveBeenCalledWith(42)
  })

  it('handleDrawer closes drawer and resets tab', () => {
    const wrapper = mount()
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.currentTabKey = 'theme'
    wrapper.vm.handleDrawer()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    expect(wrapper.vm.currentTabKey).toBe('details')
  })

  it('handleSubmit calls updateBrandingByIdApi', async () => {
    const wrapper = mount()
    wrapper.vm.formData = { name: 'updated' }
    await wrapper.vm.handleSubmit()
    expect(mockUpdateBrandingByIdApi).toHaveBeenCalledWith({ name: 'updated' }, 42)
  })

  describe('rendered drawer', () => {
    const hide = vi.fn()
    const submit = vi.fn()
    const handlePreview = vi.fn()
    const handleReset = vi.fn()
    const handleRestToDefault = vi.fn()
    const mountFull = () =>
      fullMount(BrandingDrawer, {
        props: { brandingId: 42 },
        global: {
          stubs: {
            ...slotStubs([
              'FlotoAnchorLink',
              'MIcon',
              'MAffix',
              'MTab',
              'MTabPane',
              'MButton',
              'BrandingDetails',
            ]),
            FlotoDrawerForm: scopedStub('FlotoDrawerForm', { hide, submit }),
            Theme: scopedStub('Theme', {}, { handlePreview, handleReset }),
            StaticPages: scopedStub('StaticPages', {}, { handleRestToDefault }),
          },
        },
      })

    beforeEach(() => {
      ;[hide, submit, handlePreview, handleReset, handleRestToDefault].forEach((f) => f.mockClear())
    })

    it('loads the branding on click and renders the details tab', async () => {
      vi.useFakeTimers()
      const wrapper = mountFull()
      await wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
      await vi.advanceTimersByTimeAsync(100)
      vi.useRealTimers()
      await flushPromises()
      expect(wrapper.vm.isDrawerOpen).toBe(true)
      expect(wrapper.vm.formData).toEqual({ id: 1, name: 'portal' })
      expect(wrapper.findComponent({ name: 'BrandingDetails' }).exists()).toBe(true)
      expect(wrapper.find('#preview-btn').exists()).toBe(false)
    })

    it('shows theme actions and delegates preview, reset and palette changes', async () => {
      const wrapper = mountFull()
      wrapper.vm.currentTabKey = 'theme'
      await wrapper.vm.$nextTick()
      await wrapper.find('#preview-btn').trigger('click')
      await wrapper.find('#reset-btn').trigger('click')
      expect(handlePreview).toHaveBeenCalled()
      expect(handleReset).toHaveBeenCalled()
      await wrapper.findComponent({ name: 'Theme' }).vm.$emit('change', { primary: '#fff' })
      expect(wrapper.vm.formData.themeColorPalette).toEqual({
        'support-portal': { primary: '#fff' },
      })
    })

    it('shows static pages, stores customization and resets to default', async () => {
      const wrapper = mountFull()
      wrapper.vm.currentTabKey = 'static-pages'
      await wrapper.vm.$nextTick()
      await wrapper.findComponent({ name: 'StaticPages' }).vm.$emit('update:modelValue', [{ k: 1 }])
      expect(wrapper.vm.formData.pagesCustomization).toEqual([{ k: 1 }])
      const reset = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.text() === 'reset_to_default')
      await reset.vm.$emit('click')
      expect(handleRestToDefault).toHaveBeenCalled()
    })

    it('submits, cancels and hides through the drawer form', async () => {
      const wrapper = mountFull()
      await wrapper.find('#submit-btn').trigger('click')
      await wrapper.find('#cancel-btn').trigger('click')
      expect(submit).toHaveBeenCalled()
      expect(hide).toHaveBeenCalled()
      wrapper.vm.isDrawerOpen = true
      await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
      await flushPromises()
      expect(mockUpdateBrandingByIdApi).toHaveBeenCalled()
      expect(wrapper.vm.isDrawerOpen).toBe(false)
      wrapper.vm.isDrawerOpen = true
      await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('hide')
      expect(wrapper.vm.isDrawerOpen).toBe(false)
    })
  })
})
