import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/utils/geo-reverse', () => ({
  reverseGeocode: vi.fn(() => Promise.resolve('Reverse Geocoded Place')),
}))

vi.mock('../../asset-api', () => ({
  updateApi: vi.fn(() => Promise.resolve({})),
}))

import GeolocationEditDrawer from '../../components/overview/geolocation-edit-drawer.vue'

const baseResource = {
  id: 1,
  type: 'asset_hardware',
  defaultLatitude: '10.1',
  defaultLongitude: '20.2',
  defaultLocationName: 'Old Place',
  geoLocationPreferenceType: 'default',
  geoLocationEnable: true,
}

const mountDrawer = (props = {}) =>
  shallowMount(GeolocationEditDrawer, {
    props: {
      open: true,
      resource: baseResource,
      moduleName: 'asset_hardware',
      disabled: false,
      ...props,
    },
  })

const state = (wrapper) => wrapper.vm.$.setupState

describe('GeolocationEditDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('seeds the form from the resource when opened', () => {
    const wrapper = mountDrawer()
    expect(state(wrapper).formData).toMatchObject({
      defaultLatitude: '10.1',
      defaultLongitude: '20.2',
      geoLocationPreferenceType: 'default',
      geoLocationEnable: true,
    })
  })

  it('defaults geoLocationPreferenceType to default and blanks lat/lng when absent from the resource', () => {
    const wrapper = mountDrawer({
      resource: { id: 2, type: 'asset_hardware' },
    })
    expect(state(wrapper).formData).toMatchObject({
      defaultLatitude: '',
      defaultLongitude: '',
      geoLocationPreferenceType: 'default',
    })
  })

  it('re-seeds the form data whenever the drawer is reopened', async () => {
    const wrapper = mountDrawer({ open: false })
    await wrapper.setProps({ resource: { ...baseResource, defaultLatitude: '99' }, open: false })
    // still closed: no reset yet
    expect(state(wrapper).formData.defaultLatitude).toBe('10.1')
    await wrapper.setProps({ open: true })
    expect(state(wrapper).formData.defaultLatitude).toBe('99')
  })

  it('computes pickedCoordinates only when both lat and lng are present', () => {
    expect(state(mountDrawer()).pickedCoordinates).toEqual({ lat: '10.1', lng: '20.2' })
    const wrapper = mountDrawer({ resource: { ...baseResource, defaultLongitude: '' } })
    expect(state(wrapper).pickedCoordinates).toEqual({})
  })

  it('handleCancel resets processing and emits update:open false', () => {
    const wrapper = mountDrawer()
    state(wrapper).processing = true
    state(wrapper).handleCancel()
    expect(state(wrapper).processing).toBe(false)
    expect(wrapper.emitted('update:open')).toEqual([[false]])
  })

  it('openMap clears any picked position and opens the map', () => {
    const wrapper = mountDrawer()
    state(wrapper).pickedPosition = { position: { lat: 1, lng: 2 } }
    state(wrapper).openMap()
    expect(state(wrapper).pickedPosition).toBeNull()
    expect(state(wrapper).mapOpen).toBe(true)
  })

  it('applyPickedPosition commits the picked lat/lng and closes the map', () => {
    const wrapper = mountDrawer()
    state(wrapper).mapOpen = true
    state(wrapper).pickedPosition = { position: { lat: 30, lng: 40 } }
    state(wrapper).applyPickedPosition()
    expect(state(wrapper).formData.defaultLatitude).toBe(30)
    expect(state(wrapper).formData.defaultLongitude).toBe(40)
    expect(state(wrapper).mapOpen).toBe(false)
  })

  it('applyPickedPosition leaves typed lat/lng untouched when nothing was picked', () => {
    const wrapper = mountDrawer()
    state(wrapper).mapOpen = true
    state(wrapper).applyPickedPosition()
    expect(state(wrapper).formData.defaultLatitude).toBe('10.1')
    expect(state(wrapper).formData.defaultLongitude).toBe('20.2')
    expect(state(wrapper).mapOpen).toBe(false)
  })

  it('triggerSubmit calls the form ref submit when idle', () => {
    const wrapper = mountDrawer()
    const submit = vi.fn()
    state(wrapper).formRef = { submit }
    state(wrapper).triggerSubmit()
    expect(submit).toHaveBeenCalled()
  })

  it('triggerSubmit is a no-op while already processing', () => {
    const wrapper = mountDrawer()
    const submit = vi.fn()
    state(wrapper).formRef = { submit }
    state(wrapper).processing = true
    state(wrapper).triggerSubmit()
    expect(submit).not.toHaveBeenCalled()
  })

  it('handleSubmit reverse-geocodes, saves with the resolved name, and emits refresh + close', async () => {
    const { reverseGeocode } = await import('@/utils/geo-reverse')
    const { updateApi } = await import('../../asset-api')
    const wrapper = mountDrawer()
    await state(wrapper).handleSubmit()
    expect(reverseGeocode).toHaveBeenCalledWith('10.1', '20.2')
    expect(updateApi).toHaveBeenCalledWith(
      'asset_hardware',
      expect.objectContaining({
        id: 1,
        type: 'asset_hardware',
        defaultLatitude: '10.1',
        defaultLongitude: '20.2',
        defaultLocationName: 'Reverse Geocoded Place',
      })
    )
    expect(wrapper.emitted('refresh')).toEqual([[['geolocation']]])
    expect(wrapper.emitted('update:open')).toEqual([[false]])
    expect(state(wrapper).processing).toBe(false)
  })

  it('handleSubmit sets processing true while in flight', () => {
    const wrapper = mountDrawer()
    const promise = state(wrapper).handleSubmit()
    expect(state(wrapper).processing).toBe(true)
    return promise
  })

  it('handleSubmit logs and stops processing when the save fails, without emitting refresh/close', async () => {
    const { updateApi } = await import('../../asset-api')
    updateApi.mockRejectedValueOnce(new Error('boom'))
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mountDrawer()
    await state(wrapper).handleSubmit()
    expect(errorSpy).toHaveBeenCalled()
    expect(wrapper.emitted('refresh')).toBeUndefined()
    expect(wrapper.emitted('update:open')).toBeUndefined()
    expect(state(wrapper).processing).toBe(false)
    errorSpy.mockRestore()
  })

  it('opening the map view triggers a LeafletGeoMap render with current coordinates', async () => {
    const wrapper = mountDrawer()
    state(wrapper).mapOpen = true
    await flushPromises()
    expect(wrapper.findComponent({ name: 'LeafletGeoMap' }).exists()).toBe(true)
  })
})
