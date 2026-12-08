import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@src/components/geolocation-drawer.vue', () => ({
  default: { template: '<div />', name: 'GeolocationDrawer' },
}))

const mockCreateLocationsApi = vi.fn().mockResolvedValue({ id: 5, name: 'New Location' })
const mockUpdateLocationApi = vi.fn().mockResolvedValue({ id: 1, name: 'Updated Location' })

vi.mock('../../location-api', () => ({
  createLocationsApi: (...a) => mockCreateLocationsApi(...a),
  updateLocationApi: (...a) => mockUpdateLocationApi(...a),
}))

import LocationDrawer from '../location-drawer.vue'

function mount(props = {}) {
  return shallowMount(LocationDrawer, {
    props: { open: true, defaultValue: {}, ...props },
  })
}

describe('LocationDrawer component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('initializes location from defaultValue', () => {
    const wrapper = mount({ defaultValue: { id: 1, name: 'HQ' } })
    expect(wrapper.vm.location.name).toBe('HQ')
  })

  it('updates location when defaultValue changes', async () => {
    const wrapper = mount({ defaultValue: { id: 1, name: 'HQ' } })
    await wrapper.setProps({ defaultValue: { id: 2, name: 'Branch' } })
    expect(wrapper.vm.location.name).toBe('Branch')
  })

  it('getCoordinates returns empty object when no lat/lng', () => {
    const wrapper = mount({ defaultValue: {} })
    expect(wrapper.vm.getCoordinates).toEqual({})
  })

  it('getCoordinates returns lat/lng when both set', () => {
    const wrapper = mount({ defaultValue: { latitude: 23.5, longitude: 72.8 } })
    expect(wrapper.vm.getCoordinates).toEqual({ lat: 23.5, lng: 72.8 })
  })

  it('calls createLocationsApi for new location on submit', async () => {
    const wrapper = mount({ defaultValue: { name: 'New' } })
    wrapper.vm.onSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockCreateLocationsApi).toHaveBeenCalledWith({ name: 'New' })
  })

  it('calls updateLocationApi for existing location on submit', async () => {
    const wrapper = mount({ defaultValue: { id: 1, name: 'Existing' } })
    wrapper.vm.onSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockUpdateLocationApi).toHaveBeenCalledWith({ id: 1, name: 'Existing' })
  })

  it('handleAppendGeolocationData updates location coordinates', () => {
    const wrapper = mount()
    wrapper.vm.handleAppendGeolocationData({ latitude: 10.5, longitude: 20.3 })
    expect(wrapper.vm.location.latitude).toBe(10.5)
    expect(wrapper.vm.location.longitude).toBe(20.3)
  })

  it('latitudeValidationRules has required when longitude set but latitude empty', () => {
    const wrapper = mount({ defaultValue: { longitude: 72.8, latitude: '' } })
    expect(wrapper.vm.latitudeValidationRules.required).toBe(true)
  })

  it('latitudeValidationRules is empty when both lat and lng set', () => {
    const wrapper = mount({ defaultValue: { longitude: 72.8, latitude: 23.5 } })
    expect(wrapper.vm.latitudeValidationRules).toEqual({})
  })

  it('longitudeValidationRules has required when latitude set but longitude empty', () => {
    const wrapper = mount({ defaultValue: { latitude: 23.5, longitude: '' } })
    expect(wrapper.vm.longitudeValidationRules.required).toBe(true)
  })

  it('longitudeValidationRules is empty when both lat and lng set', () => {
    const wrapper = mount({ defaultValue: { longitude: 72.8, latitude: 23.5 } })
    expect(wrapper.vm.longitudeValidationRules).toEqual({})
  })

  it('emits update event for existing location', async () => {
    const wrapper = mount({ defaultValue: { id: 1, name: 'X' } })
    wrapper.vm.onSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.emitted('update')).toBeTruthy()
    expect(wrapper.emitted('add')).toBeFalsy()
  })

  it('emits add event for new location', async () => {
    const wrapper = mount({ defaultValue: { name: 'New' } })
    wrapper.vm.onSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.emitted('add')).toBeTruthy()
    expect(wrapper.emitted('update')).toBeFalsy()
  })

  it('emits hide after submit', async () => {
    const wrapper = mount({ defaultValue: { name: 'X' } })
    wrapper.vm.onSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.emitted('hide')).toBeTruthy()
  })

  it('processing is true during submit', () => {
    const wrapper = mount({ defaultValue: { name: 'X' } })
    wrapper.vm.onSubmit()
    expect(wrapper.vm.processing).toBe(true)
  })

  it('processing is false after submit', async () => {
    const wrapper = mount({ defaultValue: { name: 'X' } })
    wrapper.vm.onSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.processing).toBe(false)
  })

  it('passes parentId when parent prop is set', async () => {
    const wrapper = mount({ defaultValue: { name: 'Child' }, parent: { id: 50 } })
    wrapper.vm.onSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockCreateLocationsApi).toHaveBeenCalledWith(
      expect.objectContaining({ parentId: 50 })
    )
  })

  it('handleAppendGeolocationData preserves existing location fields', () => {
    const wrapper = mount({ defaultValue: { name: 'Test', address: '123 Main' } })
    wrapper.vm.handleAppendGeolocationData({ latitude: 10, longitude: 20 })
    expect(wrapper.vm.location.name).toBe('Test')
    expect(wrapper.vm.location.address).toBe('123 Main')
    expect(wrapper.vm.location.latitude).toBe(10)
  })

  it('getCoordinates returns empty when only latitude set', () => {
    const wrapper = mount({ defaultValue: { latitude: 23.5 } })
    expect(wrapper.vm.getCoordinates).toEqual({})
  })

  it('getCoordinates returns empty when only longitude set', () => {
    const wrapper = mount({ defaultValue: { longitude: 72.8 } })
    expect(wrapper.vm.getCoordinates).toEqual({})
  })
})
