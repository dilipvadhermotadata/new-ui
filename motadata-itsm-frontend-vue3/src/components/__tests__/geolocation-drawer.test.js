import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const mockGetGeolocationCoordinatesApi = vi.fn()

vi.mock('@/modules/asset/asset-api', () => ({
  getGeolocationCoordinatesApi: (...args) =>
    mockGetGeolocationCoordinatesApi(...args),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
  }),
}))

vi.mock('@/components/map/leaflet-geo-map.vue', () => ({
  default: {
    name: 'LeafletGeoMap',
    props: [
      'allLocations', 'coordinates', 'allowLocationSelection',
      'allowTooltip', 'allowSearch', 'tooltipData', 'allowAssetDetailView',
    ],
    emits: ['change'],
    template: '<div class="mock-leaflet-geo-map" />',
  },
}))

import GeolocationDrawer from '@components/geolocation-drawer.vue'

describe('GeolocationDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mount(GeolocationDrawer, {
      props: { show: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('calls getGeolocationCoordinatesApi on mount when getLocations is true', async () => {
    mockGetGeolocationCoordinatesApi.mockResolvedValueOnce({
      items: [
        { id: 1, latitude: 40.7, longitude: -74.0, locationName: 'NYC', name: 'A001', assetTypeId: 5, displayName: 'Server' },
      ],
    })

    mount(GeolocationDrawer, {
      props: { show: true, getLocations: true },
    })

    await vi.waitFor(() => {
      expect(mockGetGeolocationCoordinatesApi).toHaveBeenCalledWith({ ids: [] })
    })
  })

  it('passes selectedItemIds as filter when fetching coordinates', async () => {
    mockGetGeolocationCoordinatesApi.mockResolvedValueOnce({ items: [] })

    mount(GeolocationDrawer, {
      props: { show: true, getLocations: true, selectedItemIds: [1, 2] },
    })

    await vi.waitFor(() => {
      expect(mockGetGeolocationCoordinatesApi).toHaveBeenCalledWith({ ids: [1, 2] })
    })
  })

  it('uses allLocations prop when getLocations is false', () => {
    const locations = [{ id: 1, latLng: { lat: 40, lng: -74 } }]
    const wrapper = mount(GeolocationDrawer, {
      props: { show: true, getLocations: false, allLocations: locations },
    })
    expect(mockGetGeolocationCoordinatesApi).not.toHaveBeenCalled()
    const state = wrapper.vm.$.setupState
    expect(state.preparedLocations).toEqual(locations)
  })

  it('maps API response to location objects', async () => {
    mockGetGeolocationCoordinatesApi.mockResolvedValueOnce({
      items: [
        { id: 10, latitude: 51.5, longitude: -0.12, locationName: 'London', name: 'A010', assetTypeId: 3, displayName: 'Router' },
      ],
    })

    const wrapper = mount(GeolocationDrawer, {
      props: { show: true, getLocations: true },
    })

    await vi.waitFor(() => {
      const state = wrapper.vm.$.setupState
      expect(state.preparedLocations).toEqual([
        {
          id: 10,
          latLng: { lat: 51.5, lng: -0.12 },
          locationName: 'London',
          assetId: 'A010',
          assetType: 3,
          assetName: 'Router',
        },
      ])
    })
  })

  it('handleCurrentPosition sets currentPosition from position event', () => {
    const wrapper = mount(GeolocationDrawer, {
      props: { show: true },
    })
    const state = wrapper.vm.$.setupState
    state.handleCurrentPosition({
      address: '123 Main St,Springfield,IL',
      position: { lat: 39.78, lng: -89.65 },
    })
    expect(state.currentPosition.name).toBe('123 Main St')
    expect(state.currentPosition.description).toBe('123 Main St,Springfield,IL')
    expect(state.currentPosition.latitude).toBe(39.78)
    expect(state.currentPosition.longitude).toBe(-89.65)
  })

  it('handleDone emits getGeolocationDetails and calls hide', () => {
    const wrapper = mount(GeolocationDrawer, {
      props: { show: true },
    })
    const state = wrapper.vm.$.setupState
    state.currentPosition = { latitude: 10, longitude: 20 }

    const hideFn = vi.fn()
    state.handleDone(hideFn)

    expect(wrapper.emitted('getGeolocationDetails')).toEqual([
      [{ latitude: 10, longitude: 20 }],
    ])
    expect(hideFn).toHaveBeenCalled()
  })

  it('initializes with empty currentPosition and processing false', () => {
    const wrapper = mount(GeolocationDrawer, {
      props: { show: true },
    })
    const state = wrapper.vm.$.setupState
    expect(state.processing).toBe(false)
    expect(state.currentPosition).toEqual({})
  })
})
