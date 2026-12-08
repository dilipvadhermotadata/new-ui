import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => (v ? String(v) : '---')),
}))

vi.mock('@/modules/asset/asset-api.js', () => ({
  getGeolocationCoordinatesApi: vi.fn().mockResolvedValue({ items: [] }),
  updateGeolocationNameApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@utils/geo-reverse', () => ({
  reverseGeocode: vi.fn().mockResolvedValue('Resolved City'),
  isUnknown: vi.fn((name) => !name || name === 'Unknown'),
}))

vi.mock('@/components/map/leaflet-geo-map.vue', () => ({
  default: {
    name: 'LeafletGeoMap',
    props: ['allLocations'],
    template: '<div class="leaflet-geo-map" />',
  },
}))

import LocateOnMap from '../../components/locate-on-map.vue'

describe('LocateOnMap', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const wrap = (overrides = {}) =>
    shallowMount(LocateOnMap, {
      props: {
        resource: { id: 1 },
        defaultLocationName: '',
        disabled: false,
        ...overrides,
      },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with empty preparedLocations', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.preparedLocations).toEqual([])
  })

  it('shows FlotoNoData once the fetch returns no locations', async () => {
    const wrapper = wrap()
    expect(wrapper.vm.$.setupState.loading).toBe(true)
    vi.runAllTimers()
    await flushPromises()
    expect(wrapper.vm.$.setupState.loading).toBe(false)
    expect(wrapper.findComponent({ name: 'FlotoNoData' }).exists()).toBe(true)
  })

  it('reports how many positions it found once the fetch settles', async () => {
    const wrapper = wrap()
    vi.runAllTimers()
    await flushPromises()
    expect(wrapper.emitted('loaded')).toEqual([[0]])
  })

  it('lastSyncTime returns --- when no locations', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.lastSyncTime).toBe('---')
  })

  const withResourceDefaults = {
    id: 1,
    defaultLocationName: 'Ahmedabad, Gujarat, India',
    defaultLatitude: '23.0225',
    defaultLongitude: '72.5714',
  }

  it('reads the sync location as the address followed by its coordinates', () => {
    const state = wrap({ resource: withResourceDefaults }).vm.$.setupState
    expect(state.lastSyncLocationLabel).toBe('Ahmedabad, Gujarat, India (23.0225° N, 72.5714° E)')
  })

  it('captions the map with the place and coordinates on one line', () => {
    const state = wrap({ resource: withResourceDefaults }).vm.$.setupState
    expect(state.footerLabel).toBe('Ahmedabad, Gujarat, India · 23.0225° N, 72.5714° E')
  })

  it('drops the caption and the map link when there is nothing to point at', () => {
    const state = wrap({ resource: { id: 1 } }).vm.$.setupState
    expect(state.footerLabel).toBe('')
    expect(state.openStreetMapUrl).toBe('')
  })

  it('links out to the reported coordinates', () => {
    const state = wrap({ resource: withResourceDefaults }).vm.$.setupState
    expect(state.openStreetMapUrl).toContain('mlat=23.0225')
    expect(state.openStreetMapUrl).toContain('mlon=72.5714')
  })

  it('geolocationLastSyncLocation returns null when no locations and no resource defaults', () => {
    const wrapper = wrap({ resource: { id: 1 } })
    const state = wrapper.vm.$.setupState
    expect(state.geolocationLastSyncLocation).toBeNull()
  })

  it('geolocationLastSyncLocation returns from resource defaults', () => {
    const wrapper = wrap({
      resource: {
        id: 1,
        defaultLocationName: 'Test City',
        defaultLatitude: '10.0',
        defaultLongitude: '20.0',
      },
    })
    const state = wrapper.vm.$.setupState
    const loc = state.geolocationLastSyncLocation
    expect(loc).not.toBeNull()
    expect(loc.address).toBe('Test City')
    expect(loc.latLng.lat).toBe('10.0')
  })

  it('calls getGeolocationCoordinatesApi after timeout on mount', async () => {
    const { getGeolocationCoordinatesApi } = await import('@/modules/asset/asset-api.js')
    wrap()
    vi.advanceTimersByTime(200)
    await flushPromises()
    expect(getGeolocationCoordinatesApi).toHaveBeenCalled()
  })

  it('passes resource.id as filter when calling API', async () => {
    const { getGeolocationCoordinatesApi } = await import('@/modules/asset/asset-api.js')
    wrap({ resource: { id: 99 } })
    vi.advanceTimersByTime(200)
    await flushPromises()
    expect(getGeolocationCoordinatesApi).toHaveBeenCalledWith({ ids: 99 })
  })

  it('passes empty filter when no resource id', async () => {
    const { getGeolocationCoordinatesApi } = await import('@/modules/asset/asset-api.js')
    wrap({ resource: {} })
    vi.advanceTimersByTime(200)
    await flushPromises()
    expect(getGeolocationCoordinatesApi).toHaveBeenCalledWith({})
  })

  it('accepts disabled prop', () => {
    const wrapper = wrap({ disabled: true })
    expect(wrapper.props('disabled')).toBe(true)
  })

  it('renders LeafletGeoMap once resolved locations are assigned', async () => {
    const { getGeolocationCoordinatesApi } = await import('@/modules/asset/asset-api.js')
    getGeolocationCoordinatesApi.mockResolvedValueOnce({
      items: [
        {
          id: 5,
          latitude: 10,
          longitude: 20,
          locationName: 'Known Place',
          name: 'A1',
          assetTypeId: 1,
          displayName: 'Asset 1',
          lastSyncTime: 123,
        },
      ],
    })
    const wrapper = wrap({ resource: { id: 99 } })
    vi.advanceTimersByTime(200)
    await flushPromises()
    expect(wrapper.vm.$.setupState.preparedLocations.length).toBe(1)
    expect(wrapper.findComponent({ name: 'LeafletGeoMap' }).exists()).toBe(true)
  })

  it('persists resolved address using the geohistory id when id > 0', async () => {
    const { getGeolocationCoordinatesApi, updateGeolocationNameApi } =
      await import('@/modules/asset/asset-api.js')
    getGeolocationCoordinatesApi.mockResolvedValueOnce({
      items: [
        { id: 99, historyId: 7, latitude: 10, longitude: 20, locationName: 'Unknown', name: 'A1' },
      ],
    })
    wrap({ resource: { id: 99 } })
    vi.advanceTimersByTime(200)
    await flushPromises()
    expect(updateGeolocationNameApi).toHaveBeenCalledWith(7, 'Resolved City')
  })

  it('does not call update API when geohistory id <= 0', async () => {
    const { getGeolocationCoordinatesApi, updateGeolocationNameApi } =
      await import('@/modules/asset/asset-api.js')
    getGeolocationCoordinatesApi.mockResolvedValueOnce({
      items: [
        { id: 99, historyId: -1, latitude: 10, longitude: 20, locationName: 'Unknown', name: 'A1' },
      ],
    })
    wrap({ resource: { id: 99 } })
    vi.advanceTimersByTime(200)
    await flushPromises()
    expect(updateGeolocationNameApi).not.toHaveBeenCalled()
  })
})
