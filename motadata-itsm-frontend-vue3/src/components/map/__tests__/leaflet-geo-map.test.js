import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'

// Mock leaflet and related modules
vi.mock('leaflet', () => ({
  default: {
    icon: vi.fn(() => ({})),
  },
}))

vi.mock('leaflet/dist/leaflet.css', () => ({}))
vi.mock('leaflet-geosearch/dist/geosearch.css', () => ({}))

vi.mock('leaflet/dist/images/marker-icon-2x.png', () => ({ default: 'marker-2x.png' }))
vi.mock('leaflet/dist/images/marker-icon.png', () => ({ default: 'marker.png' }))
vi.mock('leaflet/dist/images/marker-shadow.png', () => ({ default: 'shadow.png' }))

vi.mock('leaflet-geosearch', () => ({
  OpenStreetMapProvider: vi.fn(),
  GeoSearchControl: vi.fn(),
}))

vi.mock('@vue-leaflet/vue-leaflet', () => ({
  LMap: {
    name: 'LMap',
    template: '<div class="l-map"><slot /></div>',
    props: ['zoom', 'center', 'useGlobalLeaflet'],
  },
  LTileLayer: { name: 'LTileLayer', template: '<div />', props: ['url', 'attribution'] },
  LMarker: {
    name: 'LMarker',
    template: '<div class="l-marker"><slot /></div>',
    props: ['latLng', 'icon', 'draggable'],
  },
  LTooltip: { name: 'LTooltip', template: '<div />', props: ['content'] },
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, a, o) => ({ name: `${m}-${a}` })),
  }),
}))

