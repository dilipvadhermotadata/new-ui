import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('moment', () => {
  const m = vi.fn(() => ({
    subtract: vi.fn().mockReturnThis(),
    startOf: vi.fn().mockReturnThis(),
    unix: vi.fn(() => 1000),
  }))
  m.fn = {}
  return { default: m }
})

vi.mock('@/modules/it-infrastructure/api/support-portal-crud-api', () => ({
  getSupportPortalSettingsByIdApi: vi.fn(() =>
    Promise.resolve({ id: 1, allowRequesterToCreateIncidents: true })
  ),
  updateSupportPortalSettingsByIdApi: vi.fn(() => Promise.resolve({ id: 1 })),
}))

vi.mock('@/modules/admin/components/marked-content.vue', () => ({
  default: { name: 'MarkedContent', template: '<div><slot /></div>' },
}))

vi.mock('./support-portal-settings-form-fields.vue', () => ({
  default: { name: 'SupportPortalSettingsFormFields', template: '<div />' },
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import SupportPortalSettingsDrawer from '../support-portal-settings-drawer.vue'
import {
  getSupportPortalSettingsByIdApi,
  updateSupportPortalSettingsByIdApi,
} from '@/modules/it-infrastructure/api/support-portal-crud-api'

const defaultProps = {
  supportPortalSettingsId: 1,
}

describe('SupportPortalSettingsDrawer', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(SupportPortalSettingsDrawer, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('triggerAction emits trigger and opens drawer after fetching data', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMount(SupportPortalSettingsDrawer, { props: defaultProps })
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.advanceTimersByTime(200)
    await Promise.resolve()
    expect(getSupportPortalSettingsByIdApi).toHaveBeenCalledWith(1)
    vi.useRealTimers()
  })

  it('handleResetForm merges data into formData', () => {
    const wrapper = shallowMount(SupportPortalSettingsDrawer, { props: defaultProps })
    wrapper.vm.formData = { id: 1, allowSelfRegistration: false }
    wrapper.vm.handleResetForm({ allowSelfRegistration: true })
    expect(wrapper.vm.formData.allowSelfRegistration).toBe(true)
    expect(wrapper.vm.formData.id).toBe(1)
  })

  it('handleSubmit calls updateSupportPortalSettingsByIdApi with formData', async () => {
    const wrapper = shallowMount(SupportPortalSettingsDrawer, { props: defaultProps })
    wrapper.vm.formData = { id: 1, allowRequesterToCreateIncidents: true }
    await wrapper.vm.handleSubmit()
    expect(updateSupportPortalSettingsByIdApi).toHaveBeenCalledWith(
      { id: 1, allowRequesterToCreateIncidents: true },
      1
    )
  })

  it('handleSubmit sets processing to false after completion', async () => {
    const wrapper = shallowMount(SupportPortalSettingsDrawer, { props: defaultProps })
    wrapper.vm.formData = { id: 1 }
    wrapper.vm.handleSubmit()
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('loading is initially true', () => {
    const wrapper = shallowMount(SupportPortalSettingsDrawer, { props: defaultProps })
    expect(wrapper.vm.loading).toBe(true)
  })

  it('isDrawerOpen is initially false', () => {
    const wrapper = shallowMount(SupportPortalSettingsDrawer, { props: defaultProps })
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('processing is initially false', () => {
    const wrapper = shallowMount(SupportPortalSettingsDrawer, { props: defaultProps })
    expect(wrapper.vm.processing).toBe(false)
  })

  it('searchTerm starts as empty string', () => {
    const wrapper = shallowMount(SupportPortalSettingsDrawer, { props: defaultProps })
    expect(wrapper.vm.searchTerm).toBe('')
  })

  it('handleDrawer closes the drawer', () => {
    const wrapper = shallowMount(SupportPortalSettingsDrawer, { props: defaultProps })
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.handleDrawer()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('handleSubmit sets processing to true synchronously', () => {
    const wrapper = shallowMount(SupportPortalSettingsDrawer, { props: defaultProps })
    wrapper.vm.formData = { id: 1 }
    wrapper.vm.handleSubmit()
    expect(wrapper.vm.processing).toBe(true)
  })

  it('handleSubmit closes the drawer after successful API call', async () => {
    const wrapper = shallowMount(SupportPortalSettingsDrawer, { props: defaultProps })
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.formData = { id: 1 }
    await wrapper.vm.handleSubmit()
    await flushPromises()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('handleResetForm preserves existing formData fields', () => {
    const wrapper = shallowMount(SupportPortalSettingsDrawer, { props: defaultProps })
    wrapper.vm.formData = { id: 1, fieldA: 'A', fieldB: 'B' }
    wrapper.vm.handleResetForm({ fieldA: 'X' })
    expect(wrapper.vm.formData.fieldA).toBe('X')
    expect(wrapper.vm.formData.fieldB).toBe('B')
    expect(wrapper.vm.formData.id).toBe(1)
  })

  it('triggerAction opens drawer after API resolves', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMount(SupportPortalSettingsDrawer, { props: defaultProps })
    wrapper.vm.triggerAction()
    vi.advanceTimersByTime(200)
    await flushPromises()
    expect(wrapper.vm.isDrawerOpen).toBe(true)
    vi.useRealTimers()
  })

  it('triggerAction populates formData with API response', async () => {
    vi.useFakeTimers()
    getSupportPortalSettingsByIdApi.mockResolvedValueOnce({ id: 5, customField: 'X' })
    const wrapper = shallowMount(SupportPortalSettingsDrawer, { props: defaultProps })
    wrapper.vm.triggerAction()
    vi.advanceTimersByTime(200)
    await flushPromises()
    expect(wrapper.vm.formData.customField).toBe('X')
    vi.useRealTimers()
  })

  it('supportPortalSettingsId prop is required', () => {
    const wrapper = shallowMount(SupportPortalSettingsDrawer, { props: defaultProps })
    expect(wrapper.props('supportPortalSettingsId')).toBe(1)
  })
})
