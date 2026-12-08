/**
 * Test type: Component
 * Covers: usb-detection-configuration-drawer.vue — trigger fetches both APIs,
 * checkbox toggles supportedDeviceTypes (Uniq), submit calls update API +
 * emits refresh, cancel closes.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

const getConfigMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ supportedDeviceTypes: ['usb_keyboard'] })
)
const getSupportedDataMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue(['usb_keyboard', 'usb_mouse', 'usb_storage'])
)
const updateConfigMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ supportedDeviceTypes: ['usb_keyboard', 'usb_mouse'] })
)

vi.mock('../../email-notification-api', () => ({
  getUSBDetectionConfigurationApi: getConfigMock,
  getUSBDetectionSupportedDataApi: getSupportedDataMock,
  updateUSBDetectionConfigurationApi: updateConfigMock,
}))

import USBDetectionDrawer from '../../components/usb-detection-configuration-drawer.vue'

const drawerFormStub = {
  name: 'FlotoDrawerForm',
  props: ['open'],
  emits: ['submit', 'cancel'],
  template: `
    <div class="stub-drawer-form" :data-open="open">
      <slot name="header" />
      <slot />
      <slot name="actions" :submit="() => $emit('submit')" :hide="() => $emit('cancel')" />
    </div>
  `,
}

const contentLoaderStub = {
  name: 'FlotoContentLoader',
  props: ['loading'],
  template: '<div class="stub-loader"><slot /></div>',
}

const mountDrawer = (props = {}) =>
  mount(USBDetectionDrawer, {
    props: { notification: { id: 7 }, ...props },
    global: {
      stubs: {
        FlotoDrawerForm: drawerFormStub,
        FlotoContentLoader: contentLoaderStub,
      },
    },
  })

describe('USBDetectionConfigurationDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    getConfigMock.mockReset().mockResolvedValue({ supportedDeviceTypes: ['usb_keyboard'] })
    getSupportedDataMock
      .mockReset()
      .mockResolvedValue(['usb_keyboard', 'usb_mouse', 'usb_storage'])
    updateConfigMock.mockReset().mockResolvedValue({ supportedDeviceTypes: [] })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('starts with the drawer closed', () => {
    const wrapper = mountDrawer()
    expect(wrapper.find('.stub-drawer-form').attributes('data-open')).toBe('false')
  })

  it('opens drawer 400ms after trigger is clicked, fetches config + supported data', async () => {
    const wrapper = mountDrawer()
    await wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    expect(wrapper.find('.stub-drawer-form').attributes('data-open')).toBe('false')

    await vi.advanceTimersByTimeAsync(400)
    await wrapper.vm.$nextTick()

    expect(wrapper.find('.stub-drawer-form').attributes('data-open')).toBe('true')
    expect(getConfigMock).toHaveBeenCalledTimes(1)
    expect(getSupportedDataMock).toHaveBeenCalledTimes(1)
  })

  it('renders one checkbox per supported device type after fetch', async () => {
    const wrapper = mountDrawer()
    await wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    await vi.advanceTimersByTimeAsync(400)
    await wrapper.vm.$nextTick()
    await new Promise((r) => process.nextTick(r))
    await wrapper.vm.$nextTick()

    const checkboxes = wrapper.findAllComponents({ name: 'MCheckbox' })
    expect(checkboxes.length).toBe(3)
  })

  it('appends a device type via Uniq when checked', async () => {
    const wrapper = mountDrawer()
    await wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    await vi.advanceTimersByTimeAsync(400)
    await wrapper.vm.$nextTick()
    await new Promise((r) => process.nextTick(r))
    await wrapper.vm.$nextTick()

    const checkboxes = wrapper.findAllComponents({ name: 'MCheckbox' })
    // Toggle 'usb_mouse' on (was off in initial config)
    await checkboxes[1].vm.$emit('change', true)
    await wrapper.vm.$nextTick()

    // Submit and inspect payload
    wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await wrapper.vm.$nextTick()
    expect(updateConfigMock).toHaveBeenCalledWith(
      expect.objectContaining({ supportedDeviceTypes: expect.arrayContaining(['usb_keyboard', 'usb_mouse']) }),
      7
    )
  })

  it('removes a device type via filter when unchecked', async () => {
    const wrapper = mountDrawer()
    await wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    await vi.advanceTimersByTimeAsync(400)
    await wrapper.vm.$nextTick()
    await new Promise((r) => process.nextTick(r))
    await wrapper.vm.$nextTick()

    const checkboxes = wrapper.findAllComponents({ name: 'MCheckbox' })
    // Toggle 'usb_keyboard' off
    await checkboxes[0].vm.$emit('change', false)
    await wrapper.vm.$nextTick()

    wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await wrapper.vm.$nextTick()
    expect(updateConfigMock.mock.calls[0][0].supportedDeviceTypes).not.toContain('usb_keyboard')
  })

  it('emits refresh + closes drawer on successful submit', async () => {
    const wrapper = mountDrawer()
    await wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    await vi.advanceTimersByTimeAsync(400)
    await wrapper.vm.$nextTick()

    wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await new Promise((r) => process.nextTick(r))
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('refresh')).toBeTruthy()
    expect(wrapper.find('.stub-drawer-form').attributes('data-open')).toBe('false')
  })

  it('passes notification.id to update API', async () => {
    const wrapper = mountDrawer({ notification: { id: 99 } })
    await wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    await vi.advanceTimersByTimeAsync(400)
    await wrapper.vm.$nextTick()

    wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await wrapper.vm.$nextTick()

    expect(updateConfigMock).toHaveBeenCalledWith(expect.any(Object), 99)
  })

  it('closes drawer on cancel without calling update API', async () => {
    const wrapper = mountDrawer()
    await wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    await vi.advanceTimersByTimeAsync(400)
    await wrapper.vm.$nextTick()

    wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.stub-drawer-form').attributes('data-open')).toBe('false')
    expect(updateConfigMock).not.toHaveBeenCalled()
  })
})