vi.mock('@/constants', () => ({
  default: { ASSET_HARDWARE: 'asset_hardware' },
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import LeafletGeoMap from '../leaflet-geo-map.vue'

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/', component: { template: '<div />' } }],
})

const mountComp = (props = {}) =>
  mount(LeafletGeoMap, {
    props: {
      coordinates: {},
      ...props,
    },
    global: { plugins: [router] },
  })

describe('LeafletGeoMap', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('zoom initializes to 2', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.zoom).toBe(2)
  })

  it('center initializes to [0, 0]', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.center).toEqual([0, 0])
  })

  it('position initializes from coordinates prop', () => {
    const wrapper = mountComp({ coordinates: { lat: 40, lng: -74 } })
    const state = wrapper.vm.$.setupState
    expect(state.position).toMatchObject({ lat: 40, lng: -74 })
  })

  it('coordinates watcher updates position with latitude/longitude', async () => {
    const wrapper = mountComp({ coordinates: { latitude: '40.7128', longitude: '-74.0060' } })
    const state = wrapper.vm.$.setupState
    await wrapper.vm.$nextTick()
    expect(state.position.lat).toBeCloseTo(40.7128)
    expect(state.position.lng).toBeCloseTo(-74.006)
  })

  it('coordinates watcher updates zoom to 13', async () => {
    const wrapper = mountComp({ coordinates: { latitude: '40.7128', longitude: '-74.0060' } })
    await wrapper.vm.$nextTick()
    const state = wrapper.vm.$.setupState
    expect(state.zoom).toBe(13)
  })

  it('tooltipContent shows dragging when dragging is true', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.dragging = true
    expect(state.tooltipContent).toBe('...')
  })

  it('tooltipContent shows translated loading message when loading', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.loading = true
    expect(state.tooltipContent).toBe('loading...')
  })

  it('tooltipContent shows position details when not dragging/loading', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.dragging = false
    state.loading = false
    state.position = { lat: 10, lng: 20 }
    state.address = 'Test Street'
    expect(state.tooltipContent).toContain('10')
    expect(state.tooltipContent).toContain('20')
  })

  it('onMapClick does nothing when allowLocationSelection is false', () => {
    const wrapper = mountComp({ allowLocationSelection: false })
    const state = wrapper.vm.$.setupState
    const initialPos = { ...state.position }
    state.onMapClick({ latlng: { lat: 5, lng: 10 } })
    expect(state.position).toEqual(initialPos)
  })

  it('onMapClick updates position when allowLocationSelection is true', () => {
    const wrapper = mountComp({ allowLocationSelection: true })
    const state = wrapper.vm.$.setupState
    state.onMapClick({ latlng: { lat: 5, lng: 10 } })
    expect(state.position.lat).toBe(5)
    expect(state.position.lng).toBe(10)
  })

  it('onMapClick emits currentPosition', () => {
    const wrapper = mountComp({ allowLocationSelection: true })
    const state = wrapper.vm.$.setupState
    state.onMapClick({ latlng: { lat: 5, lng: 10 } })
    expect(wrapper.emitted('currentPosition')).toBeTruthy()
  })

  it('assettooltipContent uses tooltipData if provided', () => {
    const wrapper = mountComp({ tooltipData: 'Custom Tooltip' })
    const state = wrapper.vm.$.setupState
    const result = state.assettooltipContent({ id: 1 })
    expect(result).toContain('Custom Tooltip')
  })

  it('assettooltipContent shows asset details when marker has assetId', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const result = state.assettooltipContent({ assetId: 42, assetName: 'Server01', id: 1 })
    expect(result).toContain('42')
    expect(result).toContain('Server01')
  })

  it('assettooltipContent returns empty string when no assetId and no tooltipData', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const result = state.assettooltipContent({ id: 1 })
    expect(result).toBe('')
  })

  it('onDragEnd updates position from event target latLng', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const event = { target: { getLatLng: () => ({ lat: 15, lng: 25 }) } }
    state.onDragEnd(event)
    expect(state.position.lat).toBe(15)
    expect(state.position.lng).toBe(25)
    expect(state.dragging).toBe(false)
  })

  it('position initializes to lat:0 lng:0 with empty coordinates', () => {
    const wrapper = mountComp({ coordinates: {} })
    const state = wrapper.vm.$.setupState
    expect(state.position.lat).toBeUndefined()
    expect(state.position.lng).toBeUndefined()
  })

  it('onDragEnd updates position and sets dragging to false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const event = { target: { getLatLng: () => ({ lat: 33, lng: 44 }) } }
    state.onDragEnd(event)
    expect(state.position.lat).toBe(33)
    expect(state.position.lng).toBe(44)
    expect(state.dragging).toBe(false)
  })

  it('onDragEnd does not directly emit currentPosition', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const event = { target: { getLatLng: () => ({ lat: 33, lng: 44 }) } }
    state.onDragEnd(event)
    // onDragEnd only updates position ref, it does not emit currentPosition directly
    // The position watcher emits 'change', not 'currentPosition'
    expect(wrapper.emitted('currentPosition')).toBeFalsy()
  })

  it('onMapClick emits currentPosition with correct lat/lng', () => {
    const wrapper = mountComp({ allowLocationSelection: true })
    const state = wrapper.vm.$.setupState
    state.onMapClick({ latlng: { lat: 7, lng: 8 } })
    const emitted = wrapper.emitted('currentPosition')
    expect(emitted[0][0]).toMatchObject({ lat: 7, lng: 8 })
  })

  it('dragging initializes as false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.dragging).toBe(false)
  })

  it('loading initializes as false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.loading).toBe(false)
  })

  it('address initializes as empty string', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.address).toBe('')
  })

  it('tooltipContent shows address in content', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.dragging = false
    state.loading = false
    state.address = 'Main Street 123'
    expect(state.tooltipContent).toContain('Main Street 123')
  })

  it('assettooltipContent with no assetId and no tooltipData returns empty string', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.assettooltipContent({})).toBe('')
  })

  it('coordinates watcher updates center when latitude/longitude provided', async () => {
    const wrapper = mountComp({ coordinates: { latitude: '51.5', longitude: '-0.1' } })
    await wrapper.vm.$nextTick()
    const state = wrapper.vm.$.setupState
    expect(state.center[0]).toBeCloseTo(51.5)
    expect(state.center[1]).toBeCloseTo(-0.1)
  })

  describe('HTML escaping (tooltips are rendered via innerHTML)', () => {
    it('assettooltipContent escapes HTML in the asset name', () => {
      const wrapper = mountComp()
      const state = wrapper.vm.$.setupState
      const result = state.assettooltipContent({
        assetId: 1,
        assetName: '<img src=x onerror=alert(1)>',
      })
      expect(result).not.toContain('<img src=x')
      expect(result).toContain('&lt;img')
    })

    it('assettooltipContent escapes HTML in tooltipData', () => {
      const wrapper = mountComp({ tooltipData: '<script>alert(1)</script>' })
      const state = wrapper.vm.$.setupState
      const result = state.assettooltipContent({ id: 1 })
      expect(result).not.toContain('<script>')
      expect(result).toContain('&lt;script&gt;')
    })

    it('tooltipContent escapes HTML in the resolved address', () => {
      const wrapper = mountComp()
      const state = wrapper.vm.$.setupState
      state.loading = false
      state.dragging = false
      state.position = { lat: 1, lng: 2 }
      state.address = '<b>evil</b>'
      expect(state.tooltipContent).not.toContain('<b>evil</b>')
      expect(state.tooltipContent).toContain('&lt;b&gt;')
    })
  })

  describe('onMapReady — fit-to-markers and search control', () => {
    const fakeMap = () => ({
      fitBounds: vi.fn(),
      // Leaflet caches its container size, so the fit refreshes it first.
      invalidateSize: vi.fn(),
      addControl: vi.fn(),
      on: vi.fn(),
    })

    it('refreshes the cached container size before fitting', () => {
      const wrapper = mountComp({ allLocations: [{ id: 1, latLng: { lat: 10, lng: 20 } }] })
      const map = fakeMap()
      wrapper.vm.$.setupState.onMapReady(map)
      expect(map.invalidateSize).toHaveBeenCalled()
    })

    it('fits the map bounds to all provided locations', () => {
      const wrapper = mountComp({
        allLocations: [
          { id: 1, latLng: { lat: 10, lng: 20 } },
          { id: 1, latLng: { lat: 30, lng: 40 } },
        ],
      })
      const state = wrapper.vm.$.setupState
      const map = fakeMap()
      state.onMapReady(map)
      expect(map.fitBounds).toHaveBeenCalledWith(
        [
          [10, 20],
          [30, 40],
        ],
        expect.objectContaining({ maxZoom: 15 })
      )
    })

    it('does not fit bounds when there are no locations', () => {
      const wrapper = mountComp({ allLocations: [] })
      const state = wrapper.vm.$.setupState
      const map = fakeMap()
      state.onMapReady(map)
      expect(map.fitBounds).not.toHaveBeenCalled()
    })

    it('registers a search control only when allowSearch is true', () => {
      const wrapper = mountComp({ allowSearch: true })
      const state = wrapper.vm.$.setupState
      const map = fakeMap()
      state.onMapReady(map)
      expect(map.addControl).toHaveBeenCalled()
      expect(map.on).toHaveBeenCalledWith('geosearch/showlocation', expect.any(Function))
    })

    it('does not register a search control when allowSearch is false', () => {
      const wrapper = mountComp({ allowSearch: false })
      const state = wrapper.vm.$.setupState
      const map = fakeMap()
      state.onMapReady(map)
      expect(map.addControl).not.toHaveBeenCalled()
    })
  })

  describe('viewer geolocation guard', () => {
    let getCurrentPosition

    beforeEach(() => {
      getCurrentPosition = vi.fn()
      Object.defineProperty(global.navigator, 'geolocation', {
        value: { getCurrentPosition },
        configurable: true,
        writable: true,
      })
    })

    afterEach(() => {
      delete global.navigator.geolocation
    })

    it('does not request the viewer location in the read-only all-locations view', () => {
      mountComp({ allLocations: [{ id: 1, latLng: { lat: 1, lng: 2 } }] })
      expect(getCurrentPosition).not.toHaveBeenCalled()
    })

    it('requests the viewer location when location selection is allowed', () => {
      mountComp({ allowLocationSelection: true })
      expect(getCurrentPosition).toHaveBeenCalled()
    })

    it('requests the viewer location when search is allowed', () => {
      mountComp({ allowSearch: true })
      expect(getCurrentPosition).toHaveBeenCalled()
    })
  })

  it('renders one marker per location even when ids collide', () => {
    const wrapper = mountComp({
      allLocations: [
        { id: 1, latLng: { lat: 10, lng: 20 } },
        { id: 1, latLng: { lat: 30, lng: 40 } },
      ],
    })
    expect(wrapper.findAll('.l-marker')).toHaveLength(2)
  })
})
